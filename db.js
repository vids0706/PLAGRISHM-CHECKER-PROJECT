const mysql = require("mysql2");

const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "root123", // 🔁 replace if different
    database: "copyshield",
    multipleStatements: true
});

db.connect((err) => {
    if (err) {
        console.error("Database connection failed:", err);
    } else {
        console.log("Connected to MySQL database!");
        
        const setupQuery = `
            CREATE TABLE IF NOT EXISTS assignments (
                id INT AUTO_INCREMENT PRIMARY KEY,
                faculty_id INT NOT NULL,
                subject VARCHAR(100) NOT NULL,
                title VARCHAR(255) NOT NULL,
                deadline DATETIME NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `;
        db.query(setupQuery, (err) => {
            if(err) console.error("Error creating assignments table:", err);
            else {
                db.query("ALTER TABLE submissions ADD COLUMN assignment_id INT DEFAULT NULL", (err2) => {
                    if(err2 && err2.code !== 'ER_DUP_FIELDNAME') {
                        console.error("Warning altering submissions (safe to ignore if already exists):", err2.message);
                    }
                });
            }
        });
    }
});

module.exports = db;

