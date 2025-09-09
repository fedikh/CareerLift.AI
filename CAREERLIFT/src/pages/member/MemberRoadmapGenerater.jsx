import React, { useState } from "react";
import {
  Box,
  TextField,
  Button,
  Card,
  CardContent,
  Typography,
  CircularProgress,
  Alert,
  Container,
  Paper,
  Chip,
  Grid,
  Fade,
  Zoom,
  useTheme,
  alpha,
} from "@mui/material";

import {
  Lightbulb as LightbulbIcon,
  Schedule as ScheduleIcon,
  AutoAwesome as AIIcon,
  RocketLaunch as RocketIcon,
  TrendingUp as TrendingIcon,
  ArrowBack as ArrowBackIcon,
} from "@mui/icons-material";
import { useNavigate } from "react-router-dom";

const MemberRoadmapGenerater = () => {
  const [topic, setTopic] = useState("");
  const [roadmap, setRoadmap] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const theme = useTheme();
  const navigate = useNavigate();

  const generateRoadmap = async () => {
    setLoading(true);
    setError(null);
    setRoadmap([]);

    try {
      const response = await fetch(
        "http://localhost:5000/api/generate-roadmap",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ topic }),
        }
      );

      if (!response.ok) {
        throw new Error(`Server responded with ${response.status}`);
      }

      const data = await response.json();
      setRoadmap(data);
    } catch (error) {
      console.error("API error", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const primaryColor = "#004080";
  const secondaryColor = "#00b0ff";
  const gradientBackground = `linear-gradient(135deg, ${primaryColor} 0%, #0066cc 50%, ${secondaryColor} 100%)`;

  return (
    <Box
      sx={{
        minHeight: "80vh",
        background: "linear-gradient(135deg, #f5f7fa 0%, #e4eaf1 100%)",
        py: 4,
      }}
    >
      <button
        className="flex items-center text-[#004080] mb-6 font-medium"
        onClick={() => navigate("/member/ai-tools")}
      >
        <ArrowBackIcon className="mr-2" />
        Back to AI Tools
      </button>

      <Container maxWidth="xl">
        {/* Hero Section */}
        <Fade in timeout={1000}>
          <Paper
            elevation={0}
            sx={{
              background: gradientBackground,
              color: "white",
              p: { xs: 3, md: 6 },
              mb: 6,
              borderRadius: 4,
              textAlign: "center",
              position: "relative",
              overflow: "hidden",
            }}
          >
            <Box
              sx={{
                position: "absolute",
                top: -50,
                right: -50,
                fontSize: 200,
                opacity: 0.1,
                transform: "rotate(45deg)",
              }}
            >
              <AIIcon fontSize="inherit" />
            </Box>

            <Typography
              variant="h2"
              component="h1"
              gutterBottom
              sx={{
                fontWeight: 800,
                fontSize: { xs: "2rem", md: "3rem" },
                mb: 2,
              }}
            >
              <Box
                component="span"
                sx={{
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  gap: 1,
                }}
              >
                AI Roadmap Generator
                <AIIcon sx={{ fontSize: { xs: 32, md: 48 } }} />
              </Box>
            </Typography>

            <Typography
              variant="h6"
              sx={{
                opacity: 0.9,
                mb: 4,
                maxWidth: 600,
                mx: "auto",
                fontWeight: 300,
              }}
            >
              Transform your learning goals into structured, achievable roadmaps
              powered by artificial intelligence
            </Typography>

            <Grid container spacing={3} justifyContent="center">
              <Grid item xs={12} md={8}>
                <Box
                  sx={{
                    display: "flex",
                    gap: 2,
                    flexDirection: { xs: "column", sm: "row" },
                  }}
                >
                  <TextField
                    fullWidth
                    label="Enter your learning goal"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    disabled={loading}
                    placeholder="e.g., Learn React, Master Python, Become a Data Scientist"
                    variant="filled"
                    sx={{
                      "& .MuiFilledInput-root": {
                        backgroundColor: "rgba(255, 255, 255, 0.9)",
                        borderRadius: 2,
                        "&:hover": {
                          backgroundColor: "rgba(255, 255, 255, 1)",
                        },
                      },
                    }}
                  />
                  <Button
                    variant="contained"
                    onClick={generateRoadmap}
                    disabled={loading || !topic.trim()}
                    sx={{
                      minWidth: 140,
                      height: 56,
                      backgroundColor: "white",
                      color: primaryColor,
                      fontWeight: 600,
                      fontSize: "1rem",
                      "&:hover": {
                        backgroundColor: "rgba(255, 255, 255, 0.9)",
                        transform: "translateY(-2px)",
                        boxShadow: "0 8px 25px rgba(0, 64, 128, 0.3)",
                      },
                      "&:disabled": {
                        backgroundColor: "rgba(255, 255, 255, 0.5)",
                      },
                    }}
                  >
                    {loading ? (
                      <CircularProgress
                        size={24}
                        sx={{ color: primaryColor }}
                      />
                    ) : (
                      <>
                        Generate
                        <RocketIcon sx={{ ml: 1 }} />
                      </>
                    )}
                  </Button>
                </Box>
              </Grid>
            </Grid>
          </Paper>
        </Fade>

        {error && (
          <Fade in>
            <Alert
              severity="error"
              sx={{
                mb: 4,
                borderRadius: 3,
                border: `1px solid ${theme.palette.error.main}`,
              }}
            >
              {error}
            </Alert>
          </Fade>
        )}

        {/* Roadmap Results */}
        {roadmap.length > 0 && (
          <Fade in timeout={1500}>
            <Box>
              <Box sx={{ textAlign: "center", mb: 6 }}>
                <Typography
                  variant="h3"
                  component="h2"
                  gutterBottom
                  sx={{ color: primaryColor, fontWeight: 700 }}
                >
                  Your Learning Journey
                </Typography>
                <Typography
                  variant="h6"
                  color="text.secondary"
                  sx={{ maxWidth: 600, mx: "auto" }}
                >
                  Personalized roadmap for "{topic}" generated by AI
                </Typography>
              </Box>

              <Grid container spacing={3}>
                {roadmap.map((step, index) => (
                  <Grid item xs={12} md={6} lg={4} key={step.id || index}>
                    <Zoom in timeout={1000 + index * 200}>
                      <Card
                        elevation={4}
                        sx={{
                          height: "100%",
                          borderRadius: 3,
                          transition: "all 0.3s ease",
                          "&:hover": {
                            transform: "translateY(-8px)",
                            boxShadow: "0 16px 40px rgba(0, 64, 128, 0.2)",
                          },
                        }}
                      >
                        <CardContent sx={{ p: 3 }}>
                          {/* Step Number */}
                          <Box
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              mb: 3,
                            }}
                          >
                            <Box
                              sx={{
                                width: 40,
                                height: 40,
                                borderRadius: "50%",
                                backgroundColor: alpha(primaryColor, 0.1),
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                mr: 2,
                              }}
                            >
                              <Typography
                                variant="h6"
                                sx={{ color: primaryColor, fontWeight: 700 }}
                              >
                                {index + 1}
                              </Typography>
                            </Box>
                            <TrendingIcon sx={{ color: primaryColor }} />
                          </Box>

                          {/* Content */}
                          <Typography
                            variant="h6"
                            component="h3"
                            gutterBottom
                            sx={{
                              color: primaryColor,
                              fontWeight: 600,
                              minHeight: 64,
                            }}
                          >
                            {step.title}
                          </Typography>

                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ mb: 3, lineHeight: 1.6 }}
                          >
                            {step.description}
                          </Typography>

                          {/* Time Estimate */}
                          {step.estimated_time && (
                            <Box
                              sx={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                mt: 2,
                                pt: 2,
                                borderTop: `1px solid ${theme.palette.divider}`,
                              }}
                            >
                              <Chip
                                icon={<ScheduleIcon />}
                                label={step.estimated_time}
                                sx={{
                                  backgroundColor: alpha(primaryColor, 0.1),
                                  color: primaryColor,
                                  fontWeight: 600,
                                }}
                              />
                              <Typography
                                variant="caption"
                                color="text.secondary"
                              >
                                Step {index + 1} of {roadmap.length}
                              </Typography>
                            </Box>
                          )}
                        </CardContent>
                      </Card>
                    </Zoom>
                  </Grid>
                ))}
              </Grid>
            </Box>
          </Fade>
        )}

        {loading && (
          <Fade in timeout={500}>
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                minHeight: 300,
                mt: 4,
              }}
            >
              <CircularProgress
                size={80}
                thickness={4}
                sx={{
                  color: primaryColor,
                  mb: 3,
                }}
              />
              <Typography
                variant="h6"
                sx={{ color: primaryColor, fontWeight: 600, mb: 1 }}
              >
                AI is generating your roadmap...
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Analyzing your learning goal and creating the perfect plan
              </Typography>
            </Box>
          </Fade>
        )}

        {/* Empty State */}
        {!loading && roadmap.length === 0 && !error && (
          <Fade in timeout={1000}>
            <Box sx={{ textAlign: "center", mt: 8 }}>
              <LightbulbIcon
                sx={{
                  fontSize: 80,
                  color: alpha(primaryColor, 0.3),
                  mb: 3,
                }}
              />
              <Typography
                variant="h5"
                sx={{ color: primaryColor, mb: 2, fontWeight: 600 }}
              >
                Ready to Start Your Journey?
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                Enter your learning goal above and let AI create a personalized
                roadmap to help you achieve it
              </Typography>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "center",
                  gap: 2,
                  flexWrap: "wrap",
                }}
              >
                {[
                  "Learn Web Development",
                  "Master Data Science",
                  "Become a UX Designer",
                  "Study Machine Learning",
                ].map((suggestion) => (
                  <Chip
                    key={suggestion}
                    label={suggestion}
                    onClick={() => setTopic(suggestion)}
                    sx={{
                      backgroundColor: alpha(primaryColor, 0.1),
                      color: primaryColor,
                      cursor: "pointer",
                      "&:hover": {
                        backgroundColor: alpha(primaryColor, 0.2),
                      },
                    }}
                  />
                ))}
              </Box>
            </Box>
          </Fade>
        )}
      </Container>
    </Box>
  );
};

export default MemberRoadmapGenerater;
