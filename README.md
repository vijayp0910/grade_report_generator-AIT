#link
https://aitsemresultgeneretorvp.netlify.app

# 🎓 Semester Grade Report Generator

A full-stack web application that generates official-style semester grade reports matching the DBATU/AITRC marksheet format.

---

## 📁 Project Structure

```
grade-report/
├── backend/
│   ├── app.py              ← Flask REST API
│   ├── requirements.txt    ← Python dependencies
│   └── reports.db          ← SQLite database (auto-created on first run)
├── frontend/
│   ├── index.html          ← Main UI
│   ├── style.css           ← App + marksheet styles
│   └── script.js           ← Logic, preview, PDF, API calls
└── README.md
```

---

## 🚀 How to Run

### Step 1 — Install Python dependencies

```bash
cd backend
pip install -r requirements.txt
```

### Step 2 — Start the Flask backend

```bash
python app.py
```

The server starts at `http://localhost:5000`

### Step 3 — Open the frontend

Open `frontend/index.html` directly in your browser, or serve it:

```bash
cd frontend
python -m http.server 8080
```
Then visit `http://localhost:8080`

---

## 🔌 API Endpoints

| Method | Endpoint              | Description              |
|--------|-----------------------|--------------------------|
| POST   | /api/reports          | Save or update a report  |
| GET    | /api/reports          | List all saved reports   |
| GET    | /api/reports/<prn>    | Fetch report by PRN      |
| PUT    | /api/reports/<prn>    | Update existing report   |
| DELETE | /api/reports/<prn>    | Delete a report          |

---

## 📋 Features

- **Live Preview** — marksheet updates instantly as you type
- **Add/Remove Subjects** dynamically
- **Auto-calculation** of Credits, Grade Points, SGPA
- **PDF Download** using html2pdf.js (pixel-perfect export)
- **Print** — prints only the marksheet (hides UI)
- **Save to SQLite** via Flask backend
- **Load saved reports** from database
- **Zoom controls** for preview panel
- **Collapsible** institution header section
- **Validation** — required fields highlighted

## 🎓 Grade Point Reference (DBATU)

| Grade | Points |
|-------|--------|
| O     | 10     |
| A+    | 9      |
| A     | 8      |
| B+    | 7      |
| B     | 6      |
| C     | 5      |
| D     | 4      |
| F     | 0      |
| AU    | Audit (excluded from SGPA) |
| AB    | Absent (0 points) |

Two-letter legacy grades (BB, CD, DD, DE) are also supported.

## 🧮 SGPA Formula

```
SGPA = Total Grade Points / Total Credits
     = Σ(Credits × Grade Points) / Total Credits
```

---

## 🛠 Tech Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **PDF Export**: html2pdf.js (via CDN)
- **Backend**: Python Flask + Flask-CORS
- **Database**: SQLite3 (zero-config)
