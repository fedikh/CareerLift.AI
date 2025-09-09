import React, { useState, useEffect, useRef } from "react";
import { useOutletContext, useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Avatar,
  TextField,
  IconButton,
  Paper,
  CircularProgress,
  Alert,
  Badge,
  useTheme,
  useMediaQuery,
} from "@mui/material";
import {
  Send as SendIcon,
  ArrowBack as ArrowBackIcon,
  Videocam as VideocamIcon,
  Phone as PhoneIcon,
  Info as InfoIcon,
  Search as SearchIcon,
} from "@mui/icons-material";
import io from "socket.io-client";

const MemberMessages = () => {
  const memberData = useOutletContext();
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [socketStatus, setSocketStatus] = useState("disconnected");
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const messagesContainerRef = useRef(null);
  const socketRef = useRef(null);

  useEffect(() => {
    initializeSocket();
    fetchConversations();

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  // Scroll to bottom when messages change - FIXED
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const initializeSocket = () => {
    const token = localStorage.getItem("token");
    if (token) {
      console.log("Initializing socket connection...");
      setSocketStatus("connecting");

      socketRef.current = io("http://localhost:5000", {
        auth: { token },
      });

      // Connection events
      socketRef.current.on("connect", () => {
        console.log("Socket connected successfully");
        setSocketStatus("connected");
        setError(null);
      });

      socketRef.current.on("disconnect", (reason) => {
        console.log("Socket disconnected:", reason);
        setSocketStatus("disconnected");
      });

      socketRef.current.on("connect_error", (error) => {
        console.error("Socket connection error:", error);
        setSocketStatus("error");
        setError(`Connection error: ${error.message}`);
      });

      // Listen for new messages
      socketRef.current.on("receive_message", (message) => {
        console.log("New message received via socket:", message);
        if (
          selectedConversation &&
          message.conversation_id === selectedConversation.id
        ) {
          setMessages((prev) => [...prev, message]);
        }
      });

      // Listen for message loading
      socketRef.current.on("load_messages", (messages) => {
        console.log("Messages loaded via socket:", messages.length);
        setMessages(messages);
        setLoadingMessages(false);
      });

      // Listen for new conversations
      socketRef.current.on("new_conversation", (data) => {
        console.log("New conversation notification:", data);
        fetchConversations();
      });

      // Listen for errors
      socketRef.current.on("error", (error) => {
        console.error("Socket error:", error);
        setError(error.message || "Socket error occurred");
      });

      // Test event
      socketRef.current.on("test_response", (data) => {
        console.log("Test response received:", data);
      });

      // Test the connection
      setTimeout(() => {
        if (socketRef.current && socketRef.current.connected) {
          socketRef.current.emit("test_event", { test: "connection_test" });
        }
      }, 1000);
    } else {
      setError("No authentication token found");
    }
  };

  const fetchConversations = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:5000/api/conversations", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        console.log("Conversations fetched:", data);
        setConversations(data);

        // Select the first conversation by default
        if (data.length > 0 && !selectedConversation) {
          selectConversation(data[0]);
        }
      } else {
        throw new Error("Failed to fetch conversations");
      }
    } catch (error) {
      console.error("Error fetching conversations:", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const selectConversation = async (conversation) => {
    console.log("Selecting conversation:", conversation.id);
    setSelectedConversation(conversation);
    setLoadingMessages(true);
    setMessages([]);

    if (socketRef.current && socketRef.current.connected) {
      console.log("Requesting messages via socket");
      socketRef.current.emit("join_conversation", conversation.id);
      socketRef.current.emit("get_messages", conversation.id);
    } else {
      console.log("Socket not connected, using API fallback");
      await fetchMessages(conversation.id);
    }
  };

  const fetchMessages = async (conversationId) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `http://localhost:5000/api/conversations/${conversationId}/messages`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        console.log("Messages fetched via API:", data.length);
        setMessages(data);
      } else {
        throw new Error("Failed to fetch messages");
      }
    } catch (error) {
      console.error("Error fetching messages:", error);
      setError(error.message);
    } finally {
      setLoadingMessages(false);
    }
  };

  const sendMessage = () => {
    if (newMessage.trim() && socketRef.current && selectedConversation) {
      console.log("Sending message:", newMessage);

      if (socketRef.current.connected) {
        socketRef.current.emit("send_message", {
          conversationId: selectedConversation.id,
          senderId: memberData.id,
          senderType: "membre",
          receiverId: selectedConversation.entreprise_id,
          receiverType: "entreprise",
          content: newMessage.trim(),
        });

        // Add message locally immediately for instant feedback
        const tempMessage = {
          id: Date.now(),
          conversation_id: selectedConversation.id,
          sender_id: memberData.id,
          sender_type: "membre",
          sender_name: memberData.fullname,
          sender_image: memberData.imageProfil,
          content: newMessage.trim(),
          timestamp: new Date(),
        };

        setMessages((prev) => [...prev, tempMessage]);
        setNewMessage("");
      } else {
        setError("Socket not connected. Cannot send message.");
      }
    }
  };

  // FIXED: Proper scroll implementation
  const scrollToBottom = () => {
    if (messagesContainerRef.current) {
      // Use requestAnimationFrame to ensure DOM is updated
      requestAnimationFrame(() => {
        messagesContainerRef.current.scrollTop =
          messagesContainerRef.current.scrollHeight;
      });
    }
  };

  const filteredConversations = conversations.filter((conversation) =>
    conversation.entreprise_name
      .toLowerCase()
      .includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
          background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        }}
      >
        <CircularProgress sx={{ color: "white" }} />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        height: "87vh",
        display: "flex",
        flexDirection: "column",
        background: "linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)",
      }}
    >
      {/* Header */}
      {error && (
        <Alert severity="error" sx={{ m: 2, borderRadius: 2 }}>
          {error}
        </Alert>
      )}

      <Box
        sx={{
          display: "flex",
          flexGrow: 1,
          overflow: "hidden",
          flexDirection: isMobile && selectedConversation ? "column" : "row",
        }}
      >
        {/* Conversations List */}
        {(!isMobile || !selectedConversation) && (
          <Paper
            sx={{
              width: isMobile ? "100%" : 350,
              display: "flex",
              flexDirection: "column",
              borderRadius: 0,
              boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
            }}
          >
            <Box sx={{ p: 2, borderBottom: 1, borderColor: "divider" }}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <SearchIcon sx={{ mr: 1, color: "text.secondary" }} />
                  ),
                }}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: 3,
                  },
                }}
              />
            </Box>

            <Box sx={{ overflow: "auto", flexGrow: 1 }}>
              {filteredConversations.length === 0 ? (
                <Box sx={{ p: 4, textAlign: "center" }}>
                  <Typography color="textSecondary">
                    {searchQuery
                      ? "No matching conversations"
                      : "No conversations yet"}
                  </Typography>
                </Box>
              ) : (
                <List sx={{ p: 0 }}>
                  {filteredConversations.map((conversation) => (
                    <ListItem
                      key={conversation.id}
                      button
                      selected={selectedConversation?.id === conversation.id}
                      onClick={() => selectConversation(conversation)}
                      sx={{
                        borderBottom: "1px solid",
                        borderColor: "divider",
                        "&.Mui-selected": {
                          backgroundColor: "primary.light",
                          "&:hover": {
                            backgroundColor: "primary.light",
                          },
                        },
                      }}
                    >
                      <ListItemAvatar>
                        <Badge
                          color="success"
                          variant="dot"
                          invisible={!conversation.unread_count}
                          anchorOrigin={{
                            vertical: "bottom",
                            horizontal: "right",
                          }}
                        >
                          <Avatar
                            src={
                              conversation.entreprise_image
                                ? `http://localhost:5000${conversation.entreprise_image}`
                                : ""
                            }
                            sx={{ width: 50, height: 50 }}
                          >
                            {conversation.entreprise_name?.charAt(0)}
                          </Avatar>
                        </Badge>
                      </ListItemAvatar>
                      <ListItemText
                        primary={
                          <Typography variant="subtitle1" fontWeight="medium">
                            {conversation.entreprise_name}
                          </Typography>
                        }
                        secondary={
                          <Typography
                            variant="body2"
                            color="textSecondary"
                            noWrap
                          >
                            {conversation.last_message ||
                              "Start a conversation"}
                          </Typography>
                        }
                        sx={{ ml: 2 }}
                      />
                      <Typography variant="caption" color="textSecondary">
                        {new Date(conversation.updated_at).toLocaleTimeString(
                          [],
                          {
                            hour: "2-digit",
                            minute: "2-digit",
                          }
                        )}
                      </Typography>
                    </ListItem>
                  ))}
                </List>
              )}
            </Box>
          </Paper>
        )}

        {/* Chat Area */}
        {selectedConversation && (
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              flexGrow: 1,
              background: "white",
            }}
          >
            {/* Chat Header */}
            <Box
              sx={{
                p: 2,
                borderBottom: 1,
                borderColor: "divider",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                background: "linear-gradient(to right, #004080, #006699)",
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center" }}>
                {isMobile && (
                  <IconButton
                    onClick={() => setSelectedConversation(null)}
                    sx={{ mr: 1, color: "white" }}
                  >
                    <ArrowBackIcon />
                  </IconButton>
                )}
                <Avatar
                  src={
                    selectedConversation.entreprise_image
                      ? `http://localhost:5000${selectedConversation.entreprise_image}`
                      : ""
                  }
                  sx={{ width: 40, height: 40, mr: 2 }}
                />
                <Box>
                  <Typography variant="h6" fontWeight="medium" color="white">
                    {selectedConversation.entreprise_name}
                  </Typography>
                  <Typography variant="body2" color="white">
                    {socketStatus === "connected" ? "Online" : "Offline"}
                  </Typography>
                </Box>
              </Box>

              <Box>
                <IconButton sx={{ mr: 1, color: "white" }}>
                  <VideocamIcon />
                </IconButton>
                <IconButton sx={{ mr: 1, color: "white" }}>
                  <PhoneIcon />
                </IconButton>
                <IconButton sx={{ color: "white" }}>
                  <InfoIcon />
                </IconButton>
              </Box>
            </Box>

            {/* Messages Area - FIXED: Added ref for scrolling */}
            <Box
              ref={messagesContainerRef}
              sx={{
                flexGrow: 1,
                overflow: "auto",
                p: 2,
                background:
                  'url(\'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23f8f9fa"/><path d="M0 0L100 100M100 0L0 100" stroke="%23e9ecef" stroke-width="0.5"/></svg>\')',
                backgroundSize: "30px 30px",
              }}
            >
              {loadingMessages ? (
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    height: "100%",
                  }}
                >
                  <CircularProgress />
                </Box>
              ) : messages.length === 0 ? (
                <Box
                  sx={{
                    textAlign: "center",
                    mt: 4,
                    color: "text.secondary",
                  }}
                >
                  <Typography variant="h6" gutterBottom>
                    No messages yet
                  </Typography>
                  <Typography>
                    Start the conversation with{" "}
                    {selectedConversation.entreprise_name}
                  </Typography>
                </Box>
              ) : (
                <>
                  {messages.map((message, index) => (
                    <Box
                      key={message.id || index}
                      sx={{
                        display: "flex",
                        alignItems: "flex-end",
                        mb: 2,
                        flexDirection:
                          message.sender_id === memberData.id
                            ? "row-reverse"
                            : "row",
                      }}
                    >
                      {/* Avatar - only show for first message or when sender changes */}
                      {(index === 0 ||
                        messages[index - 1].sender_id !==
                          message.sender_id) && (
                        <Avatar
                          src={
                            message.sender_id === memberData.id
                              ? memberData.imageProfil
                                ? `http://localhost:5000${memberData.imageProfil}`
                                : ""
                              : selectedConversation.entreprise_image
                              ? `http://localhost:5000${selectedConversation.entreprise_image}`
                              : ""
                          }
                          sx={{
                            width: 32,
                            height: 32,
                            mx: 1,
                            mb: 0.5,
                          }}
                        >
                          {message.sender_name?.charAt(0)}
                        </Avatar>
                      )}

                      {/* Spacer for alignment when avatar is hidden */}
                      {index > 0 &&
                        messages[index - 1].sender_id === message.sender_id && (
                          <Box sx={{ width: 40, mx: 1 }} />
                        )}

                      {/* Message Bubble */}
                      <Box
                        sx={{
                          maxWidth: "70%",
                          p: 1.5,
                          borderRadius: 3,
                          background:
                            message.sender_id === memberData.id
                              ? "linear-gradient(to right, #004080, #006699)"
                              : "grey.100",
                          color:
                            message.sender_id === memberData.id
                              ? "primary.contrastText"
                              : "text.primary",
                          boxShadow: "0 1px 2px rgba(0,0,0,0.1)",
                          position: "relative",
                          "&:before": {
                            content: '""',
                            position: "absolute",
                            bottom: 0,
                            [message.sender_id === memberData.id
                              ? "right"
                              : "left"]: -6,
                            width: 0,
                            height: 0,
                            border: "6px solid transparent",
                            borderTopColor:
                              message.sender_id === memberData.id
                                ? "primary.main"
                                : "grey.100",
                            borderBottom: 0,
                            borderRight:
                              message.sender_id === memberData.id
                                ? 0
                                : "6px solid transparent",
                            borderLeft:
                              message.sender_id === memberData.id
                                ? "6px solid transparent"
                                : 0,
                          },
                        }}
                      >
                        {(index === 0 ||
                          messages[index - 1].sender_id !==
                            message.sender_id) && (
                          <Typography
                            variant="caption"
                            sx={{
                              fontWeight: "bold",
                              display: "block",
                              mb: 0.5,
                              opacity: 0.8,
                            }}
                          >
                            {message.sender_name}
                          </Typography>
                        )}
                        <Typography variant="body2">
                          {message.content}
                        </Typography>
                        <Typography
                          variant="caption"
                          sx={{
                            display: "block",
                            textAlign: "right",
                            mt: 0.5,
                            opacity: 0.7,
                          }}
                        >
                          {new Date(message.timestamp).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </Typography>
                      </Box>
                    </Box>
                  ))}
                </>
              )}
            </Box>

            {/* Message Input */}
            <Box
              sx={{
                p: 2,
                borderTop: 1,
                borderColor: "divider",
                background: "white",
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                }}
              >
                <TextField
                  fullWidth
                  variant="outlined"
                  placeholder="Type your message..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  multiline
                  maxRows={3}
                  sx={{
                    "& .MuiOutlinedInput-root": {
                      borderRadius: 3,
                      backgroundColor: "grey.50",
                    },
                  }}
                />
                <IconButton
                  onClick={sendMessage}
                  disabled={!newMessage.trim() || socketStatus !== "connected"}
                  color="primary"
                  sx={{
                    backgroundColor: "primary.main",
                    color: "white",
                    "&:hover": {
                      backgroundColor: "primary.dark",
                    },
                    "&.Mui-disabled": {
                      backgroundColor: "grey.300",
                    },
                  }}
                >
                  <SendIcon />
                </IconButton>
              </Box>
            </Box>
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default MemberMessages;