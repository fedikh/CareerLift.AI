import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import { createServer } from "http";
import { Server } from "socket.io";
import { fileURLToPath } from "url";
import path from "path";
import jwt from "jsonwebtoken"; // Added missing import

// Import routes
import authRoutes from "./routes/authRoutes.js";
import memberRoutes from "./routes/MemberRoutes.js";
import entrepriseRoutes from "./routes/entrepriseRoutes.js";
import roadmapRoutes from "./routes/roadmapRoutes.js";
import chatbotRoutes from "./routes/chatbotRoutes.js";
import applicationRoutes from "./routes/applicationRoutes.js";
import jobRoutes from "./routes/jobRoutes.js";
import conversationRoutes from "./routes/conversationRoutes.js";
import messagesRoutes from "./routes/messagesRoutes.js";
import analyzeCVRoutes from "./routes/analyzecvRoutes.js";
import countriesRoutes from "./routes/countriesRoutes.js";
import healthRoutes from "./routes/healthRoutes.js";

// Import utilities
import { pool, constructFileUrl } from "./utils/config.js";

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

// Use routes
app.use("/api", authRoutes);
app.use("/api", memberRoutes);
app.use("/api", entrepriseRoutes);
app.use("/api", roadmapRoutes);
app.use("/api", chatbotRoutes);
app.use("/api", applicationRoutes);
app.use("/api", jobRoutes);
app.use("/api", conversationRoutes);
app.use("/api", messagesRoutes);
app.use("/api", analyzeCVRoutes);
app.use("/api", countriesRoutes);
app.use("/api", healthRoutes);

// Socket.io setup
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
    console.log("No token provided for socket connection");
    return next(new Error("Authentication error: No token provided"));
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "your_secret_key"
    );
    socket.userId = decoded.userId;
    socket.userType = decoded.userType;
    socket.userName = decoded.fullname;
    console.log("Socket authenticated for user:", decoded.userId);
    next();
  } catch (err) {
    console.error("Socket authentication error:", err.message);
    next(new Error("Authentication error: Invalid token"));
  }
});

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

// Error handling for socket connections
io.on("connection_error", (err) => {
  console.error("Socket connection error:", err.message);
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
