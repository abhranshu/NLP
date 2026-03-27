"""
routes/complaint.py
Complaint submission and retrieval endpoints.

POST   /api/complaint/submit          — process + save a new complaint via NLP pipeline
GET    /api/complaint/list/mine       — list current user's complaints (paginated)
GET    /api/complaint/{ticket_id}     — get full complaint detail by ticket ID
PATCH  /api/complaint/update-status   — update complaint status (staff/admin)
DELETE /api/complaint/{ticket_id}     — delete a complaint (owner only)
"""

import sys
import os
import logging
from datetime import datetime

from fastapi import APIRouter, HTTPException, Depends, Query
from bson import ObjectId
from bson.errors import InvalidId

# ── NLP pipeline import ────────────────────────────────────────────────────────
# Adjust this path if your folder layout is different.
# Assumes:  project/backend/routes/complaint.py
#           project/nlp/pipeline.py
NLP_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../nlp"))
if NLP_PATH not in sys.path:
    sys.path.insert(0, NLP_PATH)

try:
    from pipeline import GrievancePipeline
    _PIPELINE_AVAILABLE = True
except ImportError as e:
    logging.getLogger(__name__).warning(
        f"NLP pipeline not found at {NLP_PATH}: {e}. "
        "Complaint submission will return 503 until the nlp/ folder is in place."
    )
    _PIPELINE_AVAILABLE = False

from core.database import get_db
from core.config import settings
from core.security import get_current_user
from models.schemas import (
    ComplaintSubmitRequest,
    ComplaintSubmitResponse,
    ComplaintStatusResponse,
    ComplaintListResponse,
    StatusUpdateRequest,
)

logger = logging.getLogger(__name__)
router = APIRouter()

# ── Single shared pipeline instance (loaded once at module import) ─────────────
# This avoids reloading the BERT model on every request.
_pipeline: "GrievancePipeline | None" = None

def get_pipeline() -> "GrievancePipeline":
    """
    Lazy-loads the NLP pipeline on first use.
    Raises 503 if the nlp/ module is missing.
    """
    global _pipeline
    if not _PIPELINE_AVAILABLE:
        raise HTTPException(
            status_code=503,
            detail="NLP pipeline is not available. Ensure nlp/ folder is set up correctly.",
        )
    if _pipeline is None:
        logger.info("Initialising NLP pipeline...")
        _pipeline = GrievancePipeline(
            use_bert=settings.USE_BERT,
            model_dir=settings.BERT_MODEL_DIR,
        )
        logger.info("NLP pipeline ready.")
    return _pipeline


# ─────────────────────────────────────────────────────────────────────────────
# POST /api/complaint/submit
# ─────────────────────────────────────────────────────────────────────────────
@router.post("/submit", response_model=ComplaintSubmitResponse, status_code=201)
async def submit_complaint(
    request: ComplaintSubmitRequest,
    db=Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """
    Full flow:
      1. Run raw text through NLP pipeline (language detect → intent → NER → route → form)
      2. Apply any manual overrides the user provided
      3. Save to MongoDB
      4. Return pre-filled form + ticket ID
    """
    pipeline = get_pipeline()

    # ── Step 1: NLP processing ─────────────────────────────────────────────────
    try:
        result = pipeline.process(request.text)
    except Exception as e:
        logger.error(f"NLP pipeline crashed: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail="NLP processing failed. Please try again or contact support.",
        )

    form: dict = result["form"]

    # ── Step 2: Apply manual overrides (fills gaps NLP couldn't extract) ───────
    if request.name_override:
        form["complainant"]["name"] = request.name_override.strip()
    if request.phone_override:
        form["complainant"]["phone"] = request.phone_override.strip()
    if request.location_override:
        form["complaint"]["location"] = request.location_override.strip()

    # ── Step 3: Attach metadata ────────────────────────────────────────────────
    form["user_id"]    = current_user["user_id"]
    form["updated_at"] = None
    form["remarks"]    = None

    # ── Step 4: Persist to MongoDB ─────────────────────────────────────────────
    try:
        await db.complaints.insert_one(form)
    except Exception as e:
        logger.error(f"MongoDB insert failed for ticket {form.get('ticket_id')}: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail="Failed to save complaint. Please try again.",
        )

    logger.info(
        f"[SUBMIT] ticket={form['ticket_id']} | "
        f"dept={form['routing']['dept_code']} | "
        f"urgency={form['complaint']['urgency_level']} | "
        f"user={current_user['user_id']}"
    )

    return ComplaintSubmitResponse(
        success=True,
        ticket_id=form["ticket_id"],
        message=(
            f"Your complaint has been received and routed to "
            f"{form['routing']['dept_name']}. "
            f"Track it using ticket ID: {form['ticket_id']}"
        ),
        form=form,
        processing_time_ms=result["processing_time_ms"],
    )


# ─────────────────────────────────────────────────────────────────────────────
# GET /api/complaint/list/mine
# ─────────────────────────────────────────────────────────────────────────────
@router.get("/list/mine", response_model=ComplaintListResponse)
async def list_my_complaints(
    page: int = Query(default=1, ge=1, description="Page number"),
    page_size: int = Query(default=10, ge=1, le=50, description="Results per page"),
    status_filter: str | None = Query(default=None, description="Filter by: submitted | under_review | resolved | rejected"),
    urgency_filter: str | None = Query(default=None, description="Filter by: high | medium | low"),
    db=Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """
    Returns a paginated list of complaints submitted by the current user.
    Supports optional filtering by status and urgency level.
    """
    query: dict = {"user_id": current_user["user_id"]}

    if status_filter:
        if status_filter not in ("submitted", "under_review", "resolved", "rejected"):
            raise HTTPException(status_code=400, detail=f"Invalid status_filter: '{status_filter}'")
        query["status"] = status_filter

    if urgency_filter:
        if urgency_filter not in ("high", "medium", "low"):
            raise HTTPException(status_code=400, detail=f"Invalid urgency_filter: '{urgency_filter}'")
        query["complaint.urgency_level"] = urgency_filter

    total = await db.complaints.count_documents(query)
    skip  = (page - 1) * page_size

    cursor = (
        db.complaints
        .find(query)
        .sort("submitted_at", -1)   # newest first
        .skip(skip)
        .limit(page_size)
    )
    docs = await cursor.to_list(length=page_size)

    return ComplaintListResponse(
        total=total,
        page=page,
        page_size=page_size,
        complaints=[_to_status_response(doc) for doc in docs],
    )


# ─────────────────────────────────────────────────────────────────────────────
# GET /api/complaint/{ticket_id}
# ─────────────────────────────────────────────────────────────────────────────
@router.get("/{ticket_id}", response_model=ComplaintSubmitResponse)
async def get_complaint(
    ticket_id: str,
    db=Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """
    Returns full form detail for a specific ticket.
    Users can only access their own complaints.
    """
    doc = await db.complaints.find_one({"ticket_id": ticket_id})

    if not doc:
        raise HTTPException(status_code=404, detail=f"Ticket '{ticket_id}' not found.")

    if doc.get("user_id") != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="You do not have access to this complaint.")

    doc.pop("_id", None)   # remove MongoDB internal field before returning

    return ComplaintSubmitResponse(
        success=True,
        ticket_id=doc["ticket_id"],
        message="Complaint retrieved successfully.",
        form=doc,
        processing_time_ms=0,
    )


# ─────────────────────────────────────────────────────────────────────────────
# PATCH /api/complaint/update-status
# ─────────────────────────────────────────────────────────────────────────────
@router.patch("/update-status")
async def update_complaint_status(
    request: StatusUpdateRequest,
    db=Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """
    Updates status + optional remarks on a complaint.
    Intended for department staff / admin.
    Add a role check here in production: current_user["role"] == "staff"
    """
    doc = await db.complaints.find_one({"ticket_id": request.ticket_id})
    if not doc:
        raise HTTPException(status_code=404, detail=f"Ticket '{request.ticket_id}' not found.")

    update_fields: dict = {
        "status":     request.new_status,
        "updated_at": datetime.utcnow().isoformat(),
    }
    if request.remarks:
        update_fields["remarks"] = request.remarks.strip()

    await db.complaints.update_one(
        {"ticket_id": request.ticket_id},
        {"$set": update_fields},
    )

    logger.info(
        f"[STATUS UPDATE] ticket={request.ticket_id} → {request.new_status} "
        f"by user={current_user['user_id']}"
    )

    return {
        "success":    True,
        "ticket_id":  request.ticket_id,
        "new_status": request.new_status,
        "updated_at": update_fields["updated_at"],
    }


# ─────────────────────────────────────────────────────────────────────────────
# DELETE /api/complaint/{ticket_id}
# ─────────────────────────────────────────────────────────────────────────────
@router.delete("/{ticket_id}")
async def delete_complaint(
    ticket_id: str,
    db=Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """
    Deletes a complaint. Only the owner can delete their own complaint.
    Resolved complaints are locked and cannot be deleted.
    """
    doc = await db.complaints.find_one({"ticket_id": ticket_id})

    if not doc:
        raise HTTPException(status_code=404, detail=f"Ticket '{ticket_id}' not found.")

    if doc.get("user_id") != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="You can only delete your own complaints.")

    if doc.get("status") == "resolved":
        raise HTTPException(status_code=400, detail="Resolved complaints cannot be deleted.")

    await db.complaints.delete_one({"ticket_id": ticket_id})

    logger.info(f"[DELETE] ticket={ticket_id} by user={current_user['user_id']}")

    return {"success": True, "deleted_ticket_id": ticket_id}


# ─────────────────────────────────────────────────────────────────────────────
# Internal helper
# ─────────────────────────────────────────────────────────────────────────────
def _to_status_response(doc: dict) -> ComplaintStatusResponse:
    """Converts a raw MongoDB document to a ComplaintStatusResponse."""
    return ComplaintStatusResponse(
        ticket_id=doc["ticket_id"],
        status=doc.get("status", "submitted"),
        dept_name=doc["routing"]["dept_name"],
        submitted_at=doc["submitted_at"],
        updated_at=doc.get("updated_at"),
        remarks=doc.get("remarks"),
        urgency_level=doc["complaint"]["urgency_level"],
    )
