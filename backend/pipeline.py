"""
pipeline.py
Master NLP pipeline — orchestrates all modules end to end.

One function call takes raw user input and returns a fully
processed grievance form ready to be saved and submitted.

Flow:
  raw_text
    → language_detector  (detect + translate to English)
    → intent_classifier  (classify complaint type)
    → ner_extractor      (extract name, location, date, phone)
    → dept_router        (map intent → department + urgency)
    → form_filler        (assemble structured form)
    → return result
"""

import logging
import time
from typing import Optional

from language_detector import detect_and_translate
from intent_classifier import rule_based_predict, IntentClassifier
from ner_extractor import extract_entities
from dept_router import get_routing_result
from form_filler import fill_form, format_form_for_display

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO, format="%(levelname)s | %(name)s | %(message)s")

# ─── Pipeline class ────────────────────────────────────────────────────────────

class GrievancePipeline:
    """
    Full NLP pipeline for processing a citizen grievance complaint.

    Usage:
        pipeline = GrievancePipeline(use_bert=True)
        result = pipeline.process("My name is Ravi. No water in Koramangala for 3 days.")
    """

    def __init__(self, use_bert: bool = False, model_dir: str = "models/intent_classifier"):
        """
        Args:
            use_bert:  If True, uses trained BERT model for intent classification.
                       If False, uses rule-based keyword classifier (good for early dev).
            model_dir: Path to saved BERT model (only used if use_bert=True).
        """
        self.use_bert = use_bert

        if use_bert:
            try:
                self.classifier = IntentClassifier(model_dir)
                logger.info("Pipeline using BERT classifier.")
            except Exception as e:
                logger.warning(f"BERT model failed to load: {e}. Falling back to rule-based.")
                self.use_bert = False
        else:
            logger.info("Pipeline using rule-based classifier.")

    def process(self, raw_text: str) -> dict:
        """
        Processes a raw complaint text through the full NLP pipeline.

        Args:
            raw_text: Complaint text in any supported language

        Returns:
            dict with full pipeline result including:
              - lang_detection
              - intent
              - entities
              - routing
              - form  (the pre-filled grievance form)
              - processing_time_ms
        """
        start_time = time.time()
        logger.info("=" * 60)
        logger.info(f"Processing complaint: {raw_text[:80]}...")

        # ── Step 1: Language detection + translation ───────────────
        logger.info("Step 1: Language detection")
        lang_result = detect_and_translate(raw_text)
        translated_text = lang_result["translated_text"]

        # ── Step 2: Intent classification ─────────────────────────
        logger.info("Step 2: Intent classification")
        if self.use_bert:
            intent_result = self.classifier.predict(translated_text)
        else:
            intent_result = rule_based_predict(translated_text)

        intent = intent_result["intent"]
        confidence = intent_result.get("confidence", 1.0)

        # ── Step 3: NER extraction ─────────────────────────────────
        logger.info("Step 3: NER extraction")
        entities = extract_entities(translated_text)

        # ── Step 4: Department routing + urgency ───────────────────
        logger.info("Step 4: Department routing")
        routing = get_routing_result(intent, confidence, translated_text)

        dept_info = {
            "dept_code":          routing["dept_code"],
            "dept_name":          routing["dept_name"],
            "contact":            routing["contact"],
            "portal":             routing["portal"],
            "routing_confidence": routing["routing_confidence"],
            "flagged_for_review": routing["flagged_for_review"],
        }
        urgency = routing["urgency"]

        # ── Step 5: Form auto-fill ─────────────────────────────────
        logger.info("Step 5: Form fill")
        form = fill_form(
            entities=entities,
            intent=intent,
            dept_info=dept_info,
            urgency=urgency,
            original_text=raw_text,
            translated_text=translated_text,
            lang_code=lang_result["lang_code"],
        )

        processing_time_ms = round((time.time() - start_time) * 1000, 2)
        logger.info(f"Pipeline complete in {processing_time_ms}ms — Ticket: {form['ticket_id']}")

        return {
            "success": True,
            "processing_time_ms": processing_time_ms,
            "lang_detection": {
                "lang_code":       lang_result["lang_code"],
                "lang_name":       lang_result["lang_name"],
                "confidence":      lang_result["confidence"],
                "translated_text": translated_text,
            },
            "intent": {
                "label":      intent,
                "confidence": confidence,
            },
            "entities":  entities,
            "routing":   routing,
            "form":      form,
        }

    def process_batch(self, complaints: list[str]) -> list[dict]:
        """
        Processes a list of complaints. Useful for bulk testing.

        Args:
            complaints: List of raw complaint strings

        Returns:
            List of pipeline result dicts
        """
        results = []
        for i, text in enumerate(complaints):
            logger.info(f"\n[{i + 1}/{len(complaints)}]")
            try:
                result = self.process(text)
            except Exception as e:
                logger.error(f"Failed to process complaint {i + 1}: {e}")
                result = {"success": False, "error": str(e), "original_text": text}
            results.append(result)
        return results


# ─── Convenience function ──────────────────────────────────────────────────────
def process_complaint(text: str, use_bert: bool = False) -> dict:
    """
    Stateless convenience wrapper. Creates a pipeline and processes one complaint.
    Good for quick testing or one-off API calls.
    """
    pipeline = GrievancePipeline(use_bert=use_bert)
    return pipeline.process(text)


# ─── Quick test ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    test_complaints = [
        "My name is Ravi Kumar. The road near my house in Koramangala has huge potholes since January 10. Please fix urgently. My number is 9876543210.",
        "Water supply has been cut off in Whitefield for the past 5 days. Very urgent.",
        "Garbage not collected in HSR Layout, Bangalore. Pincode 560102.",
        "मेरे घर में पिछले 3 दिनों से बिजली नहीं है। मेरा नाम अर्जुन है।",   # Hindi
    ]

    pipeline = GrievancePipeline(use_bert=False)  # Switch to True after training

    for complaint in test_complaints:
        result = pipeline.process(complaint)
        print("\n" + "=" * 60)
        print(format_form_for_display(result["form"]))
