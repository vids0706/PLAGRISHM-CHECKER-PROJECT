const express = require("express");
const router = express.Router();
const db = require("../db");
const submissionController = require("../controllers/submissionController");

/* =========================
   ASSIGNMENT ENDPOINTS (New Features)
========================= */

router.post("/assignments/create", (req, res) => {
    const { facultyId, subject, title, deadline } = req.body;
    db.query("INSERT INTO assignments (faculty_id, subject, title, deadline) VALUES (?, ?, ?, ?)", 
        [facultyId, subject, title, deadline], (err) => {
            if(err) return res.status(500).json({error: err.message});
            res.json({message: "Assignment Created Successfully"});
        }
    );
});

router.get("/assignments/active", (req, res) => {
    // Get all assignments whose deadline is greater than current time
    db.query("SELECT * FROM assignments WHERE deadline > NOW() ORDER BY deadline ASC", (err, results) => {
        if(err) return res.status(500).json({error: err.message});
        res.json(results);
    });
});

/* =========================
   SUBMIT ASSIGNMENT
========================= */

router.post(
    "/submit",
    submissionController.upload,
    submissionController.submitAssignment
);

/* =========================
   GET ALL SUBMISSIONS (Faculty View)
========================= */

router.get("/all", submissionController.getAllSubmissions);

/* =========================
   GRADE SUBMISSION
========================= */

router.post("/grade", (req, res) => {
    const { submissionId, marks, feedback } = req.body;
    db.query(
        "UPDATE submissions SET marks = ?, feedback = ? WHERE id = ?",
        [marks, feedback, submissionId],
        (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: "Graded successfully" });
        }
    );
});

/* =========================
   GET STUDENT SUBMISSIONS
========================= */

router.get("/student/:userId", (req, res) => {
    const userId = req.params.userId;
    db.query(
        `SELECT submissions.subject, submissions.title, submissions.plagiarism_score, submissions.marks, submissions.feedback, submissions.id, submissions.submitted_at, assignments.title as assignment_title
         FROM submissions
         LEFT JOIN assignments ON submissions.assignment_id = assignments.id
         WHERE submissions.student_id = ?`,
        [userId],
        (err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(results);
        }
    );
});

module.exports = router;