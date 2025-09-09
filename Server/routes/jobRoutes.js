import express from "express";
import { body, validationResult } from "express-validator";
import { pool } from "../config/database.js";
import { authenticateJWT } from "../middleware/auth.js";
import { constructFileUrl } from "../utils/fileUtils.js";

const router = express.Router();

// Get all job offers with filters
router.get("/", authenticateJWT, async (req, res) => {
  try {
    const {
      title,
      location,
      contractType,
      companyName,
      page = 1,
      limit = 10,
    } = req.query;

    let query = `
      SELECT 
        j.*, 
        t.name as typeContrat,
        u.fullname as companyName,
        u.imageProfil as companyLogo,
        e.secteurActivite as companySector
      FROM JobOffre j
      LEFT JOIN TypeContrat t ON j.typeContrat_id = t.id
      LEFT JOIN Utilisateur u ON j.entreprise_id = u.id
      LEFT JOIN Entreprise e ON j.entreprise_id = e.id
      WHERE 1=1
    `;

    let countQuery = `
      SELECT COUNT(*) as total
      FROM JobOffre j
      WHERE 1=1
    `;

    const queryParams = [];
    const countParams = [];

    // Add filters
    if (title && title.trim() !== "") {
      query += " AND j.titre LIKE ?";
      countQuery += " AND j.titre LIKE ?";
      queryParams.push(`%${title}%`);
      countParams.push(`%${title}%`);
    }

    if (location && location.trim() !== "") {
      query += " AND j.localisation LIKE ?";
      countQuery += " AND j.localisation LIKE ?";
      queryParams.push(`%${location}%`);
      countParams.push(`%${location}%`);
    }

    if (contractType && contractType.trim() !== "") {
      query += " AND t.name = ?";
      countQuery +=
        " AND j.typeContrat_id IN (SELECT id FROM TypeContrat WHERE name = ?)";
      queryParams.push(contractType);
      countParams.push(contractType);
    }

    if (companyName && companyName.trim() !== "") {
      query += " AND u.fullname LIKE ?";
      countQuery +=
        " AND j.entreprise_id IN (SELECT id FROM Utilisateur WHERE fullname LIKE ?)";
      queryParams.push(`%${companyName}%`);
      countParams.push(`%${companyName}%`);
    }

    // Add pagination
    const offset = (page - 1) * limit;
    query += " ORDER BY j.datePublication DESC LIMIT ? OFFSET ?";
    queryParams.push(parseInt(limit), offset);

    // Get total count
    const [countResult] = await pool.query(countQuery, countParams);
    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    // Get job offers
    const [jobOffers] = await pool.query(query, queryParams);

    // Convert image paths to URLs
    const jobOffersWithImageUrls = jobOffers.map((job) => ({
      ...job,
      companyLogo: job.companyLogo ? constructFileUrl(job.companyLogo) : null,
    }));

    res.json({
      jobOffers: jobOffersWithImageUrls,
      pagination: {
        currentPage: parseInt(page),
        totalPages,
        totalItems: total,
        itemsPerPage: parseInt(limit),
      },
    });
  } catch (error) {
    console.error("Error in /api/joboffers:", error);
    res.status(500).json({
      error: "Failed to fetch job offers",
      details: error.message,
      sqlMessage: error.sqlMessage,
    });
  }
});

// Get contract types
router.get("/contract-types", authenticateJWT, async (req, res) => {
  try {
    const [types] = await pool.query("SELECT * FROM TypeContrat");
    res.json(types);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch contract types" });
  }
});

// Create a new job offer
router.post(
  "/",
  authenticateJWT,
  [
    body("titre").notEmpty().withMessage("Title is required"),
    body("description").notEmpty().withMessage("Description is required"),
    body("typeContrat_id").isInt().withMessage("Invalid contract type"),
  ],
  async (req, res) => {
    try {
      // Validate input
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      // Only entreprises can post job offers
      if (req.user.userType !== "entreprise") {
        return res
          .status(403)
          .json({ error: "Only entreprises can post job offers" });
      }

      const {
        titre,
        description,
        competencesRequises,
        experienceRequise,
        typeContrat_id,
        salaire,
        localisation,
        dateExpiration,
        niveauEtude,
        advantages,
        statusOffre_id = 1,
      } = req.body;

      // Insert job offer
      const [result] = await pool.query(
        `INSERT INTO JobOffre (
          titre, description, competencesRequises, experienceRequise,
          typeContrat_id, salaire, localisation, dateExpiration,
          statusOffre_id, niveauEtude, advantages, entreprise_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          titre,
          description,
          competencesRequises,
          experienceRequise,
          typeContrat_id,
          salaire,
          localisation,
          dateExpiration,
          statusOffre_id,
          niveauEtude,
          advantages,
          req.user.userId,
        ]
      );

      res.status(201).json({
        success: true,
        message: "Job offer created successfully",
        jobOfferId: result.insertId,
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to create job offer" });
    }
  }
);

// Get single job offer details
router.get("/:id", authenticateJWT, async (req, res) => {
  try {
    const jobOfferId = req.params.id;
    const userId = req.user.userId;

    const [jobOffers] = await pool.query(
      `
      SELECT j.*, t.name as typeContrat, s.name as statusOffre
      FROM JobOffre j
      JOIN TypeContrat t ON j.typeContrat_id = t.id
      JOIN StatusOffre s ON j.statusOffre_id = s.id
      WHERE j.id = ?
    `,
      [jobOfferId]
    );

    if (jobOffers.length === 0) {
      return res.status(404).json({ error: "Job offer not found" });
    }

    const jobOffer = jobOffers[0];

    // Verify ownership
    if (jobOffer.entreprise_id !== userId && req.user.userType !== "admin") {
      return res.sendStatus(403);
    }

    res.json(jobOffer);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch job offer" });
  }
});

// Get job details for members (with company info)
router.get("/member/:id", authenticateJWT, async (req, res) => {
  try {
    const jobOfferId = req.params.id;

    const [jobOffers] = await pool.query(
      `
      SELECT 
        j.*, 
        t.name as typeContrat, 
        s.name as statusOffre,
        u.fullname as companyName,
        u.imageProfil as companyLogo,
        u.telephone as companyPhone,
        u.adresse as companyAddress,
        u.email as companyEmail,
        e.secteurActivite as companySector,
        e.tailleEntreprise as companySize,
        e.description as companyDescription,
        e.sitwebURL as companyWebsite,
        u.datecreation as companyFoundedDate,
        (SELECT COUNT(*) FROM JobApplications WHERE jobOffer_id = j.id) as applicationCount
      FROM JobOffre j
      LEFT JOIN TypeContrat t ON j.typeContrat_id = t.id
      LEFT JOIN StatusOffre s ON j.statusOffre_id = s.id
      LEFT JOIN Utilisateur u ON j.entreprise_id = u.id
      LEFT JOIN Entreprise e ON j.entreprise_id = e.id
      WHERE j.id = ?
    `,
      [jobOfferId]
    );

    if (jobOffers.length === 0) {
      return res.status(404).json({ error: "Job offer not found" });
    }

    const jobOffer = jobOffers[0];

    // Convert image path to URL
    jobOffer.companyLogo = jobOffer.companyLogo
      ? constructFileUrl(jobOffer.companyLogo)
      : null;

    res.json(jobOffer);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch job offer details" });
  }
});

// Update job offer
router.put(
  "/:id",
  authenticateJWT,
  [
    body("titre").notEmpty().withMessage("Title is required"),
    body("description").notEmpty().withMessage("Description is required"),
    body("typeContrat_id").isInt().withMessage("Invalid contract type"),
  ],
  async (req, res) => {
    try {
      // Validate input
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const jobOfferId = req.params.id;
      const userId = req.user.userId;

      // Verify ownership
      const [existingOffers] = await pool.query(
        "SELECT entreprise_id FROM JobOffre WHERE id = ?",
        [jobOfferId]
      );

      if (existingOffers.length === 0) {
        return res.status(404).json({ error: "Job offer not found" });
      }

      if (
        existingOffers[0].entreprise_id !== userId &&
        req.user.userType !== "admin"
      ) {
        return res.sendStatus(403);
      }

      const {
        titre,
        description,
        competencesRequises,
        experienceRequise,
        typeContrat_id,
        salaire,
        localisation,
        dateExpiration,
        niveauEtude,
        advantages,
        statusOffre_id,
      } = req.body;

      await pool.query(
        `UPDATE JobOffre SET
          titre = ?,
          description = ?,
          competencesRequises = ?,
          experienceRequise = ?,
          typeContrat_id = ?,
          salaire = ?,
          localisation = ?,
          dateExpiration = ?,
          statusOffre_id = ?,
          niveauEtude = ?,
          advantages = ?
        WHERE id = ?`,
        [
          titre,
          description,
          competencesRequises,
          experienceRequise,
          typeContrat_id,
          salaire,
          localisation,
          dateExpiration,
          statusOffre_id,
          niveauEtude,
          advantages,
          jobOfferId,
        ]
      );

      res.json({
        success: true,
        message: "Job offer updated successfully",
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to update job offer" });
    }
  }
);

// Delete job offer
router.delete("/:id", authenticateJWT, async (req, res) => {
  try {
    const jobOfferId = req.params.id;
    const userId = req.user.userId;

    // Verify ownership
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

    await pool.query("DELETE FROM JobOffre WHERE id = ?", [jobOfferId]);

    res.json({ success: true, message: "Job offer deleted successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to delete job offer" });
  }
});

export default router;
