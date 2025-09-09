import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  CircularProgress,
  Alert,
  Chip,
  Button,
  Modal,
  IconButton,
} from "@mui/material";
import {
  ArrowBack as ArrowBackIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  Home as HomeIcon,
  Event as DateIcon,
  Description as DescriptionIcon,
  Article as ArticleIcon,
  InsertDriveFile as InsertDriveFileIcon,
  Close as CloseIcon,
} from "@mui/icons-material";

const EntrepriseCandidateDetail = () => {
  const { candidateId } = useParams();
  const navigate = useNavigate();
  const [candidate, setCandidate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedApplication, setSelectedApplication] = useState(null);

  useEffect(() => {
    fetchCandidateDetails();
  }, [candidateId]);

  const fetchCandidateDetails = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      console.log("Token:", token);

      const response = await fetch(
        `http://localhost:5000/api/entreprise/candidate/${candidateId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      console.log("Response status:", response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Error response:", errorText);
        throw new Error("Failed to fetch candidate details");
      }

      const data = await response.json();
      console.log("Candidate data:", data);
      setCandidate(data);
    } catch (error) {
      console.error("Error fetching candidate details:", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getFileIconAndColor = (type) => {
    const lc = type.toLowerCase();
    if (lc.includes("cv")) {
      return { IconComponent: DescriptionIcon, color: "text-blue-700" };
    } else if (
      lc.includes("motivation") ||
      lc.includes("cover letter") ||
      lc.includes("lettre de motivation")
    ) {
      return { IconComponent: ArticleIcon, color: "text-orange-500" };
    } else {
      return { IconComponent: InsertDriveFileIcon, color: "text-gray-600" };
    }
  };

  const openApplicationModal = (application) => {
    setSelectedApplication(application);
  };

  const closeApplicationModal = () => {
    setSelectedApplication(null);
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
          onClick={() => navigate("/entreprise/applications")}
        >
          Back to Applications
        </Button>
      </Box>
    );
  }

  if (!candidate) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          Candidate not found
        </Alert>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate("/entreprise/applications")}
        >
          Back to Applications
        </Button>
      </Box>
    );
  }

  return (
    <div className="flex-grow p-4 bg-gray-100 min-h-screen">
      {/* Profile Header */}
      <div className="bg-white rounded-xl shadow-md mb-8 p-6 flex flex-col md:flex-row items-center gap-6 text-black">
        <img
          src={
            candidate.imageProfil
              ? candidate.imageProfil.startsWith("http")
                ? candidate.imageProfil
                : `http://localhost:5000${candidate.imageProfil}`
              : ""
          }
          alt="Profile"
          className="w-36 h-36 rounded-full border-4 border-white shadow-lg object-cover"
        />
        <div>
          <h1 className="text-4xl font-extrabold">{candidate.fullname}</h1>
          <p className="text-gray-700 opacity-90">Candidate</p>
          <span
            className={`inline-block mt-2 px-3 py-1 rounded-full text-sm font-semibold ${
              candidate.disponible
                ? "bg-green-200 text-green-800"
                : "bg-red-200 text-red-800"
            }`}
          >
            {candidate.disponible ? "Available" : "Not Available"}
          </span>
        </div>
        <div className="flex-grow" />
        <button
          type="button"
          className="bg-[#004080] hover:bg-[#003366] transition-colors rounded-lg px-6 py-3 text-white font-bold text-lg shadow-md hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-[#002244]"
          onClick={() => navigate("/entreprise/applications")}
        >
          <ArrowBackIcon className="mr-2" />
          Back to Applications
        </button>
      </div>

      {/* Personal Info */}
      <section className="bg-white rounded-xl shadow-md p-6 mb-8">
        <h2 className="text-xl font-bold mb-4">Personal Information</h2>
        <hr className="mb-6 border-gray-300" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="flex items-center gap-3">
            <EmailIcon className="text-blue-600" />
            <div>
              <div className="font-semibold">Email</div>
              <div className="text-gray-600">{candidate.email}</div>
            </div>
          </div>
          {candidate.telephone && (
            <div className="flex items-center gap-3">
              <PhoneIcon className="text-blue-600" />
              <div>
                <div className="font-semibold">Phone</div>
                <div className="text-gray-600">{candidate.telephone}</div>
              </div>
            </div>
          )}
          {candidate.adresse && (
            <div className="flex items-center gap-3">
              <HomeIcon className="text-blue-600" />
              <div>
                <div className="font-semibold">Address</div>
                <div className="text-gray-600">{candidate.adresse}</div>
              </div>
            </div>
          )}
          {candidate.dateNaissance && (
            <div className="flex items-center gap-3">
              <DateIcon className="text-blue-600" />
              <div>
                <div className="font-semibold">Date of Birth</div>
                <div className="text-gray-600">
                  {formatDate(candidate.dateNaissance)}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Professional Info */}
      <section className="bg-white rounded-xl shadow-md p-6 mb-8">
        <h2 className="text-xl font-bold mb-4">Professional Information</h2>
        <hr className="mb-6 border-gray-300" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {candidate.experience && (
            <div>
              <h3 className="font-semibold mb-1">Experience</h3>
              <p className="text-gray-600 whitespace-pre-line">
                {candidate.experience}
              </p>
            </div>
          )}
          {candidate.formation && (
            <div>
              <h3 className="font-semibold mb-1">Education</h3>
              <p className="text-gray-600 whitespace-pre-line">
                {candidate.formation}
              </p>
            </div>
          )}
          {candidate.competences && (
            <div>
              <h3 className="font-semibold mb-1">Skills</h3>
              <p className="text-gray-600 whitespace-pre-line">
                {candidate.competences}
              </p>
            </div>
          )}
          {candidate.langues && (
            <div>
              <h3 className="font-semibold mb-1">Languages</h3>
              <p className="text-gray-600">{candidate.langues}</p>
            </div>
          )}
          {candidate.salaireAttendu && (
            <div>
              <h3 className="font-semibold mb-1">Expected Salary</h3>
              <p className="text-gray-600">{candidate.salaireAttendu} $</p>
            </div>
          )}
        </div>
      </section>

      {/* Documents - CV and Motivation Letter */}
      {(candidate.cvPath ||
        candidate.motivationLetterPath ||
        (candidate.files && candidate.files.length > 0)) && (
        <section className="bg-white rounded-xl shadow-md p-6 mb-8">
          <h2 className="text-xl font-bold mb-4">Documents</h2>
          <hr className="mb-6 border-gray-300" />
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {candidate.motivationLetterPath && (
              <div className="bg-gray-50 rounded-lg p-6 text-center shadow hover:shadow-lg transition-transform transform hover:-translate-y-1 flex flex-col justify-between min-h-[220px]">
                <div>
                  <ArticleIcon
                    sx={{ fontSize: 50 }}
                    className="text-orange-500 mb-2 mx-auto"
                  />
                  <h3 className="font-bold mb-1">Motivation Letter</h3>
                  <p className="text-gray-600 mb-4">
                    {candidate.motivationLetterPath.endsWith(".pdf")
                      ? "PDF Document"
                      : "Document File"}
                  </p>
                </div>
                <a
                  href={
                    candidate.motivationLetterPath.startsWith("http")
                      ? candidate.motivationLetterPath
                      : `http://localhost:5000${candidate.motivationLetterPath}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-[#004080] hover:bg-[#003366] text-white font-semibold py-2 rounded-md block transition-colors"
                >
                  Download
                </a>
              </div>
            )}
            {/* Display all files from the files array */}
            {candidate.files &&
              candidate.files.map((file) => {
                const { IconComponent, color } = getFileIconAndColor(
                  file.type_fichier
                );
                return (
                  <div
                    key={file.id}
                    className="bg-gray-50 rounded-lg p-6 text-center shadow hover:shadow-lg transition-transform transform hover:-translate-y-1 flex flex-col justify-between min-h-[220px]"
                  >
                    <div>
                      <IconComponent
                        sx={{ fontSize: 50 }}
                        className={`${color} mb-2 mx-auto`}
                      />
                      <h3 className="font-bold mb-1">{file.type_fichier}</h3>
                      <p className="text-gray-600 mb-4">
                        {file.fileUrl.endsWith(".pdf")
                          ? "PDF Document"
                          : "Document File"}
                      </p>
                    </div>
                    <a
                      href={
                        file.fileUrl.startsWith("http")
                          ? file.fileUrl
                          : `http://localhost:5000${file.fileUrl}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-[#004080] hover:bg-[#003366] text-white font-semibold py-2 rounded-md block transition-colors"
                    >
                      See
                    </a>
                  </div>
                );
              })}
          </div>
        </section>
      )}

      {/* Applications to our company */}
      {candidate.applications && candidate.applications.length > 0 && (
        <section className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-bold mb-4">
            Applications to Your Company
          </h2>
          <hr className="mb-6 border-gray-300" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {candidate.applications.map((app) => (
              <div
                key={app.id}
                className="bg-gray-50 rounded-lg p-6 shadow hover:shadow-lg transition-all min-h-[300px] flex flex-col justify-between cursor-pointer"
                onClick={() => openApplicationModal(app)}
              >
                <div>
                  <h3 className="font-bold text-lg mb-2">{app.jobTitle}</h3>
                  <p className="text-gray-600 mb-3">
                    Applied: {formatDate(app.applicationDate)}
                  </p>
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-sm font-semibold mb-4 ${
                      app.status === "accepted"
                        ? "bg-green-200 text-green-800"
                        : app.status === "rejected"
                        ? "bg-red-200 text-red-800"
                        : app.status === "reviewed"
                        ? "bg-blue-200 text-blue-800"
                        : "bg-yellow-200 text-yellow-800"
                    }`}
                  >
                    {app.status}
                  </span>

                  {app.coverLetter && (
                    <div>
                      <h4 className="font-semibold mb-2">
                        Cover Letter Preview:
                      </h4>
                      <p className="text-gray-600">
                        {app.coverLetter.length > 100
                          ? `${app.coverLetter.substring(0, 100)}...`
                          : app.coverLetter}
                      </p>
                      <p className="text-blue-600 mt-2 text-sm">
                        Click to view full cover letter
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Modal for viewing application details */}
      <Modal
        open={!!selectedApplication}
        onClose={closeApplicationModal}
        aria-labelledby="application-modal-title"
        aria-describedby="application-modal-description"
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
              <div className="flex justify-between items-center mb-4">
                <h2 id="application-modal-title" className="text-2xl font-bold">
                  {selectedApplication.jobTitle}
                </h2>
                <IconButton onClick={closeApplicationModal}>
                  <CloseIcon />
                </IconButton>
              </div>

              <div className="mb-4">
                <p className="text-gray-600">
                  Applied: {formatDate(selectedApplication.applicationDate)}
                </p>
                <span
                  className={`inline-block mt-2 px-3 py-1 rounded-full text-sm font-semibold ${
                    selectedApplication.status === "accepted"
                      ? "bg-green-200 text-green-800"
                      : selectedApplication.status === "rejected"
                      ? "bg-red-200 text-red-800"
                      : selectedApplication.status === "reviewed"
                      ? "bg-blue-200 text-blue-800"
                      : "bg-yellow-200 text-yellow-800"
                  }`}
                >
                  {selectedApplication.status}
                </span>
              </div>

              {selectedApplication.coverLetter && (
                <div className="mt-4">
                  <h3 className="text-lg font-semibold mb-2">Cover Letter</h3>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-gray-700 whitespace-pre-line">
                      {selectedApplication.coverLetter}
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-6">
                <Button
                  variant="contained"
                  onClick={closeApplicationModal}
                  startIcon={<ArrowBackIcon />}
                  sx={{
                    bgcolor: "#004080",
                    "&:hover": { bgcolor: "#003366" },
                  }}
                >
                  Return
                </Button>
              </div>
            </>
          )}
        </Box>
      </Modal>
    </div>
  );
};

export default EntrepriseCandidateDetail;
