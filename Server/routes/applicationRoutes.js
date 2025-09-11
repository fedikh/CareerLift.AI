import express from "express";
import { body, validationResult } from "express-validator";
import { pool, authenticateJWT, constructFileUrl } from "../utils/config.js";

const router = express.Router();

// Apply for a job
router.post("/job-applications", authenticateJWT, async (req, res) => {
  try {
    const { jobOffer_id, coverLetter } = req.body;
    const userId = req.user.userId;

    console.log(
      "Application received for job ID:",
      jobOffer_id,
      "from user:",
      userId
    );

    // Check if user is a member
    const [memberCheck] = await pool.query(
      "SELECT id FROM membre WHERE id = ?",
      [userId]
    );

    if (memberCheck.length === 0) {
      return res.status(403).json({ error: "Only members can apply for jobs" });
    }

    // Check if job exists and get its status
    const [jobCheck] = await pool.query(
      `SELECT j.*, s.name as statusName 
       FROM JobOffre j 
       LEFT JOIN StatusOffre s ON j.statusOffre_id = s.id 
       WHERE j.id = ?`,
      [jobOffer_id]
    );

    if (jobCheck.length === 0) {
      console.log("Job not found with ID:", jobOffer_id);
      return res.status(404).json({ error: "Job not found" });
    }

    const job = jobCheck[0];
    console.log(
      "Job status:",
      job.statusName,
      "Status ID:",
      job.statusOffre_id
    );

    // Check if job is accepting applications
    // Only allow applications for jobs with status that indicates they're open
    const acceptingStatuses = ["PUBLISHED", "OPEN", "ACTIVE"]; // Add other status names that should accept applications
    if (!acceptingStatuses.includes(job.statusName.toUpperCase())) {
      console.log("Job not available - status:", job.statusName);
      return res.status(400).json({
        error: `Job is ${job.statusName.toLowerCase()} and not accepting applications`,
      });
    }

    // Check if job has expired
    if (job.dateExpiration && new Date(job.dateExpiration) < new Date()) {
      console.log("Job expired on:", job.dateExpiration);
      return res.status(400).json({ error: "This job posting has expired" });
    }

    // Check if already applied
    const [existingApplication] = await pool.query(
      "SELECT * FROM jobapplications WHERE jobOffer_id = ? AND member_id = ?",
      [jobOffer_id, userId]
    );

    if (existingApplication.length > 0) {
      return res
        .status(400)
        .json({ error: "You have already applied for this job" });
    }

    // Get member's CV
    const [cvFiles] = await pool.query(
      `SELECT chemin_fichier FROM Fichiers 
       WHERE utilisateur_id = ? AND type_fichier = 'CV' 
       ORDER BY date_upload DESC LIMIT 1`,
      [userId]
    );

    const cvPath = cvFiles.length > 0 ? cvFiles[0].chemin_fichier : null;

    if (!cvPath) {
      return res.status(400).json({
        error:
          "No CV found in your profile. Please upload a CV before applying.",
      });
    }

    // Create application
    const [result] = await pool.query(
      `INSERT INTO jobapplications 
       (jobOffer_id, member_id, coverLetter, cvPath, applicationDate, status) 
       VALUES (?, ?, ?, ?, NOW(), 'pending')`,
      [jobOffer_id, userId, coverLetter, cvPath]
    );

    // Increment application count
    await pool.query(
      "UPDATE JobOffre SET applicationCount = COALESCE(applicationCount, 0) + 1 WHERE id = ?",
      [jobOffer_id]
    );

    console.log("Application submitted successfully for job:", jobOffer_id);
    res.status(201).json({
      success: true,
      message: "Application submitted successfully",
      applicationId: result.insertId,
    });
  } catch (error) {
    console.error("Application submission error:", error);
    res.status(500).json({
      error: "Failed to submit application",
      details:
        process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

// Get applications for a specific job offer
router.get(
  "/job-applications/:jobOfferId",
  authenticateJWT,
  async (req, res) => {
    try {
      const { jobOfferId } = req.params;
      const userId = req.user.userId;

      // Verify the user owns the job offer
      const [jobOffers] = await pool.query(
        "SELECT entreprise_id FROM JobOffre WHERE id = ?",
        [jobOfferId]
      );

      if (jobOffers.length === 0) {
        return res.status(404).json({ error: "Job offer not found" });
      }

      if (
        jobOffers[0].entreprise_id !== userId &&
        req.user.userType !== "admin"
      ) {
        return res.sendStatus(403);
      }

      // Get applications - FIXED table name to jobapplications
      const [applications] = await pool.query(
        `SELECT 
        ja.*,
        u.fullname as memberName,
        u.email as memberEmail,
        u.telephone as memberPhone,
        m.competences as memberSkills,
        m.experience as memberExperience
       FROM jobapplications ja
       JOIN Utilisateur u ON ja.member_id = u.id
       JOIN Membre m ON ja.member_id = m.id
       WHERE ja.jobOffer_id = ?
       ORDER BY ja.applicationDate DESC`,
        [jobOfferId]
      );

      res.json(applications);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to fetch applications" });
    }
  }
);

// Update application status
router.put(
  "/job-applications/:applicationId/status",
  authenticateJWT,
  async (req, res) => {
    try {
      const { applicationId } = req.params;
      const { status } = req.body;
      const userId = req.user.userId;

      // Verify the user owns this application (through the job offer)
      const [applicationCheck] = await pool.query(
        `SELECT j.entreprise_id 
       FROM jobapplications ja
       JOIN JobOffre j ON ja.jobOffer_id = j.id
       WHERE ja.id = ?`,
        [applicationId]
      );

      if (applicationCheck.length === 0) {
        return res.status(404).json({ error: "Application not found" });
      }

      if (applicationCheck[0].entreprise_id !== userId) {
        return res.sendStatus(403);
      }

      await pool.query("UPDATE jobapplications SET status = ? WHERE id = ?", [
        status,
        applicationId,
      ]);

      res.json({ success: true, message: "Status updated successfully" });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to update status" });
    }
  }
);

// Update application notes
router.put(
  "/job-applications/:applicationId/notes",
  authenticateJWT,
  async (req, res) => {
    try {
      const { applicationId } = req.params;
      const { notes } = req.body;
      const userId = req.user.userId;

      // Verify the user owns this application (through the job offer)
      const [applicationCheck] = await pool.query(
        `SELECT j.entreprise_id 
       FROM jobapplications ja
       JOIN JobOffre j ON ja.jobOffer_id = j.id
       WHERE ja.id = ?`,
        [applicationId]
      );

      if (applicationCheck.length === 0) {
        return res.status(404).json({ error: "Application not found" });
      }

      if (applicationCheck[0].entreprise_id !== userId) {
        return res.sendStatus(403);
      }

      await pool.query("UPDATE jobapplications SET notes = ? WHERE id = ?", [
        notes,
        applicationId,
      ]);

      res.json({ success: true, message: "Notes updated successfully" });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to update notes" });
    }
  }
);

export default router;
