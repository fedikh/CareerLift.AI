import express from "express";
import { pool, authenticateJWT, constructFileUrl } from "../utils/config.js";

const router = express.Router();

// Create or retrieve a conversation
router.post("/conversations", authenticateJWT, async (req, res) => {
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

// Get user conversations
router.get("/conversations", authenticateJWT, async (req, res) => {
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

// Get messages for a conversation
router.get("/conversations/:id/messages", authenticateJWT, async (req, res) => {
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

    res.json(messagesWithUrls);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch messages" });
  }
});

export default router;
