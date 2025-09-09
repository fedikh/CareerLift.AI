import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
  Box,
  Typography,
  Card,
  CardContent,
  Chip,
  Button,
  CircularProgress,
  Alert,
  Grid,
  Paper,
  Divider,
  IconButton,
  Menu,
  MenuItem,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Modal,
  Avatar,
  Snackbar,
} from "@mui/material";
import {
  ArrowBack as ArrowBackIcon,
  Work as WorkIcon,
  Person as PersonIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  MoreVert as MoreVertIcon,
  Download as DownloadIcon,
  Edit as EditIcon,
  Visibility as ViewIcon,
  Close as CloseIcon,
  Message as MessageIcon,
} from "@mui/icons-material";
import io from "socket.io-client";

const EntrepriseJobApplications = () => {
  const entrepriseData = useOutletContext();
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [notesDialogOpen, setNotesDialogOpen] = useState(false);
  const [coverLetterModalOpen, setCoverLetterModalOpen] = useState(false);
  const [messageDialogOpen, setMessageDialogOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [messageContent, setMessageContent] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });
  const socketRef = useRef(null);

  useEffect(() => {
    fetchApplications();

    // Initialiser la connexion Socket.io
    const token = localStorage.getItem("token");
    if (token) {
      socketRef.current = io("http://localhost:5000", {
        auth: { token },
      });

      // Gérer les erreurs de connexion
      socketRef.current.on("connect_error", (error) => {
        console.error("Socket connection error:", error);
        setSnackbar({
          open: true,
          message: "Connection error. Please refresh the page.",
          severity: "error",
        });
      });

      socketRef.current.on("error", (error) => {
        console.error("Socket error:", error);
        setSnackbar({
          open: true,
          message: error.message || "An error occurred",
          severity: "error",
        });
      });
    }

    // Nettoyer la connexion à la fin
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem("token");

      if (!token) {
        setError("No authentication token found");
        navigate("/login");
        return;
      }

      const response = await fetch(
        `http://localhost:5000/api/entreprise/${entrepriseData.id}/job-applications`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.status === 403) {
        setError(
          "Access forbidden. Please check your permissions or login again."
        );
        localStorage.removeItem("token");
        navigate("/login");
        return;
      }

      if (response.status === 401) {
        setError("Authentication failed. Please login again.");
        localStorage.removeItem("token");
        navigate("/login");
        return;
      }

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `HTTP error! status: ${response.status} - ${errorText}`
        );
      }

      const responseData = await response.json();
      setApplications(responseData);
    } catch (error) {
      console.error("Error fetching applications:", error);
      setError(`Failed to fetch applications: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleMenuOpen = (event, application) => {
    setAnchorEl(event.currentTarget);
    setSelectedApplication(application);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedApplication(null);
  };

  const handleStatusChange = async (newStatus) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `http://localhost:5000/api/job-applications/${selectedApplication.id}/status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: newStatus }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to update status");
      }

      setApplications(
        applications.map((app) =>
          app.id === selectedApplication.id
            ? { ...app, status: newStatus }
            : app
        )
      );

      handleMenuClose();
    } catch (error) {
      console.error("Error updating status:", error);
      setError(error.message);
    }
  };

  const handleNotesOpen = () => {
    setNotes(selectedApplication.notes || "");
    setNotesDialogOpen(true);
    handleMenuClose();
  };

  const handleNotesSave = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `http://localhost:5000/api/job-applications/${selectedApplication.id}/notes`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ notes: notes }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to save notes");
      }

      setApplications(
        applications.map((app) =>
          app.id === selectedApplication.id ? { ...app, notes: notes } : app
        )
      );

      setNotesDialogOpen(false);
    } catch (error) {
      console.error("Error saving notes:", error);
      setError(error.message);
    }
  };

  const handleViewCandidate = (candidateId) => {
    navigate(`/entreprise/candidate/${candidateId}`);
  };

  const handleViewCoverLetter = (application) => {
    setSelectedApplication(application);
    setCoverLetterModalOpen(true);
  };

  const handleCloseCoverLetter = () => {
    setCoverLetterModalOpen(false);
    setSelectedApplication(null);
  };

  const handleSendMessage = (candidate) => {
    setSelectedApplication(candidate);
    setMessageDialogOpen(true);
  };

  const handleMessageSend = async () => {
    try {
      const token = localStorage.getItem("token");

      // Créer ou récupérer la conversation
      const conversationResponse = await fetch(
        "http://localhost:5000/api/conversations",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            memberId: selectedApplication.member_id,
            entrepriseId: entrepriseData.id,
          }),
        }
      );

      if (!conversationResponse.ok) {
        throw new Error("Failed to create conversation");
      }

      const { conversationId } = await conversationResponse.json();

      // Envoyer le message via Socket.io
      if (socketRef.current) {
        socketRef.current.emit("send_message", {
          conversationId,
          senderId: entrepriseData.id,
          senderType: "entreprise",
          receiverId: selectedApplication.member_id,
          receiverType: "membre",
          content: messageContent,
        });

        setSnackbar({
          open: true,
          message: "Message sent successfully!",
          severity: "success",
        });
      }

      setMessageDialogOpen(false);
      setMessageContent("");
      setSelectedApplication(null);

      // Rediriger vers la page de messagerie
      navigate("/entreprise/messages");
    } catch (error) {
      console.error("Error sending message:", error);
      setSnackbar({
        open: true,
        message: "Failed to send message: " + error.message,
        severity: "error",
      });
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "accepted":
        return "success";
      case "rejected":
        return "error";
      case "reviewed":
        return "info";
      default:
        return "warning";
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const filteredApplications = applications.filter(
    (app) => statusFilter === "all" || app.status === statusFilter
  );

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", p: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate("/entreprise/job-offers")}
        >
          Back to job offers
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          mb: 3,
          flexWrap: "wrap",
          gap: 2,
        }}
      >
        <Typography variant="h4" component="h1">
          Job Applications
        </Typography>
        <Chip
          label={`${applications.length} applications`}
          color="primary"
          sx={{ ml: 2 }}
        />

        {/* Status Filter */}
        <Box sx={{ ml: "auto", display: "flex", gap: 1, flexWrap: "wrap" }}>
          {["all", "pending", "reviewed", "accepted", "rejected"].map(
            (status) => (
              <Chip
                key={status}
                label={status.charAt(0).toUpperCase() + status.slice(1)}
                onClick={() => setStatusFilter(status)}
                color={statusFilter === status ? "primary" : "default"}
                variant={statusFilter === status ? "filled" : "outlined"}
                clickable
              />
            )
          )}
        </Box>
      </Box>

      {applications.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: "center" }}>
          <WorkIcon sx={{ fontSize: 60, color: "text.secondary", mb: 2 }} />
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No applications yet
          </Typography>
          <Typography color="text.secondary">
            Candidates haven't applied to your jobs yet.
          </Typography>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          {filteredApplications.map((application) => (
            <Grid item xs={12} md={6} lg={4} key={application.id}>
              <Card
                sx={{
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <CardContent sx={{ flexGrow: 1 }}>
                  {/* Candidate Profile Header */}
                  <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                    <Avatar
                      src={
                        application.memberImage
                          ? application.memberImage.startsWith("http")
                            ? application.memberImage
                            : `http://localhost:5000${application.memberImage}`
                          : ""
                      }
                      sx={{ width: 60, height: 60, mr: 2 }}
                      onError={(e) => {
                        console.error(
                          "Image failed to load for application:",
                          application.id
                        );
                        console.error("Image URL:", application.memberImage);
                        e.target.style.display = "none";
                      }}
                      onLoad={() => {
                        console.log(
                          "Image loaded successfully for application:",
                          application.id
                        );
                      }}
                    >
                      <PersonIcon />
                    </Avatar>
                    <Box sx={{ flexGrow: 1 }}>
                      <Typography variant="h6" gutterBottom>
                        {application.memberName}
                      </Typography>
                      <Typography color="primary" gutterBottom>
                        {application.jobTitle}
                      </Typography>
                    </Box>
                    <Box sx={{ display: "flex", alignItems: "center" }}>
                      <Chip
                        label={application.status}
                        color={getStatusColor(application.status)}
                        sx={{ mr: 1 }}
                      />
                      <IconButton
                        size="small"
                        onClick={(e) => handleMenuOpen(e, application)}
                      >
                        <MoreVertIcon />
                      </IconButton>
                    </Box>
                  </Box>

                  <Divider sx={{ my: 2 }} />

                  {/* Contact Information */}
                  <Box sx={{ mb: 2 }}>
                    <Box sx={{ display: "flex", alignItems: "center", mb: 1 }}>
                      <EmailIcon
                        sx={{ fontSize: 20, mr: 1, color: "text.secondary" }}
                      />
                      <Typography variant="body2" color="text.secondary">
                        {application.memberEmail}
                      </Typography>
                    </Box>
                    {application.memberPhone && (
                      <Box sx={{ display: "flex", alignItems: "center" }}>
                        <PhoneIcon
                          sx={{ fontSize: 20, mr: 1, color: "text.secondary" }}
                        />
                        <Typography variant="body2" color="text.secondary">
                          {application.memberPhone}
                        </Typography>
                      </Box>
                    )}
                  </Box>

                  <Typography
                    variant="body2"
                    color="text.secondary"
                    gutterBottom
                  >
                    Applied on: {formatDate(application.applicationDate)}
                  </Typography>

                  {application.coverLetter && (
                    <Box sx={{ mt: 2 }}>
                      <Typography variant="subtitle2" gutterBottom>
                        Cover Letter Preview:
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{
                          mt: 1,
                          whiteSpace: "pre-line",
                          cursor: "pointer",
                          p: 1,
                          bgcolor: "grey.50",
                          borderRadius: 1,
                          "&:hover": { bgcolor: "grey.100" },
                        }}
                        onClick={() => handleViewCoverLetter(application)}
                      >
                        {application.coverLetter.length > 100
                          ? `${application.coverLetter.substring(0, 100)}...`
                          : application.coverLetter}
                        {application.coverLetter.length > 100 && (
                          <Typography
                            variant="caption"
                            color="primary"
                            sx={{ ml: 1 }}
                          >
                            (Click to read more)
                          </Typography>
                        )}
                      </Typography>
                    </Box>
                  )}

                  {application.notes && (
                    <Box
                      sx={{ mt: 2, p: 1, bgcolor: "grey.100", borderRadius: 1 }}
                    >
                      <Typography variant="subtitle2">Your Notes:</Typography>
                      <Typography variant="body2">
                        {application.notes}
                      </Typography>
                    </Box>
                  )}

                  {/* Action Buttons */}
                  <Box
                    sx={{ mt: 2, display: "flex", gap: 1, flexWrap: "wrap" }}
                  >
                    {application.cvPath && (
                      <Button
                        startIcon={<DownloadIcon />}
                        href={`http://localhost:5000${application.cvPath}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        size="small"
                        variant="outlined"
                      >
                        View CV
                      </Button>
                    )}
                    <Button
                      startIcon={<ViewIcon />}
                      onClick={() => handleViewCandidate(application.member_id)}
                      size="small"
                      variant="outlined"
                    >
                      View Profile
                    </Button>
                    <Button
                      startIcon={<MessageIcon />}
                      onClick={() => handleSendMessage(application)}
                      size="small"
                      variant="outlined"
                      color="secondary"
                    >
                      Send Message
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Status Change Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={() => handleStatusChange("reviewed")}>
          Mark as Reviewed
        </MenuItem>
        <MenuItem onClick={() => handleStatusChange("accepted")}>
          Accept Application
        </MenuItem>
        <MenuItem onClick={() => handleStatusChange("rejected")}>
          Reject Application
        </MenuItem>
        <MenuItem onClick={handleNotesOpen}>
          <EditIcon sx={{ mr: 1 }} />
          Add Notes
        </MenuItem>
      </Menu>

      {/* Notes Dialog */}
      <Dialog
        open={notesDialogOpen}
        onClose={() => setNotesDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          {selectedApplication?.memberName} - Application Notes
        </DialogTitle>
        <DialogContent>
          <TextField
            label="Your Notes"
            multiline
            rows={6}
            fullWidth
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add your notes about this candidate..."
            sx={{ mt: 2 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setNotesDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleNotesSave} variant="contained">
            Save Notes
          </Button>
        </DialogActions>
      </Dialog>

      {/* Cover Letter Modal */}
      <Modal
        open={coverLetterModalOpen}
        onClose={handleCloseCoverLetter}
        aria-labelledby="cover-letter-modal-title"
      >
        <Box
          sx={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            width: "80%",
            maxWidth: "600px",
            maxHeight: "80vh",
            bgcolor: "background.paper",
            boxShadow: 24,
            p: 4,
            borderRadius: 2,
            overflow: "auto",
          }}
        >
          {selectedApplication && (
            <>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  mb: 3,
                }}
              >
                <Typography
                  id="cover-letter-modal-title"
                  variant="h5"
                  component="h2"
                >
                  Cover Letter - {selectedApplication.memberName}
                </Typography>
                <IconButton onClick={handleCloseCoverLetter}>
                  <CloseIcon />
                </IconButton>
              </Box>

              <Typography
                variant="body1"
                sx={{ whiteSpace: "pre-line", lineHeight: 1.6 }}
              >
                {selectedApplication.coverLetter}
              </Typography>

              <Box sx={{ mt: 3, display: "flex", justifyContent: "flex-end" }}>
                <Button
                  onClick={handleCloseCoverLetter}
                  variant="contained"
                  startIcon={<ArrowBackIcon />}
                >
                  Return
                </Button>
              </Box>
            </>
          )}
        </Box>
      </Modal>

      {/* Message Dialog */}
      <Dialog
        open={messageDialogOpen}
        onClose={() => setMessageDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          Send Message to {selectedApplication?.memberName}
        </DialogTitle>
        <DialogContent>
          <TextField
            label="Your Message"
            multiline
            rows={4}
            fullWidth
            value={messageContent}
            onChange={(e) => setMessageContent(e.target.value)}
            placeholder="Type your message here..."
            sx={{ mt: 2 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setMessageDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleMessageSend}
            variant="contained"
            disabled={!messageContent.trim()}
          >
            Send
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        message={snackbar.message}
      />
    </Box>
  );
};

export default EntrepriseJobApplications;
