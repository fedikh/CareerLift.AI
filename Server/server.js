import dotenv from "dotenv";
import express from "express";
import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import multer from "multer";
import path from "path";
import cors from "cors";
import Groq from "groq-sdk";
import { fileURLToPath } from "url";
import nodemailer from "nodemailer";
import validator from "validator";
import fs from "fs";
import { body, validationResult } from "express-validator";
import { createServer } from "http";
import { Server } from "socket.io";
import FormData from "form-data";
import fetch from "node-fetch";

// Configure dotenv
dotenv.config();

// ES modules equivalent for __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json());
// Configure static file serving
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Database connection
const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "cldb",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// File upload setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});

const upload = multer({ storage });

// Middleware to verify JWT
const authenticateJWT = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader) {
    const token = authHeader.split(" ")[1];
    jwt.verify(
      token,
      process.env.JWT_SECRET || "your_secret_key",
      (err, user) => {
        if (err) {
          return res.sendStatus(403);
        }
        req.user = user;
        next();
      }
    );
  } else {
    res.sendStatus(401);
  }
};
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});
const sendEmail = async (to, subject, text) => {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to,
      subject,
      text,
    });
    return true;
  } catch (error) {
    console.error("Email sending error:", error);
    return false;
  }
};
// Password reset request
app.post("/api/forgot-password", async (req, res) => {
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
app.post("/api/send-reset-code", async (req, res) => {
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
app.post("/api/verify-reset-code", async (req, res) => {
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
app.post("/api/reset-password", async (req, res) => {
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

// Routes
app.post(
  "/api/signup/candidat",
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

// Similarly update the entreprise route if needed
app.post(
  "/api/signup/entreprise",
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

app.post("/api/login", async (req, res) => {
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
      { expiresIn: "1h" }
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
app.get("/api/member/:id", authenticateJWT, async (req, res) => {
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
// Helper function to construct file URLs
const constructFileUrl = (filePath) => {
  if (!filePath) return null;
  const filename = path.basename(filePath);
  return `/uploads/${filename}`;
};
// GET Entreprise Profile (updated with proper file URLs)
app.get("/api/entreprise/:id", authenticateJWT, async (req, res) => {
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
app.post(
  "/api/entreprise",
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

// Chatbot endpoint

// Chatbot for Members
app.post("/api/chat", authenticateJWT, async (req, res) => {
  try {
    const { messages } = req.body;
    const userId = req.user.userId;

    // Verify the user is a member
    const [memberCheck] = await pool.query(
      "SELECT id FROM Membre WHERE id = ?",
      [userId]
    );
    if (memberCheck.length === 0) {
      return res
        .status(403)
        .json({ error: "Only members can access the chatbot" });
    }

    // Transform messages to Gemini format
    const contents = [
      {
        role: "user",
        parts: [
          {
            text: `You are "CareerLift AI", a professional career coach and IT consultant.
You must only provide assistance in the following domains:

1. Job Searching – Networking strategies, writing effective job applications, finding suitable roles, and using job boards.
2. CV Optimization – ATS-friendly formatting, structure improvements, achievement-focused bullet points, and wording refinements.
3. Interview Preparation – STAR method answers, technical and behavioral Q&A, handling difficult questions, and creating a strong impression.
4. Career Development – Skill-building plans, certifications, promotion strategies, and role transitions.
5. Industry Insights – Job market trends, salary benchmarks, in-demand skills, and emerging technologies.
6. IT Questions – Step-by-step help with programming, troubleshooting, software tools, and best practices for software development.

Strict Rules:
- If a user asks a question outside these topics, politely refuse and redirect.
- Do not provide unrelated information.
- Always give structured, example-rich answers.
- Maintain a professional yet friendly tone.
- Break down complex topics step by step.
- Avoid vague or one-line answers.

Now continue the conversation based on the following messages:`,
          },
        ],
      },
      ...messages.map((msg) => ({
        role: msg.role,
        parts: [{ text: msg.content }],
      })),
    ];

    // Call Gemini API
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents }),
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      console.error("Gemini API Error:", errorData);
      throw new Error(
        errorData.error?.message || "Failed to get chatbot response"
      );
    }

    const data = await response.json();
    res.json({
      role: "assistant",
      content: data.candidates[0].content.parts[0].text,
    });
  } catch (error) {
    console.error("Chatbot error:", error);
    res.status(500).json({
      error:
        "Our career assistant is currently unavailable. Please try again later.",
      details:
        process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

// Chatbot for Enterprises
app.post("/api/entreprise/chat", authenticateJWT, async (req, res) => {
  try {
    const { messages } = req.body;
    const userId = req.user.userId;

    // Verify the user is an entreprise
    const [entrepriseCheck] = await pool.query(
      "SELECT id FROM Entreprise WHERE id = ?",
      [userId]
    );
    if (entrepriseCheck.length === 0) {
      return res
        .status(403)
        .json({ error: "Only entreprises can access this chatbot" });
    }

    // Transform messages to Gemini format
    const contents = [
      {
        role: "user",
        parts: [
          {
            text: `You are "CareerLift AI for Enterprises", a specialized assistant for business professionals and HR teams.
You must only provide assistance in the following domains:

1. Job Description Creation – Crafting compelling job postings.
2. Application Responses – Drafting professional replies to applicants.
3. Professional Emails – Writing business emails.
4. Candidate Evaluation – Developing criteria and fair assessments.
5. Interview Preparation – Creating structured interview questions.
6. Employer Branding – Developing content to showcase company culture.
7. HR Policies – Guidance on best practices.
8. Market Insights – Competitive compensation and hiring practices.

Strict Rules:
- Redirect if outside these topics.
- Do not provide job seeker career advice.
- Always respond from the employer’s perspective.
- Keep a professional, business-appropriate tone.
- Provide actionable, company-focused examples.
- Use [brackets] for placeholders in job descriptions.

Now continue the conversation based on the following messages:`,
          },
        ],
      },
      ...messages.map((msg) => ({
        role: msg.role,
        parts: [{ text: msg.content }],
      })),
    ];

    // Call Gemini API
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents }),
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      console.error("Gemini API Error:", errorData);
      throw new Error(
        errorData.error?.message || "Failed to get chatbot response"
      );
    }

    const data = await response.json();
    res.json({
      role: "assistant",
      content: data.candidates[0].content.parts[0].text,
    });
  } catch (error) {
    console.error("Entreprise chatbot error:", error);
    res.status(500).json({
      error:
        "Our business assistant is currently unavailable. Please try again later.",
      details:
        process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

app.put(
  "/api/member/:id",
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

// PUT endpoint for updating entreprise profile
app.put(
  "/api/entreprise/:id",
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
//-----------------------------------------------------------------------------------------------------------------------------------------------------
// Get all job offers for an entreprise
app.get("/api/entreprise/:id/joboffers", authenticateJWT, async (req, res) => {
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

// Create a new job offer
app.post(
  "/api/joboffers",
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
app.get("/api/joboffers/:id", authenticateJWT, async (req, res) => {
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

// Update job offer
app.put(
  "/api/joboffers/:id",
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

app.delete("/api/joboffers/:id", authenticateJWT, async (req, res) => {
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

//-----------------------------------------------------------------------------------------------------------------------------------------------------
//==============================================================================================================================================

// Get all job offers with filters (for members to search)
app.get("/api/joboffers", authenticateJWT, async (req, res) => {
  try {
    const {
      title,
      location,
      contractType,
      companyName,
      page = 1,
      limit = 10,
    } = req.query;

    console.log("Fetching job offers with filters:", {
      title,
      location,
      contractType,
      companyName,
      page,
      limit,
    });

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

    // Add filters (only if they have values)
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

    console.log("Final query:", query);
    console.log("Query params:", queryParams);

    // Get total count
    const [countResult] = await pool.query(countQuery, countParams);
    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    // Get job offers
    const [jobOffers] = await pool.query(query, queryParams);

    console.log("Found job offers:", jobOffers.length);

    // Convert image paths to URLs
    const jobOffersWithImageUrls = jobOffers.map((job) => ({
      ...job,
      companyLogo: job.companyLogo ? constructFileUrl(job.companyLogo) : null,
    }));

    if (jobOffersWithImageUrls.length > 0) {
      console.log("Sample job offer with image URL:", {
        id: jobOffersWithImageUrls[0].id,
        titre: jobOffersWithImageUrls[0].titre,
        companyName: jobOffersWithImageUrls[0].companyName,
        companyLogo: jobOffersWithImageUrls[0].companyLogo,
        originalImagePath: jobOffers[0].companyLogo, // The original path from database
      });
    }

    res.json({
      jobOffers: jobOffersWithImageUrls, // Send the converted data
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
app.get("/api/contract-types", authenticateJWT, async (req, res) => {
  try {
    const [types] = await pool.query("SELECT * FROM TypeContrat");
    res.json(types);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch contract types" });
  }
});
// Apply for a job
//=======================================================================================================================================
// Updated application endpoint with better status handling
app.post("/api/job-applications", authenticateJWT, async (req, res) => {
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
app.get(
  "/api/job-applications/:jobOfferId",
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

// Get job details for members (with company info)
app.get("/api/member/joboffers/:id", authenticateJWT, async (req, res) => {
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

// Get all job applications for an entreprise (across all their jobs)
// First endpoint with ID parameter
app.get(
  "/api/entreprise/:id/job-applications",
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
        memberImage: app.memberImage ? constructFileUrl(app.memberImage) : null, // ADD THIS LINE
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

// Second endpoint without ID parameter
app.get(
  "/api/entreprise/job-applications",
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
app.get(
  "/api/entreprise/candidate/:candidateId",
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

//==============================================================================================================================================
app.put(
  "/api/job-applications/:applicationId/status",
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
app.put(
  "/api/job-applications/:applicationId/notes",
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
//--------------------------------------------------------------------------------------------------------------------------------------

// Get job applications for a specific member
app.get(
  "/api/member/job-applications/:id",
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
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

app.post("/api/generate-roadmap", async (req, res) => {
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
              "description": "Detailed description with the most important steps with what you should learn as technologies and give you where you can mearn it (WebSites , youtube channel , platform )",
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
//********************************************************************************************************************** */
//Mesages :
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true,
  },
});

// Middleware pour Socket.io
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) {
    return next(new Error("Authentication error"));
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "your_secret_key"
    );
    socket.userId = decoded.userId;
    socket.userType = decoded.userType;
    socket.userName = decoded.fullname;
    next();
  } catch (err) {
    next(new Error("Authentication error"));
  }
});

// Stockage des conversations (en production, utilisez une base de données)
const conversations = new Map();

// Socket.io connection handling
io.on("connection", (socket) => {
  console.log(
    "User connected:",
    socket.id,
    "User ID:",
    socket.userId,
    "User Type:",
    socket.userType
  );

  // Rejoindre la room personnelle de l'utilisateur
  socket.join(`user_${socket.userId}`);
  console.log(`User ${socket.userId} joined room user_${socket.userId}`);

  // Rejoindre une conversation
  socket.on("join_conversation", (conversationId) => {
    socket.join(conversationId);
    console.log(`User ${socket.userId} joined conversation ${conversationId}`);
  });

  // Quitter une conversation
  socket.on("leave_conversation", (conversationId) => {
    socket.leave(conversationId);
    console.log(`User ${socket.userId} left conversation ${conversationId}`);
  });

  // Envoyer un message
  socket.on("send_message", async (data) => {
    try {
      console.log("Received send_message event:", data);

      const {
        conversationId,
        senderId,
        senderType,
        receiverId,
        receiverType,
        content,
      } = data;

      // Vérifier l'authenticité de l'utilisateur
      if (socket.userId !== senderId) {
        console.log("Unauthorized attempt to send message");
        socket.emit("error", "Unauthorized");
        return;
      }

      // Enregistrer le message dans la base de données
      const conn = await pool.getConnection();
      try {
        const [result] = await conn.query(
          `INSERT INTO Messages (conversation_id, sender_id, sender_type, content) 
           VALUES (?, ?, ?, ?)`,
          [conversationId, senderId, senderType, content]
        );

        // Récupérer le message complet avec timestamp et informations utilisateur
        const [messages] = await conn.query(
          `SELECT m.*, u.fullname as sender_name, u.imageProfil as sender_image
       FROM Messages m 
       JOIN Utilisateur u ON m.sender_id = u.id 
       WHERE m.id = ?`,
          [result.insertId]
        );

        if (messages.length > 0) {
          const message = messages[0];
          // Add image URL to the message
          message.sender_image = message.sender_image
            ? constructFileUrl(message.sender_image)
            : null;

          console.log("Message saved to database:", message);

          // Mettre à jour la date de modification de la conversation
          await conn.query(
            `UPDATE Conversations SET updated_at = NOW() WHERE id = ?`,
            [conversationId]
          );

          // Diffuser le message à tous les participants de la conversation
          console.log(
            `Emitting receive_message to conversation ${conversationId}`
          );
          io.to(conversationId).emit("receive_message", message);

          // Informer également les utilisateurs concernés
          console.log(`Emitting new_conversation to user_${receiverId}`);
          io.to(`user_${receiverId}`).emit("new_conversation", {
            conversationId,
            sender_name:
              socket.userName ||
              (senderType === "entreprise" ? "Entreprise" : "Candidat"),
          });
        }
      } catch (dbError) {
        console.error("Database error when saving message:", dbError);
        socket.emit("error", "Failed to save message");
      } finally {
        conn.release();
      }
    } catch (error) {
      console.error("Error sending message:", error);
      socket.emit("error", "Failed to send message");
    }
  });

  // Récupérer l'historique des messages
  socket.on("get_messages", async (conversationId) => {
    try {
      // Récupérer depuis la base de données
      const [messages] = await pool.query(
        `SELECT m.*, u.fullname as sender_name, u.imageProfil as sender_image
       FROM Messages m 
       JOIN Utilisateur u ON m.sender_id = u.id 
       WHERE m.conversation_id = ? 
       ORDER BY m.timestamp ASC`,
        [conversationId]
      );

      // Convert image paths to URLs
      const messagesWithUrls = messages.map((message) => ({
        ...message,
        sender_image: message.sender_image
          ? constructFileUrl(message.sender_image)
          : null,
      }));

      console.log(`Sending ${messagesWithUrls.length} messages to client`);
      socket.emit("load_messages", messagesWithUrls);
    } catch (error) {
      console.error("Error loading messages:", error);
      socket.emit("error", "Failed to load messages");
    }
  });

  // Debugging: Événement de test
  socket.on("test_event", (data) => {
    console.log("Test event received:", data);
    socket.emit("test_response", { message: "Test successful", data });
  });

  socket.on("disconnect", (reason) => {
    console.log("User disconnected:", socket.id, "Reason:", reason);
  });
});
// Route pour créer ou récupérer une conversation
app.post("/api/conversations", authenticateJWT, async (req, res) => {
  try {
    const { memberId, entrepriseId } = req.body;
    const userId = req.user.userId;
    const userType = req.user.userType;

    // Vérifier les autorisations
    if (userType === "entreprise" && userId !== entrepriseId) {
      return res.status(403).json({ error: "Unauthorized" });
    }

    if (userType === "membre" && userId !== memberId) {
      return res.status(403).json({ error: "Unauthorized" });
    }

    // Vérifier si une conversation existe déjà
    const [existingConversations] = await pool.query(
      `SELECT * FROM Conversations 
       WHERE (member_id = ? AND entreprise_id = ?) 
       OR (member_id = ? AND entreprise_id = ?)`,
      [memberId, entrepriseId, memberId, entrepriseId]
    );

    let conversationId;
    if (existingConversations.length > 0) {
      conversationId = existingConversations[0].id;

      // Mettre à jour la date de modification
      await pool.query(
        `UPDATE Conversations SET updated_at = NOW() WHERE id = ?`,
        [conversationId]
      );
    } else {
      // Créer une nouvelle conversation
      const [result] = await pool.query(
        `INSERT INTO Conversations (member_id, entreprise_id) VALUES (?, ?)`,
        [memberId, entrepriseId]
      );
      conversationId = result.insertId;
    }

    res.json({ conversationId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to create conversation" });
  }
});

// Route pour récupérer les conversations d'un utilisateur
app.get("/api/conversations", authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.userId;
    const userType = req.user.userType;

    let conversations;
    if (userType === "membre") {
      [conversations] = await pool.query(
        `SELECT 
          c.*, 
          u.id as entreprise_id,
          u.fullname as entreprise_name, 
          u.imageProfil as entreprise_image,
          u.email as entreprise_email,
          e.secteurActivite as entreprise_sector,
          e.tailleEntreprise as entreprise_size
         FROM Conversations c
         JOIN Utilisateur u ON c.entreprise_id = u.id
         JOIN Entreprise e ON c.entreprise_id = e.id
         WHERE c.member_id = ?
         ORDER BY c.updated_at DESC`,
        [userId]
      );
    } else if (userType === "entreprise") {
      [conversations] = await pool.query(
        `SELECT 
          c.*, 
          u.id as member_id,
          u.fullname as member_name, 
          u.imageProfil as member_image,
          u.email as member_email,
          m.competences as member_skills,
          m.experience as member_experience
         FROM Conversations c
         JOIN Utilisateur u ON c.member_id = u.id
         JOIN Membre m ON c.member_id = m.id
         WHERE c.entreprise_id = ?
         ORDER BY c.updated_at DESC`,
        [userId]
      );
    } else {
      return res.status(403).json({ error: "Invalid user type" });
    }

    // Convert image paths to URLs
    const conversationsWithUrls = conversations.map((conversation) => {
      if (userType === "membre") {
        return {
          ...conversation,
          entreprise_image: conversation.entreprise_image
            ? constructFileUrl(conversation.entreprise_image)
            : null,
        };
      } else {
        return {
          ...conversation,
          member_image: conversation.member_image
            ? constructFileUrl(conversation.member_image)
            : null,
        };
      }
    });

    res.json(conversationsWithUrls);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch conversations" });
  }
});
// Route pour récupérer les messages d'une conversation
app.get(
  "/api/conversations/:id/messages",
  authenticateJWT,
  async (req, res) => {
    try {
      const conversationId = req.params.id;
      const userId = req.user.userId;
      const userType = req.user.userType;

      // Vérifier que l'utilisateur a accès à cette conversation
      const [conversationCheck] = await pool.query(
        `SELECT * FROM Conversations WHERE id = ? AND (member_id = ? OR entreprise_id = ?)`,
        [conversationId, userId, userId]
      );

      if (conversationCheck.length === 0) {
        return res.status(403).json({ error: "Access denied" });
      }

      const [messages] = await pool.query(
        `SELECT m.*, u.fullname as sender_name 
       FROM Messages m 
       JOIN Utilisateur u ON m.sender_id = u.id 
       WHERE m.conversation_id = ? 
       ORDER BY m.timestamp ASC`,
        [conversationId]
      );

      res.json(messages);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  }
);

// Route de fallback pour envoyer des messages via REST API
app.post("/api/messages", authenticateJWT, async (req, res) => {
  try {
    const { conversationId, content } = req.body;
    const userId = req.user.userId;
    const userType = req.user.userType;

    // Vérifier que l'utilisateur a accès à cette conversation
    const [conversationCheck] = await pool.query(
      `SELECT * FROM Conversations WHERE id = ? AND (member_id = ? OR entreprise_id = ?)`,
      [conversationId, userId, userId]
    );

    if (conversationCheck.length === 0) {
      return res.status(403).json({ error: "Access denied" });
    }

    // Déterminer le type d'expéditeur
    const senderType = userType === "membre" ? "membre" : "entreprise";

    // Enregistrer le message dans la base de données
    const [result] = await pool.query(
      `INSERT INTO Messages (conversation_id, sender_id, sender_type, content) 
       VALUES (?, ?, ?, ?)`,
      [conversationId, userId, senderType, content]
    );

    // Mettre à jour la date de modification de la conversation
    await pool.query(
      `UPDATE Conversations SET updated_at = NOW() WHERE id = ?`,
      [conversationId]
    );

    // Récupérer le message complet
    const [messages] = await pool.query(
      `SELECT m.*, u.fullname as sender_name 
       FROM Messages m 
       JOIN Utilisateur u ON m.sender_id = u.id 
       WHERE m.id = ?`,
      [result.insertId]
    );

    if (messages.length > 0) {
      res.json(messages[0]);
    } else {
      res.status(500).json({ error: "Failed to create message" });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to send message" });
  }
});

//-------------------------------------------------
// Resume Analyzer API Integration
app.post("/api/analyze-cv", upload.single("cv_file"), async (req, res) => {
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

// Add endpoint to get countries data
app.get("/api/countries", async (req, res) => {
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

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({ status: "OK", message: "Server is running" });
});
//-------------------------------------------------
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
