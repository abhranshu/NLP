# 🧠 GrievanceAI — NLP Grievance Management System

An intelligent grievance portal powered by NLP — automatically detects language, classifies intent, extracts entities, routes to the correct government department, and pre-fills a structured complaint form.

---

## 📁 Project Structure

```
NLP project/
├── backend/               # FastAPI server
│   ├── main.py            # App entry point
│   ├── .env               # Environment variables (DB, JWT, CORS)
│   ├── requirements.txt   # Python dependencies
│   ├── core/
│   │   ├── config.py      # App settings (Supabase, JWT, CORS)
│   │   ├── database.py    # Async PostgreSQL connection (asyncpg)
│   │   └── security.py    # JWT token verification
│   ├── models/
│   │   └── schemas.py     # Pydantic request/response models
│   └── routes/
│       ├── auth.py        # Register & Login endpoints
│       ├── complaint.py   # Submit, list, track complaints
│       └── status.py      # Public ticket status lookup
│
├── nlp/                   # NLP pipeline (standalone module)
│   ├── language_detector.py   # Language detection + translation
│   ├── intent_classifier.py   # Rule-based + optional BERT classifier
│   ├── ner_extractor.py       # Named entity extraction (spaCy)
│   ├── dept_router.py         # Maps intent → department + urgency
│   ├── form_filler.py         # Builds pre-filled grievance form
│   └── pipeline.py            # Orchestrates all 5 NLP steps
│
├── frontend/              # Static frontend (HTML/CSS/JS)
│   ├── index.html
│   ├── style.css
│   └── app.js
│
├── DataSet/               # Raw & processed data files
├── start_backend.bat      # Windows one-click launcher
└── README.md
```

---

## ⚙️ Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| Python | 3.10+ | [python.org](https://python.org) |
| pip | latest | comes with Python |
| Node.js | 18+ | only needed for frontend live server |
| Git | any | optional |

> **Database:** This project uses **Supabase (PostgreSQL)**. The `.env` is already configured with the Supabase connection URL.

---

## 🚀 Quick Start

### Option A — Windows One-Click (Recommended)

Simply double-click `start_backend.bat` in the project root.  
It will auto-install dependencies and start the server.

---

### Option B — Manual Setup (Step by Step)

#### Step 1 — Clone / navigate to the project

```bash
cd "c:\Users\Lenovo\OneDrive\Desktop\NLP project"
```

#### Step 2 — Create a Python virtual environment (recommended)

```bash
python -m venv venv
venv\Scripts\activate
```

#### Step 3 — Install backend dependencies

```bash
cd backend
pip install -r requirements.txt
```

#### Step 4 — Download the spaCy language model

```bash
python -m spacy download en_core_web_md
```

> ⚠️ This is **required**. The NER extractor will crash without it.

#### Step 5 — Verify the `.env` file

The file `backend/.env` should already exist with your Supabase credentials.  
Open it to confirm:

```env
DATABASE_URL=postgresql://postgres.ceokucdtcjlomwvahyrv:<password>@aws-0-ap-northeast-1.pooler.supabase.com:6543/postgres
SUPABASE_URL=https://ceokucdtcjlomwvahyrv.supabase.co
SUPABASE_ANON_KEY=sb_publishable_...
SECRET_KEY=your-super-secret-key-change-this-in-production-12345
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
ALLOWED_ORIGINS=["http://localhost:3000","http://localhost:5500"]
USE_BERT=false
BERT_MODEL_DIR=models/intent_classifier
```

> 🔐 Never commit `.env` to version control. It's already in `.gitignore`.

#### Step 6 — Start the backend server

```bash
# Make sure you're inside the backend/ folder
cd "c:\Users\Lenovo\OneDrive\Desktop\NLP project\backend"

python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The server will start at: **http://localhost:8000**

---

## 🌐 API Endpoints

| Method | URL | Description |
|--------|-----|-------------|
| `GET`  | `/` | Health check |
| `GET`  | `/health` | Version + status |
| `POST` | `/api/auth/register` | Register a new user |
| `POST` | `/api/auth/login` | Login, get JWT token |
| `POST` | `/api/complaint/submit` | Submit a grievance (NLP processed) |
| `GET`  | `/api/complaint/list` | List all complaints (auth required) |
| `GET`  | `/api/complaint/{id}` | Get a specific complaint |
| `PATCH`| `/api/complaint/{id}` | Update complaint status |
| `DELETE`| `/api/complaint/{id}` | Delete a complaint |
| `GET`  | `/api/status/{ticket_id}` | Public ticket status lookup |

### 📖 Interactive API Docs (Swagger UI)

```
http://localhost:8000/docs
```

### Alternative ReDoc

```
http://localhost:8000/redoc
```

---

## 🖥️ Running the Frontend

The frontend is plain HTML/CSS/JS — no build step needed.

**Option 1 — VS Code Live Server extension**
Right-click `frontend/index.html` → **Open with Live Server**  
It runs on: `http://127.0.0.1:5500`

**Option 2 — Python simple HTTP server**
```bash
cd "c:\Users\Lenovo\OneDrive\Desktop\NLP project\frontend"
python -m http.server 5500
```
Then open: `http://localhost:5500`

---

## 🧪 Testing

### Test database connection

```bash
cd "c:\Users\Lenovo\OneDrive\Desktop\NLP project\backend"
python test_db.py
```

### Test the NLP pipeline directly

```bash
cd "c:\Users\Lenovo\OneDrive\Desktop\NLP project\nlp"
python pipeline.py
```

### Test a quick API call (PowerShell)

```powershell
# Health check
Invoke-RestMethod http://localhost:8000/health

# Submit a complaint
$body = @{ text = "There is a water supply issue in my area since 3 days. My name is Rahul, from Pune." } | ConvertTo-Json
Invoke-RestMethod -Method POST -Uri http://localhost:8000/api/complaint/submit `
  -ContentType "application/json" -Body $body
```

### With curl (Git Bash / WSL)

```bash
# Health check
curl http://localhost:8000/health

# Submit a complaint
curl -X POST http://localhost:8000/api/complaint/submit \
  -H "Content-Type: application/json" \
  -d '{"text": "No electricity for 2 days in Sector 5, Noida. Contact: 9876543210"}'
```

---

## 🤖 NLP Pipeline Overview

When a grievance text is submitted, it goes through 5 stages:

```
Input Text
    │
    ▼
[1] Language Detection  →  Translated to English if needed
    │
    ▼
[2] Intent Classification  →  e.g., "water_supply", "electricity", "road"
    │
    ▼
[3] NER Extraction  →  Name, location, phone, date extracted via spaCy
    │
    ▼
[4] Department Routing  →  Maps intent → department + urgency level
    │
    ▼
[5] Form Filling  →  Returns a structured, pre-filled complaint form
```

---

## 🔧 Configuration Options

| Variable | Default | Description |
|----------|---------|-------------|
| `USE_BERT` | `false` | Use BERT model for classification (needs trained model) |
| `BERT_MODEL_DIR` | `models/intent_classifier` | Path to saved BERT model |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` | JWT token expiry |
| `ALLOWED_ORIGINS` | `[localhost:3000, localhost:5500]` | CORS whitelist |

> Set `USE_BERT=true` only after training the intent classifier on labeled data.

---

## 🐛 Common Issues

| Problem | Fix |
|---------|-----|
| `ModuleNotFoundError: spacy` | Run `pip install -r requirements.txt` |
| `OSError: [E050] Can't find model 'en_core_web_md'` | Run `python -m spacy download en_core_web_md` |
| `Connection refused` on port 8000 | Make sure uvicorn is running |
| CORS errors in browser | Check `ALLOWED_ORIGINS` in `.env` matches your frontend URL |
| `asyncpg.InvalidCatalogNameError` | Check `DATABASE_URL` in `.env` |
| `ImportError: models.schemas` | Create `backend/models/schemas.py` (see project_status_report.md) |

---

## 📦 Key Dependencies

| Package | Purpose |
|---------|---------|
| `fastapi` | Web framework |
| `uvicorn` | ASGI server |
| `asyncpg` | Async PostgreSQL driver |
| `spacy` | NLP / NER |
| `langdetect` | Language detection |
| `deep-translator` | Translation to English |
| `python-jose` | JWT authentication |
| `torch` + `transformers` | BERT (optional) |

---

## 📝 License

This project is for academic/educational purposes.

---

> **Swagger UI:** http://localhost:8000/docs  
> **Backend Health:** http://localhost:8000/health  
> **Frontend:** http://localhost:5500
