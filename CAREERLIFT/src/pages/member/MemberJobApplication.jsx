import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  TextField,
  Button,
  Card,
  Avatar,
  CircularProgress,
  Alert,
  Grid,
  Paper,
  Chip,
  Divider,
  Container,
} from "@mui/material";
import {
  ArrowBack as ArrowBackIcon,
  Send as SendIcon,
  Business as CompanyIcon,
  LocationOn as LocationIcon,
  Work as WorkIcon,
  Schedule as ScheduleIcon,
} from "@mui/icons-material";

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
        sx={{ display: "flex", justifyContent: "center", p: 4, width: "100%" }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (error && !job) {
    return (
      <Box sx={{ width: "100%", p: 3 }}>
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
      <Box sx={{ width: "100%", p: 3  }}>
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
      <Box sx={{ width: "100%", p: 3 }}>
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
      <Box sx={{ width: "100%", p: 3 }}>
        <Alert severity="success" sx={{ mb: 2 }}>
          Application submitted successfully! Redirecting to job search...
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ width: "100%", p: { xs: 2, md: 3 }  }}>
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate("/member/jobsearch")}
        sx={{ mb: 3 }}
      >
        Back to Job Search
      </Button>

      <Grid container spacing={3}>
        {/* Job Details Card */}
        <Grid item xs={12}>
          <Paper elevation={2} sx={{ p: 3, borderRadius: 2, width: "100%" }}>
            <Box
              sx={{
                display: "flex",
                alignItems: "flex-start",
                gap: 3,
                mb: 2,
                flexWrap: { xs: "wrap", md: "nowrap" },
              }}
            >
              <Avatar
                src={
                  job.companyLogo
                    ? `http://localhost:5000${job.companyLogo}`
                    : ""
                }
                sx={{ width: 80, height: 80 }}
              >
                <CompanyIcon sx={{ fontSize: 40 }} />
              </Avatar>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography
                  variant="h4"
                  gutterBottom
                  fontWeight="600"
                  sx={{ wordBreak: "break-word" }}
                >
                  {job.titre}
                </Typography>
                <Typography variant="h6" color="primary" gutterBottom>
                  {job.companyName}
                </Typography>

                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 2 }}>
                  {job.localisation && (
                    <Chip
                      icon={<LocationIcon />}
                      label={job.localisation}
                      variant="outlined"
                      size="small"
                    />
                  )}
                  {job.typeContrat && (
                    <Chip
                      icon={<WorkIcon />}
                      label={job.typeContrat}
                      variant="outlined"
                      size="small"
                    />
                  )}
                  {job.experienceRequise && (
                    <Chip
                      icon={<ScheduleIcon />}
                      label={job.experienceRequise}
                      variant="outlined"
                      size="small"
                    />
                  )}
                </Box>
              </Box>
            </Box>

            {job.description && (
              <>
                <Divider sx={{ my: 3 }} />
                <Typography variant="h6" gutterBottom fontWeight="500">
                  Job Description
                </Typography>
                <Typography
                  variant="body1"
                  color="text.secondary"
                  sx={{ whiteSpace: "pre-line" }}
                >
                  {job.description}
                </Typography>
              </>
            )}
          </Paper>
        </Grid>

        {/* Application Form Card */}
        <Grid item xs={12}>
          <Paper elevation={2} sx={{ p: 4, borderRadius: 2 }}>
            <Typography variant="h5" gutterBottom fontWeight="600">
              Apply for this Position
            </Typography>

            {error && (
              <Alert severity="error" sx={{ mb: 3 }}>
                {error}
              </Alert>
            )}

            <Alert severity="info" sx={{ mb: 3 }}>
              Your CV will be automatically attached from your profile. Please
              write a cover letter to complete your application.
            </Alert>

            <TextField
              fullWidth
              multiline
              rows={8}
              label="Cover Letter"
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Introduce yourself and explain why you're a good fit for this position. Highlight your relevant skills and experience..."
              sx={{ mb: 3 }}
              variant="outlined"
              required
            />

            <Box
              sx={{
                display: "flex",
                gap: 2,
                justifyContent: "flex-end",
                flexWrap: "wrap",
              }}
            >
              <Button
                variant="outlined"
                onClick={() => navigate("/member/jobsearch")}
                disabled={submitting}
                size="large"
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
                  bgcolor: "#1976d2",
                  "&:hover": { bgcolor: "#1565c0" },
                  minWidth: 200,
                }}
              >
                {submitting ? "Submitting..." : "Submit Application"}
              </Button>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default MemberJobApplication;
