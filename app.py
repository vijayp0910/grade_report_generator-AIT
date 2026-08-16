from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3, json, os

app = Flask(__name__)
CORS(app)
DB_PATH = os.path.join(os.path.dirname(__file__), "reports.db")

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS reports (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            prn TEXT UNIQUE NOT NULL,
            student_name TEXT NOT NULL,
            semester TEXT NOT NULL,
            examination TEXT NOT NULL,
            faculty TEXT NOT NULL,
            institute_name TEXT NOT NULL,
            programme TEXT NOT NULL,
            subjects TEXT NOT NULL,
            total_credits INTEGER,
            earned_credits INTEGER,
            grade_points INTEGER,
            sgpa REAL,
            cumulative_credits TEXT,
            cumulative_grade_points TEXT,
            cgpa TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    conn.commit()
    conn.close()

@app.route("/api/reports", methods=["POST"])
def save_report():
    data = request.json
    if not data:
        return jsonify({"error": "No data provided"}), 400
    required = ["prn", "student_name", "semester", "examination",
                "faculty", "institute_name", "programme", "subjects"]
    for field in required:
        if not data.get(field):
            return jsonify({"error": f"Field '{field}' is required"}), 400
    try:
        conn = get_db()
        conn.execute("""
            INSERT INTO reports (prn, student_name, semester, examination, faculty,
                institute_name, programme, subjects, total_credits, earned_credits,
                grade_points, sgpa, cumulative_credits, cumulative_grade_points, cgpa)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
            ON CONFLICT(prn) DO UPDATE SET
                student_name=excluded.student_name,
                semester=excluded.semester,
                examination=excluded.examination,
                faculty=excluded.faculty,
                institute_name=excluded.institute_name,
                programme=excluded.programme,
                subjects=excluded.subjects,
                total_credits=excluded.total_credits,
                earned_credits=excluded.earned_credits,
                grade_points=excluded.grade_points,
                sgpa=excluded.sgpa,
                cumulative_credits=excluded.cumulative_credits,
                cumulative_grade_points=excluded.cumulative_grade_points,
                cgpa=excluded.cgpa,
                updated_at=CURRENT_TIMESTAMP
        """, (
            data["prn"], data["student_name"], data["semester"],
            data["examination"], data["faculty"], data["institute_name"],
            data["programme"], json.dumps(data["subjects"]),
            data.get("total_credits"), data.get("earned_credits"),
            data.get("grade_points"), data.get("sgpa"),
            data.get("cumulative_credits"), data.get("cumulative_grade_points"),
            data.get("cgpa")
        ))
        conn.commit()
        conn.close()
        return jsonify({"message": "Report saved successfully"}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/reports/<prn>", methods=["GET"])
def get_report(prn):
    conn = get_db()
    row = conn.execute("SELECT * FROM reports WHERE prn=?", (prn,)).fetchone()
    conn.close()
    if not row:
        return jsonify({"error": "Report not found"}), 404
    report = dict(row)
    report["subjects"] = json.loads(report["subjects"])
    return jsonify(report), 200

@app.route("/api/reports", methods=["GET"])
def list_reports():
    conn = get_db()
    rows = conn.execute("SELECT prn, student_name, semester, updated_at FROM reports ORDER BY updated_at DESC").fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows]), 200

@app.route("/api/reports/<prn>", methods=["PUT"])
def update_report(prn):
    data = request.json
    if not data:
        return jsonify({"error": "No data provided"}), 400
    conn = get_db()
    existing = conn.execute("SELECT id FROM reports WHERE prn=?", (prn,)).fetchone()
    if not existing:
        conn.close()
        return jsonify({"error": "Report not found"}), 404
    conn.execute("""
        UPDATE reports SET student_name=?, semester=?, examination=?, faculty=?,
            institute_name=?, programme=?, subjects=?, total_credits=?, earned_credits=?,
            grade_points=?, sgpa=?, cumulative_credits=?, cumulative_grade_points=?,
            cgpa=?, updated_at=CURRENT_TIMESTAMP WHERE prn=?
    """, (
        data["student_name"], data["semester"], data["examination"], data["faculty"],
        data["institute_name"], data["programme"], json.dumps(data["subjects"]),
        data.get("total_credits"), data.get("earned_credits"),
        data.get("grade_points"), data.get("sgpa"),
        data.get("cumulative_credits"), data.get("cumulative_grade_points"),
        data.get("cgpa"), prn
    ))
    conn.commit()
    conn.close()
    return jsonify({"message": "Report updated"}), 200

@app.route("/api/reports/<prn>", methods=["DELETE"])
def delete_report(prn):
    conn = get_db()
    conn.execute("DELETE FROM reports WHERE prn=?", (prn,))
    conn.commit()
    conn.close()
    return jsonify({"message": "Deleted"}), 200

if __name__ == "__main__":
    init_db()
    app.run(debug=True, port=5000)
