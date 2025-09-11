import express from "express";
import fetch from "node-fetch";

const router = express.Router();

// Get countries data from FastAPI service
router.get("/countries", async (req, res) => {
  try {
    const response = await fetch("http://localhost:8000/countries");
    if (!response.ok) {
      throw new Error("Failed to fetch countries data");
    }
    const countries = await response.json();
    res.json(countries);
  } catch (error) {
    console.error("Error fetching countries:", error);
    res.status(500).json({ error: "Failed to fetch countries data" });
  }
});

export default router;
