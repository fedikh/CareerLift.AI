import { useState, useRef, useEffect } from "react";
import {
  Box,
  Typography,
  TextField,
  IconButton,
  CircularProgress,
} from "@mui/material";
import { Send as SendIcon } from "@mui/icons-material";
import { useOutletContext } from "react-router-dom";

const STORAGE_KEY_ENTREPRISE = "entrepriseChatMessages";

const EntrepriseChatbot = () => {
  const entrepriseData = useOutletContext();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  // Load messages from localStorage on mount
  useEffect(() => {
    const savedMessages = localStorage.getItem(STORAGE_KEY_ENTREPRISE);
    if (savedMessages) {
      setMessages(JSON.parse(savedMessages));
    } else if (entrepriseData) {
      // Initialize with welcome message if no saved chat
      setMessages([
        {
          role: "assistant",
          content: `Hello ${
            entrepriseData.fullname || "there"
          }! I'm CareerLift AI for Enterprises, your business assistant. I can help with:\n\n• Crafting job descriptions\n• Responding to job applications\n• Writing professional emails\n• Candidate evaluation criteria\n• Interview questions creation\n• Employer branding content\n\nWhat would you like assistance with today?`,
          timestamp: new Date().toISOString(),
        },
      ]);
    }
  }, [entrepriseData]);

  // Save messages to localStorage whenever they change
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem(STORAGE_KEY_ENTREPRISE, JSON.stringify(messages));
    }
  }, [messages]);

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = {
      role: "user",
      content: input,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch(
        "http://localhost:5000/api/entreprise/chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({
            messages: messages
              .filter((m) => m.role !== "system")
              .concat(userMessage),
            entrepriseData: {
              name: entrepriseData.fullname,
              industry: entrepriseData.industry,
              size: entrepriseData.companySize,
            },
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Assistant is currently unavailable");
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.content,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      console.error("Chat error:", err);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "⚠️ Sorry, I encountered an issue. Please try again in a moment.",
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "88vh",
        bgcolor: "linear-gradient(135deg, #f5f7fa 0%, #e4eaf1 100%)",
      }}
    >
      {/* Chat Messages */}
      <Box
        sx={{
          flex: 1,
          overflowY: "auto",
          p: 3,
          bgcolor: "linear-gradient(135deg, #f5f7fa 0%, #e4eaf1 100%)",
        }}
      >
        {messages.map((message, index) => (
          <Box
            key={index}
            sx={{
              display: "flex",
              alignItems: "flex-start",
              gap: 2,
              mb: 3,
              flexDirection: message.role === "user" ? "row-reverse" : "row",
            }}
          >
            {/* Avatar */}
            <Box
              component="img"
              src={
                message.role === "assistant"
                  ? "/src/assets/images/CLLOGOwithoutslog.png"
                  : `http://localhost:5000${entrepriseData.imageProfil}`
              }
              alt="avatar"
              sx={{
                width: 50,
                height: 50,
                borderRadius: "50%",
                objectFit: "cover",
              }}
            />

            {/* Message Container */}
            <Typography
              sx={{
                flex: 1,
                bgcolor:
                  message.role === "assistant"
                    ? "#ffffff"
                    : "rgba(66, 133, 244, 0.1)",
                p: 2,
                borderRadius: "8px",
                border: "1px solid #e5e7eb",
                fontSize: "16px",
                lineHeight: 1.6,
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
              }}
            >
              {message.content}
            </Typography>
          </Box>
        ))}

        {/* Loading State */}
        {isLoading && (
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 2,
              mb: 3,
            }}
          >
            <Box
              component="img"
              src="/src/assets/images/CLLOGOwithoutslog.png"
              alt="avatar"
              sx={{
                width: 32,
                height: 32,
                borderRadius: "50%",
              }}
            />
            <Typography
              sx={{
                flex: 1,
                bgcolor: "#ffffff",
                color: "#9ca3af",
                p: 2,
                borderRadius: "8px",
                border: "1px solid #e5e7eb",
                display: "flex",
                alignItems: "center",
                gap: 2,
              }}
            >
              <CircularProgress size={16} sx={{ color: "#9ca3af" }} />
              Thinking...
            </Typography>
          </Box>
        )}

        <div ref={messagesEndRef} />
      </Box>

      {/* Input Area */}
      <Box
        sx={{
          p: 2,
          borderTop: "1px solid #e5e7eb",
          bgcolor: "#ffffff",
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            border: "1px solid #d1d5db",
            borderRadius: "12px",
            bgcolor: "#f9f9f9",
            p: 1,
          }}
        >
          <TextField
            placeholder="Message CareerLift AI for Enterprises..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            multiline
            maxRows={6}
            variant="standard"
            sx={{
              flex: 1,
              "& .MuiInputBase-root": {
                p: 0,
                "&:before, &:after": { display: "none" },
              },
            }}
            InputProps={{
              disableUnderline: true,
            }}
            disabled={isLoading}
          />
          <IconButton
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            sx={{
              bgcolor: input.trim() && !isLoading ? "#004080" : "transparent",
              color: input.trim() && !isLoading ? "#fff" : "#9ca3af",
              "&:hover": {
                bgcolor: input.trim() && !isLoading ? "#0d8f68" : "transparent",
              },
            }}
          >
            {isLoading ? (
              <CircularProgress size={16} color="inherit" />
            ) : (
              <SendIcon />
            )}
          </IconButton>
        </Box>
        <Typography
          sx={{
            mt: 1,
            textAlign: "center",
            fontSize: "12px",
            color: "#9ca3af",
          }}
        >
          CareerLift AI can make mistakes. Check important info.
        </Typography>
      </Box>
    </Box>
  );
};

export default EntrepriseChatbot;
