"""
language_detector.py
Detects the language of input complaint text and translates it to English.
Supports: English, Hindi, Kannada, Tamil, Telugu, Bengali, Marathi
"""

from langdetect import detect, detect_langs, LangDetectException
from deep_translator import GoogleTranslator
import logging

logger = logging.getLogger(__name__)

# Supported language codes mapped to display names
SUPPORTED_LANGUAGES = {
    "en": "English",
    "hi": "Hindi",
    "kn": "Kannada",
    "ta": "Tamil",
    "te": "Telugu",
    "bn": "Bengali",
    "mr": "Marathi",
}


def detect_language(text: str) -> dict:
    """
    Detects language of the given text.

    Args:
        text: Raw complaint text from user

    Returns:
        dict with keys: lang_code, lang_name, confidence
    """
    if not text or not text.strip():
        return {"lang_code": "en", "lang_name": "English", "confidence": 0.0}

    try:
        # Get probabilities for top languages
        lang_probs = detect_langs(text)
        top = lang_probs[0]

        lang_code = top.lang
        confidence = round(top.prob, 4)
        lang_name = SUPPORTED_LANGUAGES.get(lang_code, lang_code.upper())

        logger.info(f"Detected language: {lang_name} ({lang_code}) with confidence {confidence}")

        return {
            "lang_code": lang_code,
            "lang_name": lang_name,
            "confidence": confidence,
        }

    except LangDetectException as e:
        logger.warning(f"Language detection failed: {e}. Defaulting to English.")
        return {"lang_code": "en", "lang_name": "English", "confidence": 0.0}


def translate_to_english(text: str, source_lang: str) -> str:
    """
    Translates text from detected language to English.

    Args:
        text: Text to translate
        source_lang: ISO 639-1 language code (e.g. 'hi', 'kn')

    Returns:
        Translated English text
    """
    if source_lang == "en":
        return text  # No translation needed

    try:
        translator = GoogleTranslator(source=source_lang, target="en")
        translated = translator.translate(text)
        logger.info(f"Translated from {source_lang} to English.")
        return translated

    except Exception as e:
        logger.error(f"Translation failed: {e}. Returning original text.")
        return text


def detect_and_translate(text: str) -> dict:
    """
    Full pipeline: detect language + translate to English if needed.

    Args:
        text: Raw user input

    Returns:
        dict with original_text, translated_text, lang_code, lang_name, confidence
    """
    detection = detect_language(text)
    lang_code = detection["lang_code"]

    translated_text = translate_to_english(text, lang_code)

    return {
        "original_text": text,
        "translated_text": translated_text,
        "lang_code": lang_code,
        "lang_name": detection["lang_name"],
        "confidence": detection["confidence"],
    }


# --- Quick test ---
if __name__ == "__main__":
    samples = [
        "My water supply has been cut off for 3 days in Koramangala.",
        "मेरे घर में पिछले 5 दिनों से बिजली नहीं है।",        # Hindi
        "ನಮ್ಮ ರಸ್ತೆಯಲ್ಲಿ ದೊಡ್ಡ ಗುಂಡಿಗಳಿವೆ, ದಯವಿಟ್ಟು ಸರಿಪಡಿಸಿ.",  # Kannada
        "என் வீட்டில் குடிநீர் வருவதில்லை.",                   # Tamil
    ]

    for s in samples:
        result = detect_and_translate(s)
        print(f"\nOriginal : {result['original_text']}")
        print(f"Language : {result['lang_name']} ({result['lang_code']}) — {result['confidence']:.0%} confidence")
        print(f"Translated: {result['translated_text']}")
