# NLP Grievance System — Project Status Report

## 1. What You Have (✅ Complete Files)

### `nlp/` — NLP Core Module
| File | Status | Purpose |
|---|---|---|
| `language_detector.py` | ✅ Complete | Detects language, translates to English |
| `intent_classifier.py` | ✅ Complete | Rule-based + BERT classifier for 12 grievance types |
| `ner_extractor.py` | ✅ Complete | Extracts name, location, date, phone via spaCy |
| `dept_router.py` | ✅ Complete | Maps intent → government department + urgency |
| `form_filler.py` | ✅ Complete | Assembles pre-filled grievance form |
| `pipeline.py` | ✅ Complete | Orchestrates all 5 NLP steps end-to-end |
| `requirements.txt` | ✅ Exists | NLP dependencies listed |

### `backend/` — FastAPI Server
| File | Status | Purpose |
|---|---|---|
| `main.py` | ✅ Complete | FastAPI app, CORS, lifespan, routers |
| `core/config.py` | ✅ Complete | Settings (Mongo URI, JWT, CORS) |
| `core/database.py` | ✅ Complete | Async MongoDB connection via Motor |
| `core/security.py` | ✅ Complete | JWT token verification |
| `routes/auth.py` | ✅ Complete | Register + Login endpoints |
| `routes/complaint.py` | ✅ Complete | Submit, list, get, update, delete complaints |
| `routes/status.py` | ✅ Complete | Public ticket status lookup |
| `requirements.txt` | ✅ Exists | Backend dependencies listed |

### `DataSet/` — Data Files
| File | Notes |
|---|---|
| `consumer_complaints.csv` | Raw complaints (~175 MB) |
| `complaints_processed.csv` | Processed version (~99 MB) |
| `CategoryCode_Mapping.xlsx` | Department code mapping |
| `database.sqlite` | SQLite DB (not used — backend uses MongoDB) |
| `no_pii_grievance.json` | ~332 MB — potential training data |
| `no_pii_action_history.json` | ~730 MB — action history |

---

## 2. What is MISSING (❌ Critical Gaps)

### ❌ Gap 1 — `backend/models/schemas.py` (MOST CRITICAL)

**The entire backend will FAIL to start without this.**

`routes/complaint.py` imports these Pydantic models that don't exist anywhere:
```python
from models.schemas import (
    ComplaintSubmitRequest,
    ComplaintSubmitResponse,
    ComplaintStatusResponse,
    ComplaintListResponse,
    StatusUpdateRequest,
)
```
The `models/` folder only has an empty `__init__.py`.  
**You must create `backend/models/schemas.py`.**

---

### ❌ Gap 2 — `backend/.env` file

`core/config.py` reads from a `.env` file. Without it, the backend uses default values (`mongodb://localhost:27017`, a weak secret key). You need:
```
MONGO_URI=mongodb://localhost:27017
SECRET_KEY=your-very-secret-key-here
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
ALLOWED_ORIGINS=["http://localhost:3000"]
USE_BERT=false
BERT_MODEL_DIR=models/intent_classifier
```

---

### ❌ Gap 3 — spaCy model not downloaded

`ner_extractor.py` tries to load `en_core_web_md`:
```python
nlp = spacy.load("en_core_web_md")
```
You must run this command after installing dependencies:
```bash
python -m spacy download en_core_web_md
```

---

### ❌ Gap 4 — No Frontend

The project has **no frontend directory** at all. The `grievance_system/frontend/` path you have open in your editor **does not exist on disk**.  
You need either a simple HTML/JS frontend or a React/Vite app.

---

### ❌ Gap 5 — BERT model not trained / not present

`backend/models/intent_classifier/` directory is **empty** (only `__init__.py`).  
The backend defaults to `USE_BERT=false` so rule-based classification **works for now**.  
But if you set `USE_BERT=true`, it will crash. Training requires running `intent_classifier.py`'s `train()` function on labeled data.

---

### ❌ Gap 6 — Duplicate NLP files in `backend/`

`backend/` has its own copies of `dept_router.py`, `form_filler.py`, `pipeline.py`, etc. that are **identical to** `nlp/`. These are redundant and will cause confusion. They should be removed from `backend/`.

---

## 3. Step-by-Step: How to Make It Work

### Step 1 — Install Python dependencies

```bash
cd "c:\Users\Lenovo\OneDrive\Desktop\NLP project\backend"
pip install -r requirements.txt
```

### Step 2 — Download spaCy model

```bash
python -m spacy download en_core_web_md
```

### Step 3 — Create the missing schemas file

Create `backend/models/schemas.py` with these Pydantic models:
- `ComplaintSubmitRequest` — fields: `text`, `name_override`, `phone_override`, `location_override`
- `ComplaintSubmitResponse` — fields: `success`, `ticket_id`, `message`, `form`, `processing_time_ms`
- `ComplaintStatusResponse` — fields: `ticket_id`, `status`, `dept_name`, `submitted_at`, `updated_at`, `remarks`, `urgency_level`
- `ComplaintListResponse` — fields: `total`, `page`, `page_size`, `complaints`
- `StatusUpdateRequest` — fields: `ticket_id`, `new_status`, `remarks`

### Step 4 — Create `.env` file

Create `backend/.env` with the config listed above.

### Step 5 — Install & start MongoDB

Install MongoDB Community Edition locally, or use MongoDB Atlas (cloud).  
Set `MONGO_URI` in your `.env` accordingly.

### Step 6 — Start the backend

```bash
cd "c:\Users\Lenovo\OneDrive\Desktop\NLP project\backend"
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```
Then open: http://localhost:8000/docs

### Step 7 — Build the Frontend (missing)

A frontend needs to be created that calls:
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/complaint/submit`
- `GET  /api/status/{ticket_id}`

---

## 4. Summary Table

| Item | Status |
|---|---|
| NLP pipeline (all 5 stages) | ✅ Done |
| FastAPI backend routes | ✅ Done |
| Auth (JWT login/register) | ✅ Done |
| `backend/models/schemas.py` | ❌ **MISSING — blocks startup** |
| `backend/.env` | ❌ Missing |
| spaCy model downloaded | ❌ Not yet |
| MongoDB running | ❌ Must be set up |
| Frontend | ❌ Entirely missing |
| BERT model trained | ❌ Optional (rule-based works) |
