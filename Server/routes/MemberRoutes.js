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

// GET Member Profile
router.get("/member/:id", authenticateJWT, async (req, res) => {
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

    // Get member-specific data
    const [membres] = await pool.query("SELECT * FROM Membre WHERE id = ?", [
      userId,
    ]);
    if (membres.length === 0) {
      return res.status(404).json({ error: "Member data not found" });
    }

    // Get files
    const [files] = await pool.query(
      "SELECT * FROM Fichiers WHERE utilisateur_id = ?",
      [userId]
    );

    // Construct response with proper URLs
    res.json({
      id: user.id,
      fullname: user.fullname,
      email: user.email,
      telephone: user.telephone,
      adresse: user.adresse,
      datecreation: user.datecreation,
      imageProfil: constructFileUrl(user.imageProfil),
      TwoFactorEnable: user.TwoFactorEnable,
      ...membres[0],
      files: files.map((file) => ({
        ...file,
        fileUrl: constructFileUrl(file.chemin_fichier),
      })),
      userType: "membre",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch member data" });
  }
});

// PUT Update Member Profile
router.put(
  "/member/:id",
  authenticateJWT,
  upload.fields([
    { name: "imageProfil", maxCount: 1 },
    { name: "CV", maxCount: 1 },
    { name: "lettreMotivation", maxCount: 1 },
  ]),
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
        dateNaissance,
        competences,
        experience,
        formation,
        disponible,
        salaireAttendu,
        langues,
        profileURL,
      } = req.body;

      // Start transaction
      const conn = await pool.getConnection();
      await conn.beginTransaction();

      try {
        // Handle profile image update
        let imageProfilPath = null;
        if (req.files.imageProfil && req.files.imageProfil[0]) {
          imageProfilPath = req.files.imageProfil[0].path;
          await conn.query(
            "UPDATE Utilisateur SET imageProfil = ? WHERE id = ?",
            [imageProfilPath, userId]
          );
        }

        // Update Utilisateur table
        await conn.query(
          "UPDATE Utilisateur SET fullname = ?, telephone = ?, adresse = ? WHERE id = ?",
          [fullname, telephone, adresse, userId]
        );

        // Update Membre table
        await conn.query(
          `UPDATE Membre SET 
            dateNaissance = ?, 
            competences = ?, 
            experience = ?, 
            formation = ?, 
            disponible = ?, 
            salaireAttendu = ?, 
            langues = ?, 
            profileURL = ? 
          WHERE id = ?`,
          [
            dateNaissance,
            competences,
            experience,
            formation,
            disponible,
            salaireAttendu,
            langues,
            profileURL,
            userId,
          ]
        );

        // Handle CV update
        if (req.files.CV && req.files.CV[0]) {
          // Delete old CV if exists
          await conn.query(
            "DELETE FROM Fichiers WHERE utilisateur_id = ? AND type_fichier = 'CV'",
            [userId]
          );
          // Insert new CV
          await conn.query(
            "INSERT INTO Fichiers (utilisateur_id, type_fichier, chemin_fichier) VALUES (?, ?, ?)",
            [userId, "CV", req.files.CV[0].path]
          );
        }

        // Handle Motivation Letter update
        if (req.files.lettreMotivation && req.files.lettreMotivation[0]) {
          // Delete old motivation letter if exists
          await conn.query(
            "DELETE FROM Fichiers WHERE utilisateur_id = ? AND type_fichier = 'LettreMotivation'",
            [userId]
          );
          // Insert new motivation letter
          await conn.query(
            "INSERT INTO Fichiers (utilisateur_id, type_fichier, chemin_fichier) VALUES (?, ?, ?)",
            [userId, "LettreMotivation", req.files.lettreMotivation[0].path]
          );
        }

        await conn.commit();
        conn.release();

        res.json({
          success: true,
          message: "Member profile updated successfully",
        });
      } catch (error) {
        await conn.rollback();
        conn.release();
        console.error("Database error:", error);

        // Clean up uploaded files if transaction failed
        if (req.files) {
          Object.values(req.files).forEach((fileArray) => {
            if (fileArray && fileArray[0] && fileArray[0].path) {
              fs.unlink(fileArray[0].path, (err) => {
                if (err) console.error("Error cleaning up file:", err);
              });
            }
          });
        }

        throw error;
      }
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to update member profile" });
    }
  }
);

// GET Job Details for Members
router.get("/member/joboffers/:id", authenticateJWT, async (req, res) => {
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

// GET Job Applications for a Specific Member
router.get(
  "/member/job-applications/:id",
  authenticateJWT,
  async (req, res) => {
    try {
      const requestedUserId = req.params.id;
      const userId = req.user.userId;
      const userType = req.user.userType;

      console.log(
        "Fetching applications for member:",
        requestedUserId,
        "Requested by:",
        userId
      );

      // Verify the requesting user has permission (either admin or the user themselves)
      if (requestedUserId != userId && userType !== "admin") {
        console.log("Access denied: User doesn't have permission");
        return res.status(403).json({ error: "Access denied" });
      }

      // Verify the requested user is a member
      const [memberCheck] = await pool.query(
        "SELECT id FROM Membre WHERE id = ?",
        [requestedUserId]
      );

      if (memberCheck.length === 0) {
        console.log("Requested user is not a member");
        return res.status(404).json({ error: "Member not found" });
      }

      // Get applications with job and company details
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
          j.localisation as jobLocation,
          j.salaire as jobSalary,
          u.fullname as entrepriseName,
          u.imageProfil as entrepriseLogo,
          t.name as contractType,
          s.name as jobStatus
        FROM jobapplications ja
        JOIN JobOffre j ON ja.jobOffer_id = j.id
        JOIN Utilisateur u ON j.entreprise_id = u.id
        LEFT JOIN TypeContrat t ON j.typeContrat_id = t.id
        LEFT JOIN StatusOffre s ON j.statusOffre_id = s.id
        WHERE ja.member_id = ?
        ORDER BY ja.applicationDate DESC`,
        [requestedUserId]
      );

      console.log(
        "Found",
        applications.length,
        "applications for member",
        requestedUserId
      );

      // Convert file paths to proper URLs
      const applicationsWithUrls = applications.map((app) => ({
        ...app,
        cvPath: app.cvPath ? constructFileUrl(app.cvPath) : null,
        entrepriseLogo: app.entrepriseLogo
          ? constructFileUrl(app.entrepriseLogo)
          : null,
      }));

      res.json(applicationsWithUrls);
    } catch (error) {
      console.error("Error fetching member applications:", error);
      res.status(500).json({
        error: "Failed to fetch applications",
        details:
          process.env.NODE_ENV === "development" ? error.message : undefined,
      });
    }
  }
);

export default router;
