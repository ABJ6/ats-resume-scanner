from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import PyPDF2
import re
import os
from datetime import datetime
import json
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app)

# Initialize Hugging Face models for resume analysis (will load in background)
similarity_model = None
classifier_pipeline = None
models_loading = False

def load_ai_models():
    """Load AI models in background after server starts"""
    import sys
    global similarity_model, classifier_pipeline, models_loading

    if models_loading:
        return

    models_loading = True
    print("\n📦 Loading AI models in background...", flush=True)
    print("   Server is ready - you can start analyzing resumes now!", flush=True)
    print("   AI enhancements will be available once models finish loading...\n", flush=True)

    try:
        from sentence_transformers import SentenceTransformer
        from transformers import pipeline
        import torch

        # Model 1: Sentence transformer (lightweight, fast)
        print("   ⏳ Loading sentence embedding model...", flush=True)
        sys.stdout.flush()
        similarity_model = SentenceTransformer('sentence-transformers/all-MiniLM-L6-v2')
        print("   ✅ Sentence model loaded!", flush=True)
        sys.stdout.flush()

        # Model 2: Use a smaller, faster model (distilled version)
        print("   ⏳ Loading text classifier...", flush=True)
        sys.stdout.flush()
        device = 0 if torch.cuda.is_available() else -1
        classifier_pipeline = pipeline(
            "zero-shot-classification",
            model="typeform/distilbert-base-uncased-mnli",  # Much smaller/faster than BART
            device=device
        )

        print(f"\n✅ All AI models loaded successfully!", flush=True)
        print(f"   📊 Similarity Model: sentence-transformers/all-MiniLM-L6-v2", flush=True)
        print(f"   📊 Classifier Model: typeform/distilbert-base-uncased-mnli", flush=True)
        print(f"   🖥️  Device: {'GPU' if device == 0 else 'CPU'}\n", flush=True)
        sys.stdout.flush()
    except Exception as e:
        print(f"\n⚠️  AI model loading failed: {e}", flush=True)
        print("⚠️  Continuing with rule-based analysis only\n", flush=True)
        sys.stdout.flush()
        similarity_model = None
        classifier_pipeline = None

UPLOAD_FOLDER = 'uploads'
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size

# Common ATS-friendly sections
REQUIRED_SECTIONS = [
    'education', 'experience', 'skills', 'work experience',
    'professional experience', 'projects'
]

# Common technical skills
TECHNICAL_SKILLS = [
    'python', 'java', 'javascript', 'react', 'node.js', 'sql', 'mongodb',
    'aws', 'docker', 'kubernetes', 'git', 'machine learning', 'data analysis',
    'c++', 'html', 'css', 'angular', 'vue', 'tensorflow', 'pytorch',
    'rest api', 'microservices', 'agile', 'scrum', 'ci/cd'
]

def extract_text_from_pdf(pdf_file):
    """Extract text from PDF file"""
    try:
        pdf_reader = PyPDF2.PdfReader(pdf_file)
        text = ""
        for page in pdf_reader.pages:
            text += page.extract_text()
        return text
    except Exception as e:
        return None

def check_ats_readability(text):
    """Check ATS readability and formatting"""
    issues = []
    score = 100
    suggestions = []

    # Check for section headers
    text_lower = text.lower()
    found_sections = []
    missing_sections = []

    for section in REQUIRED_SECTIONS:
        if section in text_lower:
            found_sections.append(section.title())
        else:
            missing_sections.append(section.title())

    if len(found_sections) < 3:
        issues.append("Missing key resume sections")
        suggestions.append(f"Add missing sections: {', '.join(missing_sections[:3])}")
        score -= 20

    # Check for contact information
    email_pattern = r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'
    phone_pattern = r'\b\d{3}[-.]?\d{3}[-.]?\d{4}\b'

    has_email = bool(re.search(email_pattern, text))
    has_phone = bool(re.search(phone_pattern, text))

    if not has_email:
        issues.append("No email address found")
        suggestions.append("Add your email address at the top of your resume")
        score -= 15

    if not has_phone:
        issues.append("No phone number found")
        suggestions.append("Add your phone number for contact purposes")
        score -= 10

    # Check for special characters that might confuse ATS
    special_chars = ['|', '•', '→', '★', '◆']
    found_special = [char for char in special_chars if char in text]

    if found_special:
        issues.append("Contains ATS-unfriendly special characters")
        suggestions.append(f"Replace special characters ({', '.join(found_special)}) with standard bullets (-) or asterisks (*)")
        score -= 15

    # Check for consistent date formatting
    date_patterns = [
        r'\b\d{4}\s*-\s*\d{4}\b',  # 2020-2022
        r'\b\d{1,2}/\d{4}\s*-\s*\d{1,2}/\d{4}\b',  # 01/2020-01/2022
        r'\b[A-Z][a-z]+\s+\d{4}\b'  # January 2020
    ]

    date_format_count = sum(1 for pattern in date_patterns if re.search(pattern, text))
    if date_format_count > 1:
        issues.append("Inconsistent date formatting")
        suggestions.append("Use consistent date format throughout (e.g., 'Month YYYY - Month YYYY')")
        score -= 10

    return {
        'score': max(0, score),
        'issues': issues,
        'suggestions': suggestions,
        'found_sections': found_sections
    }

def analyze_skills(text, job_description=""):
    """Analyze skills and keyword matching"""
    text_lower = text.lower()
    found_skills = []
    missing_skills = []
    score = 0

    # Find technical skills in resume
    for skill in TECHNICAL_SKILLS:
        if skill.lower() in text_lower:
            found_skills.append(skill)

    # Calculate score based on skills found
    if len(found_skills) > 10:
        score = 100
    elif len(found_skills) > 7:
        score = 85
    elif len(found_skills) > 5:
        score = 70
    elif len(found_skills) > 3:
        score = 55
    else:
        score = 40

    suggestions = []

    if len(found_skills) < 5:
        suggestions.append("Add more technical skills relevant to your field")

    if job_description:
        job_desc_lower = job_description.lower()
        job_skills = [skill for skill in TECHNICAL_SKILLS if skill.lower() in job_desc_lower]
        missing_skills = [skill for skill in job_skills if skill not in found_skills]

        if missing_skills:
            suggestions.append(f"Consider adding these job-relevant skills: {', '.join(missing_skills[:5])}")

    if 'skills' not in text_lower:
        suggestions.append("Create a dedicated 'Skills' section for better ATS parsing")

    return {
        'score': score,
        'found_skills': found_skills,
        'missing_skills': missing_skills[:5],
        'suggestions': suggestions
    }

def check_quantification(text):
    """Check for quantification of achievements"""
    # Look for numbers and percentages
    number_pattern = r'\b\d+[%]?\b'
    numbers_found = re.findall(number_pattern, text)

    # Count bullet points (approximate)
    bullet_count = text.count('\n') // 2  # Rough estimate

    quantification_ratio = len(numbers_found) / max(bullet_count, 1)

    score = min(100, int(quantification_ratio * 200))

    issues = []
    suggestions = []

    if score < 50:
        issues.append("Low quantification of achievements")
        suggestions.append("Add numbers, percentages, or metrics to your accomplishments (e.g., 'Increased efficiency by 30%')")
        suggestions.append("Quantify team sizes, budget amounts, or project scope where possible")
    elif score < 70:
        suggestions.append("Good start! Add more metrics to strengthen impact statements")

    if len(numbers_found) < 5:
        suggestions.append("Aim for at least 1-2 quantified metrics per major role or project")

    return {
        'score': score,
        'numbers_found': len(numbers_found),
        'issues': issues,
        'suggestions': suggestions
    }

def analyze_language_strength(text):
    """Analyze language clarity and strength"""
    score = 70  # Base score
    issues = []
    suggestions = []

    # Check for action verbs
    strong_verbs = [
        'led', 'developed', 'created', 'implemented', 'designed', 'managed',
        'achieved', 'improved', 'increased', 'reduced', 'launched', 'built',
        'orchestrated', 'spearheaded', 'streamlined', 'optimized'
    ]

    text_lower = text.lower()
    found_verbs = [verb for verb in strong_verbs if verb in text_lower]

    if len(found_verbs) > 8:
        score = 95
    elif len(found_verbs) > 5:
        score = 85
    elif len(found_verbs) > 3:
        score = 75
    else:
        score = 60
        issues.append("Limited use of strong action verbs")
        suggestions.append("Start bullet points with action verbs like: Led, Developed, Implemented, Achieved")

    # Check for weak phrases
    weak_phrases = ['responsible for', 'helped with', 'worked on', 'assisted in']
    found_weak = [phrase for phrase in weak_phrases if phrase in text_lower]

    if found_weak:
        issues.append("Uses weak passive phrases")
        suggestions.append(f"Replace '{found_weak[0]}' with stronger action verbs")
        score -= 10

    # Check for first-person pronouns
    if 'i ' in text_lower or ' my ' in text_lower or ' me ' in text_lower:
        issues.append("Contains first-person pronouns")
        suggestions.append("Remove 'I', 'my', 'me' from bullet points - use implied first person")
        score -= 10

    return {
        'score': max(0, score),
        'strong_verbs_found': len(found_verbs),
        'issues': issues,
        'suggestions': suggestions
    }

def get_ai_enhancements(resume_text, job_description=""):
    """Get AI-powered enhancements using Hugging Face models"""
    if not similarity_model or not classifier_pipeline:
        return None

    try:
        import numpy as np
        from sklearn.metrics.pairwise import cosine_similarity

        insights = {}

        # 1. Semantic similarity between resume and job description
        if job_description:
            resume_embedding = similarity_model.encode([resume_text[:1000]])
            job_embedding = similarity_model.encode([job_description[:1000]])
            similarity_score = cosine_similarity(resume_embedding, job_embedding)[0][0]
            insights['job_match_score'] = round(float(similarity_score) * 100, 1)
        else:
            insights['job_match_score'] = None

        # 2. Zero-shot classification for resume quality
        candidate_labels = [
            "highly qualified professional with strong experience",
            "entry level candidate with potential",
            "experienced professional with leadership skills",
            "technical expert with specialized skills",
            "needs improvement in professional presentation"
        ]

        classification = classifier_pipeline(
            resume_text[:512],  # Limit text for faster inference
            candidate_labels,
            multi_label=False
        )

        insights['profile_type'] = classification['labels'][0]
        insights['confidence'] = round(classification['scores'][0] * 100, 1)

        # 3. Analyze key strengths based on classification
        if "highly qualified" in classification['labels'][0]:
            insights['key_strengths'] = [
                "Strong professional experience demonstrated",
                "Well-structured resume content",
                "Good alignment with job requirements"
            ]
        elif "leadership" in classification['labels'][0]:
            insights['key_strengths'] = [
                "Leadership experience evident",
                "Management skills highlighted",
                "Strategic thinking demonstrated"
            ]
        elif "technical expert" in classification['labels'][0]:
            insights['key_strengths'] = [
                "Strong technical expertise",
                "Specialized skills clearly presented",
                "Technical accomplishments highlighted"
            ]
        else:
            insights['key_strengths'] = [
                "Foundational skills present",
                "Growth potential evident",
                "Clear career objectives"
            ]

        # 4. Generate improvement suggestions
        insights['critical_improvements'] = []
        if insights.get('job_match_score', 0) < 60:
            insights['critical_improvements'].append("Align resume more closely with job description keywords")
        if "needs improvement" in classification['labels'][0]:
            insights['critical_improvements'].append("Strengthen professional presentation and formatting")
            insights['critical_improvements'].append("Add more quantifiable achievements")

        # Add general improvements
        if not insights['critical_improvements']:
            insights['critical_improvements'] = [
                "Continue to quantify achievements with metrics",
                "Tailor skills section to match job requirements",
                "Ensure consistent formatting throughout"
            ]

        insights['overall_impression'] = f"Resume shows {classification['labels'][0]}. " + (
            f"Match with job description: {insights['job_match_score']}%." if insights['job_match_score'] else ""
        )

        return insights

    except Exception as e:
        print(f"AI enhancement error: {e}")
        return None

@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

@app.route('/styles.css')
def styles():
    return send_from_directory('.', 'styles.css')

@app.route('/script.js')
def script():
    return send_from_directory('.', 'script.js')

@app.route('/test')
def test():
    return send_from_directory('.', 'test.html')

@app.route('/api/analyze', methods=['POST'])
def analyze_resume():
    """Main endpoint for resume analysis"""
    try:
        if 'resume' not in request.files:
            return jsonify({'error': 'No file uploaded'}), 400

        file = request.files['resume']
        job_description = request.form.get('jobDescription', '')

        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400

        if not file.filename.endswith('.pdf'):
            return jsonify({'error': 'Only PDF files are supported'}), 400

        # Extract text from PDF
        text = extract_text_from_pdf(file)

        if not text:
            return jsonify({'error': 'Could not extract text from PDF'}), 400

        # Perform all analyses
        ats_result = check_ats_readability(text)
        skills_result = analyze_skills(text, job_description)
        quantification_result = check_quantification(text)
        language_result = analyze_language_strength(text)

        # Calculate overall score
        overall_score = (
            ats_result['score'] * 0.3 +
            skills_result['score'] * 0.25 +
            quantification_result['score'] * 0.25 +
            language_result['score'] * 0.2
        )

        # Get AI enhancements if available
        ai_insights = get_ai_enhancements(text, job_description)

        # Compile results
        results = {
            'overall_score': round(overall_score, 1),
            'ats_readability': ats_result,
            'skills_analysis': skills_result,
            'quantification': quantification_result,
            'language_strength': language_result,
            'ai_insights': ai_insights,
            'timestamp': datetime.now().isoformat()
        }

        return jsonify(results)

    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/health')
def health():
    return jsonify({'status': 'healthy'})

if __name__ == '__main__':
    import threading

    print("🚀 Starting ATS Resume Scanner...")
    print("📍 Open http://localhost:5001 in your browser")

    # Start AI model loading in background thread
    thread = threading.Thread(target=load_ai_models, daemon=True)
    thread.start()

    app.run(debug=True, port=5001, use_reloader=False)
