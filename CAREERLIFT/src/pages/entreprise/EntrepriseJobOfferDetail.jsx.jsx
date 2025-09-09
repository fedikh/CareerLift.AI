import React, { useState, useEffect } from "react";
import { useParams, useNavigate, useOutletContext } from "react-router-dom";
import {
  Work as WorkIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  ArrowBack as ArrowBackIcon,
  Business as CompanyIcon,
  LocationOn as LocationIcon,
  AttachMoney as SalaryIcon,
  School as EducationIcon,
  WorkHistory as ExperienceIcon,
  Event as DateIcon,
  Star as BenefitsIcon,
  Description as DescriptionIcon,
  Code as SkillsIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  Public as SectorIcon,
} from "@mui/icons-material";
import EntreprisePostJobOffer from "./EntreprisePostJobOffer";

const EntrepriseJobOfferDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const entrepriseData = useOutletContext();
  const [jobOffer, setJobOffer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [applications, setApplications] = useState([]);

  useEffect(() => {
    const fetchJobOffer = async () => {
      try {
        const token = localStorage.getItem("token");
        const response = await fetch(
          `http://localhost:5000/api/joboffers/${id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch job offer");
        }

        const data = await response.json();
        setJobOffer(data);
      } catch (error) {
        console.error("Error fetching job offer:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchJobOffer();
  }, [id]);

  const handleUpdateSuccess = (updatedJobOffer) => {
    setJobOffer(updatedJobOffer);
    setEditMode(false);
  };

  const handleDelete = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `http://localhost:5000/api/joboffers/${id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to delete job offer");
      }

      navigate("/entreprise/joboffers");
    } catch (error) {
      console.error("Error deleting job offer:", error);
      alert(error.message);
    } finally {
      setDeleteConfirmOpen(false);
    }
  };
  const fetchApplications = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `http://localhost:5000/api/job-applications/${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch applications");
      }

      const data = await response.json();
      setApplications(data);
    } catch (error) {
      console.error("Error fetching applications:", error);
      alert(error.message);
    }
  };
  const getStatusColor = (status) => {
    switch (status) {
      case "PUBLISHED":
        return "bg-green-100 text-green-800";
      case "DRAFT":
        return "bg-gray-100 text-gray-800";
      case "EXPIRED":
        return "bg-yellow-100 text-yellow-800";
      case "CLOSED":
        return "bg-red-100 text-red-800";
      case "SUSPENDED":
        return "bg-purple-100 text-purple-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (loading) {
    return <div className="text-center py-8">Loading job offer details...</div>;
  }

  if (!jobOffer) {
    return (
      <div className="text-center py-8">
        <p>Job offer not found</p>
        <button
          className="mt-4 bg-[#004080] hover:bg-[#003366] text-white px-4 py-2 rounded-lg flex items-center mx-auto"
          onClick={() => navigate("/entreprise/joboffers")}
        >
          <ArrowBackIcon className="mr-2" />
          Back to Job Offers
        </button>
      </div>
    );
  }

  if (editMode) {
    return (
      <EntreprisePostJobOffer
        existingJobOffer={jobOffer}
        onCancel={() => setEditMode(false)}
        onSuccess={handleUpdateSuccess}
      />
    );
  }

  return (
    <div className="flex-grow p-4 bg-gray-100 min-h-screen">
      {/* Back button */}
      <button
        className="flex items-center text-[#004080] mb-6 font-medium"
        onClick={() => navigate("/entreprise/job-offers")}
      >
        <ArrowBackIcon className="mr-2" />
        Back to Job Offers
      </button>

      {/* Job Offer Header */}
      <div className="bg-white rounded-xl shadow-md mb-8 p-6 flex flex-col md:flex-row items-center gap-6 text-black">
        <div className="flex items-center gap-4 w-full">
          <div className="bg-blue-100 p-4 rounded-full">
            <WorkIcon className="text-blue-600 text-4xl" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold">{jobOffer.titre}</h1>
            <div className="flex items-center gap-4 mt-2">
              <span
                className={`px-3 py-1 rounded-full text-sm font-semibold ${getStatusColor(
                  jobOffer.statusOffre
                )}`}
              >
                {jobOffer.statusOffre}
              </span>
              <span className="text-gray-600">
                {new Date(jobOffer.datePublication).toLocaleDateString()}
              </span>
            </div>
          </div>
          <div className="flex-grow" />
          <div className="flex gap-3">
            <button
              type="button"
              className="bg-[#004080] hover:bg-[#003366] transition-colors rounded-lg px-6 py-2 text-white font-bold shadow-md hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-[#002244] flex items-center"
              onClick={() => setEditMode(true)}
            >
              <EditIcon className="mr-2" />
              Edit
            </button>
            <button
              type="button"
              className="bg-red-600 hover:bg-red-700 transition-colors rounded-lg px-6 py-2 text-white font-bold shadow-md hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-red-300 flex items-center"
              onClick={() => setDeleteConfirmOpen(true)}
            >
              <DeleteIcon className="mr-2" />
              Delete
            </button>
          </div>
        </div>
      </div>

      {/* Job Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Company Info */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold mb-4">About the Company</h2>
            <hr className="mb-6 border-gray-300" />
            <div className="flex flex-col md:flex-row gap-6">
              <img
                src={
                  entrepriseData.imageProfil
                    ? `http://localhost:5000${entrepriseData.imageProfil}`
                    : ""
                }
                alt="Company"
                className="w-24 h-24 rounded-full border-2 border-white shadow-md object-cover self-start"
                crossOrigin="anonymous"
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-start gap-3">
                  <CompanyIcon className="text-blue-600 mt-1" />
                  <div>
                    <div className="font-semibold">Company Name</div>
                    <div className="text-gray-600">
                      {entrepriseData.fullname}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <SectorIcon className="text-blue-600 mt-1" />
                  <div>
                    <div className="font-semibold">Sector</div>
                    <div className="text-gray-600">
                      {entrepriseData.secteurActivite}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <EmailIcon className="text-blue-600 mt-1" />
                  <div>
                    <div className="font-semibold">Email</div>
                    <div className="text-gray-600">{entrepriseData.email}</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <PhoneIcon className="text-blue-600 mt-1" />
                  <div>
                    <div className="font-semibold">Phone</div>
                    <div className="text-gray-600">
                      {entrepriseData.telephone || "Not provided"}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Job Description */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold mb-4">Job Description</h2>
            <hr className="mb-6 border-gray-300" />
            <div className="prose max-w-none">
              <p className="text-gray-700 whitespace-pre-line">
                {jobOffer.description}
              </p>
            </div>
          </div>

          {/* Required Skills */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold mb-4">Required Skills</h2>
            <hr className="mb-6 border-gray-300" />
            <div className="prose max-w-none">
              <p className="text-gray-700 whitespace-pre-line">
                {jobOffer.competencesRequises || "Not specified"}
              </p>
            </div>
          </div>

          {/* Advantages */}
          {jobOffer.advantages && (
            <div className="bg-white rounded-xl shadow-md p-6">
              <h2 className="text-xl font-bold mb-4">Benefits & Advantages</h2>
              <hr className="mb-6 border-gray-300" />
              <div className="prose max-w-none">
                <p className="text-gray-700 whitespace-pre-line">
                  {jobOffer.advantages}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Job Specifications */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold mb-4">Job Specifications</h2>
            <hr className="mb-6 border-gray-300" />
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <CompanyIcon className="text-blue-600 mt-1" />
                <div>
                  <div className="font-semibold">Contract Type</div>
                  <div className="text-gray-600">
                    {jobOffer.typeContrat || "Not specified"}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ExperienceIcon className="text-blue-600 mt-1" />
                <div>
                  <div className="font-semibold">Experience Required</div>
                  <div className="text-gray-600">
                    {jobOffer.experienceRequise || "Not specified"}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <EducationIcon className="text-blue-600 mt-1" />
                <div>
                  <div className="font-semibold">Education Level</div>
                  <div className="text-gray-600">
                    {jobOffer.niveauEtude || "Not specified"}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <SalaryIcon className="text-blue-600 mt-1" />
                <div>
                  <div className="font-semibold">Salary</div>
                  <div className="text-gray-600">
                    {jobOffer.salaire || "Not specified"}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <LocationIcon className="text-blue-600 mt-1" />
                <div>
                  <div className="font-semibold">Location</div>
                  <div className="text-gray-600">
                    {jobOffer.localisation || "Not specified"}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <DateIcon className="text-blue-600 mt-1" />
                <div>
                  <div className="font-semibold">Expires On</div>
                  <div className="text-gray-600">
                    {jobOffer.dateExpiration
                      ? new Date(jobOffer.dateExpiration).toLocaleDateString()
                      : "No expiration date"}
                  </div>
                </div>
              </div>
            </div>
          </div>
          {/* Applications Section */}
          <div className="bg-white rounded-xl shadow-md p-6 mt-6">
            <h2 className="text-xl font-bold mb-4">
              Applications ({jobOffer.applicationCount || 0})
            </h2>
            <hr className="mb-6 border-gray-300" />

            <button
              className="bg-[#004080] hover:bg-[#003366] text-white px-4 py-2 rounded-lg mb-4"
              onClick={fetchApplications}
            >
              View Applications
            </button>

            {applications.length > 0 && (
              <div className="space-y-4">
                {applications.map((application) => (
                  <div key={application.id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-semibold">
                          {application.memberName}
                        </h3>
                        <p className="text-gray-600">
                          {application.memberEmail}
                        </p>
                        {application.memberPhone && (
                          <p className="text-gray-600">
                            {application.memberPhone}
                          </p>
                        )}
                        <p className="text-sm text-gray-500">
                          Applied on:{" "}
                          {new Date(
                            application.applicationDate
                          ).toLocaleDateString()}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-1 rounded text-xs ${
                          application.status === "pending"
                            ? "bg-yellow-100 text-yellow-800"
                            : application.status === "accepted"
                            ? "bg-green-100 text-green-800"
                            : application.status === "rejected"
                            ? "bg-red-100 text-red-800"
                            : "bg-blue-100 text-blue-800"
                        }`}
                      >
                        {application.status}
                      </span>
                    </div>
                    {application.cvPath && (
                      <div className="mt-3">
                        <a
                          href={`http://localhost:5000${application.cvPath}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline text-sm"
                        >
                          View CV
                        </a>
                      </div>
                    )}

                    {application.memberSkills && (
                      <div className="mt-3">
                        <h4 className="font-medium mb-1">Skills:</h4>
                        <p className="text-gray-700 text-sm">
                          {application.memberSkills}
                        </p>
                      </div>
                    )}

                    {application.memberExperience && (
                      <div className="mt-3">
                        <h4 className="font-medium mb-1">Experience:</h4>
                        <p className="text-gray-700 text-sm">
                          {application.memberExperience}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      {deleteConfirmOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md">
            <h3 className="text-xl font-bold mb-4">Delete Job Offer</h3>
            <p className="mb-6">
              Are you sure you want to delete this job offer? This action cannot
              be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                className="px-4 py-2 border border-gray-300 rounded-lg font-medium"
                onClick={() => setDeleteConfirmOpen(false)}
              >
                Cancel
              </button>
              <button
                className="px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700"
                onClick={handleDelete}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EntrepriseJobOfferDetail;
