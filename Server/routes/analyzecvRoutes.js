import express from "express";
import multer from "multer";
import FormData from "form-data";
import fetch from "node-fetch";
import fs from "fs";
import { upload } from "../utils/config.js";

const router = express.Router();

// Resume Analyzer API Integration
router.post("/analyze-cv", upload.single("cv_file"), async (req, res) => {
  try {
    const { country, region, city } = req.body;

    if (!req.file) {
      return res.status(400).json({ error: "CV file is required" });
    }

    // Create form data for FastAPI
    const formData = new FormData();
    formData.append("cv_file", fs.createReadStream(req.file.path), {
      filename: req.file.originalname,
      contentType: req.file.mimetype,
    });
    formData.append("country", country || "US");
    if (region) formData.append("region", region);
    if (city) formData.append("city", city);

    // Forward the request to the FastAPI service
    const response = await fetch("http://localhost:8000/analyze-cv", {
      method: "POST",
      body: formData,
      headers: formData.getHeaders(),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("FastAPI error:", response.status, errorText);
      throw new Error(
        `FastAPI service returned ${response.status}: ${errorText}`
      );
    }

    const result = await response.json();

    // Clean up the uploaded file
    fs.unlinkSync(req.file.path);

    res.json(result);
  } catch (error) {
    console.error("CV analysis error:", error);

    // Clean up file if it exists
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.status(500).json({
      error: "Failed to analyze CV",
      details:
        process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

export default router;
