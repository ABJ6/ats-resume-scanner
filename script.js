// Debug logging
console.log('Script loaded successfully!');

// DOM Elements
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const analyzeBtn = document.getElementById('analyzeBtn');
const btnText = document.getElementById('btnText');
const uploadSection = document.getElementById('uploadSection');
const resultsSection = document.getElementById('resultsSection');
const newScanBtn = document.getElementById('newScanBtn');
const jobDescription = document.getElementById('jobDescription');

// State
let selectedFile = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing...');
    setupDragAndDrop();
    setupEventListeners();
    console.log('Initialization complete!');
});

// Setup Drag and Drop
function setupDragAndDrop() {
    // Click to upload
    dropZone.addEventListener('click', () => {
        fileInput.click();
    });

    // File input change
    fileInput.addEventListener('change', (e) => {
        handleFileSelect(e.target.files[0]);
    });

    // Drag events
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    // Highlight drop zone
    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => {
            dropZone.classList.add('drag-over');
        });
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => {
            dropZone.classList.remove('drag-over');
        });
    });

    // Handle dropped files
    dropZone.addEventListener('drop', (e) => {
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleFileSelect(files[0]);
        }
    });
}

// Setup Event Listeners
function setupEventListeners() {
    analyzeBtn.addEventListener('click', analyzeResume);
    newScanBtn.addEventListener('click', resetScan);
}

// Handle File Selection
function handleFileSelect(file) {
    if (!file) return;

    // Validate file type
    if (file.type !== 'application/pdf') {
        alert('Please upload a PDF file');
        return;
    }

    // Validate file size (16MB max)
    if (file.size > 16 * 1024 * 1024) {
        alert('File size must be less than 16MB');
        return;
    }

    selectedFile = file;
    dropZone.classList.add('file-selected');

    // Update UI
    const fileSize = (file.size / 1024).toFixed(2);
    dropZone.innerHTML = `
        <svg class="upload-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
        </svg>
        <h2 class="drop-zone-title">${file.name}</h2>
        <p class="drop-zone-text">${fileSize} KB</p>
        <p class="drop-zone-hint">Click to select a different file</p>
    `;

    analyzeBtn.disabled = false;
}

// Analyze Resume
async function analyzeResume() {
    if (!selectedFile) return;

    // Update button state
    analyzeBtn.classList.add('loading');
    analyzeBtn.disabled = true;
    btnText.innerHTML = '<svg class="btn-icon spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg> Analyzing...';

    try {
        // Prepare form data
        const formData = new FormData();
        formData.append('resume', selectedFile);
        formData.append('jobDescription', jobDescription.value);

        // Make API request
        const response = await fetch('http://localhost:5001/api/analyze', {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            throw new Error('Analysis failed');
        }

        const results = await response.json();

        // Display results
        displayResults(results);

    } catch (error) {
        console.error('Error:', error);
        alert('Failed to analyze resume. Please make sure the server is running and try again.');

        // Reset button
        analyzeBtn.classList.remove('loading');
        analyzeBtn.disabled = false;
        btnText.innerHTML = '<svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/></svg> Analyze Resume';
    }
}

// Display Results
function displayResults(results) {
    // Hide upload section, show results
    uploadSection.style.display = 'none';
    resultsSection.style.display = 'block';

    // Scroll to results
    resultsSection.scrollIntoView({ behavior: 'smooth' });

    // Display overall score
    displayOverallScore(results.overall_score);

    // Display detailed analyses
    displayATSAnalysis(results.ats_readability);
    displaySkillsAnalysis(results.skills_analysis);
    displayQuantificationAnalysis(results.quantification);
    displayLanguageAnalysis(results.language_strength);

    // Display AI insights
    displayAIInsights(results.ai_insights);

    // Display takeaways
    displayTakeaways(results);
}

// Display Overall Score
function displayOverallScore(score) {
    const scoreValue = document.getElementById('overallScore');
    const scoreRing = document.getElementById('scoreRing');
    const scoreTitle = document.getElementById('scoreTitle');
    const scoreMessage = document.getElementById('scoreMessage');

    // Animate score
    animateValue(scoreValue, 0, score, 1500);

    // Animate ring
    const circumference = 2 * Math.PI * 85;
    const offset = circumference - (score / 100) * circumference;
    scoreRing.style.strokeDashoffset = offset;

    // Set gradient based on score
    const gradient = score >= 80 ?
        'linear-gradient(135deg, #10b981, #059669)' :
        score >= 60 ?
        'linear-gradient(135deg, #f59e0b, #d97706)' :
        'linear-gradient(135deg, #ef4444, #dc2626)';

    // Update interpretation
    if (score >= 80) {
        scoreTitle.textContent = 'Excellent!';
        scoreMessage.textContent = 'Your resume is well-optimized for ATS systems.';
        scoreTitle.style.color = '#10b981';
    } else if (score >= 60) {
        scoreTitle.textContent = 'Good Progress';
        scoreMessage.textContent = 'Your resume is on the right track. Follow the suggestions below to improve.';
        scoreTitle.style.color = '#f59e0b';
    } else {
        scoreTitle.textContent = 'Needs Improvement';
        scoreMessage.textContent = 'Your resume needs significant work to pass ATS filters. Focus on the key issues below.';
        scoreTitle.style.color = '#ef4444';
    }
}

// Display ATS Analysis
function displayATSAnalysis(data) {
    const scoreElement = document.getElementById('atsScore');
    const contentElement = document.getElementById('atsContent');

    scoreElement.textContent = data.score;
    scoreElement.className = 'score-badge ' + getScoreClass(data.score);

    let html = '';

    // Display issues
    if (data.issues.length > 0) {
        html += '<div class="issues-section">';
        data.issues.forEach(issue => {
            html += `
                <div class="issue-item">
                    <span class="issue-icon">⚠️</span>
                    <span>${issue}</span>
                </div>
            `;
        });
        html += '</div>';
    }

    // Display suggestions
    if (data.suggestions.length > 0) {
        html += '<div class="suggestions-section">';
        data.suggestions.forEach(suggestion => {
            html += `
                <div class="suggestion-item">
                    <span class="suggestion-icon">💡</span>
                    <span>${suggestion}</span>
                </div>
            `;
        });
        html += '</div>';
    }

    // Display found sections
    if (data.found_sections.length > 0) {
        html += `
            <div style="margin-top: 1rem;">
                <strong style="color: #10b981;">✓ Found Sections:</strong>
                <div class="skills-list">
                    ${data.found_sections.map(section =>
                        `<span class="skill-tag found">${section}</span>`
                    ).join('')}
                </div>
            </div>
        `;
    }

    if (html === '') {
        html = '<p style="color: #10b981;">✓ No issues found. Your resume has excellent ATS readability!</p>';
    }

    contentElement.innerHTML = html;
}

// Display Skills Analysis
function displaySkillsAnalysis(data) {
    const scoreElement = document.getElementById('skillsScore');
    const contentElement = document.getElementById('skillsContent');

    scoreElement.textContent = data.score;
    scoreElement.className = 'score-badge ' + getScoreClass(data.score);

    let html = '';

    // Display found skills
    if (data.found_skills.length > 0) {
        html += `
            <div style="margin-bottom: 1rem;">
                <strong style="color: #10b981;">✓ Found Skills (${data.found_skills.length}):</strong>
                <div class="skills-list">
                    ${data.found_skills.map(skill =>
                        `<span class="skill-tag found">${skill}</span>`
                    ).join('')}
                </div>
            </div>
        `;
    }

    // Display missing skills
    if (data.missing_skills.length > 0) {
        html += `
            <div style="margin-bottom: 1rem;">
                <strong style="color: #ef4444;">Missing Job-Relevant Skills:</strong>
                <div class="skills-list">
                    ${data.missing_skills.map(skill =>
                        `<span class="skill-tag missing">${skill}</span>`
                    ).join('')}
                </div>
            </div>
        `;
    }

    // Display suggestions
    if (data.suggestions.length > 0) {
        data.suggestions.forEach(suggestion => {
            html += `
                <div class="suggestion-item">
                    <span class="suggestion-icon">💡</span>
                    <span>${suggestion}</span>
                </div>
            `;
        });
    }

    contentElement.innerHTML = html;
}

// Display Quantification Analysis
function displayQuantificationAnalysis(data) {
    const scoreElement = document.getElementById('quantScore');
    const contentElement = document.getElementById('quantContent');

    scoreElement.textContent = data.score;
    scoreElement.className = 'score-badge ' + getScoreClass(data.score);

    let html = `
        <p style="margin-bottom: 1rem;">
            <strong>Metrics Found:</strong> ${data.numbers_found} quantifiable achievements
        </p>
    `;

    // Display issues
    if (data.issues.length > 0) {
        data.issues.forEach(issue => {
            html += `
                <div class="issue-item">
                    <span class="issue-icon">⚠️</span>
                    <span>${issue}</span>
                </div>
            `;
        });
    }

    // Display suggestions
    if (data.suggestions.length > 0) {
        data.suggestions.forEach(suggestion => {
            html += `
                <div class="suggestion-item">
                    <span class="suggestion-icon">💡</span>
                    <span>${suggestion}</span>
                </div>
            `;
        });
    }

    if (data.score >= 80) {
        html += '<p style="color: #10b981; margin-top: 1rem;">✓ Excellent quantification! Your achievements are well-supported by metrics.</p>';
    }

    contentElement.innerHTML = html;
}

// Display Language Analysis
function displayLanguageAnalysis(data) {
    const scoreElement = document.getElementById('languageScore');
    const contentElement = document.getElementById('languageContent');

    scoreElement.textContent = data.score;
    scoreElement.className = 'score-badge ' + getScoreClass(data.score);

    let html = `
        <p style="margin-bottom: 1rem;">
            <strong>Strong Action Verbs:</strong> ${data.strong_verbs_found} found
        </p>
    `;

    // Display issues
    if (data.issues.length > 0) {
        data.issues.forEach(issue => {
            html += `
                <div class="issue-item">
                    <span class="issue-icon">⚠️</span>
                    <span>${issue}</span>
                </div>
            `;
        });
    }

    // Display suggestions
    if (data.suggestions.length > 0) {
        data.suggestions.forEach(suggestion => {
            html += `
                <div class="suggestion-item">
                    <span class="suggestion-icon">💡</span>
                    <span>${suggestion}</span>
                </div>
            `;
        });
    }

    if (data.score >= 85) {
        html += '<p style="color: #10b981; margin-top: 1rem;">✓ Great use of strong, action-oriented language!</p>';
    }

    contentElement.innerHTML = html;
}

// Display AI Insights
function displayAIInsights(aiInsights) {
    const cardElement = document.getElementById('aiInsightsCard');
    const contentElement = document.getElementById('aiInsightsContent');

    if (!aiInsights) {
        cardElement.style.display = 'none';
        return;
    }

    // Show the card
    cardElement.style.display = 'block';

    let html = '';

    // Job Match Score
    if (aiInsights.job_match_score !== null && aiInsights.job_match_score !== undefined) {
        html += `
            <div class="ai-metric">
                <div class="ai-metric-header">
                    <span class="ai-metric-label">Job Description Match</span>
                    <span class="ai-metric-value">${aiInsights.job_match_score}%</span>
                </div>
                <p class="ai-metric-description">Semantic similarity between your resume and the job description</p>
            </div>
        `;
    }

    // Profile Type
    if (aiInsights.profile_type) {
        html += `
            <div class="ai-metric">
                <div class="ai-metric-header">
                    <span class="ai-metric-label">Profile Classification</span>
                    <span class="ai-metric-value">${aiInsights.confidence}%</span>
                </div>
                <p class="ai-metric-description">${aiInsights.profile_type}</p>
            </div>
        `;
    }

    // Key Strengths
    if (aiInsights.key_strengths && aiInsights.key_strengths.length > 0) {
        html += '<h4 style="font-weight: 600; color: #374151; margin: 1.5rem 0 0.75rem;">Key Strengths</h4>';
        html += '<ul class="ai-list">';
        aiInsights.key_strengths.forEach(strength => {
            html += `<li class="ai-list-item">${strength}</li>`;
        });
        html += '</ul>';
    }

    // Critical Improvements
    if (aiInsights.critical_improvements && aiInsights.critical_improvements.length > 0) {
        html += '<h4 style="font-weight: 600; color: #374151; margin: 1.5rem 0 0.75rem;">AI-Recommended Improvements</h4>';
        html += '<ul class="ai-list">';
        aiInsights.critical_improvements.forEach(improvement => {
            html += `<li class="ai-list-item">${improvement}</li>`;
        });
        html += '</ul>';
    }

    // Overall Impression
    if (aiInsights.overall_impression) {
        html += `
            <div class="ai-metric" style="margin-top: 1.5rem;">
                <p style="margin: 0; color: #374151; font-weight: 500; line-height: 1.6;">${aiInsights.overall_impression}</p>
            </div>
        `;
    }

    contentElement.innerHTML = html;
}

// Display Takeaways
function displayTakeaways(results) {
    const contentElement = document.getElementById('takeawaysContent');

    // Compile all suggestions
    const allSuggestions = [
        ...results.ats_readability.suggestions,
        ...results.skills_analysis.suggestions,
        ...results.quantification.suggestions,
        ...results.language_strength.suggestions
    ];

    // Prioritize suggestions
    const highPriority = [];
    const mediumPriority = [];

    // High priority: issues with scores below 60
    if (results.ats_readability.score < 60) {
        highPriority.push(...results.ats_readability.suggestions);
    }
    if (results.skills_analysis.score < 60) {
        highPriority.push(...results.skills_analysis.suggestions);
    }
    if (results.quantification.score < 60) {
        highPriority.push(...results.quantification.suggestions);
    }
    if (results.language_strength.score < 60) {
        highPriority.push(...results.language_strength.suggestions);
    }

    // Medium priority: scores between 60-79
    if (results.ats_readability.score >= 60 && results.ats_readability.score < 80) {
        mediumPriority.push(...results.ats_readability.suggestions);
    }
    if (results.skills_analysis.score >= 60 && results.skills_analysis.score < 80) {
        mediumPriority.push(...results.skills_analysis.suggestions);
    }
    if (results.quantification.score >= 60 && results.quantification.score < 80) {
        mediumPriority.push(...results.quantification.suggestions);
    }
    if (results.language_strength.score >= 60 && results.language_strength.score < 80) {
        mediumPriority.push(...results.language_strength.suggestions);
    }

    let html = '';

    if (highPriority.length > 0) {
        html += `
            <div class="priority-section">
                <h4 class="priority-high">🔴 High Priority</h4>
                <ul class="action-list">
                    ${highPriority.map((item, index) => `
                        <li class="action-item">
                            <span class="action-number">${index + 1}</span>
                            <span class="action-text">${item}</span>
                        </li>
                    `).join('')}
                </ul>
            </div>
        `;
    }

    if (mediumPriority.length > 0) {
        html += `
            <div class="priority-section">
                <h4 class="priority-medium">🟡 Medium Priority</h4>
                <ul class="action-list">
                    ${mediumPriority.map((item, index) => `
                        <li class="action-item">
                            <span class="action-number">${index + 1}</span>
                            <span class="action-text">${item}</span>
                        </li>
                    `).join('')}
                </ul>
            </div>
        `;
    }

    if (html === '') {
        html = `
            <div style="text-align: center; padding: 2rem;">
                <p style="font-size: 3rem; margin-bottom: 1rem;">🎉</p>
                <h4 style="color: #10b981; margin-bottom: 0.5rem;">Outstanding!</h4>
                <p style="color: #6b7280;">Your resume is in excellent shape. Keep up the great work!</p>
            </div>
        `;
    }

    contentElement.innerHTML = html;
}

// Helper Functions
function getScoreClass(score) {
    if (score >= 80) return 'high';
    if (score >= 60) return 'medium';
    return 'low';
}

function animateValue(element, start, end, duration) {
    const range = end - start;
    const increment = range / (duration / 16);
    let current = start;

    const timer = setInterval(() => {
        current += increment;
        if ((increment > 0 && current >= end) || (increment < 0 && current <= end)) {
            current = end;
            clearInterval(timer);
        }
        element.textContent = Math.round(current);
    }, 16);
}

function resetScan() {
    // Reset state
    selectedFile = null;
    fileInput.value = '';
    jobDescription.value = '';

    // Reset UI
    dropZone.classList.remove('file-selected');
    dropZone.innerHTML = `
        <svg class="upload-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"/>
        </svg>
        <h2 class="drop-zone-title">Drop your resume here</h2>
        <p class="drop-zone-text">or click to browse</p>
        <p class="drop-zone-hint">PDF files only, max 16MB</p>
    `;

    analyzeBtn.disabled = true;
    analyzeBtn.classList.remove('loading');
    btnText.innerHTML = '<svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/></svg> Analyze Resume';

    // Show upload section, hide results
    uploadSection.style.display = 'block';
    resultsSection.style.display = 'none';

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}
