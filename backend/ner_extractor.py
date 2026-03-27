"""
ner_extractor.py
Extracts named entities from complaint text using spaCy.
Pulls out: person name, location, date, issue description, contact info.
"""

import re
import spacy
import logging
from dateutil import parser as date_parser
from typing import Optional

logger = logging.getLogger(__name__)

# Load spaCy model — use 'en_core_web_md' for better accuracy
# Run: python -m spacy download en_core_web_md
try:
    nlp = spacy.load("en_core_web_md")
except OSError:
    logger.warning("en_core_web_md not found, falling back to en_core_web_sm")
    nlp = spacy.load("en_core_web_sm")


# Regex patterns for structured extraction
PHONE_PATTERN = re.compile(
    r"(\+91[\s-]?)?[6-9]\d{9}|(\+91[\s-]?)?\d{5}[\s-]?\d{5}"
)
EMAIL_PATTERN = re.compile(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}")
PINCODE_PATTERN = re.compile(r"\b[1-9][0-9]{5}\b")


def extract_entities(text: str) -> dict:
    """
    Extracts key entities from translated English complaint text.

    Args:
        text: English complaint text (translated if needed)

    Returns:
        dict with person, location, date, phone, email, pincode, raw_entities
    """
    if not text or not text.strip():
        return _empty_entities()

    doc = nlp(text)

    person = _extract_person(doc)
    location = _extract_location(doc)
    date = _extract_date(doc, text)
    phone = _extract_phone(text)
    email = _extract_email(text)
    pincode = _extract_pincode(text)

    raw_entities = [
        {"text": ent.text, "label": ent.label_, "start": ent.start_char, "end": ent.end_char}
        for ent in doc.ents
    ]

    result = {
        "person": person,
        "location": location,
        "date": date,
        "phone": phone,
        "email": email,
        "pincode": pincode,
        "raw_entities": raw_entities,
    }

    logger.info(f"Extracted entities: person={person}, location={location}, date={date}")
    return result


def _extract_person(doc) -> Optional[str]:
    """Returns first PERSON entity found."""
    for ent in doc.ents:
        if ent.label_ == "PERSON":
            return ent.text.strip()
    return None


def _extract_location(doc) -> Optional[str]:
    """Returns best location — prefers GPE (geo-political) over LOC."""
    gpe_entities = [ent.text.strip() for ent in doc.ents if ent.label_ == "GPE"]
    loc_entities = [ent.text.strip() for ent in doc.ents if ent.label_ == "LOC"]

    if gpe_entities:
        # Return all locations joined, e.g. "Koramangala, Bangalore"
        return ", ".join(dict.fromkeys(gpe_entities))  # deduplicated, order preserved
    if loc_entities:
        return ", ".join(dict.fromkeys(loc_entities))
    return None


def _extract_date(doc, raw_text: str) -> Optional[str]:
    """
    Returns normalized date string if found.
    Tries spaCy DATE entities first, falls back to dateutil parsing.
    """
    for ent in doc.ents:
        if ent.label_ == "DATE":
            try:
                parsed = date_parser.parse(ent.text, fuzzy=True)
                return parsed.strftime("%Y-%m-%d")
            except Exception:
                return ent.text  # return raw if can't normalize

    # Fallback: try to parse date from full text
    try:
        parsed = date_parser.parse(raw_text, fuzzy=True)
        return parsed.strftime("%Y-%m-%d")
    except Exception:
        return None


def _extract_phone(text: str) -> Optional[str]:
    match = PHONE_PATTERN.search(text)
    return match.group().strip() if match else None


def _extract_email(text: str) -> Optional[str]:
    match = EMAIL_PATTERN.search(text)
    return match.group().strip() if match else None


def _extract_pincode(text: str) -> Optional[str]:
    match = PINCODE_PATTERN.search(text)
    return match.group().strip() if match else None


def _empty_entities() -> dict:
    return {
        "person": None,
        "location": None,
        "date": None,
        "phone": None,
        "email": None,
        "pincode": None,
        "raw_entities": [],
    }


# --- Quick test ---
if __name__ == "__main__":
    samples = [
        "My name is Ravi Kumar and I live in Koramangala, Bangalore. The road near my house has large potholes since January 15th. Please contact me at 9876543210.",
        "Water supply has been cut off in Whitefield area for 5 days. My email is user@example.com.",
        "Garbage not collected in HSR Layout for 2 weeks. Pincode 560102.",
    ]

    for s in samples:
        print(f"\nText: {s}")
        entities = extract_entities(s)
        for key, val in entities.items():
            if key != "raw_entities":
                print(f"  {key:10}: {val}")
