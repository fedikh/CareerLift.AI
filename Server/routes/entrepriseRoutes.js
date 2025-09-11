import express from "express";
import multer from "multer";
import fs from "fs";
import {
  pool,
  upload,
  constructFileUrl,
  authenticateJWT,
} from "../utils/config.js";

const router = express.Router();

// GET Entreprise Profile
router.get("/entreprise/:id", authenticateJWT, async (req, res) => {
  try {
    const userId = req.params.id;

    // Verify access
    if (req.user.userId != userId && req.user.userType !== "admin") {
      return res.sendStatus(403);
    }

    // Get base user info
    const [users] = await pool.query("SELECT * FROM Utilisateur WHERE id = ?", [
      userId,
    ]);
    if (users.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    const user = users[0];

    // Get entreprise-specific data
    const [entreprises] = await pool.query(
      "SELECT * FROM Entreprise WHERE id = ?",
      [userId]
    );
    if (entreprises.length === 0) {
      return res.status(404).json({ error: "Entreprise data not found" });
    }

    res.json({
      id: user.id,
      fullname: user.fullname,
      email: user.email,
      telephone: user.telephone,
      adresse: user.adresse,
      datecreation: user.datecreation,
      imageProfil: constructFileUrl(user.imageProfil),
      TwoFactorEnable: user.TwoFactorEnable,
      ...entreprises[0],
      userType: "entreprise",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch entreprise data" });
  }
});

// POST Create Entreprise Profile
router.post(
  "/entreprise",
  authenticateJWT,
  upload.single("imageProfil"),
  async (req, res) => {
    try {
      const {
        fullname,
        email,
        telephone,
        adresse,
        TwoFactorEnable,
        secteurActivite,
        tailleEntreprise,
        description,
        sitwebURL,
      } = req.body;

      // Validate required fields
      if (!fullname || !email || !secteurActivite) {
        return res.status(400).json({
          error: "Full name, email, and sector are required",
        });
      }

      // Start transaction
      const conn = await pool.getConnection();
      await conn.beginTransaction();

      try {
        // Handle profile image
        let imageProfilPath = null;
        if (req.file) {
          imageProfilPath = req.file.path;
        }

        // Insert into Utilisateur
        const [userResult] = await conn.query(
          "INSERT INTO Utilisateur (fullname, email, telephone, adresse, imageProfil, TwoFactorEnable) VALUES (?, ?, ?, ?, ?, ?)",
          [
            fullname,
            email,
            telephone,
            adresse,
            imageProfilPath,
            TwoFactorEnable || false,
          ]
        );

        const userId = userResult.insertId;

        // Insert into Entreprise
        await conn.query(
          "INSERT INTO Entreprise (id, secteurActivite, tailleEntreprise, description, sitwebURL) VALUES (?, ?, ?, ?, ?)",
          [userId, secteurActivite, tailleEntreprise, description, sitwebURL]
        );

        await conn.commit();
        conn.release();

        res.status(201).json({
          success: true,
          message: "Entreprise profile created successfully",
          userId,
        });
      } catch (error) {
        await conn.rollback();
        conn.release();
        console.error("Database error:", error);

        // Clean up uploaded file if transaction failed
        if (req.file && req.file.path) {
          fs.unlink(req.file.path, (err) => {
            if (err) console.error("Error cleaning up file:", err);
          });
        }

        res.status(500).json({
          error: "Profile creation failed",
          details: error.message,
        });
      }
    } catch (error) {
      console.error("Profile creation error:", error);
      res.status(500).json({
        error: "Profile creation failed",
        details:
          process.env.NODE_ENV === "development" ? error.message : undefined,
      });
    }
  }
);



// PUT Update Entreprise Profile
router.put(
  "/entreprise/:id",
  authenticateJWT,
  upload.single("imageProfil"),
  async (req, res) => {
    try {
      const userId = req.params.id;

      // Verify access
      if (req.user.userId != userId && req.user.userType !== "admin") {
        return res.sendStatus(403);
      }

      const {
        fullname,
        telephone,
        adresse,
        secteurActivite,
        tailleEntreprise,
        description,
        sitwebURL,
      } = req.body;

      // Start transaction
      const conn = await pool.getConnection();
      await conn.beginTransaction();

      try {
        // Handle profile image update
        if (req.file) {
          await conn.query(
            "UPDATE Utilisateur SET imageProfil = ? WHERE id = ?",
            [req.file.path, userId]
          );
        }

        // Update Utilisateur table
        await conn.query(
          "UPDATE Utilisateur SET fullname = ?, telephone = ?, adresse = ? WHERE id = ?",
          [fullname, telephone, adresse, userId]
        );

        // Update Entreprise table
        await conn.query(
          `UPDATE Entreprise SET 
            secteurActivite = ?, 
            tailleEntreprise = ?, 
            description = ?, 
            sitwebURL = ? 
          WHERE id = ?`,
          [secteurActivite, tailleEntreprise, description, sitwebURL, userId]
        );

        await conn.commit();
        conn.release();

        res.json({
          success: true,
          message: "Entreprise profile updated successfully",
        });
      } catch (error) {
        await conn.rollback();
        conn.release();
        console.error("Database error:", error);

        // Clean up uploaded file if transaction failed
        if (req.file && req.file.path) {
          fs.unlink(req.file.path, (err) => {
            if (err) console.error("Error cleaning up file:", err);
          });
        }

        throw error;
      }
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to update entreprise profile" });
    }
  }
);

// GET All Job Offers for an Entreprise
router.get("/entreprise/:id/joboffers", authenticateJWT, async (req, res) => {
  try {
    const entrepriseId = req.params.id;

    // Verify access
    if (req.user.userId != entrepriseId && req.user.userType !== "admin") {
      return res.sendStatus(403);
    }

    const [jobOffers] = await pool.query(
      `
      SELECT j.*, t.name as typeContrat, s.name as statusOffre
      FROM JobOffre j
      JOIN TypeContrat t ON j.typeContrat_id = t.id
      JOIN StatusOffre s ON j.statusOffre_id = s.id
      WHERE j.entreprise_id = ?
      ORDER BY j.datePublication DESC
    `,
      [entrepriseId]
    );

    res.json(jobOffers);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch job offers" });
  }
});

// GET Job Applications for a Specific Entreprise (with ID parameter)
router.get(
  "/entreprise/:id/job-applications",
  authenticateJWT,
  async (req, res) => {
    try {
      const entrepriseId = req.params.id;
      const userId = req.user.userId;

      console.log(
        "Fetching applications for entreprise:",
        entrepriseId,
        "User:",
        userId
      );

      // Verify access - user must own this entreprise profile
      if (userId != entrepriseId && req.user.userType !== "admin") {
        console.log("Access denied: User doesn't own this entreprise profile");
        return res.sendStatus(403);
      }

      // Verify the ID belongs to an entreprise
      const [entrepriseCheck] = await pool.query(
        "SELECT e.id FROM Entreprise e WHERE e.id = ?",
        [entrepriseId]
      );

      if (entrepriseCheck.length === 0) {
        console.log("Entreprise not found with ID:", entrepriseId);
        return res.status(404).json({ error: "Entreprise not found" });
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
        [entrepriseId]
      );

      console.log(
        "Found",
        applications.length,
        "applications for entreprise",
        entrepriseId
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
  }
);

// GET Job Applications for Current Entreprise (without ID parameter)
router.get(
  "/entreprise/job-applications",
  authenticateJWT,
  async (req, res) => {
    try {
      const userId = req.user.userId;
      const userType = req.user.userType;

      console.log("Fetching applications for user:", userId, "Type:", userType);

      // First, verify the user exists and is an entreprise
      const [entrepriseCheck] = await pool.query(
        "SELECT e.id FROM Entreprise e JOIN Utilisateur u ON e.id = u.id WHERE e.id = ?",
        [userId]
      );

      if (entrepriseCheck.length === 0) {
        console.log("User is not an entreprise or doesn't exist");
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

      console.log("Found", applications.length, "applications");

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
  }
);

// GET Candidate Details for Entreprise
router.get(
  "/entreprise/candidate/:candidateId",
  authenticateJWT,
  async (req, res) => {
    try {
      const { candidateId } = req.params;
      const userId = req.user.userId;
      const userType = req.user.userType;

      if (userType !== "entreprise") {
        return res
          .status(403)
          .json({ error: "Only entreprises can view candidate details" });
      }

      const [candidate] = await pool.query(
        `SELECT 
          u.id,
          u.fullname,
          u.email,
          u.telephone,
          u.adresse,
          u.imageProfil,
          u.datecreation,
          m.dateNaissance,
          m.competences,
          m.experience,
          m.formation,
          m.disponible,
          m.salaireAttendu,
          m.langues,
          m.profileURL
        FROM Utilisateur u
        JOIN Membre m ON u.id = m.id
        WHERE u.id = ?`,
        [candidateId]
      );

      if (candidate.length === 0) {
        return res.status(404).json({ error: "Candidate not found" });
      }

      // Get candidate's CV
      const [cvFiles] = await pool.query(
        `SELECT chemin_fichier, date_upload 
       FROM Fichiers 
       WHERE utilisateur_id = ? AND type_fichier = 'CV' 
       ORDER BY date_upload DESC LIMIT 1`,
        [candidateId]
      );

      // Get candidate's motivation letter
      const [motivationFiles] = await pool.query(
        `SELECT chemin_fichier, date_upload 
       FROM Fichiers 
       WHERE utilisateur_id = ? AND (type_fichier = 'Motivation Letter' OR type_fichier = 'Lettre de motivation') 
       ORDER BY date_upload DESC LIMIT 1`,
        [candidateId]
      );

      // Get all files for the candidate
      const [allFiles] = await pool.query(
        `SELECT id, type_fichier, chemin_fichier, date_upload 
       FROM Fichiers 
       WHERE utilisateur_id = ? 
       ORDER BY date_upload DESC`,
        [candidateId]
      );

      const [applications] = await pool.query(
        `SELECT 
          ja.*,
          j.titre as jobTitle,
          j.description as jobDescription,
          s.name as jobStatus
         FROM jobapplications ja
         JOIN JobOffre j ON ja.jobOffer_id = j.id
         JOIN StatusOffre s ON j.statusOffre_id = s.id
         WHERE ja.member_id = ? AND j.entreprise_id = ?
         ORDER BY ja.applicationDate DESC`,
        [candidateId, userId]
      );

      // Use constructFileUrl to format the URLs
      res.json({
        ...candidate[0],
        imageProfil: constructFileUrl(candidate[0].imageProfil),
        cvPath:
          cvFiles.length > 0
            ? constructFileUrl(cvFiles[0].chemin_fichier)
            : null,
        motivationLetterPath:
          motivationFiles.length > 0
            ? constructFileUrl(motivationFiles[0].chemin_fichier)
            : null,
        files: allFiles.map((file) => ({
          id: file.id,
          type_fichier: file.type_fichier,
          fileUrl: constructFileUrl(file.chemin_fichier),
          date_upload: file.date_upload,
        })),
        applications: applications,
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to fetch candidate details" });
    }
  }
);

export default router;
