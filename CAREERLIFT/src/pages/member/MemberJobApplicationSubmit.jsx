import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  Chip,
  Button,
  CircularProgress,
  Alert,
  Paper,
  Avatar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@mui/material";
import {
  ArrowBack as ArrowBackIcon,
  Work as WorkIcon,
  Business as BusinessIcon,
  LocationOn as LocationIcon,
  AttachMoney as MoneyIcon,
  Event as DateIcon,
  Visibility as ViewIcon,
  Info as InfoIcon,
  Description as DescriptionIcon,
} from "@mui/icons-material";

// Helper function to decode JWT token
const decodeJWT = (token) => {
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map(function (c) {
          return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
        })
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch (error) {
    console.error("Error decoding JWT:", error);
    return null;
  }
};

const MemberJobApplicationSubmit = () => {
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [filteredApplications, setFilteredApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [coverLetterDialogOpen, setCoverLetterDialogOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    fetchApplications();
  }, []);

  useEffect(() => {
    if (applications.length > 0) {
      filterApplications();
    }
  }, [statusFilter, applications]);

  const filterApplications = () => {
    if (statusFilter === "all") {
      setFilteredApplications(applications);
    } else {
      setFilteredApplications(
        applications.filter(
          (app) => app.status?.toLowerCase() === statusFilter.toLowerCase()
        )
      );
    }
  };

  const fetchApplications = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem("token");

      console.log("Fetching applications with token:", token);

      if (!token) {
        setError("No authentication token found");
        navigate("/login");
        return;
      }

      // Decode the JWT token to get the user ID
      const decodedToken = decodeJWT(token);
      if (!decodedToken || !decodedToken.userId) {
        setError("Invalid token format");
        localStorage.removeItem("token");
        navigate("/login");
        return;
      }

      const userId = decodedToken.userId;
      console.log("User ID from token:", userId);

      const response = await fetch(
        `http://localhost:5000/api/member/job-applications/${userId}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      console.log("Response status:", response.status);

      // Check if response is JSON before parsing
      const contentType = response.headers.get("content-type");
      let responseData;

      if (contentType && contentType.includes("application/json")) {
        responseData = await response.json();
      } else {
        const text = await response.text();
        console.log("Non-JSON response:", text);
        throw new Error(
          `Server returned: ${text} (status: ${response.status})`
        );
      }

      if (response.status === 403) {
        setError(
          `Access forbidden: ${
            responseData.error || "Please check your permissions"
          }`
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
        throw new Error(
          `Failed to fetch applications: ${
            responseData.error || response.statusText
          }`
        );
      }

      console.log("Applications received:", responseData);
      setApplications(responseData);
      setFilteredApplications(responseData);
    } catch (error) {
      console.error("Error fetching applications:", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleViewCoverLetter = (application) => {
    setSelectedApplication(application);
    setCoverLetterDialogOpen(true);
  };

  const handleCloseCoverLetter = () => {
    setCoverLetterDialogOpen(false);
    setSelectedApplication(null);
  };

  const handleViewJobDetails = (jobId) => {
    navigate(`/member/job-details-after-submit/${jobId}`);
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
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
          onClick={() => navigate("/member/jobsearch")}
        >
          Back to Job Search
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
          My Job Applications
        </Typography>
        <Chip
          label={`${filteredApplications.length} applications`}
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

      {filteredApplications.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: "center" }}>
          <WorkIcon sx={{ fontSize: 60, color: "text.secondary", mb: 2 }} />
          <Typography variant="h6" color="text.secondary" gutterBottom>
            {applications.length === 0
              ? "No applications yet"
              : "No applications match the selected filter"}
          </Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            {applications.length === 0
              ? "You haven't applied to any jobs yet."
              : "Try selecting a different filter."}
          </Typography>
          {applications.length === 0 && (
            <Button
              variant="contained"
              onClick={() => navigate("/member/jobsearch")}
              startIcon={<WorkIcon />}
            >
              Browse Jobs
            </Button>
          )}
        </Paper>
      ) : (
        <TableContainer component={Paper}>
          <Table sx={{ minWidth: 650 }} aria-label="my applications table">
            <TableHead>
              <TableRow>
                <TableCell>Job & Company</TableCell>
                <TableCell>Details</TableCell>
                <TableCell>Application Date</TableCell>
                <TableCell>Actions</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredApplications.map((application) => (
                <TableRow key={application.id} hover>
                  {/* Job & Company Column */}
                  <TableCell>
                    <Box sx={{ display: "flex", alignItems: "center" }}>
                      <Avatar
                        src={
                          application.entrepriseLogo
                            ? `http://localhost:5000${application.entrepriseLogo}`
                            : ""
                        }
                        sx={{ width: 40, height: 40, mr: 2 }}
                      >
                        <BusinessIcon />
                      </Avatar>
                      <Box>
                        <Typography variant="subtitle1" fontWeight="bold">
                          {application.jobTitle}
                        </Typography>
                        <Typography variant="body2" color="primary">
                          {application.entrepriseName}
                        </Typography>
                      </Box>
                    </Box>
                  </TableCell>

                  {/* Job Details Column */}
                  <TableCell>
                    <Box
                      sx={{ display: "flex", flexDirection: "column", gap: 1 }}
                    >
                      <Box sx={{ display: "flex", alignItems: "center" }}>
                        <LocationIcon
                          sx={{ fontSize: 16, mr: 1, color: "text.secondary" }}
                        />
                        <Typography variant="body2">
                          {application.jobLocation || "Not specified"}
                        </Typography>
                      </Box>
                      <Box sx={{ display: "flex", alignItems: "center" }}>
                        <MoneyIcon
                          sx={{ fontSize: 16, mr: 1, color: "text.secondary" }}
                        />
                        <Typography variant="body2">
                          {application.jobSalary
                            ? `${application.jobSalary}`
                            : "Salary not specified"}
                        </Typography>
                      </Box>
                    </Box>
                  </TableCell>

                  {/* Application Date Column */}
                  <TableCell>
                    <Box sx={{ display: "flex", alignItems: "center" }}>
                      <DateIcon
                        sx={{ fontSize: 16, mr: 1, color: "text.secondary" }}
                      />
                      <Typography variant="body2">
                        {formatDate(application.applicationDate)}
                      </Typography>
                    </Box>
                  </TableCell>

                  {/* Actions Column */}
                  <TableCell>
                    <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                      {/* Job Details Button */}
                      <Button
                        startIcon={<InfoIcon />}
                        onClick={() =>
                          handleViewJobDetails(application.jobOffer_id)
                        }
                        size="small"
                        variant="outlined"
                      >
                        Details
                      </Button>

                      {/* Cover Letter Button */}
                      <Button
                        startIcon={<DescriptionIcon />}
                        onClick={() => handleViewCoverLetter(application)}
                        size="small"
                        variant="outlined"
                        color="primary"
                      >
                        Cover Letter
                      </Button>
                    </Box>
                  </TableCell>
                  {/* Status Column */}
                  <TableCell>
                    <Chip
                      label={application.status || "pending"}
                      color={getStatusColor(application.status)}
                      size="small"
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Cover Letter Dialog */}
      <Dialog
        open={coverLetterDialogOpen}
        onClose={handleCloseCoverLetter}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Cover Letter - {selectedApplication?.jobTitle}
        </DialogTitle>
        <DialogContent>
          {selectedApplication && (
            <>
              <Typography
                variant="body1"
                sx={{ whiteSpace: "pre-line", lineHeight: 1.6, mb: 2, mt: 2 }}
              >
                {selectedApplication.coverLetter}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Submitted on: {formatDate(selectedApplication.applicationDate)}
              </Typography>
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseCoverLetter}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default MemberJobApplicationSubmit;
