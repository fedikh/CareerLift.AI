import os
import json
import re
import urllib.parse
import base64
from typing import List, Dict, Any, Optional
from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import requests
import PyPDF2
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import google.generativeai as genai
from dotenv import load_dotenv
import uvicorn
import io

# Load environment variables
load_dotenv()

app = FastAPI(title="Job Matcher API")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class RapidAPIJobMatcher:
    def __init__(self):
        # Configure Gemini if possible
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

        # API credentials
        self.rapidapi_key = os.getenv("RAPIDAPI_KEY")
        self.rapidapi_host = "jsearch.p.rapidapi.com"
        self.reed_api_key = os.getenv("REED_API_KEY")
        self.jooble_api_key = os.getenv("JOOBLE_API_KEY")

        # Enhanced country and region data
        self.country_data = {
            "US": {
                "name": "United States",
                "regions": ["California", "New York", "Texas", "Florida", "Illinois", 
                           "Washington", "Massachusetts", "Georgia", "North Carolina",
                           "Arizona", "Colorado", "Pennsylvania", "Virginia", "Ohio"],
                "cities": {
                    "California": ["San Francisco", "Los Angeles", "San Diego", "San Jose", "Sacramento"],
                    "New York": ["New York", "Buffalo", "Rochester", "Albany", "Syracuse"],
                    "Texas": ["Austin", "Dallas", "Houston", "San Antonio", "Fort Worth"],
                    "Florida": ["Miami", "Orlando", "Tampa", "Jacksonville", "Tallahassee"]
                }
            },
            "GB": {
                "name": "United Kingdom",
                "regions": ["England", "Scotland", "Wales", "Northern Ireland"],
                "cities": {
                    "England": ["London", "Manchester", "Birmingham", "Leeds", "Liverpool"],
                    "Scotland": ["Glasgow", "Edinburgh", "Aberdeen", "Dundee", "Inverness"],
                    "Wales": ["Cardiff", "Swansea", "Newport", "Bangor", "Wrexham"],
                    "Northern Ireland": ["Belfast", "Derry", "Lisburn", "Newry", "Armagh"]
                }
            },
            "FR": {
                "name": "France",
                "regions": ["Île-de-France", "Auvergne-Rhône-Alpes", "Provence-Alpes-Côte d'Azur", 
                           "Occitanie", "Nouvelle-Aquitaine", "Hauts-de-France"],
                "cities": {
                    "Île-de-France": ["Paris", "Versailles", "Boulogne-Billancourt", "Saint-Denis"],
                    "Auvergne-Rhône-Alpes": ["Lyon", "Grenoble", "Saint-Étienne", "Clermont-Ferrand"],
                    "Provence-Alpes-Côte d'Azur": ["Marseille", "Nice", "Toulon", "Aix-en-Provence"]
                }
            },
            "TN": {
                "name": "Tunisia",
                "regions": ["Tunis", "Sfax", "Sousse", "Nabeul", "Bizerte", "Gabès"],
                "cities": {
                    "Tunis": ["Tunis", "Ariana", "Ben Arous", "Manouba"],
                    "Sfax": ["Sfax", "Sakiet Ezzit", "Sakiet Eddaier"],
                    "Sousse": ["Sousse", "Monastir", "Mahdia", "Kssar Hellal"]
                }
            },
            "CA": {
                "name": "Canada",
                "regions": ["Ontario", "Quebec", "British Columbia", "Alberta", 
                           "Manitoba", "Nova Scotia", "Saskatchewan"],
                "cities": {
                    "Ontario": ["Toronto", "Ottawa", "Mississauga", "Hamilton", "London"],
                    "Quebec": ["Montreal", "Quebec City", "Laval", "Gatineau", "Sherbrooke"],
                    "British Columbia": ["Vancouver", "Victoria", "Surrey", "Burnaby", "Richmond"]
                }
            },
            # Add more countries as needed
        }

        # Default fallback for countries not in the detailed list
        self.default_countries = {
            "AU": "Australia", "DE": "Germany", "IN": "India", "SG": "Singapore",
            "NL": "Netherlands", "ES": "Spain", "IT": "Italy", "BR": "Brazil",
            "JP": "Japan", "CN": "China", "KR": "South Korea", "MX": "Mexico",
            "CH": "Switzerland", "SE": "Sweden", "NO": "Norway", "DK": "Denmark",
            "FI": "Finland", "BE": "Belgium", "PT": "Portugal", "IE": "Ireland",
            "AT": "Austria", "PL": "Poland", "RU": "Russia", "TR": "Turkey",
            "ZA": "South Africa", "EG": "Egypt", "AE": "United Arab Emirates",
            "SA": "Saudi Arabia", "QA": "Qatar"
        }

        # Country code mapping
        self.country_codes = {
            "usa": "US", "us": "US", "united states": "US",
            "uk": "GB", "gb": "GB", "united kingdom": "GB", "england": "GB",
            "france": "FR", "fr": "FR", "germany": "DE", "de": "DE",
            "canada": "CA", "ca": "CA", "australia": "AU", "au": "AU",
            "india": "IN", "in": "IN", "singapore": "SG", "sg": "SG",
            "netherlands": "NL", "nl": "NL", "spain": "ES", "es": "ES",
            "tunisia": "TN", "tn": "TN", "italy": "IT", "it": "IT",
            "brazil": "BR", "br": "BR", "japan": "JP", "jp": "JP",
            "china": "CN", "cn": "CN", "south korea": "KR", "korea": "KR", "kr": "KR",
            "mexico": "MX", "mx": "MX", "switzerland": "CH", "ch": "CH",
            "sweden": "SE", "se": "SE", "norway": "NO", "no": "NO",
            "denmark": "DK", "dk": "DK", "finland": "FI", "fi": "FI",
            "belgium": "BE", "be": "BE", "portugal": "PT", "pt": "PT",
            "ireland": "IE", "ie": "IE", "austria": "AT", "at": "AT",
            "poland": "PL", "pl": "PL", "russia": "RU", "ru": "RU",
            "turkey": "TR", "tr": "TR", "south africa": "ZA", "za": "ZA",
            "egypt": "EG", "eg": "EG", "uae": "AE", "united arab emirates": "AE", "ae": "AE",
            "saudi arabia": "SA", "sa": "SA", "qatar": "QA", "qa": "QA"
        }

    def get_country_regions(self, country_code: str) -> Dict[str, Any]:
        """Get available regions and cities for a country"""
        if country_code in self.country_data:
            return self.country_data[country_code]
        else:
            country_name = self.default_countries.get(country_code, country_code)
            return {
                "name": country_name,
                "regions": [country_name],
                "cities": {country_name: [country_name]}
            }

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

    def extract_info_with_gemini(self, cv_text: str) -> Dict[str, Any]:
        if not self.gemini_model:
            return self.extract_info_fallback(cv_text)

        prompt = f"""
You are an expert career advisor and CV analyst. Extract comprehensive professional information from this CV.
Return ONLY valid JSON with these exact fields:
- job_titles: array of 3-5 most relevant job titles (prioritize seniority and specialization)
- skills: array of 15-20 key technical and soft skills
- experience_level: string (entry, junior, mid, senior, executive)
- technologies: array of specific technologies, frameworks, and tools
- education_level: string (high_school, bachelor, master, phd)
- industry: string (technology, finance, healthcare, etc.)
- key_projects: array of 3-5 most significant projects with brief descriptions
- certifications: array of relevant certifications
- languages: array of languages spoken

CV Content:
{cv_text[:3000]}

Important: Be precise and professional. Focus on technical skills and industry relevance.
"""

        try:
            response = self.gemini_model.generate_content(prompt)
            txt = (response.text or "").strip()
            txt = txt.replace("```json", "").replace("```", "").strip()
            if not txt:
                raise ValueError("Empty Gemini response")
            parsed = json.loads(txt)
            
            # Ensure all required fields with proper defaults
            parsed.setdefault("job_titles", ["Professional", "Specialist"])
            parsed.setdefault("skills", [])
            parsed.setdefault("experience_level", "mid")
            parsed.setdefault("technologies", [])
            parsed.setdefault("education_level", "bachelor")
            parsed.setdefault("industry", "technology")
            parsed.setdefault("key_projects", [])
            parsed.setdefault("certifications", [])
            parsed.setdefault("languages", [])
            
            return parsed
        except Exception as e:
            print(f"⚠️ Gemini extraction failed: {e}")
            return self.extract_info_fallback(cv_text)

    def extract_info_fallback(self, cv_text: str) -> Dict[str, Any]:
        cv_lower = (cv_text or "").lower()
        
        job_titles = []
        title_patterns = {
            "machine learning": ["Machine Learning Engineer", "AI Specialist", "Data Scientist"],
            "data science": ["Data Scientist", "Data Analyst", "ML Engineer"],
            "software": ["Software Engineer", "Developer", "Programmer"],
            "web development": ["Web Developer", "Frontend Developer", "Fullstack Developer"],
            "cloud": ["Cloud Engineer", "DevOps Engineer", "Cloud Architect"],
            "cybersecurity": ["Security Engineer", "Cybersecurity Analyst", "Security Specialist"]
        }
        
        for pattern, titles in title_patterns.items():
            if pattern in cv_lower:
                job_titles.extend(titles)
        
        if not job_titles:
            job_titles = ["Software Engineer", "IT Professional", "Technology Specialist"]

        skills = set()
        tech_keywords = [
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
        
        for k in tech_keywords:
            if k in cv_lower:
                skills.add(k)

        return {
            "job_titles": list(set(job_titles))[:5],
            "skills": sorted(list(skills)),
            "experience_level": "mid",
            "technologies": sorted(list(skills)),
            "education_level": "bachelor",
            "industry": "technology",
            "key_projects": [],
            "certifications": [],
            "languages": ["English"]
        }

    def get_country_code(self, country_input: str) -> str:
        if not country_input:
            return "US"
        return self.country_codes.get(country_input.strip().lower(), "US")

    def get_country_name(self, country_code: str) -> str:
        if country_code in self.country_data:
            return self.country_data[country_code]["name"]
        return self.default_countries.get(country_code, country_code)

    def search_jobs_rapidapi(self, job_titles: List[str], skills: List[str], 
                           country_code: str, region: str, city: str, max_jobs: int = 25) -> List[Dict[str, Any]]:
        jobs = []

        if not self.rapidapi_key or self.rapidapi_key == "YOUR_RAPIDAPI_KEY":
            print("❌ RapidAPI key not provided or invalid")
            return []

        location_query = city if city else (region if region else self.get_country_name(country_code))
        
        for job_title in job_titles[:5]:  # Search with up to 5 job titles
            if len(jobs) >= max_jobs:
                break
                
            try:
                url = "https://jsearch.p.rapidapi.com/search"
                querystring = {
                    "query": f"{job_title} in {location_query}",
                    "page": "1",
                    "num_pages": "2",
                    "date_posted": "all",
                    "remote_jobs_only": "false",
                    "employment_types": "FULLTIME,PARTTIME,CONTRACTOR"
                }
                
                headers = {
                    "X-RapidAPI-Key": self.rapidapi_key,
                    "X-RapidAPI-Host": self.rapidapi_host
                }
                
                resp = requests.get(url, headers=headers, params=querystring, timeout=15)
                if resp.status_code == 200:
                    data = resp.json()
                    results = data.get("data", [])
                    
                    for r in results:
                        job = self.create_job_object(r, country_code)
                        if job:
                            # Check for duplicates
                            is_duplicate = any(
                                j["title"] == job["title"] and j["company"] == job["company"] 
                                for j in jobs
                            )
                            if not is_duplicate:
                                jobs.append(job)
                    
                    print(f"✅ RapidAPI: Found {len(results)} results for '{job_title}'")
                    
                else:
                    print(f"❌ RapidAPI returned {resp.status_code}")
                    
            except Exception as e:
                print(f"❌ Error searching RapidAPI: {e}")

        return jobs[:max_jobs]

    def search_jobs_reed(self, job_titles: List[str], skills: List[str], 
                       country_code: str, region: str, city: str, max_jobs: int = 25) -> List[Dict[str, Any]]:
        jobs = []

        if not self.reed_api_key:
            print("❌ Reed.co.uk API key not provided")
            return []

        # Reed.co.uk primarily supports UK jobs
        if country_code != "GB":
            print(f"❌ Reed.co.uk only supports UK jobs, not {country_code}")
            return []

        location_query = city if city else (region if region else "United Kingdom")
        
        for job_title in job_titles[:5]:  # Search with up to 5 job titles
            if len(jobs) >= max_jobs:
                break

            try:
                url = "https://www.reed.co.uk/api/1.0/search"
                params = {
                    "keywords": job_title,
                    "locationName": location_query,
                    "resultsToTake": 20,
                    "fullTime": "true",
                    "permanent": "true"
                }
                
                auth_header = base64.b64encode(f"{self.reed_api_key}:".encode()).decode()
                headers = {
                    "Authorization": f"Basic {auth_header}",
                    "Content-Type": "application/json"
                }
                
                resp = requests.get(url, params=params, headers=headers, timeout=15)
                if resp.status_code == 200:
                    data = resp.json()
                    results = data.get("results", [])
                    
                    for r in results:
                        job = self.create_reed_job_object(r, country_code)
                        if job:
                            # Check for duplicates
                            is_duplicate = any(
                                j["title"] == job["title"] and j["company"] == job["company"] 
                                for j in jobs
                            )
                            if not is_duplicate:
                                jobs.append(job)
                    
                    print(f"✅ Reed.co.uk: Found {len(results)} results for '{job_title}'")
                    
                else:
                    print(f"❌ Reed.co.uk returned {resp.status_code}: {resp.text}")
                    
            except Exception as e:
                print(f"❌ Error searching Reed.co.uk: {e}")

        return jobs[:max_jobs]

    def search_jobs_jooble(self, job_titles: List[str], skills: List[str], 
                         country_code: str, region: str, city: str, max_jobs: int = 25) -> List[Dict[str, Any]]:
        jobs = []

        if not self.jooble_api_key:
            print("❌ Jooble API key not provided")
            return []

        location_query = city if city else (region if region else self.get_country_name(country_code))
        
        for job_title in job_titles[:5]:  # Search with up to 5 job titles
            if len(jobs) >= max_jobs:
                break

            try:
                url = f"https://jooble.org/api/{self.jooble_api_key}"
                
                payload = {
                    "keywords": job_title,
                    "location": location_query,
                    "page": 1,
                    "radius": 50,
                    "days": 30
                }
                
                headers = {
                    "Content-Type": "application/json"
                }
                
                resp = requests.post(url, json=payload, headers=headers, timeout=15)
                if resp.status_code == 200:
                    data = resp.json()
                    results = data.get("jobs", [])
                    
                    for r in results:
                        job = self.create_jooble_job_object(r, country_code)
                        if job:
                            # Check for duplicates
                            is_duplicate = any(
                                j["title"] == job["title"] and j["company"] == job["company"] 
                                for j in jobs
                            )
                            if not is_duplicate:
                                jobs.append(job)
                    
                    print(f"✅ Jooble: Found {len(results)} results for '{job_title}'")
                    
                else:
                    print(f"❌ Jooble returned {resp.status_code}")
                    
            except Exception as e:
                print(f"❌ Error searching Jooble: {e}")

        return jobs[:max_jobs]

    def create_job_object(self, result: Dict[str, Any], country_code: str) -> Optional[Dict[str, Any]]:
        try:
            title = result.get("job_title") or result.get("title") or "Professional Position"
            company = result.get("employer_name") or result.get("company_name") or "Leading Company"
            location = result.get("job_city") or result.get("job_country") or result.get("location") or self.get_country_name(country_code)
            
            salary = self.format_salary(result)
            
            url = result.get("job_apply_link") or result.get("job_link") or result.get("url") or "https://example.com"
            description = result.get("job_description") or result.get("description") or ""
            
            job_type = result.get("job_employment_type") or "Full-time"
            posted_date = result.get("job_posted_at_datetime_utc") or result.get("job_posted_at") or ""
            
            return {
                "title": title.strip(),
                "company": company.strip(),
                "location": location,
                "salary": salary,
                "url": url,
                "description": description[:500] + "..." if len(description) > 500 else description,
                "job_type": job_type,
                "posted_date": posted_date,
                "source": "JSearch"
            }
        except Exception as e:
            print(f"❌ Error creating job object: {e}")
            return None

    def create_reed_job_object(self, result: Dict[str, Any], country_code: str) -> Optional[Dict[str, Any]]:
        try:
            return {
                "title": result.get("jobTitle", "Professional Position"),
                "company": result.get("employerName", "Company"),
                "location": result.get("locationName", self.get_country_name(country_code)),
                "salary": self.format_reed_salary(result),
                "url": f"https://www.reed.co.uk/jobs/{result.get('jobId', '')}",
                "description": result.get("jobDescription", "")[:500] + "..." if len(result.get("jobDescription", "")) > 500 else result.get("jobDescription", ""),
                "job_type": "Full-time",
                "posted_date": "",
                "source": "Reed.co.uk"
            }
        except Exception as e:
            print(f"❌ Error creating Reed job object: {e}")
            return None

    def create_jooble_job_object(self, result: Dict[str, Any], country_code: str) -> Optional[Dict[str, Any]]:
        try:
            return {
                "title": result.get("title", "Professional Position"),
                "company": result.get("company", "Company"),
                "location": result.get("location", self.get_country_name(country_code)),
                "salary": result.get("salary", "Competitive salary"),
                "url": result.get("link", "https://jooble.org"),
                "description": result.get("snippet", ""),
                "job_type": result.get("type", "Full-time"),
                "posted_date": result.get("updated", ""),
                "source": "Jooble"
            }
        except Exception as e:
            print(f"❌ Error creating Jooble job object: {e}")
            return None

    def format_salary(self, result: Dict[str, Any]) -> str:
        try:
            salary = result.get("job_salary")
            if salary:
                return salary
                
            min_s = result.get("job_min_salary")
            max_s = result.get("job_max_salary")
            currency = result.get("job_salary_currency", "$")
            period = result.get("job_salary_period", "year")
            
            if min_s and max_s:
                return f"{currency}{int(min_s):,} - {currency}{int(max_s):,} per {period}"
            elif min_s:
                return f"From {currency}{int(min_s):,} per {period}"
            elif max_s:
                return f"Up to {currency}{int(max_s):,} per {period}"
                
        except Exception:
            pass
        return "Competitive salary"

    def format_reed_salary(self, result: Dict[str, Any]) -> str:
        try:
            min_salary = result.get("minimumSalary")
            max_salary = result.get("maximumSalary")
            
            if min_salary and max_salary:
                return f"£{min_salary:,} - £{max_salary:,} per annum"
            elif min_salary:
                return f"From £{min_salary:,} per annum"
            elif max_salary:
                return f"Up to £{max_salary:,} per annum"
                
        except Exception:
            pass
        return "Competitative salary"

    def calculate_similarity(self, cv_text: str, job_descriptions: List[str], skills: List[str], 
                           projects: List[Any] = [], certifications: List[str] = []) -> List[float]:
        def enhance_text(text: str, skills: List[str], projects: List[Any], certifications: List[str]) -> str:
            txt = (text or "").lower()
            txt = re.sub(r"[^a-z0-9\s]", " ", txt)
            
            for s in skills:
                txt += (" " + s.lower()) * 5
            
            # Handle projects which might be dictionaries or strings
            for p in projects:
                if isinstance(p, dict) and "description" in p:
                    txt += (" " + p["description"].lower()) * 3
                elif isinstance(p, str):
                    txt += (" " + p.lower()) * 3
            
            for c in certifications:
                txt += (" " + c.lower()) * 2
                
            return txt

        processed_cv = enhance_text(cv_text, skills, projects, certifications)
        processed_jobs = [enhance_text(d, skills, projects, certifications) for d in job_descriptions]
        
        try:
            vectorizer = TfidfVectorizer(stop_words="english", max_features=2000, ngram_range=(1, 2))
            all_texts = [processed_cv] + processed_jobs
            tfidf = vectorizer.fit_transform(all_texts)
            cv_vec = tfidf[0:1]
            job_vecs = tfidf[1:]
            sims = cosine_similarity(cv_vec, job_vecs).flatten()
            return [min(round(s * 100, 2), 95.0) for s in sims]
        except Exception:
            return [70.0 + i for i in range(len(job_descriptions))]

    def match_jobs(self, cv_text: str, jobs: List[Dict[str, Any]], skills: List[str], 
                 projects: List[Any] = [], certifications: List[str] = []) -> List[Dict[str, Any]]:
        if not jobs:
            return []

        job_descriptions = [j.get("description", "") for j in jobs]
        sims = self.calculate_similarity(cv_text, job_descriptions, skills, projects, certifications)
        
        for i, job in enumerate(jobs):
            base = sims[i] if i < len(sims) else 50
            
            # Extract project descriptions for matching
            project_descriptions = []
            for p in projects:
                if isinstance(p, dict) and "description" in p:
                    project_descriptions.append(p["description"])
                elif isinstance(p, str):
                    project_descriptions.append(p)
            
            title_match = any(
                skill.lower() in job.get("title", "").lower() for skill in skills[:3]
            ) or any(
                project.lower() in job.get("title", "").lower() for project in project_descriptions[:2]
            )
            
            skill_bonus = sum(8 for s in skills if s.lower() in job.get("description", "").lower())
            proj_bonus = sum(4 for p in project_descriptions if p.lower() in job.get("description", "").lower())
            cert_bonus = sum(3 for c in certifications if c.lower() in job.get("description", "").lower())
            title_bonus = 15 if title_match else 0
            exp_bonus = 5 if any(x in job.get("description", "").lower() for x in ["senior", "lead", "principal"]) else 0
            
            job["similarity_score"] = min(base + skill_bonus + proj_bonus + cert_bonus + title_bonus + exp_bonus, 100.0)
        
        return sorted(jobs, key=lambda x: x.get("similarity_score", 0), reverse=True)

# Initialize the job matcher
job_matcher = RapidAPIJobMatcher()

@app.get("/countries")
async def get_countries():
    """Get available countries with their regions and cities"""
    countries = {}
    for code in list(job_matcher.country_data.keys()) + list(job_matcher.default_countries.keys()):
        if code not in countries:
            countries[code] = job_matcher.get_country_regions(code)
    return countries

@app.post("/analyze-cv")
async def analyze_cv(
    cv_file: UploadFile = File(...),
    country: str = Form("US"),
    region: str = Form(None),
    city: str = Form(None)
):
    try:
        if cv_file.content_type != "application/pdf":
            raise HTTPException(status_code=400, detail="Only PDF files are supported")
        
        cv_content = await cv_file.read()
        cv_text = job_matcher.extract_text_from_pdf(cv_content)
        
        if not cv_text:
            raise HTTPException(status_code=400, detail="Could not extract text from PDF")
        
        print(f"✅ Successfully extracted text from CV: {len(cv_text)} characters")
        
        cv_info = job_matcher.extract_info_with_gemini(cv_text)
        print(f"✅ CV analysis completed: {len(cv_info.get('job_titles', []))} job titles, {len(cv_info.get('skills', []))} skills")
        
        country_code = job_matcher.get_country_code(country)
        country_data = job_matcher.get_country_regions(country_code)
        
        # Set default region if not provided
        if not region and country_data["regions"]:
            region = country_data["regions"][0]
        
        # Set default city if not provided
        if not city and region in country_data["cities"]:
            city = country_data["cities"][region][0]
        
        # Search from all APIs using up to 5 job titles
        all_jobs = []
        job_titles = cv_info.get("job_titles", ["Professional"])[:5]  # Get up to 5 job titles
        
        # RapidAPI
        rapidapi_jobs = job_matcher.search_jobs_rapidapi(
            job_titles,
            cv_info.get("skills", []),
            country_code,
            region,
            city,
            max_jobs=25
        )
        all_jobs.extend(rapidapi_jobs)
        
        # Reed.co.uk (UK only)
        if country_code == "GB":
            reed_jobs = job_matcher.search_jobs_reed(
                job_titles,
                cv_info.get("skills", []),
                country_code,
                region,
                city,
                max_jobs=25
            )
            all_jobs.extend(reed_jobs)
        else:
            print(f"ℹ️ Skipping Reed.co.uk - only supports UK jobs, not {country_code}")
        
        # Jooble
        jooble_jobs = job_matcher.search_jobs_jooble(
            job_titles,
            cv_info.get("skills", []),
            country_code,
            region,
            city,
            max_jobs=25
        )
        all_jobs.extend(jooble_jobs)
        
        print(f"✅ Found total {len(all_jobs)} jobs from all APIs for {city}, {region}, {country_code}")
        
        # Match and rank jobs
        matched_jobs = job_matcher.match_jobs(
            cv_text,
            all_jobs,
            cv_info.get("skills", []),
            cv_info.get("key_projects", []),
            cv_info.get("certifications", [])
        )
        
        print(f"✅ Job matching completed: {len(matched_jobs)} matched jobs")
        
        # Debug: Show job sources
        sources = {}
        for job in matched_jobs:
            source = job.get("source", "unknown")
            sources[source] = sources.get(source, 0) + 1
        print(f"📊 Job sources: {sources}")
        
        return {
            "cv_info": cv_info,
            "matched_jobs": matched_jobs,
            "location": {
                "country": job_matcher.get_country_name(country_code),
                "region": region,
                "city": city
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error in analyze_cv: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error processing CV: {str(e)}")

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)