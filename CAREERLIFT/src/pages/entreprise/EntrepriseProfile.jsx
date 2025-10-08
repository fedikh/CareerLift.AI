import React from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
  Email as EmailIcon,
  Phone as PhoneIcon,
  Home as HomeIcon,
  Business as BusinessIcon,
  People as PeopleIcon,
  Description as DescriptionIcon,
  Link as LinkIcon,
} from "@mui/icons-material";

const EntrepriseProfile = () => {
  const entrepriseData = useOutletContext();
  const navigate = useNavigate();

  if (!entrepriseData)
    return <div className="text-center py-8">Loading...</div>;

  return (
    <div className="flex-grow p-4 bg-gray-100 min-h-screen">
      {/* Profile Header */}
      <div className="bg-white rounded-xl shadow-md mb-8 p-6 flex flex-col md:flex-row items-center gap-6 text-black">
        <img
          src={
            entrepriseData.imageProfil
              ? `http://localhost:5000${entrepriseData.imageProfil}`
              : ""
          }
          alt="Profile"
          className="w-36 h-36 rounded-full border-4 border-white shadow-lg object-cover"
          crossOrigin="anonymous"
        />
        <div>
          <h1 className="text-4xl font-extrabold">{entrepriseData.fullname}</h1>
          <p className="text-gray-700 opacity-90">Entreprise</p>
          {entrepriseData.secteurActivite && (
            <span className="inline-block mt-2 px-3 py-1 rounded-full text-sm font-semibold bg-blue-100 text-blue-800">
              {entrepriseData.secteurActivite}
            </span>
          )}
        </div>
        <div className="flex-grow" />
        <button
          type="button"
          className="bg-[#004080] hover:bg-[#003366] transition-colors rounded-lg px-6 py-3 text-white font-bold text-lg shadow-md hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-[#002244]"
          onClick={() => navigate("/entreprise/profile/edit")}
        >
          Edit Profile
        </button>
      </div>

      {/* Company Info */}
      <section className="bg-white rounded-xl shadow-md p-6 mb-8">
        <h2 className="text-xl font-bold mb-4">Company Information</h2>
        <hr className="mb-6 border-gray-300" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="flex items-center gap-3">
            <EmailIcon className="text-blue-600" />
            <div>
              <div className="font-semibold">Email</div>
              <div className="text-gray-600">{entrepriseData.email}</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <PhoneIcon className="text-blue-600" />
            <div>
              <div className="font-semibold">Phone</div>
              <div className="text-gray-600">
                {entrepriseData.telephone || "Not provided"}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <HomeIcon className="text-blue-600" />
            <div>
              <div className="font-semibold">Address</div>
              <div className="text-gray-600">
                {entrepriseData.adresse || "Not provided"}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <BusinessIcon className="text-blue-600" />
            <div>
              <div className="font-semibold">Sector</div>
              <div className="text-gray-600">
                {entrepriseData.secteurActivite || "Not provided"}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <PeopleIcon className="text-blue-600" />
            <div>
              <div className="font-semibold">Company Size</div>
              <div className="text-gray-600">
                {entrepriseData.tailleEntreprise || "Not provided"}
              </div>
            </div>
          </div>
          {entrepriseData.sitwebURL && (
            <div className="flex items-center gap-3">
              <LinkIcon className="text-blue-600" />
              <div>
                <div className="font-semibold">Website</div>
                <a
                  href={entrepriseData.sitwebURL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  {entrepriseData.sitwebURL}
                </a>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Company Description */}
      <section className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-xl font-bold mb-4">Company Description</h2>
        <hr className="mb-6 border-gray-300" />
        <div className="prose max-w-none">
          {entrepriseData.description ? (
            <p className="text-gray-600 whitespace-pre-line">
              {entrepriseData.description}
            </p>
          ) : (
            <p className="text-gray-500 italic">No description provided</p>
          )}
        </div>
      </section>

      {/* Job Postings Section - Optional */}
      {/* You can add a section here to display the company's job postings if available */}
      {/* {entrepriseData.jobs && entrepriseData.jobs.length > 0 && (
        <section className="bg-white rounded-xl shadow-md p-6 mt-8">
          <h2 className="text-xl font-bold mb-6">Our Job Postings</h2>
          <hr className="mb-6 border-gray-300" />
          <div className="grid grid-cols-1 gap-4">
            {entrepriseData.jobs.map((job) => (
              <div key={job.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                <h3 className="font-bold text-lg">{job.title}</h3>
                <p className="text-gray-600">{job.location} • {job.type}</p>
                <p className="text-gray-700 mt-2">{job.shortDescription}</p>
                <button className="mt-3 text-blue-600 hover:text-blue-800 font-semibold">
                  View Details
                </button>
              </div>
            ))}
          </div>
        </section>
      )} */}
    </div>
  );
};

export default EntrepriseProfile;
