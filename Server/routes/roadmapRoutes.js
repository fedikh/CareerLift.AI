import express from "express";

const router = express.Router();

// Initialize Groq lazily to ensure environment variables are loaded
let groq = null;
let groqInitialized = false;

const initializeGroq = () => {
  if (groqInitialized) return;

  try {
    if (
      process.env.GROQ_API_KEY &&
      process.env.GROQ_API_KEY !== "your_groq_api_key_here"
    ) {
      const Groq = require("groq-sdk").default;
      groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
      console.log("✅ GROQ client initialized successfully");
    } else {
      console.warn("⚠️  GROQ_API_KEY not configured or is placeholder value");
    }
  } catch (error) {
    console.error("❌ Failed to initialize Groq client:", error.message);
  } finally {
    groqInitialized = true;
  }
};

// Generate learning roadmap
router.post("/generate-roadmap", async (req, res) => {
  try {
    // Initialize Groq on first request
    initializeGroq();

    const { topic } = req.body;

    if (!topic) {
      return res.status(400).json({ error: "Topic is required" });
    }

    // Check if Groq is initialized and available
    if (!groq) {
      return res.status(503).json({
        error: "Roadmap generation service is currently unavailable",
        message: "AI service configuration missing or invalid",
        details:
          "Please check if GROQ_API_KEY is properly configured in the server environment",
      });
    }

    console.log(`📋 Generating roadmap for topic: ${topic}`);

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
              "description": "Detailed description with the most important steps with what you should learn as technologies and give you where you can learn it (Websites, YouTube channels, platforms)",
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

      console.log(
        `✅ Successfully generated roadmap with ${roadmap.length} steps`
      );
    } catch (jsonErr) {
      console.error("❌ Failed to parse AI response:", jsonErr.message);

      return res.status(500).json({
        error: "Failed to generate valid roadmap format",
        message: "The AI response could not be parsed correctly",
      });
    }

    res.json(roadmap);
  } catch (error) {
    console.error("❌ Roadmap generation error:", error.message);

    // Handle specific Groq API errors
    if (
      error.message.includes("API key") ||
      error.message.includes("authentication")
    ) {
      return res.status(500).json({
        error: "AI service authentication failed",
        message: "Please check the API key configuration",
      });
    }

    if (error.message.includes("fetch") || error.message.includes("network")) {
      return res.status(500).json({
        error: "Network error",
        message: "Failed to connect to AI service",
      });
    }

    res.status(500).json({
      error: "Internal server error during roadmap generation",
      message: "Please try again later",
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

// Health check endpoint to verify API key status
router.get("/status", (req, res) => {
  initializeGroq(); // Ensure initialization check

  const status = {
    service: "Roadmap Generation",
    enabled: !!groq,
    hasApiKey: !!(
      process.env.GROQ_API_KEY &&
      process.env.GROQ_API_KEY !== "your_groq_api_key_here"
    ),
    apiKeyLength: process.env.GROQ_API_KEY
      ? process.env.GROQ_API_KEY.length
      : 0,
    apiKeyIsPlaceholder: process.env.GROQ_API_KEY === "your_groq_api_key_here",
    status: groq ? "Operational" : "Disabled - Missing or invalid API Key",
    timestamp: new Date().toISOString(),
  };

  res.json(status);
});

export default router;
