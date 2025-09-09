import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  TextField,
  Button,
  Card,
  CardContent,
  Typography,
  Grid,
  Chip,
  Avatar,
  Pagination,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  Alert,
} from "@mui/material";
import {
  Search as SearchIcon,
  Business as CompanyIcon,
  LocationOn as LocationIcon,
  Work as WorkIcon,
  AttachMoney as SalaryIcon,
  Send as SendIcon,
  Clear as ClearIcon,
  Visibility as ViewIcon,
} from "@mui/icons-material";

const MemberJobSearch = () => {
  const navigate = useNavigate();
  const [jobOffers, setJobOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    title: "",
    location: "",
    contractType: "",
    companyName: "",
  });
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 10,
  });
  const [contractTypes, setContractTypes] = useState([]);

  useEffect(() => {
    fetchContractTypes();
    fetchJobOffers();
  }, [pagination.currentPage]);

  const fetchContractTypes = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:5000/api/contract-types", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch contract types");
      }

      const data = await response.json();
      setContractTypes(data);
    } catch (error) {
      console.error("Error fetching contract types:", error);
    }
  };

  const fetchJobOffers = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem("token");

      const params = new URLSearchParams();
      if (filters.title && filters.title.trim() !== "")
        params.append("title", filters.title);
      if (filters.location && filters.location.trim() !== "")
        params.append("location", filters.location);
      if (filters.contractType && filters.contractType.trim() !== "")
        params.append("contractType", filters.contractType);
      if (filters.companyName && filters.companyName.trim() !== "")
        params.append("companyName", filters.companyName);
      params.append("page", pagination.currentPage);
      params.append("limit", pagination.itemsPerPage);

      const response = await fetch(
        `http://localhost:5000/api/joboffers?${params}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || data.details || "Failed to fetch job offers"
        );
      }

      setJobOffers(data.jobOffers);
      setPagination(data.pagination);
    } catch (error) {
      console.error("Error fetching job offers:", error);
      setError(error.message);
      setJobOffers([]);
      setPagination((prev) => ({ ...prev, totalItems: 0, totalPages: 1 }));
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleSearch = () => {
    setPagination((prev) => ({ ...prev, currentPage: 1 }));
    fetchJobOffers();
  };

  const handleClearFilters = () => {
    setFilters({
      title: "",
      location: "",
      contractType: "",
      companyName: "",
    });
    setPagination((prev) => ({ ...prev, currentPage: 1 }));
    setTimeout(() => fetchJobOffers(), 100);
  };

  const handlePageChange = (event, value) => {
    setPagination((prev) => ({ ...prev, currentPage: value }));
  };

  const handleViewDetails = (jobId) => {
    navigate(`/member/job-details/${jobId}`);
  };

  const handleApply = (jobId) => {
    navigate(`/member/job-application/${jobId}`);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const hasActiveFilters = Object.values(filters).some(
    (value) => value && value.trim() !== ""
  );

  return (
    <Box sx={{ p: 3, backgroundColor: " linear-gradient(135deg, #f5f7fa 0%, #e4eaf1 100%)", minHeight: "100vh" }}>
      {/* Search Filters */}
      <Card sx={{ mb: 3, p: 3, borderRadius: 2, boxShadow: 3 }}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            mb: 3,
            pb: 2,
            borderBottom: "1px solid #e0e0e0",
          }}
        >
          <Typography variant="h5" fontWeight="600" color="#004080">
            Find Your Dream Job
          </Typography>
          {hasActiveFilters && (
            <Button
              variant="outlined"
              startIcon={<ClearIcon />}
              onClick={handleClearFilters}
              size="medium"
              sx={{
                color: "#004080",
                borderColor: "#004080",
                "&:hover": {
                  backgroundColor: "rgba(0, 64, 128, 0.08)",
                  borderColor: "#003366",
                },
              }}
            >
              Clear Filters
            </Button>
          )}
        </Box>
        <Grid container spacing={3}>
          <Grid item xs={12} md={3}>
            <TextField
              fullWidth
              label="Job Title"
              value={filters.title}
              onChange={(e) => handleFilterChange("title", e.target.value)}
              placeholder="e.g. Software Developer"
              InputProps={{
                startAdornment: (
                  <SearchIcon sx={{ color: "text.secondary", mr: 1 }} />
                ),
              }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: 2,
                  "&:hover fieldset": {
                    borderColor: "#004080",
                  },
                  "&.Mui-focused fieldset": {
                    borderColor: "#004080",
                  },
                },
              }}
            />
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField
              fullWidth
              label="Location"
              value={filters.location}
              onChange={(e) => handleFilterChange("location", e.target.value)}
              placeholder="e.g. Paris, Remote"
              InputProps={{
                startAdornment: (
                  <LocationIcon sx={{ color: "text.secondary", mr: 1 }} />
                ),
              }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: 2,
                  "&:hover fieldset": {
                    borderColor: "#004080",
                  },
                  "&.Mui-focused fieldset": {
                    borderColor: "#004080",
                  },
                },
              }}
            />
          </Grid>
          <Grid item xs={12} md={3}>
            <FormControl fullWidth>
              <InputLabel
                sx={{
                  "&.Mui-focused": {
                    color: "#004080",
                  },
                }}
              >
                Contract Type
              </InputLabel>
              <Select
                value={filters.contractType}
                label="Contract Type"
                onChange={(e) =>
                  handleFilterChange("contractType", e.target.value)
                }
                sx={{
                  borderRadius: 2,
                  "& .MuiOutlinedInput-notchedOutline": {
                    borderColor: "rgba(0, 0, 0, 0.23)",
                  },
                  "&:hover .MuiOutlinedInput-notchedOutline": {
                    borderColor: "#004080",
                  },
                  "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                    borderColor: "#004080",
                  },
                }}
              >
                <MenuItem value="">All Types</MenuItem>
                {contractTypes.map((type) => (
                  <MenuItem key={type.id} value={type.name}>
                    {type.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField
              fullWidth
              label="Company Name"
              value={filters.companyName}
              onChange={(e) =>
                handleFilterChange("companyName", e.target.value)
              }
              placeholder="e.g. Google"
              InputProps={{
                startAdornment: (
                  <CompanyIcon sx={{ color: "text.secondary", mr: 1 }} />
                ),
              }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: 2,
                  "&:hover fieldset": {
                    borderColor: "#004080",
                  },
                  "&.Mui-focused fieldset": {
                    borderColor: "#004080",
                  },
                },
              }}
            />
          </Grid>
          <Grid item xs={12} sx={{ display: "flex", gap: 2, mt: 1 }}>
            <Button
              variant="contained"
              startIcon={<SearchIcon />}
              onClick={handleSearch}
              sx={{
                bgcolor: "#004080",
                borderRadius: 2,
                px: 4,
                py: 1,
                "&:hover": {
                  bgcolor: "#003366",
                  transform: "translateY(-2px)",
                  boxShadow: "0 4px 8px rgba(0, 64, 128, 0.2)",
                },
                transition: "all 0.2s ease",
                fontWeight: "600",
                fontSize: "1rem",
              }}
            >
              Search Jobs
            </Button>
            <Button
              variant="outlined"
              onClick={handleClearFilters}
              sx={{
                borderRadius: 2,
                px: 4,
                py: 1,
                color: "#004080",
                borderColor: "#004080",
                "&:hover": {
                  backgroundColor: "rgba(0, 64, 128, 0.08)",
                  borderColor: "#003366",
                  transform: "translateY(-2px)",
                },
                transition: "all 0.2s ease",
                fontWeight: "600",
              }}
            >
              Show All
            </Button>
          </Grid>
        </Grid>
      </Card>

      {/* Error Message */}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Job Listings */}
      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", p: 3 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <Typography variant="h6" gutterBottom>
            {pagination.totalItems} job offers found
            {hasActiveFilters && " (filtered)"}
          </Typography>

          {jobOffers.length === 0 ? (
            <Card sx={{ p: 3, textAlign: "center" }}>
              <Typography variant="h6" color="textSecondary" gutterBottom>
                {error ? "Error loading job offers" : "No job offers found"}
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                {error
                  ? "There was an error loading job offers. Please try again later."
                  : hasActiveFilters
                  ? "Try adjusting your search filters or clear them to see all available jobs."
                  : "There are currently no job offers available. Please check back later."}
              </Typography>
              {hasActiveFilters && (
                <Button
                  variant="contained"
                  onClick={handleClearFilters}
                  sx={{ bgcolor: "#004080", "&:hover": { bgcolor: "#003366" } }}
                >
                  Clear Filters & Show All Jobs
                </Button>
              )}
              {error && (
                <Button
                  variant="contained"
                  onClick={fetchJobOffers}
                  sx={{
                    bgcolor: "#004080",
                    "&:hover": { bgcolor: "#003366" },
                    mt: 1,
                  }}
                >
                  Try Again
                </Button>
              )}
            </Card>
          ) : (
            <>
              {jobOffers.map((job) => (
                <Card key={job.id} sx={{ mb: 2 }}>
                  <CardContent>
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                      }}
                    >
                      <Box
                        sx={{ display: "flex", alignItems: "center", gap: 2 }}
                      >
                        <Avatar
                          src={
                            job.companyLogo
                              ? `http://localhost:5000${job.companyLogo}`
                              : ""
                          }
                          sx={{ width: 60, height: 60 }}
                        >
                          <CompanyIcon />
                        </Avatar>
                        <Box>
                          <Typography variant="h6">{job.titre}</Typography>
                          <Typography variant="body2" color="textSecondary">
                            {job.companyName || "Unknown Company"} •{" "}
                            {job.companySector || "Unknown Sector"}
                          </Typography>
                          <Box
                            sx={{
                              display: "flex",
                              gap: 1,
                              mt: 1,
                              flexWrap: "wrap",
                            }}
                          >
                            <Chip
                              icon={<LocationIcon />}
                              label={job.localisation || "Not specified"}
                              size="small"
                              variant="outlined"
                            />
                            <Chip
                              icon={<WorkIcon />}
                              label={job.typeContrat || "Unknown"}
                              size="small"
                              variant="outlined"
                            />
                            {job.salaire && (
                              <Chip
                                icon={<SalaryIcon />}
                                label={job.salaire}
                                size="small"
                                variant="outlined"
                              />
                            )}
                          </Box>
                        </Box>
                      </Box>
                      <Box sx={{ textAlign: "right" }}>
                        <Typography variant="body2" color="textSecondary">
                          Posted:{" "}
                          {job.datePublication
                            ? formatDate(job.datePublication)
                            : "Unknown date"}
                        </Typography>
                        {job.dateExpiration && (
                          <Typography variant="body2" color="textSecondary">
                            Expires: {formatDate(job.dateExpiration)}
                          </Typography>
                        )}
                        <Typography variant="body2">
                          {job.applicationCount || 0} applications
                        </Typography>
                        <Box sx={{ display: "flex", gap: 1, mt: 1 }}>
                          <Button
                            variant="outlined"
                            startIcon={<ViewIcon />}
                            onClick={() => handleViewDetails(job.id)}
                          >
                            View Details
                          </Button>
                          <Button
                            variant="contained"
                            startIcon={<SendIcon />}
                            onClick={() => handleApply(job.id)}
                            sx={{
                              bgcolor: "#004080",
                              "&:hover": { bgcolor: "#003366" },
                            }}
                          >
                            Apply
                          </Button>
                        </Box>
                      </Box>
                    </Box>
                    <Typography sx={{ mt: 2, color: "text.secondary" }}>
                      {job.description && job.description.length > 200
                        ? `${job.description.substring(0, 200)}...`
                        : job.description || "No description available"}
                    </Typography>
                  </CardContent>
                </Card>
              ))}

              {pagination.totalPages > 1 && (
                <Box sx={{ display: "flex", justifyContent: "center", mt: 3 }}>
                  <Pagination
                    count={pagination.totalPages}
                    page={pagination.currentPage}
                    onChange={handlePageChange}
                    color="primary"
                  />
                </Box>
              )}
            </>
          )}
        </>
      )}
    </Box>
  );
};

export default MemberJobSearch;
