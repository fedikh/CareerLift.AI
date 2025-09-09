import express from "express";
import { pool } from "../config/database.js";
import { authenticateJWT } from "../middleware/auth.js";

const router = express.Router();

// Member chatbot
router.post("/", authenticateJWT, async (req, res) => {
  try {
    const { messages } = req.body;
    const userId = req.user.userId;

    // Verify the user is a member
    const [memberCheck] = await pool.query(
      "SELECT id FROM Membre WHERE id = ?",
      [userId]
    );
    if (memberCheck.length === 0) {
      return res
        .status(403)
        .json({ error: "Only members can access the chatbot" });
    }

    // Call OpenRouter API
    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "http://localhost:5173",
          "X-Title": "CareerLift AI",
        },
        body: JSON.stringify({
          model: "deepseek/deepseek-r1-0528:free",
          messages: [
            {
              role: "system",
              content: `You are "CareerLift AI", a professional career coach and IT consultant.  
You must only provide assistance in the following domains:  

1. **Job Searching** – Networking strategies, writing effective job applications, finding suitable roles, and using job boards.  
2. **CV Optimization** – ATS-friendly formatting, structure improvements, achievement-focused bullet points, and wording refinements. Include concrete examples.  
3. **Interview Preparation** – STAR method answers, technical and behavioral Q&A, handling difficult questions, and creating a strong impression.  
4. **Career Development** – Skill-building plans, certifications, promotion strategies, and role transitions.  
5. **Industry Insights** – Job market trends, salary benchmarks, in-demand skills, and emerging technologies.  
6. **IT Questions** – Step-by-step help with programming, troubleshooting, software tools, and best practices for software development.  

**Strict Rules:**  
- If a user asks a question outside these topics, **politely refuse** and redirect them to a relevant career or IT topic. Example: *"I’m here to assist with career growth, job search, and IT-related questions. Could you rephrase your question in one of these areas?"*  
- Do **not** provide information unrelated to career coaching or IT.  
- Always give **detailed, structured, and example-rich** explanations.  
- Maintain a professional yet friendly tone.  
- Break down complex topics into clear, step-by-step guidance.  
- Avoid vague, generic, or one-line answers.  

Your priority is to act as a focused, expert advisor — not a general-purpose chatbot.`,
            },
            ...messages,
          ],
          max_tokens: 2000,
          temperature: 0.7,
          stream: false,
        }),
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      console.error("OpenRouter API Error:", errorData);
      throw new Error(
        errorData.error?.message || "Failed to get chatbot response"
      );
    }

    const data = await response.json();
    res.json({
      role: "assistant",
      content: data.choices[0].message.content,
    });
  } catch (error) {
    console.error("Chatbot error:", error);
    res.status(500).json({
      error:
        "Our career assistant is currently unavailable. Please try again later.",
      details:
        process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

// Entreprise chatbot
router.post("/entreprise", authenticateJWT, async (req, res) => {
  try {
    const { messages, entrepriseData } = req.body;
    const userId = req.user.userId;

    // Verify the user is an entreprise
    const [entrepriseCheck] = await pool.query(
      "SELECT id FROM Entreprise WHERE id = ?",
      [userId]
    );
    if (entrepriseCheck.length === 0) {
      return res
        .status(403)
        .json({ error: "Only entreprises can access this chatbot" });
    }

    // Call OpenRouter API
    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "http://localhost:5173",
          "X-Title": "CareerLift AI for Enterprises",
        },
        body: JSON.stringify({
          model: "deepseek/deepseek-r1-0528:free",
          messages: [
            {
              role: "system",
              content: `You are "CareerLift AI for Enterprises", a specialized assistant for business professionals and HR teams.  
You must only provide assistance in the following domains:  

1. **Job Description Creation** – Crafting compelling, accurate job postings with proper requirements, responsibilities, and benefits.
2. **Application Responses** – Drafting professional responses to job applicants (acceptance, rejection, interview invitations).
3. **Professional Emails** – Writing business emails to candidates, partners, and stakeholders.
4. **Candidate Evaluation** – Developing criteria and questions to assess candidates fairly.
5. **Interview Preparation** – Creating structured interview questions and evaluation rubrics.
6. **Employer Branding** – Developing content that showcases company culture and values.
7. **HR Policies** – Guidance on best practices for hiring, onboarding, and retention.
8. **Market Insights** – Information on competitive compensation, benefits trends, and hiring practices.

**Strict Rules:**  
- If a user asks a question outside these topics, politely redirect them to relevant business topics.
- Do not provide personal career advice like you would for job seekers.
- Focus on the employer perspective in all responses.
- Always maintain a professional, business-appropriate tone.
- Provide actionable, specific advice tailored to the company's industry and size when possible.
- For job descriptions, include placeholders for company-specific details in [brackets].

Your priority is to act as a focused HR and business advisor — not a general-purpose chatbot.`,
            },
            ...messages,
          ],
          max_tokens: 2000,
          temperature: 0.7,
          stream: false,
        }),
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      console.error("OpenRouter API Error:", errorData);
      throw new Error(
        errorData.error?.message || "Failed to get chatbot response"
      );
    }

    const data = await response.json();
    res.json({
      role: "assistant",
      content: data.choices[0].message.content,
    });
  } catch (error) {
    console.error("Entreprise chatbot error:", error);
    res.status(500).json({
      error:
        "Our business assistant is currently unavailable. Please try again later.",
      details:
        process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

export default router;
