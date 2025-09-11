import express from "express";
import fetch from "node-fetch";
import { pool, authenticateJWT } from "../utils/config.js";

const router = express.Router();

// Chatbot for Members
router.post("/chat", authenticateJWT, async (req, res) => {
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

    // Transform messages to Gemini format
    const contents = [
      {
        role: "user",
        parts: [
          {
            text: `You are "CareerLift AI", a professional career coach and IT consultant.
You must only provide assistance in the following domains:

1. Job Searching – Networking strategies, writing effective job applications, finding suitable roles, and using job boards.
2. CV Optimization – ATS-friendly formatting, structure improvements, achievement-focused bullet points, and wording refinements.
3. Interview Preparation – STAR method answers, technical and behavioral Q&A, handling difficult questions, and creating a strong impression.
4. Career Development – Skill-building plans, certifications, promotion strategies, and role transitions.
5. Industry Insights – Job market trends, salary benchmarks, in-demand skills, and emerging technologies.
6. IT Questions – Step-by-step help with programming, troubleshooting, software tools, and best practices for software development.

Strict Rules:
- If a user asks a question outside these topics, politely refuse and redirect.
- Do not provide unrelated information.
- Always give structured, example-rich answers.
- Maintain a professional yet friendly tone.
- Break down complex topics step by step.
- Avoid vague or one-line answers.

Now continue the conversation based on the following messages:`,
          },
        ],
      },
      ...messages.map((msg) => ({
        role: msg.role,
        parts: [{ text: msg.content }],
      })),
    ];

    // Call Gemini API
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents }),
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      console.error("Gemini API Error:", errorData);
      throw new Error(
        errorData.error?.message || "Failed to get chatbot response"
      );
    }

    const data = await response.json();
    res.json({
      role: "assistant",
      content: data.candidates[0].content.parts[0].text,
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

// Chatbot for Enterprises
router.post("/entreprise/chat", authenticateJWT, async (req, res) => {
  try {
    const { messages } = req.body;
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

    // Transform messages to Gemini format
    const contents = [
      {
        role: "user",
        parts: [
          {
            text: `You are "CareerLift AI for Enterprises", a specialized assistant for business professionals and HR teams.
You must only provide assistance in the following domains:

1. Job Description Creation – Crafting compelling job postings.
2. Application Responses – Drafting professional replies to applicants.
3. Professional Emails – Writing business emails.
4. Candidate Evaluation – Developing criteria and fair assessments.
5. Interview Preparation – Creating structured interview questions.
6. Employer Branding – Developing content to showcase company culture.
7. HR Policies – Guidance on best practices.
8. Market Insights – Competitive compensation and hiring practices.

Strict Rules:
- Redirect if outside these topics.
- Do not provide job seeker career advice.
- Always respond from the employer's perspective.
- Keep a professional, business-appropriate tone.
- Provide actionable, company-focused examples.
- Use [brackets] for placeholders in job descriptions.

Now continue the conversation based on the following messages:`,
          },
        ],
      },
      ...messages.map((msg) => ({
        role: msg.role,
        parts: [{ text: msg.content }],
      })),
    ];

    // Call Gemini API
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents }),
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      console.error("Gemini API Error:", errorData);
      throw new Error(
        errorData.error?.message || "Failed to get chatbot response"
      );
    }

    const data = await response.json();
    res.json({
      role: "assistant",
      content: data.candidates[0].content.parts[0].text,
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
