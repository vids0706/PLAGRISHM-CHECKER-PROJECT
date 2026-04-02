const db = require("../db");
const multer = require("multer");
const fs = require("fs");
const natural = require("natural");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");

const TfIdf = natural.TfIdf;

/* ===========================
   MULTER CONFIGURATION
=========================== */
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, "uploads/"),
    filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname)
});

exports.upload = multer({
    storage: storage,
    fileFilter: (req, file, cb) => {
        const allowed = ["text/plain", "application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
        if (allowed.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error("Only .txt, .pdf, and .docx allowed"));
        }
    }
}).single("assignmentFile");


/* ===========================
   TEXT PROCESSING
=========================== */
function calculateSimilarity(text1, text2) {
    const tfidf = new TfIdf();
    tfidf.addDocument(text1);
    tfidf.addDocument(text2);
    
    const terms = new Set();
    tfidf.listTerms(0).forEach(item => terms.add(item.term));
    tfidf.listTerms(1).forEach(item => terms.add(item.term));
    
    let dotProduct = 0, normA = 0, normB = 0;
    terms.forEach(term => {
        const tfidfA = tfidf.tfidf(term, 0);
        const tfidfB = tfidf.tfidf(term, 1);
        dotProduct += tfidfA * tfidfB;
        normA += tfidfA * tfidfA;
        normB += tfidfB * tfidfB;
    });
    
    normA = Math.sqrt(normA);
    normB = Math.sqrt(normB);
    if (normA === 0 || normB === 0) return 0;
    return dotProduct / (normA * normB);
}

function getMatchingSentences(text1, text2) {
    const splitRegex = /(?<=[.?!;])\s+(?=[A-Z0-9])/;
    const s1 = text1.split(splitRegex).map(s => s.trim()).filter(s => s.length > 20);
    const s2 = text2.split(splitRegex).map(s => s.trim()).filter(s => s.length > 20);

    let matches = [];
    s2.forEach(sentence2 => {
        let isMatch = false;
        for (let sentence1 of s1) {
            // Jaro-Winkler distance for flexible matching
            const distance = natural.JaroWinklerDistance(sentence1, sentence2);
            if (distance > 0.88 || sentence1.includes(sentence2) || sentence2.includes(sentence1)) {
                isMatch = true;
                break;
            }
        }
        if (isMatch) matches.push(sentence2);
    });
    return [...new Set(matches)]; // unique sentences
}
/* ===========================
   SUBMIT ASSIGNMENT
=========================== */
exports.submitAssignment = async (req, res) => {
    const { userId, assignmentId, title, subject } = req.body;
    if (!req.file) return res.status(400).json({ error: "File not uploaded" });

    const filePath = req.file.filename;
    const fullPath = "uploads/" + filePath;
    const mime = req.file.mimetype;

    try {
        let newText = "";

        if (mime === "application/pdf") {
            const dataBuffer = fs.readFileSync(fullPath);
            const data = await pdfParse(dataBuffer);
            newText = data.text;
        } else if (mime === "application/msword" || mime.includes("wordprocessingml")) {
            const result = await mammoth.extractRawText({path: fullPath});
            newText = result.value;
        } else {
            newText = fs.readFileSync(fullPath, "utf8");
        }
        
        if (assignmentId && assignmentId !== "none") {
            const [assignmentResult] = await db.promise().query("SELECT deadline FROM assignments WHERE id = ?", [assignmentId]);
            if (assignmentResult.length > 0) {
                const deadline = new Date(assignmentResult[0].deadline);
                if (new Date() > deadline) {
                    return res.status(400).json({ error: "Deadline has passed for this assignment." });
                }
            }
        }

        let queryParams = [userId];
        let searchCondition = "student_id != ?";
        
        if (assignmentId && assignmentId !== "none") {
            searchCondition += " AND assignment_id = ?";
            queryParams.push(assignmentId);
        } else {
            searchCondition += " AND subject = ?";
            queryParams.push(subject || "General");
        }

        db.query(`SELECT text_content FROM submissions WHERE ${searchCondition}`, queryParams, (err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            
            let highestSimilarity = 0;
            let allMatches = [];

            results.forEach(prev => {
                const sim = calculateSimilarity(prev.text_content, newText);
                const sentences = getMatchingSentences(prev.text_content, newText);
                allMatches = [...allMatches, ...sentences];
                if (sim > highestSimilarity) highestSimilarity = sim;
            });

            const percentage = (highestSimilarity * 100).toFixed(2);
            const matchedSet = [...new Set(allMatches)];
            
            const safeTitle = Array.isArray(title) ? title[0] : title;
            const safeSubject = Array.isArray(subject) ? subject[0] : subject;

            db.query(
                `INSERT INTO submissions (student_id, assignment_id, subject, title, file_path, text_content, plagiarism_score)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [userId, assignmentId === "none" ? null : assignmentId, safeSubject || "General", safeTitle || "Untitled", filePath, newText, percentage],
                (insertErr) => {
                    if (insertErr) return res.status(500).json({ error: insertErr.message });
                    
                    res.json({
                        message: "Assignment submitted successfully",
                        plagiarism: percentage,
                        comparedWith: results.length,
                        matches: matchedSet,
                        originalText: newText
                    });
                }
            );
        });
    } catch (err) {
        res.status(500).json({ error: "Failed to process file: " + err.message });
    }
};

/* ===========================
   GET ALL SUBMISSIONS
=========================== */
exports.getAllSubmissions = (req, res) => {
    const { subject, assignmentId } = req.query;
    
    let query = `
        SELECT 
            submissions.id, submissions.subject, submissions.title, 
            submissions.plagiarism_score, submissions.marks, submissions.feedback, 
            submissions.file_path, submissions.submitted_at, users.name, assignments.title as assignment_title
        FROM submissions
        JOIN users ON submissions.student_id = users.id
        LEFT JOIN assignments ON submissions.assignment_id = assignments.id
    `;
    let params = [];
    
    if (assignmentId) {
        query += " WHERE submissions.assignment_id = ?";
        params.push(assignmentId);
    } else if (subject) {
        query += " WHERE submissions.subject = ? OR assignments.subject = ?";
        params.push(subject, subject);
    }
    
    db.query(query, params, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
};