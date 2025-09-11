import express from "express";
import { pool, authenticateJWT } from "../utils/config.js";

const router = express.Router();

// Send a message (REST API fallback)
router.post("/messages", authenticateJWT, async (req, res) => {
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

    // Récupérer le message complet avec les informations de l'expéditeur
    const [messages] = await pool.query(
      `SELECT m.*, u.fullname as sender_name, u.imageProfil as sender_image
       FROM Messages m 
       JOIN Utilisateur u ON m.sender_id = u.id 
       WHERE m.id = ?`,
      [result.insertId]
    );

    if (messages.length > 0) {
      const message = messages[0];

      // Convertir le chemin de l'image en URL
      message.sender_image = message.sender_image
        ? constructFileUrl(message.sender_image)
        : null;

      res.json(message);
    } else {
      res.status(500).json({ error: "Failed to create message" });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to send message" });
  }
});

export default router;
