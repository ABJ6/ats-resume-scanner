# ATS Resume Scanner

An AI-powered web application that analyzes resumes for ATS (Applicant Tracking System) compatibility and provides detailed feedback to improve your chances of getting past automated screening systems.

## Features

- **ATS Readability Analysis** - Checks formatting, sections, contact info, and special characters
- **Skills & Keywords Matching** - Identifies technical skills and compares against job descriptions
- **Quantification Analysis** - Evaluates use of metrics and numbers in achievements
- **Language Strength Assessment** - Analyzes action verbs and writing quality
- **AI-Powered Detailed Insights** - Uses Hugging Face transformers for:
  - Semantic similarity scoring between resume and job description
  - Profile classification (technical expert, leadership, entry-level, etc.)
  - AI-generated strengths and improvement recommendations

## Technology Stack

- **Backend**: Flask (Python)
- **Frontend**: Vanilla JavaScript, HTML5, CSS3
- **AI/ML**: 
  - Hugging Face Transformers
  - Sentence Transformers (all-MiniLM-L6-v2)
  - DistilBERT for zero-shot classification
- **PDF Processing**: PyPDF2

## Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd "ATS Resume Scanner"
```

2. Create a virtual environment (recommended):
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. (Optional) Copy the environment file:
```bash
cp .env.example .env
```

## Usage

1. Start the Flask server:
```bash
python app.py
```

2. Open your browser and navigate to:
```
http://localhost:5001
```

3. Upload a PDF resume and optionally paste a job description for better analysis

4. View your comprehensive analysis with:
   - Overall ATS compatibility score
   - Detailed breakdowns by category
   - AI-powered insights and recommendations
   - Actionable improvement suggestions

## AI Models

The application uses two Hugging Face models:

1. **sentence-transformers/all-MiniLM-L6-v2** (~90MB)
   - Generates semantic embeddings
   - Calculates similarity between resume and job description

2. **typeform/distilbert-base-uncased-mnli** (~260MB)
   - Zero-shot text classification
   - Categorizes resume profiles and experience levels

Models are automatically downloaded on first run and cached locally.

## Project Structure

```
.
├── app.py              # Flask backend with AI models
├── index.html          # Main UI
├── styles.css          # Styling
├── script.js           # Frontend logic
├── requirements.txt    # Python dependencies
├── .env.example        # Environment template
└── uploads/           # Temporary PDF storage (gitignored)
```

## Requirements

- Python 3.8+
- ~400MB disk space for AI models
- Modern web browser

## License

MIT License

## Acknowledgments

- Built with Hugging Face Transformers
- Uses open-source NLP models for resume analysis
