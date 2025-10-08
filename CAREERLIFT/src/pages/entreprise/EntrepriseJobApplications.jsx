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
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Collapse,
  Tooltip,
  Badge,
  useTheme,
  useMediaQuery,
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
  Description as DescriptionIcon,
  KeyboardArrowDown as KeyboardArrowDownIcon,
  KeyboardArrowUp as KeyboardArrowUpIcon,
  FilterList as FilterListIcon,
  Search as SearchIcon,
  Refresh as RefreshIcon,
  Star as StarIcon,
  StarBorder as StarBorderIcon,
  Schedule as ScheduleIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  Visibility as VisibilityIcon,
} from "@mui/icons-material";
import io from "socket.io-client";

const EntrepriseJobApplications = () => {
  const entrepriseData = useOutletContext();
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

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
  const [searchTerm, setSearchTerm] = useState("");
  const [favorites, setFavorites] = useState(new Set());
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });
  const [expandedJobs, setExpandedJobs] = useState({});
  const socketRef = useRef(null);

  useEffect(() => {
    fetchApplications();

    const token = localStorage.getItem("token");
    if (token) {
      socketRef.current = io("http://localhost:5000", {
        auth: { token },
      });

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

      const initialExpandedState = {};
      const jobTitles = [...new Set(responseData.map((app) => app.jobTitle))];
      jobTitles.forEach((jobTitle) => {
        initialExpandedState[jobTitle] = false;
      });
      setExpandedJobs(initialExpandedState);
    } catch (error) {
      console.error("Error fetching applications:", error);
      setError(`Failed to fetch applications: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const groupApplicationsByJobTitle = () => {
    const grouped = {};
    applications.forEach((application) => {
      if (!grouped[application.jobTitle]) {
        grouped[application.jobTitle] = [];
      }
      grouped[application.jobTitle].push(application);
    });
    return grouped;
  };

  const toggleJobExpansion = (jobTitle) => {
    setExpandedJobs((prev) => ({
      ...prev,
      [jobTitle]: !prev[jobTitle],
    }));
  };

  const toggleFavorite = (applicationId) => {
    setFavorites((prev) => {
      const newFavorites = new Set(prev);
      if (newFavorites.has(applicationId)) {
        newFavorites.delete(applicationId);
      } else {
        newFavorites.add(applicationId);
      }
      return newFavorites;
    });
  };

  const getApplicationStats = () => {
    const stats = {
      total: applications.length,
      pending: applications.filter((app) => app.status === "pending").length,
      reviewed: applications.filter((app) => app.status === "reviewed").length,
      accepted: applications.filter((app) => app.status === "accepted").length,
      rejected: applications.filter((app) => app.status === "rejected").length,
    };
    return stats;
  };

  const getFilteredGroupedApplications = () => {
    const grouped = groupApplicationsByJobTitle();
    const filteredGrouped = {};

    Object.keys(grouped).forEach((jobTitle) => {
      const jobApplications = grouped[jobTitle];
      const filteredJobApplications = jobApplications.filter((app) => {
        const statusMatch =
          statusFilter === "all" || app.status === statusFilter;
        const searchMatch =
          !searchTerm ||
          app.memberName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          app.memberEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
          app.jobTitle.toLowerCase().includes(searchTerm.toLowerCase());
        return statusMatch && searchMatch;
      });

      if (filteredJobApplications.length > 0) {
        filteredGrouped[jobTitle] = filteredJobApplications;
      }
    });

    return filteredGrouped;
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
      setSnackbar({
        open: true,
        message: `Application marked as ${newStatus}`,
        severity: "success",
      });
    } catch (error) {
      console.error("Error updating status:", error);
      setSnackbar({
        open: true,
        message: "Failed to update status",
        severity: "error",
      });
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
      setSnackbar({
        open: true,
        message: "Notes saved successfully",
        severity: "success",
      });
    } catch (error) {
      console.error("Error saving notes:", error);
      setSnackbar({
        open: true,
        message: "Failed to save notes",
        severity: "error",
      });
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
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const stats = getApplicationStats();
  const groupedApplications = getFilteredGroupedApplications();

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: 400,
        }}
      >
        <CircularProgress size={60} />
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
          variant="contained"
        >
          Back to job offers
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* Enhanced Header Section */}
      <Box sx={{ mb: 4 }}>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 2,
            mb: 3,
          }}
        >
          <Box>
            <Typography
              variant="h4"
              component="h1"
              fontWeight="bold"
              gutterBottom
              color="primary"
            >
              Job Applications
            </Typography>
            <Typography variant="subtitle1" color="text.secondary">
              Manage and review candidate applications
            </Typography>
          </Box>

          <Button
            startIcon={<RefreshIcon />}
            onClick={fetchApplications}
            variant="outlined"
            sx={{ borderRadius: 2 }}
          >
            Refresh
          </Button>
        </Box>

        {/* Statistics Cards */}
        <Grid container spacing={2} sx={{ mb: 3, justifyContent: "center" }}>
          {[
            {
              key: "total",
              label: "Total",
              color: "primary",
              icon: <WorkIcon />,
            },
            {
              key: "pending",
              label: "Pending",
              color: "warning",
              icon: <ScheduleIcon />,
            },
            {
              key: "reviewed",
              label: "Reviewed",
              color: "info",
              icon: <VisibilityIcon />,
            },
            {
              key: "accepted",
              label: "Accepted",
              color: "success",
              icon: <CheckCircleIcon />,
            },
            {
              key: "rejected",
              label: "Rejected",
              color: "error",
              icon: <CancelIcon />,
            },
          ].map((stat) => (
            <Grid item xs={12} sm={6} md={2.4} key={stat.key}>
              <Card
                sx={{
                  textAlign: "center",
                  p: 3,
                  bgcolor: `${stat.color}.main`,
                  color: "white",
                  borderRadius: 3,
                  boxShadow: 3,
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                  alignItems: "center",
                  minHeight: 140,
                  transition: "all 0.3s ease-in-out",
                  "&:hover": {
                    transform: "translateY(-4px)",
                    boxShadow: 6,
                  },
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    mb: 1.5,
                  }}
                >
                  <Box
                    sx={{
                      p: 1,
                      borderRadius: "50%",
                      bgcolor: "rgba(255,255,255,0.2)",
                      mr: 1.5,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {React.cloneElement(stat.icon, {
                      sx: { fontSize: 20 },
                    })}
                  </Box>
                  <Typography
                    variant="h3"
                    fontWeight="bold"
                    sx={{ fontSize: { xs: "2rem", md: "2.5rem" } }}
                  >
                    {stats[stat.key]}
                  </Typography>
                </Box>
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 600,
                    fontSize: { xs: "0.9rem", md: "1rem" },
                  }}
                >
                  {stat.label}
                </Typography>
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* Search and Filter Bar */}
        <Card sx={{ p: 2, mb: 2, borderRadius: 3, boxShadow: 2 }}>
          <Box
            sx={{
              display: "flex",
              gap: 2,
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            <TextField
              placeholder="Search candidates, emails, or job titles..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: (
                  <SearchIcon sx={{ color: "text.secondary", mr: 1 }} />
                ),
              }}
              sx={{ minWidth: 250 }}
              size="small"
              variant="outlined"
            />

            <Box
              sx={{ display: "flex", gap: 1, flexWrap: "wrap", flexGrow: 1 }}
            >
              {["all", "pending", "reviewed", "accepted", "rejected"].map(
                (status) => (
                  <Chip
                    key={status}
                    label={`${
                      status.charAt(0).toUpperCase() + status.slice(1)
                    } ${status !== "all" ? `(${stats[status]})` : ""}`}
                    onClick={() => setStatusFilter(status)}
                    color={statusFilter === status ? "primary" : "default"}
                    variant={statusFilter === status ? "filled" : "outlined"}
                    clickable
                    sx={{ borderRadius: 2 }}
                  />
                )
              )}
            </Box>
          </Box>
        </Card>
      </Box>

      {applications.length === 0 ? (
        <Paper
          sx={{
            p: 6,
            textAlign: "center",
            background: `linear-gradient(135deg, ${theme.palette.background.default} 0%, ${theme.palette.primary.light}10 100%)`,
            borderRadius: 3,
          }}
        >
          <WorkIcon
            sx={{ fontSize: 80, color: "text.secondary", mb: 2, opacity: 0.5 }}
          />
          <Typography
            variant="h5"
            color="text.secondary"
            gutterBottom
            fontWeight="300"
          >
            No applications yet
          </Typography>
          <Typography
            variant="body1"
            color="text.secondary"
            sx={{ mb: 3, maxWidth: 400, mx: "auto" }}
          >
            When candidates apply to your job postings, their applications will
            appear here for review.
          </Typography>
          <Button
            variant="contained"
            startIcon={<WorkIcon />}
            onClick={() => navigate("/entreprise/job-offers")}
            sx={{ borderRadius: 2 }}
          >
            Manage Job Offers
          </Button>
        </Paper>
      ) : (
        <Box>
          {Object.keys(groupedApplications).map((jobTitle) => {
            const jobApplications = groupedApplications[jobTitle];
            const isExpanded = expandedJobs[jobTitle];

            return (
              <Card
                key={jobTitle}
                sx={{
                  mb: 3,
                  borderRadius: 3,
                  boxShadow: "0 4px 20px 0 rgba(0,0,0,0.1)",
                  overflow: "visible",
                }}
              >
                <CardContent sx={{ p: 0 }}>
                  {/* Enhanced Job Card Header */}
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      cursor: "pointer",
                      p: 3,
                      background: isExpanded
                        ? `linear-gradient(135deg, ${theme.palette.primary.light}20, ${theme.palette.primary.main}10)`
                        : "transparent",
                      borderRadius: 3,
                      transition: "all 0.3s ease",
                      "&:hover": {
                        backgroundColor: "action.hover",
                        transform: "translateY(-2px)",
                        boxShadow: 2,
                      },
                    }}
                    onClick={() => toggleJobExpansion(jobTitle)}
                  >
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        flexGrow: 1,
                      }}
                    >
                      <IconButton
                        size="small"
                        sx={{
                          mr: 2,
                          transition: "transform 0.3s ease",
                          transform: isExpanded
                            ? "rotate(180deg)"
                            : "rotate(0deg)",
                        }}
                      >
                        {isExpanded ? (
                          <KeyboardArrowUpIcon />
                        ) : (
                          <KeyboardArrowDownIcon />
                        )}
                      </IconButton>
                      <Box>
                        <Typography
                          variant="h6"
                          component="h2"
                          fontWeight="600"
                        >
                          {jobTitle}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {jobApplications.length} candidate
                          {jobApplications.length > 1 ? "s" : ""} applied
                        </Typography>
                      </Box>
                    </Box>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                      <Chip
                        label={`${jobApplications.length} application${
                          jobApplications.length > 1 ? "s" : ""
                        }`}
                        color="primary"
                        variant="outlined"
                        sx={{ fontWeight: "bold" }}
                      />
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ minWidth: 100 }}
                      >
                        {isExpanded ? "Click to collapse" : "Click to expand"}
                      </Typography>
                    </Box>
                  </Box>

                  <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                    <Divider />
                    <TableContainer>
                      <Table sx={{ minWidth: 650 }}>
                        <TableHead>
                          <TableRow sx={{ backgroundColor: "grey.50" }}>
                            <TableCell
                              sx={{
                                fontWeight: "bold",
                                fontSize: "0.9rem",
                                py: 2,
                              }}
                            >
                              Candidate
                            </TableCell>
                            <TableCell
                              sx={{
                                fontWeight: "bold",
                                fontSize: "0.9rem",
                                py: 2,
                              }}
                            >
                              Contact
                            </TableCell>
                            <TableCell
                              sx={{
                                fontWeight: "bold",
                                fontSize: "0.9rem",
                                py: 2,
                              }}
                            >
                              Applied
                            </TableCell>
                            <TableCell
                              sx={{
                                fontWeight: "bold",
                                fontSize: "0.9rem",
                                py: 2,
                              }}
                            >
                              Actions
                            </TableCell>
                            <TableCell
                              sx={{
                                fontWeight: "bold",
                                fontSize: "0.9rem",
                                py: 2,
                              }}
                            >
                              Status
                            </TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {jobApplications.map((application) => (
                            <TableRow
                              key={application.id}
                              hover
                              sx={{
                                "&:last-child td, &:last-child th": {
                                  border: 0,
                                },
                                background: favorites.has(application.id)
                                  ? "#fff8e1"
                                  : "inherit",
                                transition: "all 0.2s ease",
                              }}
                            >
                              {/* Candidate Column */}
                              <TableCell>
                                <Box
                                  sx={{ display: "flex", alignItems: "center" }}
                                >
                                  <Badge
                                    color="primary"
                                    overlap="circular"
                                    badgeContent={
                                      favorites.has(application.id) ? "★" : 0
                                    }
                                  >
                                    <Avatar
                                      src={
                                        application.memberImage
                                          ? application.memberImage.startsWith(
                                              "http"
                                            )
                                            ? application.memberImage
                                            : `http://localhost:5000${application.memberImage}`
                                          : ""
                                      }
                                      sx={{
                                        width: 45,
                                        height: 45,
                                        mr: 2,
                                        border: `2px solid ${theme.palette.primary.main}20`,
                                      }}
                                    >
                                      <PersonIcon />
                                    </Avatar>
                                  </Badge>
                                  <Box>
                                    <Box
                                      sx={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 1,
                                      }}
                                    >
                                      <Typography
                                        variant="subtitle1"
                                        fontWeight="600"
                                      >
                                        {application.memberName}
                                      </Typography>
                                      <IconButton
                                        size="small"
                                        onClick={() =>
                                          toggleFavorite(application.id)
                                        }
                                        color={
                                          favorites.has(application.id)
                                            ? "warning"
                                            : "default"
                                        }
                                      >
                                        {favorites.has(application.id) ? (
                                          <StarIcon />
                                        ) : (
                                          <StarBorderIcon />
                                        )}
                                      </IconButton>
                                    </Box>
                                    {application.notes && (
                                      <Chip
                                        label="Has notes"
                                        size="small"
                                        color="info"
                                        variant="outlined"
                                        sx={{ height: 20, fontSize: "0.7rem" }}
                                      />
                                    )}
                                  </Box>
                                </Box>
                              </TableCell>

                              {/* Contact Column */}
                              <TableCell>
                                <Box
                                  sx={{
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: 1,
                                  }}
                                >
                                  <Box
                                    sx={{
                                      display: "flex",
                                      alignItems: "center",
                                    }}
                                  >
                                    <EmailIcon
                                      sx={{
                                        fontSize: 16,
                                        mr: 1,
                                        color: "primary.main",
                                      }}
                                    />
                                    <Typography
                                      variant="body2"
                                      sx={{ wordBreak: "break-word" }}
                                    >
                                      {application.memberEmail}
                                    </Typography>
                                  </Box>
                                  {application.memberPhone && (
                                    <Box
                                      sx={{
                                        display: "flex",
                                        alignItems: "center",
                                      }}
                                    >
                                      <PhoneIcon
                                        sx={{
                                          fontSize: 16,
                                          mr: 1,
                                          color: "primary.main",
                                        }}
                                      />
                                      <Typography variant="body2">
                                        {application.memberPhone}
                                      </Typography>
                                    </Box>
                                  )}
                                </Box>
                              </TableCell>

                              {/* Application Date Column */}
                              <TableCell>
                                <Box
                                  sx={{ display: "flex", alignItems: "center" }}
                                >
                                  <ScheduleIcon
                                    sx={{
                                      fontSize: 16,
                                      mr: 1,
                                      color: "text.secondary",
                                    }}
                                  />
                                  <Typography variant="body2" fontWeight="500">
                                    {formatDate(application.applicationDate)}
                                  </Typography>
                                </Box>
                              </TableCell>

                              {/* Actions Column */}
                              <TableCell>
                                <Box
                                  sx={{
                                    display: "flex",
                                    gap: 1,
                                    flexWrap: "wrap",
                                  }}
                                >
                                  {application.coverLetter && (
                                    <Tooltip title="View Cover Letter">
                                      <Button
                                        startIcon={<DescriptionIcon />}
                                        onClick={() =>
                                          handleViewCoverLetter(application)
                                        }
                                        size="small"
                                        variant="outlined"
                                        color="primary"
                                        sx={{ borderRadius: 2 }}
                                      >
                                        Letter
                                      </Button>
                                    </Tooltip>
                                  )}

                                  {application.cvPath && (
                                    <Tooltip title="Download CV">
                                      <Button
                                        startIcon={<DownloadIcon />}
                                        href={`http://localhost:5000${application.cvPath}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        size="small"
                                        variant="outlined"
                                        sx={{ borderRadius: 2 }}
                                      >
                                        CV
                                      </Button>
                                    </Tooltip>
                                  )}

                                  <Tooltip title="View Candidate Profile">
                                    <Button
                                      startIcon={<ViewIcon />}
                                      onClick={() =>
                                        handleViewCandidate(
                                          application.member_id
                                        )
                                      }
                                      size="small"
                                      variant="outlined"
                                      sx={{ borderRadius: 2 }}
                                    >
                                      Profile
                                    </Button>
                                  </Tooltip>

                                  <Tooltip title="Send Message">
                                    <Button
                                      startIcon={<MessageIcon />}
                                      onClick={() =>
                                        handleSendMessage(application)
                                      }
                                      size="small"
                                      variant="contained"
                                      color="primary"
                                      sx={{ borderRadius: 2 }}
                                    >
                                      Message
                                    </Button>
                                  </Tooltip>
                                </Box>
                              </TableCell>

                              {/* Status Column */}
                              <TableCell>
                                <Box
                                  sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 1,
                                  }}
                                >
                                  <Chip
                                    label={application.status}
                                    color={getStatusColor(application.status)}
                                    size="small"
                                    sx={{ fontWeight: "bold", minWidth: 80 }}
                                  />
                                  <Tooltip title="More actions">
                                    <IconButton
                                      size="small"
                                      onClick={(e) =>
                                        handleMenuOpen(e, application)
                                      }
                                      sx={{
                                        border: `1px solid ${theme.palette.divider}`,
                                        "&:hover": {
                                          backgroundColor: "action.hover",
                                        },
                                      }}
                                    >
                                      <MoreVertIcon />
                                    </IconButton>
                                  </Tooltip>
                                </Box>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Collapse>
                </CardContent>
              </Card>
            );
          })}
        </Box>
      )}

      {/* Status Change Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={() => handleStatusChange("reviewed")}>
          <Typography color="info.main">Mark as Reviewed</Typography>
        </MenuItem>
        <MenuItem onClick={() => handleStatusChange("accepted")}>
          <Typography color="success.main">Accept Application</Typography>
        </MenuItem>
        <MenuItem onClick={() => handleStatusChange("rejected")}>
          <Typography color="error.main">Reject Application</Typography>
        </MenuItem>
        <MenuItem onClick={handleNotesOpen}>
          <EditIcon sx={{ mr: 1, color: "primary.main" }} />
          Add Notes
        </MenuItem>
      </Menu>

      {/* Notes Dialog */}
      <Dialog
        open={notesDialogOpen}
        onClose={() => setNotesDialogOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ bgcolor: "primary.main", color: "white" }}>
          {selectedApplication?.memberName} - Application Notes
        </DialogTitle>
        <DialogContent sx={{ p: 3 }}>
          <TextField
            label="Your Notes"
            multiline
            rows={6}
            fullWidth
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add your notes about this candidate..."
            sx={{ mt: 2 }}
            variant="outlined"
          />
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setNotesDialogOpen(false)} variant="outlined">
            Cancel
          </Button>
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
            width: "90%",
            maxWidth: "800px",
            maxHeight: "90vh",
            bgcolor: "background.paper",
            boxShadow: 24,
            p: 4,
            borderRadius: 3,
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
                  color="primary"
                >
                  Cover Letter - {selectedApplication.memberName}
                </Typography>
                <IconButton onClick={handleCloseCoverLetter} sx={{ border: 1 }}>
                  <CloseIcon />
                </IconButton>
              </Box>

              <Paper sx={{ p: 3, bgcolor: "grey.50" }}>
                <Typography
                  variant="body1"
                  sx={{ whiteSpace: "pre-line", lineHeight: 1.8 }}
                >
                  {selectedApplication.coverLetter}
                </Typography>
              </Paper>

              <Box sx={{ mt: 3, display: "flex", justifyContent: "flex-end" }}>
                <Button
                  onClick={handleCloseCoverLetter}
                  variant="contained"
                  startIcon={<ArrowBackIcon />}
                  sx={{ borderRadius: 2 }}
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
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ bgcolor: "primary.main", color: "white" }}>
          Send Message to {selectedApplication?.memberName}
        </DialogTitle>
        <DialogContent sx={{ p: 3 }}>
          <TextField
            label="Your Message"
            multiline
            rows={4}
            fullWidth
            value={messageContent}
            onChange={(e) => setMessageContent(e.target.value)}
            placeholder="Type your message here..."
            sx={{ mt: 2 }}
            variant="outlined"
          />
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button
            onClick={() => setMessageDialogOpen(false)}
            variant="outlined"
          >
            Cancel
          </Button>
          <Button
            onClick={handleMessageSend}
            variant="contained"
            disabled={!messageContent.trim()}
          >
            Send Message
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        message={snackbar.message}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      />
    </Box>
  );
};

export default EntrepriseJobApplications;
