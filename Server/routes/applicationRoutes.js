import express from "express";
import { pool } from "../config/database.js";
import { authenticateJWT } from "../middleware/auth.js";
import { constructFileUrl } from "../utils/fileUtils.js";

const router = express.Router();

// Apply for a job
router.post("/", authenticateJWT, async (req, res) => {
  try {
    const { jobOffer_id, coverLetter } = req.body;
    const userId = req.user.userId;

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
      return res.status(404).json({ error: "Job not found" });
    }

    const job = jobCheck[0];

    // Check if job is accepting applications
    const acceptingStatuses = ["PUBLISHED", "OPEN", "ACTIVE"];
    if (!acceptingStatuses.includes(job.statusName.toUpperCase())) {
      return res.status(400).json({
        error: `Job is ${job.statusName.toLowerCase()} and not accepting applications`,
      });
    }

    // Check if job has expired
    if (job.dateExpiration && new Date(job.dateExpiration) < new Date()) {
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
      [jobOfferId]
    );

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

// Get job applications for a specific job offer
router.get("/:jobOfferId", authenticateJWT, async (req, res) => {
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

    // Get applications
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
});

// Get all job applications for an entreprise (without ID parameter)
router.get("/", authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.userId;
    const userType = req.user.userType;

    if (userType !== "entreprise") {
      return res
        .status(403)
        .json({ error: "Only entreprises can view applications" });
    }

    // Verify the user exists and is an entreprise
    const [entrepriseCheck] = await pool.query(
      "SELECT e.id FROM Entreprise e JOIN Utilisateur u ON e.id = u.id WHERE e.id = ?",
      [userId]
    );

    if (entrepriseCheck.length === 0) {
      return res
        .status(403)
        .json({ error: "Only entreprises can view applications" });
    }

    // Get applications for all jobs posted by this entreprise
    const [applications] = await pool.query(
      `SELECT 
        ja.id,
        ja.jobOffer_id,
        ja.member_id,
        ja.coverLetter,
        ja.cvPath,
        ja.applicationDate,
        ja.status,
        ja.notes,
        j.titre as jobTitle,
        j.description as jobDescription,
        u.fullname as memberName,
        u.email as memberEmail,
        u.telephone as memberPhone,
        u.imageProfil as memberImage,
        m.competences as memberSkills,
        m.experience as memberExperience,
        m.formation as memberEducation
      FROM jobapplications ja
      JOIN JobOffre j ON ja.jobOffer_id = j.id
      JOIN Utilisateur u ON ja.member_id = u.id
      JOIN Membre m ON ja.member_id = m.id
      WHERE j.entreprise_id = ?
      ORDER BY ja.applicationDate DESC`,
      [userId]
    );

    // Convert file paths to proper URLs
    const applicationsWithUrls = applications.map((app) => ({
      ...app,
      cvPath: app.cvPath ? constructFileUrl(app.cvPath) : null,
      memberImage: app.memberImage ? constructFileUrl(app.memberImage) : null,
    }));

    res.json(applicationsWithUrls);
  } catch (error) {
    console.error("Error fetching applications:", error);
    res.status(500).json({
      error: "Failed to fetch applications",
      details:
        process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

// Update application status
router.put("/:applicationId/status", authenticateJWT, async (req, res) => {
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
});

// Update application notes
router.put("/:applicationId/notes", authenticateJWT, async (req, res) => {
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
});

export default router;
