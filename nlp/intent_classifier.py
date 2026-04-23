"""
intent_classifier.py
Fine-tuned BERT classifier for complaint intent detection.
Maps complaint text → one of the predefined intent categories.

Two modes:
  1. train()  — fine-tune BERT on your labeled dataset
  2. predict() — load saved model and classify new complaints
"""

import os
import json
import logging
import numpy as np
import torch
from torch.utils.data import Dataset, DataLoader
from torch.optim import AdamW
from transformers import (
    BertTokenizer,
    BertForSequenceClassification,
    get_linear_schedule_with_warmup,
)
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report
import joblib

logger = logging.getLogger(__name__)

# ─── Intent labels ────────────────────────────────────────────────────────────
# These are the 12 grievance categories your model will learn to classify.
INTENT_LABELS = [
    "water_supply",
    "electricity",
    "road_pothole",
    "garbage_collection",
    "sewage_drainage",
    "property_tax",
    "birth_death_certificate",
    "ration_card",
    "police_complaint",
    "hospital_health",
    "education_school",
    "other",
]

MODEL_SAVE_DIR = "models/intent_classifier"
TOKENIZER_NAME = "bert-base-multilingual-cased"  # Supports Indian languages
MAX_LEN = 128
BATCH_SIZE = 16
EPOCHS = 4
LEARNING_RATE = 2e-5


# ─── Dataset class ────────────────────────────────────────────────────────────
class GrievanceDataset(Dataset):
    def __init__(self, texts, labels, tokenizer, max_len):
        self.texts = texts
        self.labels = labels
        self.tokenizer = tokenizer
        self.max_len = max_len

    def __len__(self):
        return len(self.texts)

    def __getitem__(self, idx):
        encoding = self.tokenizer(
            self.texts[idx],
            max_length=self.max_len,
            padding="max_length",
            truncation=True,
            return_tensors="pt",
        )
        return {
            "input_ids": encoding["input_ids"].squeeze(0),
            "attention_mask": encoding["attention_mask"].squeeze(0),
            "label": torch.tensor(self.labels[idx], dtype=torch.long),
        }


# ─── Training ─────────────────────────────────────────────────────────────────
def train(data_path: str):
    """
    Fine-tunes BERT on labeled complaint data.

    Args:
        data_path: Path to JSON file with format:
                   [{"text": "complaint here", "intent": "water_supply"}, ...]
    """
    logger.info("Loading training data...")
    with open(data_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    texts = [d["text"] for d in data]
    raw_labels = [d["intent"] for d in data]

    # Encode labels to integers
    le = LabelEncoder()
    le.fit(INTENT_LABELS)
    labels = le.transform(raw_labels).tolist()

    # Train / validation split
    X_train, X_val, y_train, y_val = train_test_split(
        texts, labels, test_size=0.15, random_state=42, stratify=labels
    )

    tokenizer = BertTokenizer.from_pretrained(TOKENIZER_NAME)
    model = BertForSequenceClassification.from_pretrained(
        TOKENIZER_NAME, num_labels=len(INTENT_LABELS)
    )

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    model.to(device)
    logger.info(f"Training on device: {device}")

    train_loader = DataLoader(
        GrievanceDataset(X_train, y_train, tokenizer, MAX_LEN),
        batch_size=BATCH_SIZE,
        shuffle=True,
    )
    val_loader = DataLoader(
        GrievanceDataset(X_val, y_val, tokenizer, MAX_LEN),
        batch_size=BATCH_SIZE,
    )

    optimizer = AdamW(model.parameters(), lr=LEARNING_RATE)
    total_steps = len(train_loader) * EPOCHS
    scheduler = get_linear_schedule_with_warmup(
        optimizer, num_warmup_steps=total_steps // 10, num_training_steps=total_steps
    )

    # Training loop
    for epoch in range(EPOCHS):
        model.train()
        total_loss = 0.0

        for batch in train_loader:
            optimizer.zero_grad()
            input_ids = batch["input_ids"].to(device)
            attention_mask = batch["attention_mask"].to(device)
            labels_batch = batch["label"].to(device)

            outputs = model(input_ids=input_ids, attention_mask=attention_mask, labels=labels_batch)
            loss = outputs.loss
            loss.backward()

            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()
            scheduler.step()
            total_loss += loss.item()

        avg_loss = total_loss / len(train_loader)
        logger.info(f"Epoch {epoch + 1}/{EPOCHS} — Loss: {avg_loss:.4f}")

        # Validation
        _evaluate(model, val_loader, le, device, epoch)

    # Save model, tokenizer, label encoder
    os.makedirs(MODEL_SAVE_DIR, exist_ok=True)
    model.save_pretrained(MODEL_SAVE_DIR)
    tokenizer.save_pretrained(MODEL_SAVE_DIR)
    joblib.dump(le, os.path.join(MODEL_SAVE_DIR, "label_encoder.pkl"))
    logger.info(f"Model saved to {MODEL_SAVE_DIR}")


def _evaluate(model, val_loader, le, device, epoch):
    model.eval()
    all_preds, all_labels = [], []

    with torch.no_grad():
        for batch in val_loader:
            input_ids = batch["input_ids"].to(device)
            attention_mask = batch["attention_mask"].to(device)
            outputs = model(input_ids=input_ids, attention_mask=attention_mask)
            preds = torch.argmax(outputs.logits, dim=1).cpu().numpy()
            all_preds.extend(preds)
            all_labels.extend(batch["label"].numpy())

    report = classification_report(all_labels, all_preds, target_names=le.classes_, zero_division=0)
    logger.info(f"\nValidation Report (Epoch {epoch + 1}):\n{report}")


# ─── Inference ────────────────────────────────────────────────────────────────
class IntentClassifier:
    """
    Loads the saved BERT model and classifies complaint text at inference time.
    """

    def __init__(self, model_dir: str = MODEL_SAVE_DIR):
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.tokenizer = BertTokenizer.from_pretrained(model_dir)
        self.model = BertForSequenceClassification.from_pretrained(model_dir)
        self.model.to(self.device)
        self.model.eval()
        self.le = joblib.load(os.path.join(model_dir, "label_encoder.pkl"))
        logger.info(f"IntentClassifier loaded from {model_dir}")

    def predict(self, text: str) -> dict:
        """
        Predicts intent label + confidence for a single complaint.

        Args:
            text: English complaint text

        Returns:
            dict with intent, confidence, all_scores
        """
        encoding = self.tokenizer(
            text,
            max_length=MAX_LEN,
            padding="max_length",
            truncation=True,
            return_tensors="pt",
        )
        input_ids = encoding["input_ids"].to(self.device)
        attention_mask = encoding["attention_mask"].to(self.device)

        with torch.no_grad():
            outputs = self.model(input_ids=input_ids, attention_mask=attention_mask)
            logits = outputs.logits
            probs = torch.softmax(logits, dim=1).cpu().numpy()[0]

        pred_idx = int(np.argmax(probs))
        intent = self.le.inverse_transform([pred_idx])[0]
        confidence = float(probs[pred_idx])

        all_scores = {
            self.le.inverse_transform([i])[0]: float(p)
            for i, p in enumerate(probs)
        }

        logger.info(f"Intent: {intent} ({confidence:.2%})")
        return {
            "intent": intent,
            "confidence": round(confidence, 4),
            "all_scores": all_scores,
        }


# ─── Rule-based fallback (used before model is trained) ───────────────────────
KEYWORD_MAP = {
    "water_supply":           ["water", "tap", "pipeline", "supply", "drinking"],
    "electricity":            ["electricity", "power", "light", "current", "wiring", "transformer"],
    "road_pothole":           ["road", "pothole", "street", "highway", "footpath"],
    "garbage_collection":     ["garbage", "waste", "trash", "dustbin", "sanitation"],
    "sewage_drainage":        ["sewage", "drain", "drainage", "overflow", "blocked"],
    "property_tax":           ["property tax", "tax", "assessment", "payment"],
    "birth_death_certificate":["birth certificate", "death certificate", "certificate"],
    "ration_card":            ["ration", "ration card", "food card", "pds"],
    "police_complaint":       ["police", "theft", "harassment", "crime", "fir"],
    "hospital_health":        ["hospital", "health", "medicine", "doctor", "ambulance"],
    "education_school":       ["school", "education", "teacher", "student", "admission"],
}


def rule_based_predict(text: str) -> dict:
    """
    Simple keyword-based classifier.
    Use this as a fallback before your BERT model is trained.
    """
    text_lower = text.lower()
    scores = {}

    for intent, keywords in KEYWORD_MAP.items():
        score = sum(1 for kw in keywords if kw in text_lower)
        scores[intent] = score

    best_intent = max(scores, key=scores.get)
    if scores[best_intent] == 0:
        best_intent = "other"

    return {
        "intent": best_intent,
        "confidence": 1.0 if scores[best_intent] > 0 else 0.0,
        "all_scores": scores,
        "method": "rule_based",
    }


# ─── Quick test ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    samples = [
        "The road in front of my house has huge potholes and is dangerous.",
        "Water supply has been cut off for 3 days in our area.",
        "Garbage has not been collected from our street for 2 weeks.",
        "There is a power outage in our locality since last night.",
    ]

    print("=== Rule-based predictions (use before BERT is trained) ===\n")
    for s in samples:
        result = rule_based_predict(s)
        print(f"Text   : {s}")
        print(f"Intent : {result['intent']} (method: {result['method']})\n")
