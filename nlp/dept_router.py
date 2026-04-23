"""
dept_router.py
Maps classified intent to the correct government department.
Also assigns urgency/priority level based on keywords.
"""

import re
import logging
from typing import Optional

logger = logging.getLogger(__name__)

# ─── Intent → Department mapping ──────────────────────────────────────────────
INTENT_TO_DEPT = {
    "water_supply":            {
        "dept_code": "BWSSB",
        "dept_name": "Bangalore Water Supply and Sewerage Board",
        "contact": "1916",
        "portal": "https://bwssb.karnataka.gov.in/en",
    },
    "electricity":             {
        "dept_code": "BESCOM",
        "dept_name": "Bangalore Electricity Supply Company",
        "contact": "1912",
        "portal": "https://bescom.karnataka.gov.in",
    },
    "road_pothole":            {
        "dept_code": "BBMP_ROADS",
        "dept_name": "BBMP Roads and Infrastructure",
        "contact": "1533",
        "portal": "https://bbmp.gov.in",
    },
    "garbage_collection":      {
        "dept_code": "BBMP_SOLID",
        "dept_name": "BBMP Solid Waste Management",
        "contact": "1533",
        "portal": "https://bbmp.gov.in",
    },
    "sewage_drainage":         {
        "dept_code": "BWSSB",
        "dept_name": "Bangalore Water Supply and Sewerage Board",
        "contact": "1916",
        "portal": "https://bwssb.karnataka.gov.in/en",
    },
    "property_tax":            {
        "dept_code": "BBMP_TAX",
        "dept_name": "BBMP Revenue and Property Tax",
        "contact": "080-22221188",
        "portal": "https://bbmptax.karnataka.gov.in",
    },
    "birth_death_certificate": {
        "dept_code": "VITAL_RECORDS",
        "dept_name": "BBMP Vital Records Department",
        "contact": "080-22221188",
        "portal": "https://bbmp.gov.in",
    },
    "ration_card":             {
        "dept_code": "FOOD_CIVIL",
        "dept_name": "Karnataka Food and Civil Supplies Department",
        "contact": "1967",
        "portal": "https://ahara.karnataka.gov.in/",
    },
    "police_complaint":        {
        "dept_code": "POLICE",
        "dept_name": "Bangalore City Police",
        "contact": "100",
        "portal": "https://ksp.karnataka.gov.in",
    },
    "hospital_health":         {
        "dept_code": "HEALTH",
        "dept_name": "Karnataka Health and Family Welfare",
        "contact": "104",
        "portal": "https://karnataka.gov.in/health",
    },
    "education_school":        {
        "dept_code": "EDUCATION",
        "dept_name": "Karnataka School Education Department",
        "contact": "08022032177",
        "portal": "https://schooleducation.karnataka.gov.in/en",
    },
    "other":                   {
        "dept_code": "GENERAL",
        "dept_name": "Karnataka CM Helpline (Janaspandana)",
        "contact": "1902",
        "portal": "https://ipgrs.karnataka.gov.in/",
    },
}

# ─── Urgency detection ─────────────────────────────────────────────────────────
URGENCY_KEYWORDS = {
    "high": [
        "urgent", "emergency", "immediately", "life threatening",
        "flood", "fire", "accident", "injured", "hospital", "no water",
        "no electricity", "days", "week", "critical",
    ],
    "medium": [
        "since yesterday", "few days", "2 days", "3 days", "broken",
        "damaged", "not working", "pending", "delayed",
    ],
    "low": [
        "request", "suggestion", "please", "kindly", "whenever possible",
    ],
}


def route_to_department(intent: str, confidence: float = 1.0) -> dict:
    """
    Maps an intent label to its government department.

    Args:
        intent: Intent label from intent_classifier
        confidence: Model confidence (used to flag low-confidence routings)

    Returns:
        dict with dept_code, dept_name, contact, portal, routing_confidence
    """
    dept_info = INTENT_TO_DEPT.get(intent, INTENT_TO_DEPT["other"])
    dept_info = dict(dept_info)  # copy so we don't mutate the source
    dept_info["routing_confidence"] = round(confidence, 4)
    dept_info["flagged_for_review"] = confidence < 0.60

    if dept_info["flagged_for_review"]:
        logger.warning(
            f"Low confidence routing ({confidence:.0%}) for intent '{intent}' → {dept_info['dept_code']}"
        )
    else:
        logger.info(f"Routed intent '{intent}' → {dept_info['dept_code']} ({confidence:.0%})")

    return dept_info


def detect_urgency(text: str) -> dict:
    """
    Detects urgency/priority level of complaint from text.

    Args:
        text: English complaint text

    Returns:
        dict with level (high/medium/low), matched_keywords
    """
    text_lower = text.lower()
    matched = {}

    for level, keywords in URGENCY_KEYWORDS.items():
        hits = [kw for kw in keywords if kw in text_lower]
        if hits:
            matched[level] = hits

    if "high" in matched:
        level = "high"
    elif "medium" in matched:
        level = "medium"
    else:
        level = "low"

    return {
        "level": level,
        "matched_keywords": matched.get(level, []),
    }


def get_routing_result(intent: str, confidence: float, complaint_text: str) -> dict:
    """
    Full routing result combining department info + urgency.

    Args:
        intent: Classified intent label
        confidence: Classifier confidence score
        complaint_text: Original or translated complaint text

    Returns:
        dict with department info + urgency
    """
    dept = route_to_department(intent, confidence)
    urgency = detect_urgency(complaint_text)

    return {
        "intent": intent,
        **dept,
        "urgency": urgency,
    }


# ─── Quick test ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    test_cases = [
        ("road_pothole", 0.92, "The pothole on my road is dangerous and urgent."),
        ("water_supply", 0.55, "No water supply since 3 days."),           # Low confidence
        ("garbage_collection", 0.87, "Please collect garbage whenever possible."),
        ("police_complaint", 0.95, "Emergency! There was an accident near my house."),
    ]

    for intent, conf, text in test_cases:
        result = get_routing_result(intent, conf, text)
        print(f"\nIntent      : {result['intent']}")
        print(f"Department  : {result['dept_name']} ({result['dept_code']})")
        print(f"Contact     : {result['contact']}")
        print(f"Urgency     : {result['urgency']['level'].upper()}")
        print(f"Flag review : {result['flagged_for_review']}")
