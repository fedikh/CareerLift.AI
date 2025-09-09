import os
import json
import re
import base64
from typing import List, Dict, Any, Optional
from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import PyPDF2
import google.generativeai as genai
from dotenv import load_dotenv
import uvicorn
import io

# Load environment variables
load_dotenv()

app = FastAPI(title="Enterprise CV Tester API")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class EnterpriseCVTester:
    def __init__(self):
        # Configure Gemini
        self.gemini_key = os.getenv("GEMINI_API_KEY")
        if self.gemini_key:
            try:
                genai.configure(api_key=self.gemini_key)
                self.gemini_model = genai.GenerativeModel("gemini-2.0-flash")
            except Exception as e:
                print(f"⚠️ Gemini configuration error: {e}")
                self.gemini_model = None
        else:
            self.gemini_model = None
            print("⚠️ GEMINI_API_KEY not found. Gemini disabled.")

    def extract_text_from_pdf(self, pdf_content: bytes) -> Optional[str]:
        try:
            text = ""
            pdf_reader = PyPDF2.PdfReader(io.BytesIO(pdf_content))
            for page in pdf_reader.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
            return text.strip() if text.strip() else None
        except Exception as e:
            print(f"❌ Error reading PDF: {e}")
            return None

    def analyze_cv_vs_job(self, cv_text: str, job_description: str) -> Dict[str, Any]:
        if not self.gemini_model:
            return self.fallback_analysis(cv_text, job_description)

        prompt = f"""
You are an expert HR analyst and ATS (Applicant Tracking System) specialist. 
Analyze the candidate's CV against the provided job description and provide a comprehensive evaluation.

Return ONLY valid JSON with these exact fields:
- overall_score: number (0-100)
- recommendation: string ("Strongly Recommend", "Recommend", "Neutral", "Not Recommended")
- strengths: array of 3-5 key strengths
- weaknesses: array of 3-5 key weaknesses
- skills_match: array of matching skills between CV and job description
- missing_skills: array of skills required by job but missing from CV
- experience_match: evaluation of experience level match
- education_match: evaluation of education requirements match
- cultural_fit: evaluation of cultural fit based on experience and values
- red_flags: array of any potential red flags
- suggestions: array of suggestions for the candidate to improve their fit

CV Content:
{cv_text[:4000]}

Job Description:
{job_description[:2000]}

Important: Be objective, professional, and provide actionable insights. Focus on skills, experience, and qualifications.
"""

        try:
            response = self.gemini_model.generate_content(prompt)
            txt = (response.text or "").strip()
            txt = txt.replace("```json", "").replace("```", "").strip()
            if not txt:
                raise ValueError("Empty Gemini response")
            
            parsed = json.loads(txt)
            
            # Ensure all required fields with proper defaults
            parsed.setdefault("overall_score", 50)
            parsed.setdefault("recommendation", "Neutral")
            parsed.setdefault("strengths", [])
            parsed.setdefault("weaknesses", [])
            parsed.setdefault("skills_match", [])
            parsed.setdefault("missing_skills", [])
            parsed.setdefault("experience_match", "Moderate match")
            parsed.setdefault("education_match", "Moderate match")
            parsed.setdefault("cultural_fit", "Moderate fit")
            parsed.setdefault("red_flags", [])
            parsed.setdefault("suggestions", [])
            
            return parsed
            
        except Exception as e:
            print(f"⚠️ Gemini analysis failed: {e}")
            return self.fallback_analysis(cv_text, job_description)

    def fallback_analysis(self, cv_text: str, job_description: str) -> Dict[str, Any]:
        cv_lower = (cv_text or "").lower()
        job_lower = (job_description or "").lower()
        
        # Simple keyword matching for fallback
        skills_keywords = [
            "python", "java", "javascript", "typescript", "react", "angular", "vue",
            "node", "express", "django", "flask", "spring", "ruby", "php",
            "pytorch", "tensorflow", "keras", "scikit-learn", "machine learning",
            "deep learning", "nlp", "computer vision", "data analysis",
            "sql", "mysql", "postgresql", "mongodb", "redis", "oracle",
            "docker", "kubernetes", "aws", "azure", "gcp", "cloud", "devops",
            "git", "jenkins", "ci/cd", "terraform", "ansible",
            "html", "css", "sass", "bootstrap", "tailwind",
            "rest", "graphql", "api", "microservices", "agile", "scrum"
        ]
        
        matched_skills = []
        missing_skills = []
        
        for skill in skills_keywords:
            if skill in job_lower:
                if skill in cv_lower:
                    matched_skills.append(skill)
                else:
                    missing_skills.append(skill)
        
        # Calculate a simple score based on matched skills
        total_required = len(matched_skills) + len(missing_skills)
        score = int((len(matched_skills) / total_required * 100)) if total_required > 0 else 50
        
        if score >= 80:
            recommendation = "Strongly Recommend"
        elif score >= 60:
            recommendation = "Recommend"
        elif score >= 40:
            recommendation = "Neutral"
        else:
            recommendation = "Not Recommended"
        
        return {
            "overall_score": score,
            "recommendation": recommendation,
            "strengths": matched_skills[:3],
            "weaknesses": missing_skills[:3],
            "skills_match": matched_skills,
            "missing_skills": missing_skills,
            "experience_match": "Basic analysis only",
            "education_match": "Basic analysis only",
            "cultural_fit": "Basic analysis only",
            "red_flags": [],
            "suggestions": ["Enable Gemini API for more detailed analysis"]
        }

# Initialize the CV tester
cv_tester = EnterpriseCVTester()

@app.post("/api/entreprise/cvtester")
async def analyze_cv_vs_job(
    cv_file: UploadFile = File(...),
    job_description: str = Form(...)
):
    try:
        if cv_file.content_type != "application/pdf":
            raise HTTPException(status_code=400, detail="Only PDF files are supported")
        
        cv_content = await cv_file.read()
        cv_text = cv_tester.extract_text_from_pdf(cv_content)
        
        if not cv_text:
            raise HTTPException(status_code=400, detail="Could not extract text from PDF")
        
        print(f"✅ Successfully extracted text from CV: {len(cv_text)} characters")
        
        analysis = cv_tester.analyze_cv_vs_job(cv_text, job_description)
        print(f"✅ CV analysis completed with score: {analysis.get('overall_score', 0)}")
        
        return analysis
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error in CV analysis: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error processing CV: {str(e)}")

@app.get("/api/entreprise/cvtester")
async def get_cv_tester_info():
    return {
        "service": "Enterprise CV Tester",
        "version": "1.0",
        "description": "AI-powered CV analysis against job descriptions",
        "features": [
            "ATS score calculation",
            "Skills matching analysis",
            "Recommendation system",
            "Strengths and weaknesses identification",
            "Missing skills detection"
        ]
    }

@app.get("/health")
async def health_check():
    return {"status": "healthy", "gemini_available": cv_tester.gemini_model is not None}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8001)