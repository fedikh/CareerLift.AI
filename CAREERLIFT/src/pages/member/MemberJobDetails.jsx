import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Work as WorkIcon,
  ArrowBack as ArrowBackIcon,
  Business as CompanyIcon,
  LocationOn as LocationIcon,
  AttachMoney as SalaryIcon,
  School as EducationIcon,
  WorkHistory as ExperienceIcon,
  Event as DateIcon,
  Public as SectorIcon,
  Send as SendIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  Language as WebsiteIcon,
  People as TeamSizeIcon,
  Description as DescriptionIcon,
  Visibility as ViewIcon,
} from "@mui/icons-material";

const MemberJobDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showFullCompanyDetails, setShowFullCompanyDetails] = useState(false);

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

  const handleApply = () => {
    navigate(`/member/job-application/${id}`);
  };

  const handleViewCompanyDetails = () => {
    setShowFullCompanyDetails(!showFullCompanyDetails);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  if (loading) {
    return <div className="text-center py-8">Loading job details...</div>;
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-red-600">{error}</p>
        <button
          className="mt-4 bg-[#004080] hover:bg-[#003366] text-white px-4 py-2 rounded-lg flex items-center mx-auto"
          onClick={() => navigate("/member/jobsearch")}
        >
          <ArrowBackIcon className="mr-2" />
          Back to Job Search
        </button>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="text-center py-8">
        <p>Job not found</p>
        <button
          className="mt-4 bg-[#004080] hover:bg-[#003366] text-white px-4 py-2 rounded-lg flex items-center mx-auto"
          onClick={() => navigate("/member/jobsearch")}
        >
          <ArrowBackIcon className="mr-2" />
          Back to Job Search
        </button>
      </div>
    );
  }

  return (
    <div className="flex-grow p-4 bg-gray-100 min-h-screen">
      {/* Back button */}
      <button
        className="flex items-center text-[#004080] mb-6 font-medium"
        onClick={() => navigate("/member/jobsearch")}
      >
        <ArrowBackIcon className="mr-2" />
        Back to Job Search
      </button>

      {/* Job Header */}
      <div className="bg-white rounded-xl shadow-md mb-8 p-6 flex flex-col md:flex-row items-center gap-6 text-black">
        <div className="flex items-center gap-4 w-full">
          <div className="bg-blue-100 p-4 rounded-full">
            <WorkIcon className="text-blue-600 text-4xl" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold">{job.titre}</h1>
            <div className="flex items-center gap-4 mt-2 text-gray-600">
              <span className="text-lg font-semibold">{job.companyName}</span>
              <span className="text-sm italic">{job.companySector}</span>
            </div>
          </div>
          <div className="flex-grow" />
          <button
            className="bg-[#004080] hover:bg-[#003366] transition-colors rounded-lg px-6 py-2 text-white font-bold shadow-md hover:shadow-xl flex items-center"
            onClick={handleApply}
          >
            <SendIcon className="mr-2" />
            Apply Now
          </button>
        </div>
      </div>

      {/* Job Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Enhanced Company Info */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">About the Company</h2>
              <button
                className="flex items-center text-[#004080] font-medium"
                onClick={handleViewCompanyDetails}
              >
                <ViewIcon className="mr-1" />
                {showFullCompanyDetails ? "Show Less" : "View Full Details"}
              </button>
            </div>
            <hr className="mb-6 border-gray-300" />

            {/* Show Less View - Only basic company info */}
            {!showFullCompanyDetails && (
              <div className="flex flex-col md:flex-row gap-6">
                {job.companyLogo && (
                  <img
                    src={`http://localhost:5000${job.companyLogo}`}
                    alt={`${job.companyName} logo`}
                    className="w-24 h-24 rounded-full border-2 border-white shadow-md object-cover self-start"
                    onError={(e) => {
                      e.target.style.display = "none";
                    }}
                  />
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-start gap-3">
                    <CompanyIcon className="text-blue-600 mt-1" />
                    <div>
                      <div className="font-semibold">Company Name</div>
                      <div className="text-gray-600">{job.companyName}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <SectorIcon className="text-blue-600 mt-1" />
                    <div>
                      <div className="font-semibold">Sector</div>
                      <div className="text-gray-600">{job.companySector}</div>
                    </div>
                  </div>
                  {job.companyEmail && (
                    <div className="flex items-start gap-3">
                      <EmailIcon className="text-blue-600 mt-1" />
                      <div>
                        <div className="font-semibold">Email</div>
                        <div className="text-gray-600">{job.companyEmail}</div>
                      </div>
                    </div>
                  )}
                  {job.companyPhone && (
                    <div className="flex items-start gap-3">
                      <PhoneIcon className="text-blue-600 mt-1" />
                      <div>
                        <div className="font-semibold">Phone</div>
                        <div className="text-gray-600">{job.companyPhone}</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* View Full Details - Show all company information */}
            {showFullCompanyDetails && (
              <>
                <div className="flex flex-col md:flex-row gap-6">
                  {job.companyLogo && (
                    <img
                      src={`http://localhost:5000${job.companyLogo}`}
                      alt={`${job.companyName} logo`}
                      className="w-24 h-24 rounded-full border-2 border-white shadow-md object-cover self-start"
                      onError={(e) => {
                        e.target.style.display = "none";
                      }}
                    />
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-start gap-3">
                      <CompanyIcon className="text-blue-600 mt-1" />
                      <div>
                        <div className="font-semibold">Company Name</div>
                        <div className="text-gray-600">{job.companyName}</div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <SectorIcon className="text-blue-600 mt-1" />
                      <div>
                        <div className="font-semibold">Sector</div>
                        <div className="text-gray-600">{job.companySector}</div>
                      </div>
                    </div>
                    {job.companyEmail && (
                      <div className="flex items-start gap-3">
                        <EmailIcon className="text-blue-600 mt-1" />
                        <div>
                          <div className="font-semibold">Email</div>
                          <div className="text-gray-600">
                            {job.companyEmail}
                          </div>
                        </div>
                      </div>
                    )}
                    {job.companyPhone && (
                      <div className="flex items-start gap-3">
                        <PhoneIcon className="text-blue-600 mt-1" />
                        <div>
                          <div className="font-semibold">Phone</div>
                          <div className="text-gray-600">
                            {job.companyPhone}
                          </div>
                        </div>
                      </div>
                    )}
                    {job.companyAddress && (
                      <div className="flex items-start gap-3">
                        <LocationIcon className="text-blue-600 mt-1" />
                        <div>
                          <div className="font-semibold">Address</div>
                          <div className="text-gray-600">
                            {job.companyAddress}
                          </div>
                        </div>
                      </div>
                    )}
                    {job.companySize && (
                      <div className="flex items-start gap-3">
                        <TeamSizeIcon className="text-blue-600 mt-1" />
                        <div>
                          <div className="font-semibold">Company Size</div>
                          <div className="text-gray-600">{job.companySize}</div>
                        </div>
                      </div>
                    )}
                    {job.companyWebsite && (
                      <div className="flex items-start gap-3">
                        <WebsiteIcon className="text-blue-600 mt-1" />
                        <div>
                          <div className="font-semibold">Website</div>
                          <a
                            href={job.companyWebsite}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline"
                          >
                            {job.companyWebsite}
                          </a>
                        </div>
                      </div>
                    )}
                    
                  </div>
                </div>

                {/* Company Description */}
                {job.companyDescription && (
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <div className="flex items-start gap-3 mb-3">
                      <DescriptionIcon className="text-blue-600 mt-1" />
                      <div className="font-semibold">Company Description</div>
                    </div>
                    <p className="text-gray-700 leading-relaxed">
                      {job.companyDescription}
                    </p>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Job Description */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold mb-4">Job Description</h2>
            <hr className="mb-6 border-gray-300" />
            <p className="text-gray-700 whitespace-pre-line leading-relaxed">
              {job.description}
            </p>
          </div>

          {/* Required Skills */}
          {job.competencesRequises && (
            <div className="bg-white rounded-xl shadow-md p-6">
              <h2 className="text-xl font-bold mb-4">Required Skills</h2>
              <hr className="mb-6 border-gray-300" />
              <p className="text-gray-700 whitespace-pre-line leading-relaxed">
                {job.competencesRequises}
              </p>
            </div>
          )}

          {/* Benefits */}
          {job.advantages && (
            <div className="bg-white rounded-xl shadow-md p-6">
              <h2 className="text-xl font-bold mb-4">Benefits & Advantages</h2>
              <hr className="mb-6 border-gray-300" />
              <p className="text-gray-700 whitespace-pre-line leading-relaxed">
                {job.advantages}
              </p>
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
                <LocationIcon className="text-blue-600 mt-1" />
                <div>
                  <div className="font-semibold">Location</div>
                  <div className="text-gray-600">
                    {job.localisation || "Not specified"}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <WorkIcon className="text-blue-600 mt-1" />
                <div>
                  <div className="font-semibold">Contract Type</div>
                  <div className="text-gray-600">
                    {job.typeContrat || "Not specified"}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <SalaryIcon className="text-blue-600 mt-1" />
                <div>
                  <div className="font-semibold">Salary</div>
                  <div className="text-gray-600">
                    {job.salaire || "Not specified"}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <EducationIcon className="text-blue-600 mt-1" />
                <div>
                  <div className="font-semibold">Education Level</div>
                  <div className="text-gray-600">
                    {job.niveauEtude || "Not specified"}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ExperienceIcon className="text-blue-600 mt-1" />
                <div>
                  <div className="font-semibold">Experience Required</div>
                  <div className="text-gray-600">
                    {job.experienceRequise || "Not specified"}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <DateIcon className="text-blue-600 mt-1" />
                <div>
                  <div className="font-semibold">Expires On</div>
                  <div className="text-gray-600">
                    {job.dateExpiration
                      ? new Date(job.dateExpiration).toLocaleDateString()
                      : "No expiration date"}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Applications count */}
          <div className="bg-white rounded-xl shadow-md p-6 mt-6 text-center">
            <h2 className="text-xl font-bold mb-4">
              Applications ({job.applicationCount || 0})
            </h2>
            <button
              className="bg-[#004080] hover:bg-[#003366] text-white px-6 py-2 rounded-lg shadow-md hover:shadow-lg flex items-center justify-center mx-auto"
              onClick={handleApply}
            >
              <SendIcon className="mr-2" />
              Apply for this Position
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MemberJobDetails;
