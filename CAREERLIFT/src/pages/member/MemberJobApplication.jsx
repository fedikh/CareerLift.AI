import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  TextField,
  Button,
  Avatar,
  CircularProgress,
  Alert,
  Grid,
  Paper,
  Chip,
  Divider,
  Container,
  AppBar,
  Toolbar,
  IconButton,
  useScrollTrigger,
  Slide,
  Fab,
  Fade,
} from "@mui/material";
import {
  ArrowBack as ArrowBackIcon,
  Send as SendIcon,
  Business as CompanyIcon,
  LocationOn as LocationIcon,
  Work as WorkIcon,
  Schedule as ScheduleIcon,
  Description as DescriptionIcon,
  KeyboardArrowUp as KeyboardArrowUpIcon,
} from "@mui/icons-material";

function ScrollTop({ children }) {
  const trigger = useScrollTrigger({
    disableHysteresis: true,
    threshold: 100,
  });

  const handleClick = (event) => {
    const anchor = (event.target.ownerDocument || document).querySelector(
      "#back-to-top-anchor"
    );
    if (anchor) {
      anchor.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  };

  return (
    <Slide in={trigger} direction="up">
      <Box
        onClick={handleClick}
        role="presentation"
        sx={{ position: "fixed", bottom: 24, right: 24 }}
      >
        {children}
      </Box>
    </Slide>
  );
}

const MemberJobApplication = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [coverLetter, setCoverLetter] = useState("");
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetchJobDetails();
  }, [id]);

  const fetchJobDetails = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const response = await fetch(
        `http://localhost:5000/api/member/joboffers/${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch job details");
      }

      const jobData = await response.json();
      setJob(jobData);
    } catch (error) {
      console.error("Error fetching job details:", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitApplication = async () => {
    try {
      setSubmitting(true);
      setError(null);

      console.log("Submitting application for job ID:", id);

      const token = localStorage.getItem("token");
      const response = await fetch(
        "http://localhost:5000/api/job-applications",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            jobOffer_id: parseInt(id),
            coverLetter: coverLetter,
          }),
        }
      );

      const responseData = await response.json();

      if (!response.ok) {
        throw new Error(
          responseData.error ||
            `Failed to submit application (Status: ${response.status})`
        );
      }

      console.log("Application successful:", responseData);
      setSuccess(true);
      setTimeout(() => {
        navigate("/member/jobsearch");
      }, 2000);
    } catch (error) {
      console.error("Error submitting application:", error);
      setError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "100vh",
          width: "100%",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (error && !job) {
    return (
      <Box sx={{ width: "100%", minHeight: "100vh", p: 3 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate("/member/jobsearch")}
          variant="outlined"
        >
          Back to Job Search
        </Button>
      </Box>
    );
  }

  if (!job) {
    return (
      <Box sx={{ width: "100%", minHeight: "100vh", p: 3 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          Job not found
        </Alert>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate("/member/jobsearch")}
          variant="outlined"
        >
          Back to Job Search
        </Button>
      </Box>
    );
  }

  // Check if job is expired
  const isExpired =
    job.dateExpiration && new Date(job.dateExpiration) < new Date();
  const isClosed = job.statusOffre && job.statusOffre !== "PUBLISHED";

  if (isExpired || isClosed) {
    return (
      <Box sx={{ width: "100%", minHeight: "100vh", p: 3 }}>
        <Alert severity="warning" sx={{ mb: 2 }}>
          {isExpired
            ? "This job posting has expired and is no longer accepting applications."
            : "This job is not currently accepting applications."}
        </Alert>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate("/member/jobsearch")}
          variant="outlined"
        >
          Back to Job Search
        </Button>
      </Box>
    );
  }

  if (success) {
    return (
      <Box sx={{ width: "100%", minHeight: "100vh", p: 3 }}>
        <Alert severity="success" sx={{ mb: 2 }}>
          Application submitted successfully! Redirecting to job search...
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ width: "100%", p: { xs: 2, md: 3 } }}>
      {" "}
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate("/member/jobsearch")}
        sx={{ mb: 3 }}
      >
        {" "}
        Back to Job Search{" "}
      </Button>
      <div id="back-to-top-anchor" />
      {/* Job Details Section - Top Half */}
      <Box
        sx={{
          flex: 1,
          overflow: "auto",
          p: { xs: 2, md: 4 },
          backgroundColor: "linear-gradient(135deg, #f5f7fa 0%, #e4eaf1 100%)",
        }}
      >
        <Container maxWidth="xl" sx={{ py: 2 }}>
          <Paper
            elevation={0}
            sx={{
              p: 4,
              borderRadius: 3,
              background: "white",
              boxShadow: "0 4px 20px rgba(0,0,0,0.06)",
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "flex-start",
                gap: 3,
                mb: 3,
                flexWrap: { xs: "wrap", md: "nowrap" },
              }}
            >
              <Avatar
                src={
                  job.companyLogo
                    ? `http://localhost:5000${job.companyLogo}`
                    : ""
                }
                sx={{
                  width: 90,
                  height: 90,
                  backgroundColor: "primary.main",
                  "& .MuiSvgIcon-root": { fontSize: 50 },
                }}
              >
                <CompanyIcon />
              </Avatar>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography
                  variant="h3"
                  gutterBottom
                  fontWeight="700"
                  sx={{
                    wordBreak: "break-word",
                    color: "text.primary",
                    fontSize: { xs: "1.75rem", md: "2.5rem" },
                    mb: 1,
                  }}
                >
                  {job.titre}
                </Typography>
                <Typography
                  variant="h5"
                  gutterBottom
                  sx={{
                    color: "primary.main",
                    fontWeight: 600,
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                    mb: 2,
                  }}
                >
                  <CompanyIcon fontSize="small" />
                  {job.companyName}
                </Typography>

                <Box
                  sx={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 1.5,
                    mt: 2.5,
                  }}
                >
                  {job.localisation && (
                    <Chip
                      icon={<LocationIcon />}
                      label={job.localisation}
                      variant="outlined"
                      size="medium"
                      sx={{
                        backgroundColor: "rgba(25, 118, 210, 0.08)",
                        fontWeight: 500,
                      }}
                    />
                  )}
                  {job.typeContrat && (
                    <Chip
                      icon={<WorkIcon />}
                      label={job.typeContrat}
                      variant="outlined"
                      size="medium"
                      sx={{
                        backgroundColor: "rgba(25, 118, 210, 0.08)",
                        fontWeight: 500,
                      }}
                    />
                  )}
                  {job.experienceRequise && (
                    <Chip
                      icon={<ScheduleIcon />}
                      label={job.experienceRequise}
                      variant="outlined"
                      size="medium"
                      sx={{
                        backgroundColor: "rgba(25, 118, 210, 0.08)",
                        fontWeight: 500,
                      }}
                    />
                  )}
                </Box>
              </Box>
            </Box>

            {job.description && (
              <>
                <Divider sx={{ my: 4 }} />
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                    mb: 2.5,
                  }}
                >
                  <DescriptionIcon color="primary" />
                  <Typography variant="h5" fontWeight="600">
                    Job Description
                  </Typography>
                </Box>
                <Box
                  sx={{
                    p: 3,
                    backgroundColor: "grey.50",
                    borderRadius: 2,
                    border: "1px solid",
                    borderColor: "divider",
                  }}
                >
                  <Typography
                    variant="body1"
                    sx={{
                      whiteSpace: "pre-line",
                      lineHeight: 1.7,
                      color: "text.secondary",
                      fontSize: "1.1rem",
                    }}
                  >
                    {job.description}
                  </Typography>
                </Box>
              </>
            )}
          </Paper>
        </Container>
      </Box>
      {/* Application Form Section - Bottom Half */}
      <Box
        sx={{
          flex: 1,
          overflow: "auto",
          p: { xs: 2, md: 4 },
          backgroundColor: "linear-gradient(135deg, #f5f7fa 0%, #e4eaf1 100%)",
          borderTop: 1,
          borderColor: "divider",
        }}
      >
        <Container maxWidth="xl" sx={{ py: 2 }}>
          <Paper
            elevation={0}
            sx={{
              p: 4,
              borderRadius: 3,
              background:
                "linear-gradient(to bottom, #f8f9fa 0%, #ffffff 100%)",
              border: "1px solid",
              borderColor: "divider",
            }}
          >
            <Typography
              variant="h4"
              gutterBottom
              fontWeight="700"
              sx={{ mb: 3, color: "primary.main" }}
            >
              Apply for this Position
            </Typography>

            {error && (
              <Alert severity="error" sx={{ mb: 3 }}>
                {error}
              </Alert>
            )}

            <Alert
              severity="info"
              sx={{
                mb: 3,
                "& .MuiAlert-message": {
                  width: "100%",
                },
              }}
            >
              Your CV will be automatically attached from your profile. Please
              write a cover letter to complete your application.
            </Alert>

            <TextField
              fullWidth
              multiline
              rows={10}
              label="Cover Letter"
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Introduce yourself and explain why you're a good fit for this position. Highlight your relevant skills and experience..."
              sx={{ mb: 3 }}
              variant="outlined"
              required
              InputProps={{
                sx: {
                  fontSize: "1rem",
                  lineHeight: 1.5,
                },
              }}
              InputLabelProps={{
                sx: {
                  fontSize: "1rem",
                  fontWeight: 500,
                },
              }}
            />

            <Box
              sx={{
                display: "flex",
                gap: 2,
                justifyContent: "flex-end",
                flexWrap: "wrap",
                mt: 4,
              }}
            >
              <Button
                variant="outlined"
                onClick={() => navigate("/member/jobsearch")}
                disabled={submitting}
                size="large"
                sx={{
                  px: 4,
                  py: 1.5,
                  minWidth: 140,
                  fontSize: "1rem",
                  fontWeight: 500,
                }}
              >
                Cancel
              </Button>
              <Button
                variant="contained"
                startIcon={
                  submitting ? <CircularProgress size={20} /> : <SendIcon />
                }
                onClick={handleSubmitApplication}
                disabled={submitting || !coverLetter.trim()}
                size="large"
                sx={{
                  px: 4,
                  py: 1.5,
                  minWidth: 200,
                  fontSize: "1rem",
                  fontWeight: 600,
                  boxShadow: "0 4px 12px rgba(25, 118, 210, 0.2)",
                  "&:hover": {
                    boxShadow: "0 6px 14px rgba(25, 118, 210, 0.3)",
                    backgroundColor: "#1565c0",
                  },
                }}
              >
                {submitting ? "Submitting..." : "Submit Application"}
              </Button>
            </Box>
          </Paper>
        </Container>
      </Box>
      <ScrollTop>
        <Fab color="primary" size="medium" aria-label="scroll back to top">
          <KeyboardArrowUpIcon />
        </Fab>
      </ScrollTop>
    </Box>
  );
};

export default MemberJobApplication;
