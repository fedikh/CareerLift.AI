import React, { useState, useEffect } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
  Box,
  Typography,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Avatar,
  Skeleton,
  Stack,
} from "@mui/material";
import { Add as AddIcon } from "@mui/icons-material";

const EntrepriseJobOffers = () => {
  const entrepriseData = useOutletContext();
  const navigate = useNavigate();
  const [jobOffers, setJobOffers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchJobOffers = async () => {
      try {
        const token = localStorage.getItem("token");
        const response = await fetch(
          `http://localhost:5000/api/entreprise/${entrepriseData.id}/joboffers`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch job offers");
        }

        const data = await response.json();
        setJobOffers(data);
      } catch (error) {
        console.error("Error fetching job offers:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchJobOffers();
  }, [entrepriseData.id]);

  const getStatusColor = (status) => {
    switch (status) {
      case "PUBLISHED":
        return "success";
      case "DRAFT":
        return "default";
      case "EXPIRED":
        return "warning";
      case "CLOSED":
        return "error";
      case "SUSPENDED":
        return "secondary";
      default:
        return "default";
    }
  };

  if (loading) {
    return (
      <Box sx={{ p: 4 }}>
        <Stack spacing={3}>
          <Skeleton variant="rectangular" width="100%" height={56} />
          <Skeleton variant="rectangular" width="100%" height={400} />
        </Stack>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        p: 4,
        backgroundColor: "linear-gradient(135deg, #f5f7fa 0%, #e4eaf1 100%)",
        minHeight: "100vh",
      }}
    >
      <Box
        sx={{
          maxWidth: 1400,
          mx: "auto",
        }}
      >
        {/* Header Section */}
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            mb: 4,
            flexWrap: "wrap",
            gap: 2,
          }}
        >
          <Typography variant="h4" sx={{ fontWeight: 600, color: "#1a202c" }}>
            Job Offers Management
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate("/entreprise/post-job")}
            sx={{
              bgcolor: "#004080",
              "&:hover": { bgcolor: "#4338ca" },
              px: 3,
              py: 1.5,
              borderRadius: "8px",
              textTransform: "none",
              fontSize: "1rem",
              boxShadow: "0 4px 6px -1px rgba(79, 70, 229, 0.2)",
            }}
          >
            Create New Offer
          </Button>
        </Box>

        {/* Job Offers Table */}
        <Paper
          elevation={0}
          sx={{
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            overflow: "hidden",
            boxShadow: "0 1px 3px 0 rgba(0, 0, 0, 0.05)",
          }}
        >
          <TableContainer>
            <Table sx={{ minWidth: 800 }}>
              <TableHead sx={{ bgcolor: "#f7fafc" }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600, color: "#4a5568" }}>
                    Job Title
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, color: "#4a5568" }}>
                    Contract
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, color: "#4a5568" }}>
                    Status
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, color: "#4a5568" }}>
                    Posted Date
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, color: "#4a5568" }}>
                    Expiration
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {jobOffers.map((offer) => (
                  <TableRow
                    key={offer.id}
                    hover
                    onClick={() =>
                      navigate(`/entreprise/joboffers/${offer.id}`)
                    }
                    sx={{
                      cursor: "pointer",
                      "&:last-child td": { borderBottom: 0 },
                      "&:hover": { bgcolor: "#f8fafc" },
                    }}
                  >
                    <TableCell>
                      <Box
                        sx={{ display: "flex", alignItems: "center", gap: 2 }}
                      >
                        <Avatar
                          src={
                            entrepriseData.imageProfil
                              ? `http://localhost:5000${entrepriseData.imageProfil}`
                              : ""
                          }
                          sx={{ width: 40, height: 40 }}
                        />
                        <Typography fontWeight={500} sx={{ color: "#1a202c" }}>
                          {offer.titre}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell sx={{ color: "#4a5568" }}>
                      {offer.typeContrat}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={offer.statusOffre}
                        color={getStatusColor(offer.statusOffre)}
                        size="small"
                        sx={{
                          fontWeight: 500,
                          textTransform: "capitalize",
                          borderRadius: "6px",
                        }}
                      />
                    </TableCell>
                    <TableCell sx={{ color: "#4a5568" }}>
                      {new Date(offer.datePublication).toLocaleDateString(
                        "en-US",
                        {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        }
                      )}
                    </TableCell>
                    <TableCell sx={{ color: "#4a5568" }}>
                      {offer.dateExpiration
                        ? new Date(offer.dateExpiration).toLocaleDateString(
                            "en-US",
                            {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            }
                          )
                        : "No expiration"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          {jobOffers.length === 0 && (
            <Box
              sx={{
                p: 8,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                textAlign: "center",
              }}
            >
              <img
                src="/empty-state.svg"
                alt="No job offers"
                style={{ width: 200, marginBottom: 24 }}
              />
              <Typography
                variant="h6"
                sx={{ mb: 1, color: "#1a202c", fontWeight: 600 }}
              >
                No job offers yet
              </Typography>
              <Typography
                variant="body1"
                sx={{ mb: 3, color: "#718096", maxWidth: 400 }}
              >
                Get started by creating your first job offer to attract top
                talent
              </Typography>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => navigate("/entreprise/post-job")}
                sx={{
                  bgcolor: "#4f46e5",
                  "&:hover": { bgcolor: "#4338ca" },
                  px: 3,
                  py: 1.5,
                  borderRadius: "8px",
                  textTransform: "none",
                }}
              >
                Create Job Offer
              </Button>
            </Box>
          )}
        </Paper>
      </Box>
    </Box>
  );
};

export default EntrepriseJobOffers;
