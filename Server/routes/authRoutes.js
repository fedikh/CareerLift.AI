import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import multer from "multer";
import path from "path";
import nodemailer from "nodemailer";
import validator from "validator";
import fs from "fs";
import dotenv from "dotenv";

// Configure dotenv
dotenv.config();

import { body, validationResult } from "express-validator";
import {
  pool,
  upload,
  sendEmail,
  constructFileUrl,
  authenticateJWT,
} from "../utils/config.js";

const router = express.Router();
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});
// Password reset request
router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;

    // Check if email exists
    const [users] = await pool.query(
      "SELECT * FROM Utilisateur WHERE email = ?",
      [email]
    );
    if (users.length === 0) {
      return res.status(404).json({ error: "Email not found" });
    }

    // Generate reset token (valid for 1 hour)
    const resetToken = jwt.sign(
      { email },
      process.env.JWT_SECRET || "your_secret_key",
      { expiresIn: "1h" }
    );

    // Store token in database
    await pool.query(
      "UPDATE Utilisateur SET resetToken = ?, resetTokenExpires = DATE_ADD(NOW(), INTERVAL 1 HOUR) WHERE email = ?",
      [resetToken, email]
    );

    // Send email with reset link
    const resetLink = `http://localhost:5173/reset-password?token=${resetToken}`;
    const emailSent = await sendEmail(
      email,
      "Password Reset Request",
      `Click this link to reset your password: ${resetLink}\n\nThis link will expire in 1 hour.`
    );

    if (!emailSent) {
      throw new Error("Failed to send email");
    }

    res.json({ message: "Password reset email sent" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to process password reset request" });
  }
});

// Generate and send reset code
router.post("/send-reset-code", async (req, res) => {
  try {
    const { email } = req.body;

    // Check if email exists
    const [users] = await pool.query(
      "SELECT * FROM Utilisateur WHERE email = ?",
      [email]
    );
    if (users.length === 0) {
      return res.status(404).json({ error: "Email not found" });
    }

    // Generate 6-digit code
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes expiration

    // Store code in database
    await pool.query(
      "UPDATE Utilisateur SET resetCode = ?, resetCodeExpires = ? WHERE email = ?",
      [resetCode, expiresAt, email]
    );

    // Send email with code
    const emailSent = await sendEmail(
      email,
      "Password Reset Code",
      `Your password reset code is: ${resetCode}\n\nThis code will expire in 15 minutes.`
    );

    if (!emailSent) {
      throw new Error("Failed to send email");
    }

    res.json({ message: "Reset code sent to email" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to send reset code" });
  }
});

// Verify reset code
router.post("/verify-reset-code", async (req, res) => {
  try {
    const { email, code } = req.body;

    // Check if code matches and isn't expired
    const [users] = await pool.query(
      "SELECT * FROM Utilisateur WHERE email = ? AND resetCode = ? AND resetCodeExpires > NOW()",
      [email, code]
    );

    if (users.length === 0) {
      return res.status(400).json({ error: "Invalid or expired code" });
    }

    // Generate a token for password reset (valid for 15 minutes)
    const token = jwt.sign({ email }, process.env.JWT_SECRET, {
      expiresIn: "15m",
    });

    res.json({ token });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to verify code" });
  }
});

// Reset password with token
router.post("/reset-password", async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    // Verify token
    jwt.verify(token, process.env.JWT_SECRET, async (err, decoded) => {
      if (err) {
        return res.status(400).json({ error: "Invalid or expired token" });
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, 10);

      // Update password and clear reset code
      await pool.query(
        "UPDATE Utilisateur SET motdepass = ?, resetCode = NULL, resetCodeExpires = NULL WHERE email = ?",
        [hashedPassword, decoded.email]
      );

      res.json({ message: "Password updated successfully" });
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to reset password" });
  }
});

// Candidate signup
router.post(
  "/signup/candidat",
  upload.fields([
    { name: "CV", maxCount: 1 },
    { name: "lettreMotivation", maxCount: 1 },
    { name: "imageProfil", maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      // Get all fields from request
      const {
        fullname,
        email,
        motdepass,
        telephone,
        adresse,
        TwoFactorEnable,
        dateNaissance,
        competences,
        experience,
        formation,
        disponible,
        salaireAttendu,
        langues,
        profileURL,
      } = req.body;

      // Validate required fields
      if (!fullname || fullname.trim().length < 2) {
        return res.status(400).json({
          error: "Full name is required and must be at least 2 characters",
        });
      }

      if (!validator.isEmail(email)) {
        return res.status(400).json({ error: "Invalid email address format" });
      }

      if (!motdepass || motdepass.length < 8) {
        return res
          .status(400)
          .json({ error: "Password must be at least 8 characters long" });
      }

      // Check if email exists
      const [existingUsers] = await pool.query(
        "SELECT * FROM Utilisateur WHERE email = ?",
        [email]
      );
      if (existingUsers.length > 0) {
        return res.status(400).json({ error: "Email already in use" });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(motdepass, 10);

      // Start transaction
      const conn = await pool.getConnection();
      await conn.beginTransaction();

      try {
        // Handle profile image
        let imageProfilPath = null;
        if (req.files.imageProfil && req.files.imageProfil[0]) {
          imageProfilPath = req.files.imageProfil[0].path;
        }

        // Insert into Utilisateur (with fullname)
        const [userResult] = await conn.query(
          "INSERT INTO Utilisateur (fullname, email, motdepass, telephone, adresse, imageProfil, TwoFactorEnable) VALUES (?, ?, ?, ?, ?, ?, ?)",
          [
            fullname,
            email,
            hashedPassword,
            telephone,
            adresse,
            imageProfilPath,
            TwoFactorEnable || false,
          ]
        );

        const userId = userResult.insertId;

        // Insert into Membre
        await conn.query(
          "INSERT INTO Membre (id, dateNaissance, competences, experience, formation, disponible, salaireAttendu, langues, profileURL) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
          [
            userId,
            dateNaissance,
            competences,
            experience,
            formation,
            disponible,
            salaireAttendu,
            langues,
            profileURL,
          ]
        );

        // Handle file uploads
        if (req.files.CV) {
          await conn.query(
            "INSERT INTO Fichiers (utilisateur_id, type_fichier, chemin_fichier) VALUES (?, ?, ?)",
            [userId, "CV", req.files.CV[0].path]
          );
        }

        if (req.files.lettreMotivation) {
          await conn.query(
            "INSERT INTO Fichiers (utilisateur_id, type_fichier, chemin_fichier) VALUES (?, ?, ?)",
            [userId, "LettreMotivation", req.files.lettreMotivation[0].path]
          );
        }

        await conn.commit();
        conn.release();

        // Send welcome email
        const emailSent = await sendEmail(
          email,
          "Welcome to Our Platform",
          `Hello ${fullname},\n\nThank you for registering as a candidate on our platform! Your account has been successfully created.`
        );

        res.status(201).json({
          success: true,
          message: "Candidate registered successfully",
          userId,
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

        if (error.code === "ER_DUP_ENTRY") {
          return res.status(400).json({ error: "Email already in use" });
        }
        res
          .status(500)
          .json({ error: "Registration failed", details: error.message });
      }
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({
        error: "Registration failed",
        details:
          process.env.NODE_ENV === "development" ? error.message : undefined,
      });
    }
  }
);

// Company signup
router.post(
  "/signup/entreprise",
  upload.single("imageProfil"),
  async (req, res) => {
    try {
      const {
        fullname,
        email,
        motdepass,
        telephone,
        adresse,
        TwoFactorEnable,
        secteurActivite,
        tailleEntreprise,
        description,
        sitwebURL,
      } = req.body;

      // Validate required fields
      if (!fullname || fullname.trim().length < 2) {
        return res.status(400).json({
          error: "Full name is required and must be at least 2 characters",
        });
      }

      if (!validator.isEmail(email)) {
        return res.status(400).json({ error: "Invalid email address format" });
      }

      if (!motdepass || motdepass.length < 8) {
        return res
          .status(400)
          .json({ error: "Password must be at least 8 characters long" });
      }

      // Check if email exists
      const [existingUsers] = await pool.query(
        "SELECT * FROM Utilisateur WHERE email = ?",
        [email]
      );
      if (existingUsers.length > 0) {
        return res.status(400).json({ error: "Email already in use" });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(motdepass, 10);

      // Start transaction
      const conn = await pool.getConnection();
      await conn.beginTransaction();

      try {
        // Handle profile image
        let imageProfilPath = null;
        if (req.file) {
          imageProfilPath = req.file.path;
        }

        // Insert into Utilisateur (with fullname)
        const [userResult] = await conn.query(
          "INSERT INTO Utilisateur (fullname, email, motdepass, telephone, adresse, imageProfil, TwoFactorEnable) VALUES (?, ?, ?, ?, ?, ?, ?)",
          [
            fullname,
            email,
            hashedPassword,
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

        // Send welcome email
        const emailSent = await sendEmail(
          email,
          "Welcome to Our Platform",
          `Hello ${fullname},\n\nThank you for registering your company on our platform! Your account has been successfully created.`
        );

        res.status(201).json({
          success: true,
          message: "Company registered successfully",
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

        if (error.code === "ER_DUP_ENTRY") {
          return res.status(400).json({ error: "Email already in use" });
        }
        res
          .status(500)
          .json({ error: "Registration failed", details: error.message });
      }
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({
        error: "Registration failed",
        details:
          process.env.NODE_ENV === "development" ? error.message : undefined,
      });
    }
  }
);

// Login
router.post("/login", async (req, res) => {
  try {
    const { email, motdepass } = req.body;

    // Validate input
    if (!email || !motdepass) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    // Query the database for the user
    const [users] = await pool.query(
      "SELECT u.*, m.id AS isMembre, e.id AS isEntreprise, a.id AS isAdmin FROM Utilisateur u " +
        "LEFT JOIN Membre m ON u.id = m.id " +
        "LEFT JOIN Entreprise e ON u.id = e.id " +
        "LEFT JOIN Admin a ON u.id = a.id " +
        "WHERE u.email = ?",
      [email]
    );

    if (users.length === 0) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const user = users[0];

    // Compare passwords
    const passwordMatch = await bcrypt.compare(motdepass, user.motdepass);
    if (!passwordMatch) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    // Determine user type
    let userType = "unknown";
    if (user.isAdmin) userType = "admin";
    else if (user.isMembre) userType = "membre";
    else if (user.isEntreprise) userType = "entreprise";

    // Create JWT token with user information
    const token = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        userType: userType,
        fullname: user.fullname || null,
      },
      process.env.JWT_SECRET || "your_secret_key",
      { expiresIn: "24h" }
    );

    // Send response with token and user type
    res.json({
      success: true,
      token,
      userType,
      userId: user.id,
      fullname: user.fullname,
      email: user.email,
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      error: "Login failed",
      details:
        process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

export default router;
