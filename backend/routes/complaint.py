"""
routes/complaint.py
Complaint submission and retrieval endpoints — PostgreSQL (Supabase) version.

POST   /api/complaint/submit          — NLP pipeline → save to Supabase
GET    /api/complaint/list/mine       — paginated list of user's complaints
GET    /api/complaint/{ticket_id}     — full detail by ticket ID
PATCH  /api/complaint/update-status   — update status (staff)
DELETE /api/complaint/{ticket_id}     — delete own complaint
"""

import sys
import os
import logging
import uuid
import json
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Depends, Query

# ── NLP pipeline import ───────────────────────────────────────────────────────
NLP_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../nlp"))
if NLP_PATH not in sys.path:
    sys.path.insert(0, NLP_PATH)

try:
    from pipeline import GrievancePipeline
    _PIPELINE_AVAILABLE = True
except ImportError as e:
    logging.getLogger(__name__).warning(
        f"NLP pipeline not found at {NLP_PATH}: {e}. "
        "Complaint submission will return 503."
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

# ── Single shared pipeline instance ──────────────────────────────────────────
_pipeline: "GrievancePipeline | None" = None


def get_pipeline() -> "GrievancePipeline":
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


# ─── Helper: asyncpg Record → dict ───────────────────────────────────────────
def _record_to_status(row) -> ComplaintStatusResponse:
    return ComplaintStatusResponse(
        ticket_id=row["ticket_id"],
        status=row["status"],
        dept_name=row["dept_name"] or "Unknown",
        submitted_at=row["submitted_at"].isoformat() if hasattr(row["submitted_at"], "isoformat") else str(row["submitted_at"]),
        updated_at=row["updated_at"].isoformat() if hasattr(row["updated_at"], "isoformat") else (str(row["updated_at"]) if row["updated_at"] else None),
        remarks=row["remarks"],
        urgency_level=row["urgency_level"],
    )


def _record_to_form(row) -> dict:
    """Convert a flat PostgreSQL row back into the nested form dict."""
    def parse_json_col(col):
        if isinstance(col, str):
            try:
                return json.loads(col)
            except json.JSONDecodeError:
                return []
        return col or []

    return {
        "ticket_id":    row["ticket_id"],
        "submitted_at": row["submitted_at"].isoformat() if hasattr(row["submitted_at"], "isoformat") else str(row["submitted_at"]),
        "status":       row["status"],
        "user_id":      str(row["user_id"]),
        "updated_at":   row["updated_at"].isoformat() if hasattr(row["updated_at"], "isoformat") else (str(row["updated_at"]) if row["updated_at"] else None),
        "remarks":      row["remarks"],
        "complainant": {
            "name":    row["complainant_name"],
            "phone":   row["complainant_phone"],
            "email":   row["complainant_email"],
            "pincode": row["complainant_pincode"],
        },
        "complaint": {
            "original_text":   row["original_text"],
            "translated_text": row["translated_text"],
            "language":        row["language"],
            "incident_date":   row["incident_date"],
            "location":        row["location"],
            "intent":          row["intent"],
            "urgency_level":   row["urgency_level"],
        },
        "routing": {
            "dept_code":          row["dept_code"],
            "dept_name":          row["dept_name"],
            "dept_contact":       row["dept_contact"],
            "dept_portal":        row["dept_portal"],
            "routing_confidence": row["routing_confidence"],
            "flagged_for_review": row["flagged_for_review"],
        },
        "completeness": {
            "score":            row["completeness_score"],
            "missing_required": parse_json_col(row["missing_required"]),
            "missing_optional": parse_json_col(row["missing_optional"]),
        },
    }


# ─────────────────────────────────────────────────────────────────────────────
# POST /api/complaint/submit
# ─────────────────────────────────────────────────────────────────────────────
@router.post("/submit", response_model=ComplaintSubmitResponse, status_code=201)
async def submit_complaint(
    request: ComplaintSubmitRequest,
    db=Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    pipeline = get_pipeline()

    # Step 1: NLP processing
    try:
        result = pipeline.process(request.text)
    except Exception as e:
        logger.error(f"NLP pipeline crashed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="NLP processing failed.")

    form: dict = result["form"]
    complainant = form["complainant"]
    complaint   = form["complaint"]
    routing     = form["routing"]
    completeness = form["completeness"]

    # Step 2: Apply manual overrides
    if request.name_override:
        complainant["name"] = request.name_override.strip()
    if request.phone_override:
        complainant["phone"] = request.phone_override.strip()
    if request.location_override:
        complaint["location"] = request.location_override.strip()

    # Step 3: Insert into PostgreSQL
    try:
        await db.execute(
            """
            INSERT INTO complaints (
                ticket_id, user_id, status,
                complainant_name, complainant_phone, complainant_email, complainant_pincode,
                original_text, translated_text, language, incident_date, location, intent, urgency_level,
                dept_code, dept_name, dept_contact, dept_portal, routing_confidence, flagged_for_review,
                completeness_score, missing_required, missing_optional
            ) VALUES (
                $1,  $2,  $3,
                $4,  $5,  $6,  $7,
                $8,  $9,  $10, $11, $12, $13, $14,
                $15, $16, $17, $18, $19, $20,
                $21, $22, $23
            )
            """,
            form["ticket_id"],
            uuid.UUID(current_user["user_id"]),
            "submitted",
            complainant.get("name"),
            complainant.get("phone"),
            complainant.get("email"),
            complainant.get("pincode"),
            complaint.get("original_text", request.text),
            complaint.get("translated_text"),
            complaint.get("language"),
            complaint.get("incident_date"),
            complaint.get("location"),
            complaint.get("intent"),
            complaint.get("urgency_level", "low"),
            routing.get("dept_code"),
            routing.get("dept_name"),
            routing.get("contact") or routing.get("dept_contact"),
            routing.get("portal") or routing.get("dept_portal"),
            routing.get("routing_confidence"),
            routing.get("flagged_for_review", False),
            completeness.get("score"),
            completeness.get("missing_required", []),
            completeness.get("missing_optional", []),
        )
    except Exception as e:
        logger.error(f"DB insert failed for {form.get('ticket_id')}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to save complaint.")

    logger.info(
        f"[SUBMIT] ticket={form['ticket_id']} | dept={routing.get('dept_code')} | "
        f"urgency={complaint.get('urgency_level')} | user={current_user['user_id']}"
    )

    return ComplaintSubmitResponse(
        success=True,
        ticket_id=form["ticket_id"],
        message=(
            f"Your complaint has been received and routed to "
            f"{routing.get('dept_name', 'the relevant department')}. "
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
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    status_filter: str | None = Query(default=None),
    urgency_filter: str | None = Query(default=None),
    db=Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    conditions = ["user_id = $1"]
    params = [uuid.UUID(current_user["user_id"])]
    idx = 2

    if status_filter:
        if status_filter not in ("submitted", "under_review", "resolved", "rejected"):
            raise HTTPException(status_code=400, detail=f"Invalid status_filter: '{status_filter}'")
        conditions.append(f"status = ${idx}")
        params.append(status_filter)
        idx += 1

    if urgency_filter:
        if urgency_filter not in ("high", "medium", "low"):
            raise HTTPException(status_code=400, detail=f"Invalid urgency_filter: '{urgency_filter}'")
        conditions.append(f"urgency_level = ${idx}")
        params.append(urgency_filter)
        idx += 1

    where_clause = " AND ".join(conditions)

    total = await db.fetchval(f"SELECT COUNT(*) FROM complaints WHERE {where_clause}", *params)

    offset = (page - 1) * page_size
    rows = await db.fetch(
        f"""
        SELECT ticket_id, status, dept_name, submitted_at, updated_at, remarks, urgency_level
        FROM complaints
        WHERE {where_clause}
        ORDER BY submitted_at DESC
        LIMIT ${idx} OFFSET ${idx+1}
        """,
        *params, page_size, offset
    )

    return ComplaintListResponse(
        total=total,
        page=page,
        page_size=page_size,
        complaints=[_record_to_status(r) for r in rows],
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
    row = await db.fetchrow(
        "SELECT * FROM complaints WHERE ticket_id = $1", ticket_id
    )
    if not row:
        raise HTTPException(status_code=404, detail=f"Ticket '{ticket_id}' not found.")

    if str(row["user_id"]) != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="You do not have access to this complaint.")

    return ComplaintSubmitResponse(
        success=True,
        ticket_id=ticket_id,
        message="Complaint retrieved successfully.",
        form=_record_to_form(row),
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
    row = await db.fetchrow(
        "SELECT ticket_id FROM complaints WHERE ticket_id = $1", request.ticket_id
    )
    if not row:
        raise HTTPException(status_code=404, detail=f"Ticket '{request.ticket_id}' not found.")

    now = datetime.now(timezone.utc)
    await db.execute(
        """
        UPDATE complaints
        SET status=$1, updated_at=$2, remarks=COALESCE($3, remarks)
        WHERE ticket_id=$4
        """,
        request.new_status,
        now,
        request.remarks.strip() if request.remarks else None,
        request.ticket_id,
    )

    logger.info(f"[STATUS UPDATE] {request.ticket_id} → {request.new_status} by {current_user['user_id']}")
    return {
        "success":    True,
        "ticket_id":  request.ticket_id,
        "new_status": request.new_status,
        "updated_at": now.isoformat(),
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
    row = await db.fetchrow(
        "SELECT user_id, status FROM complaints WHERE ticket_id = $1", ticket_id
    )
    if not row:
        raise HTTPException(status_code=404, detail=f"Ticket '{ticket_id}' not found.")

    if str(row["user_id"]) != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="You can only delete your own complaints.")

    if row["status"] == "resolved":
        raise HTTPException(status_code=400, detail="Resolved complaints cannot be deleted.")

    await db.execute("DELETE FROM complaints WHERE ticket_id = $1", ticket_id)
    logger.info(f"[DELETE] {ticket_id} by {current_user['user_id']}")
    return {"success": True, "deleted_ticket_id": ticket_id}
