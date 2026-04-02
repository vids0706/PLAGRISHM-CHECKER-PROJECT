# PLAGIARISM CHECKER WEB APPLICATION

## PROJECT DESCRIPTION

This project is a web-based plagiarism checker system designed to detect similarity between uploaded documents. It allows users to upload files in multiple formats such as TXT, PDF, and DOCX. The system processes the documents using Natural Language Processing (NLP) techniques and generates similarity scores along with matching content.

The main goal of this project is to automate plagiarism detection, making it faster, more efficient, and more accurate compared to manual checking.

---

## FEATURES

* Upload support for TXT, PDF, and DOCX files
* Automatic text extraction from files
* Plagiarism detection using NLP techniques
* Similarity score generation (0 to 1)
* Sentence-level matching detection
* User authentication (Login/Register)
* Student and Faculty dashboards
* Submission storage using database
* Analytics for plagiarism insights

---

## TECHNOLOGIES USED

Frontend:

* HTML
* CSS

Backend:

* Node.js
* Express.js

Libraries:

* multer (file upload handling)
* natural (TF-IDF and similarity processing)
* pdf-parse (PDF text extraction)
* mammoth (DOCX text extraction)
* cors (cross-origin requests)

Database:

* MongoDB

---

## PROJECT STRUCTURE

/project-root
│
├── /uploads               → Stores uploaded files
├── /templates             → HTML files
├── /static                → CSS and assets
├── server.js              → Main server file
├── db.js                  → Database connection
├── controllers/           → Business logic
├── routes/                → API routes
└── package.json           → Dependencies

---

## HOW IT WORKS

1. File Upload
   Users upload documents through the web interface. Files are stored using multer.

2. Text Extraction

   * TXT → Direct reading
   * PDF → Processed using pdf-parse
   * DOCX → Processed using mammoth

3. Similarity Calculation

   * TF-IDF converts text into vectors
   * Cosine Similarity compares document similarity
   * Jaro-Winkler detects sentence-level similarity

4. Matching Detection
   The system splits text into sentences and compares them to identify copied content.

---

## INSTALLATION & SETUP

1. Clone the repository
   git clone <your-repo-link>

2. Navigate to project folder
   cd plagiarism-checker

3. Install dependencies
   npm install

4. Start the server
   npm start
   OR
   node server.js

5. Open browser and go to
   http://localhost:3000

---

## USAGE

* Register or login as a user
* Upload a document
* View similarity score
* Analyze matching sentences
* Faculty can review and grade submissions

---

## ADVANTAGES

* Fast and automated plagiarism detection
* Supports multiple file formats
* Accurate results using NLP techniques
* Scalable and easy to extend

---

## FUTURE ENHANCEMENTS

* AI-based semantic plagiarism detection
* Highlight plagiarized text in UI
* Integration with online sources
* Advanced analytics dashboard

---

## CONTRIBUTORS

* Vidhan Jain (24BCE5353)
* Gagan G R (24BCE5358)

---

## LICENSE

This project is developed for academic purposes.

---

## END OF FILE
