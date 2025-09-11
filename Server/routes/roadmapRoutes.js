import express from "express";
import Groq from "groq-sdk";
import dotenv from "dotenv";

// Configure dotenv
dotenv.config();
const router = express.Router();
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// Generate learning roadmap (without authentication for now)
router.post("/generate-roadmap", async (req, res) => {
  try {
    const { topic } = req.body;

    if (!topic) {
      return res.status(400).json({ error: "Topic is required" });
    }

    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: `You are an expert product strategist and professional roadmap architect with 15+ years of experience in tech project planning, stakeholder alignment, and Agile execution. Always respond with valid JSON array.`,
        },
        {
          role: "user",
          content: `Generate a detailed learning roadmap for: ${topic}.
          Format as JSON array with this exact structure: 
          [
            {
              "title": "Step title",
              "description": "Detailed description with the most important steps with what you should learn as technologies and give you where you can learn it (WebSites , youtube channel , platform )",
              "id": "unique-id",
              "estimated_time": "X hours/days"
            }
          ]
          Make sure the roadmap is practical, sequential, and includes time estimates.`,
        },
      ],
      model: "llama-3.3-70b-versatile",
      temperature: 0.7,
      max_tokens: 2000,
    });

    let aiContent = chatCompletion.choices[0]?.message?.content;

    // Clean and parse the response
    const cleanedContent = cleanAIResponse(aiContent);
    let roadmap;

    try {
      roadmap = JSON.parse(cleanedContent);

      // Validate the structure
      if (!Array.isArray(roadmap)) {
        throw new Error("Response is not an array");
      }

      // Ensure each item has required fields
      roadmap = roadmap.map((item, index) => ({
        title: item.title || `Step ${index + 1}`,
        description: item.description || "",
        id: item.id || `step-${index + 1}`,
        estimated_time: item.estimated_time || "Not specified",
      }));
    } catch (jsonErr) {
      console.error("Failed to parse AI response:", jsonErr.message);
      console.error("Raw response:", aiContent);

      return res.status(500).json({
        error: "Failed to generate valid roadmap",
        message: jsonErr.message,
      });
    }

    res.json(roadmap);
  } catch (error) {
    console.error("Roadmap generation error:", error);
    res.status(500).json({
      error: "Internal server error",
      message: error.message,
    });
  }
});

// Helper function to clean AI response
function cleanAIResponse(content) {
  if (!content) return "[]";

  // Remove markdown code blocks
  const withoutCodeBlocks = content.replace(/```(?:json)?/gi, "").trim();

  // Try to find JSON array
  const jsonMatch = withoutCodeBlocks.match(/\[\s*\{[\s\S]*?\}\s*\]/);
  if (jsonMatch) {
    return jsonMatch[0];
  }

  // If no array found, try to parse the entire content
  try {
    const parsed = JSON.parse(withoutCodeBlocks);
    return JSON.stringify(Array.isArray(parsed) ? parsed : [parsed]);
  } catch {
    return "[]";
  }
}

export default router;
