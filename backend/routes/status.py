"""
routes/status.py
Public endpoint to track complaint status by ticket ID — no auth required.
"""

from fastapi import APIRouter, Depends, HTTPException
from core.database import get_db
from models.schemas import ComplaintStatusResponse

router = APIRouter()


@router.get("/{ticket_id}", response_model=ComplaintStatusResponse)
async def get_public_status(ticket_id: str, db=Depends(get_db)):
    """
    Public endpoint to check complaint status using just the ticket ID.
    Does not require authentication.
    """
    row = await db.fetchrow(
        """
        SELECT ticket_id, status, dept_name, submitted_at, updated_at, remarks, urgency_level
        FROM complaints
        WHERE ticket_id = $1
        """,
        ticket_id,
    )
    if not row:
        raise HTTPException(status_code=404, detail=f"Ticket '{ticket_id}' not found.")

    return ComplaintStatusResponse(
        ticket_id=row["ticket_id"],
        status=row["status"],
        dept_name=row["dept_name"] or "Unknown",
        submitted_at=row["submitted_at"].isoformat() if hasattr(row["submitted_at"], "isoformat") else str(row["submitted_at"]),
        updated_at=row["updated_at"].isoformat() if hasattr(row["updated_at"], "isoformat") else (str(row["updated_at"]) if row["updated_at"] else None),
        remarks=row["remarks"],
        urgency_level=row["urgency_level"],
    )
