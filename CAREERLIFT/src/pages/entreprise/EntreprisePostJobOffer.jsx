import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Work as WorkIcon,
  Save as SaveIcon,
  Cancel as CancelIcon,
  AttachMoney as AttachMoneyIcon,
  LocationOn as LocationIcon,
  School as SchoolIcon,
  Star as StarIcon,
  Event as EventIcon,
  Code as CodeIcon,
  ArrowBack as ArrowBackIcon,
} from "@mui/icons-material";

const CONTRACT_TYPES = [
  { id: 1, name: "PERMANENT" },
  { id: 2, name: "FIXED-TERM" },
  { id: 3, name: "INTERNSHIP" },
  { id: 4, name: "FREELANCE" },
  { id: 5, name: "TEMPORARY" },
  { id: 6, name: "APPRENTICESHIP" },
];

const STATUS_TYPES = [
  { id: 1, name: "DRAFT" },
  { id: 2, name: "PUBLISHED" },
  { id: 3, name: "EXPIRED" },
  { id: 4, name: "CLOSED" },
  { id: 5, name: "SUSPENDED" },
];

const EntreprisePostJobOffer = ({ existingJobOffer, onCancel, onSuccess }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState(
    existingJobOffer || {
      titre: "",
      description: "",
      competencesRequises: "",
      experienceRequise: "",
      typeContrat_id: "",
      salaire: "",
      localisation: "",
      dateExpiration: "",
      niveauEtude: "",
      advantages: "",
      statusOffre_id: 1,
    }
  );

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const url = existingJobOffer
        ? `http://localhost:5000/api/joboffers/${existingJobOffer.id}`
        : "http://localhost:5000/api/joboffers";
      const method = existingJobOffer ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) throw new Error("Failed to save job offer");

      if (existingJobOffer) {
        const updatedResponse = await fetch(
          `http://localhost:5000/api/joboffers/${existingJobOffer.id}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const updatedJobOffer = await updatedResponse.json();
        if (onSuccess) onSuccess(updatedJobOffer);
      } else {
        navigate("/entreprise/job-offers");
      }
    } catch (error) {
      console.error("Error saving job offer:", error);
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-grow p-4 bg-gray-100 min-h-screen">
      {/* Header Section */}{" "}
      <button
        className="flex items-center text-[#004080] mb-6 font-medium"
        onClick={() => navigate("/entreprise/job-offers")}
      >
        <ArrowBackIcon className="mr-2" />
        Back to Job Offers
      </button>
      <div className="bg-white rounded-xl shadow-md mb-8 p-6 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <WorkIcon className="text-[#004080]" style={{ fontSize: "2.5rem" }} />
          <h1 className="text-3xl font-extrabold text-black">
            {existingJobOffer ? "Edit Job Offer" : "Create New Job Offer"}
          </h1>
        </div>

        {existingJobOffer && (
          <span
            className={`px-4 py-2 rounded-full text-sm font-semibold ${
              formData.statusOffre_id === 2
                ? "bg-blue-100 text-blue-800"
                : "bg-gray-100 text-gray-800"
            }`}
          >
            {STATUS_TYPES.find((s) => s.id === formData.statusOffre_id)?.name}
          </span>
        )}
      </div>
      {/* Form Section */}
      <div className="bg-white rounded-xl shadow-md p-6 mb-8">
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            {/* Job Title */}
            <div>
              <label className="block text-gray-700 font-semibold mb-2">
                Job Title
              </label>
              <input
                type="text"
                name="titre"
                value={formData.titre}
                onChange={handleChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#004080] focus:border-[#004080] outline-none transition"
                placeholder="Enter job title"
              />
            </div>

            {/* Contract Type */}
            <div>
              <label className="block text-gray-700 font-semibold mb-2">
                Contract Type
              </label>
              <select
                name="typeContrat_id"
                value={formData.typeContrat_id}
                onChange={handleChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#004080] focus:border-[#004080] outline-none transition"
              >
                <option value="">Select contract type</option>
                {CONTRACT_TYPES.map((type) => (
                  <option key={type.id} value={type.id}>
                    {type.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Required Experience */}
            <div>
              <label className="block text-gray-700 font-semibold mb-2">
                Required Experience
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                  <StarIcon className="text-[#004080]" />
                </div>
                <input
                  type="text"
                  name="experienceRequise"
                  value={formData.experienceRequise}
                  onChange={handleChange}
                  className="w-full pl-10 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#004080] focus:border-[#004080] outline-none transition"
                  placeholder="e.g. 3+ years"
                />
              </div>
            </div>

            {/* Education Level */}
            <div>
              <label className="block text-gray-700 font-semibold mb-2">
                Education Level
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                  <SchoolIcon className="text-[#004080]" />
                </div>
                <input
                  type="text"
                  name="niveauEtude"
                  value={formData.niveauEtude}
                  onChange={handleChange}
                  className="w-full pl-10 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#004080] focus:border-[#004080] outline-none transition"
                  placeholder="e.g. Bachelor's Degree"
                />
              </div>
            </div>

            {/* Salary */}
            <div>
              <label className="block text-gray-700 font-semibold mb-2">
                Salary
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                  <AttachMoneyIcon className="text-[#004080]" />
                </div>
                <input
                  type="text"
                  name="salaire"
                  value={formData.salaire}
                  onChange={handleChange}
                  className="w-full pl-10 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#004080] focus:border-[#004080] outline-none transition"
                  placeholder="e.g. $50,000 - $70,000"
                />
              </div>
            </div>

            {/* Location */}
            <div>
              <label className="block text-gray-700 font-semibold mb-2">
                Location
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                  <LocationIcon className="text-[#004080]" />
                </div>
                <input
                  type="text"
                  name="localisation"
                  value={formData.localisation}
                  onChange={handleChange}
                  className="w-full pl-10 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#004080] focus:border-[#004080] outline-none transition"
                  placeholder="e.g. New York, NY"
                />
              </div>
            </div>

            {/* Expiration Date */}
            <div>
              <label className="block text-gray-700 font-semibold mb-2">
                Expiration Date
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                  <EventIcon className="text-[#004080]" />
                </div>
                <input
                  type="date"
                  name="dateExpiration"
                  value={formData.dateExpiration}
                  onChange={handleChange}
                  className="w-full pl-10 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#004080] focus:border-[#004080] outline-none transition"
                />
              </div>
            </div>

            {/* Status */}
            <div>
              <label className="block text-gray-700 font-semibold mb-2">
                Status
              </label>
              <select
                name="statusOffre_id"
                value={formData.statusOffre_id}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#004080] focus:border-[#004080] outline-none transition"
              >
                {STATUS_TYPES.map((status) => (
                  <option key={status.id} value={status.id}>
                    {status.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Advantages & Benefits */}
          <div className="mb-8">
            <label className="block text-gray-700 font-semibold mb-2">
              Advantages & Benefits
            </label>
            <div className="relative">
              <div className="absolute top-3 left-3">
                <StarIcon className="text-[#004080]" />
              </div>
              <textarea
                name="advantages"
                value={formData.advantages}
                onChange={handleChange}
                rows={3}
                className="w-full pl-10 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#004080] focus:border-[#004080] outline-none transition"
                placeholder="List benefits (health insurance, remote work, bonuses, etc.)"
              />
            </div>
          </div>

          {/* Required Skills */}
          <div className="mb-8">
            <label className="block text-gray-700 font-semibold mb-2">
              Required Skills
            </label>
            <div className="relative">
              <div className="absolute top-3 left-3">
                <CodeIcon className="text-[#004080]" />
              </div>
              <textarea
                name="competencesRequises"
                value={formData.competencesRequises}
                onChange={handleChange}
                rows={2}
                className="w-full pl-10 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#004080] focus:border-[#004080] outline-none transition"
                placeholder="List required skills and technologies"
              />
            </div>
          </div>

          {/* Job Description */}
          <div className="mb-8">
            <label className="block text-gray-700 font-semibold mb-2">
              Job Description <span className="text-red-500">*</span>
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              required
              rows={6}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#004080] focus:border-[#004080] outline-none transition"
              placeholder="Detailed job description and responsibilities..."
            />
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-4 pt-4">
            {existingJobOffer && (
              <button
                type="button"
                onClick={onCancel}
                disabled={loading}
                className="flex items-center gap-2 px-6 py-3 border border-[#004080] text-[#004080] font-bold rounded-lg hover:bg-gray-50 transition-colors"
              >
                <CancelIcon />
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 px-6 py-3 bg-[#004080] hover:bg-[#003366] text-white font-bold rounded-lg shadow-md hover:shadow-lg transition-all"
            >
              <SaveIcon />
              {loading
                ? "Saving..."
                : existingJobOffer
                ? "Update Job Offer"
                : "Publish Job Offer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EntreprisePostJobOffer;
