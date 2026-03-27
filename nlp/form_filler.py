"""
form_filler.py
Auto-populates the grievance submission form using NER extracted entities.
Returns a structured form object ready for frontend rendering.
"""

import uuid
import logging
from datetime import datetime
from typing import Optional

logger = logging.getLogger(__name__)


def generate_ticket_id(dept_code: str) -> str:
    """
    Generates a unique ticket ID for the complaint.
    Format: DEPT-YYYYMMDD-XXXX  e.g. BBMP_ROADS-20250315-A3F1
    """
    date_str = datetime.now().strftime("%Y%m%d")
    short_uid = uuid.uuid4().hex[:4].upper()
    return f"{dept_code}-{date_str}-{short_uid}"


def fill_form(
    entities: dict,
    intent: str,
    dept_info: dict,
    urgency: dict,
    original_text: str,
    translated_text: str,
    lang_code: str,
) -> dict:
    """
    Assembles the grievance form from all pipeline outputs.

    Args:
        entities:        Output from ner_extractor.extract_entities()
        intent:          Classified intent label
        dept_info:       Output from dept_router.route_to_department()
        urgency:         Output from dept_router.detect_urgency()
        original_text:   Raw user input (may be in regional language)
        translated_text: English version of complaint
        lang_code:       Detected language code

    Returns:
        dict representing the pre-filled grievance form
    """
    ticket_id = generate_ticket_id(dept_info.get("dept_code", "GEN"))
    submitted_at = datetime.now().isoformat()

    form = {
        # ── Ticket info ──────────────────────────────────────────
        "ticket_id":          ticket_id,
        "submitted_at":       submitted_at,
        "status":             "submitted",

        # ── Complainant details (from NER) ───────────────────────
        "complainant": {
            "name":    entities.get("person"),
            "phone":   entities.get("phone"),
            "email":   entities.get("email"),
            "pincode": entities.get("pincode"),
        },

        # ── Complaint details ─────────────────────────────────────
        "complaint": {
            "original_text":   original_text,
            "translated_text": translated_text,
            "language":        lang_code,
            "incident_date":   entities.get("date"),
            "location":        entities.get("location"),
            "intent":          intent,
            "urgency_level":   urgency.get("level", "low"),
        },

        # ── Routing details ───────────────────────────────────────
        "routing": {
            "dept_code":           dept_info.get("dept_code"),
            "dept_name":           dept_info.get("dept_name"),
            "dept_contact":        dept_info.get("contact"),
            "dept_portal":         dept_info.get("portal"),
            "routing_confidence":  dept_info.get("routing_confidence"),
            "flagged_for_review":  dept_info.get("flagged_for_review", False),
        },

        # ── Completeness check ────────────────────────────────────
        "completeness": _check_completeness(entities),
    }

    logger.info(f"Form filled — Ticket: {ticket_id} | Dept: {dept_info.get('dept_code')} | Urgency: {urgency.get('level')}")
    return form


def _check_completeness(entities: dict) -> dict:
    """
    Returns a summary of which fields are missing so the frontend
    can prompt the user to fill them in manually.
    """
    required_fields = ["person", "location", "phone"]
    optional_fields = ["date", "email", "pincode"]

    missing_required = [f for f in required_fields if not entities.get(f)]
    missing_optional = [f for f in optional_fields if not entities.get(f)]

    score = (len(required_fields) - len(missing_required)) / len(required_fields)

    return {
        "score":            round(score, 2),          # 0.0 to 1.0
        "missing_required": missing_required,
        "missing_optional": missing_optional,
        "is_complete":      len(missing_required) == 0,
    }


def format_form_for_display(form: dict) -> str:
    """
    Returns a human-readable summary of the filled form.
    Useful for debugging or SMS confirmation.
    """
    c = form["complainant"]
    comp = form["complaint"]
    r = form["routing"]

    lines = [
        f"Ticket ID     : {form['ticket_id']}",
        f"Submitted     : {form['submitted_at']}",
        f"",
        f"--- Complainant ---",
        f"Name          : {c['name'] or '(not found)'}",
        f"Phone         : {c['phone'] or '(not found)'}",
        f"Email         : {c['email'] or '(not found)'}",
        f"Pincode       : {c['pincode'] or '(not found)'}",
        f"",
        f"--- Complaint ---",
        f"Location      : {comp['location'] or '(not found)'}",
        f"Incident Date : {comp['incident_date'] or '(not found)'}",
        f"Language      : {comp['language']}",
        f"Intent        : {comp['intent']}",
        f"Urgency       : {comp['urgency_level'].upper()}",
        f"",
        f"--- Routed To ---",
        f"Department    : {r['dept_name']}",
        f"Contact       : {r['dept_contact']}",
        f"Portal        : {r['dept_portal']}",
        f"Confidence    : {r['routing_confidence']:.0%}",
        f"Needs review  : {r['flagged_for_review']}",
        f"",
        f"--- Completeness ---",
        f"Score         : {form['completeness']['score']:.0%}",
        f"Missing fields: {', '.join(form['completeness']['missing_required']) or 'None'}",
    ]

    return "\n".join(lines)


# ─── Quick test ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    # Simulate pipeline outputs
    mock_entities = {
        "person":   "Ravi Kumar",
        "location": "Koramangala, Bangalore",
        "date":     "2025-03-10",
        "phone":    "9876543210",
        "email":    None,
        "pincode":  "560034",
        "raw_entities": [],
    }
    mock_dept = {
        "dept_code": "BBMP_ROADS",
        "dept_name": "BBMP Roads and Infrastructure",
        "contact": "1533",
        "portal": "https://bbmp.gov.in",
        "routing_confidence": 0.91,
        "flagged_for_review": False,
    }
    mock_urgency = {"level": "high", "matched_keywords": ["urgent", "dangerous"]}

    form = fill_form(
        entities=mock_entities,
        intent="road_pothole",
        dept_info=mock_dept,
        urgency=mock_urgency,
        original_text="The pothole on my road is very dangerous and urgent.",
        translated_text="The pothole on my road is very dangerous and urgent.",
        lang_code="en",
    )

    print(format_form_for_display(form))
