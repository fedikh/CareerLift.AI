import React, { useState, useEffect, useRef } from "react";
import { useOutletContext, useNavigate } from "react-router-dom";
import {
  Email as EmailIcon,
  Phone as PhoneIcon,
  Home as HomeIcon,
  Business as BusinessIcon,
  People as PeopleIcon,
  Description as DescriptionIcon,
  Link as LinkIcon,
  CloudUpload as CloudUploadIcon,
  Cancel as CancelIcon,           
  CheckCircle as CheckCircleIcon 
} from "@mui/icons-material";
import axios from "axios";

const EntrepriseEditProfile = () => {
  const entrepriseData = useOutletContext();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullname: "",
    email: "",
    telephone: "",
    adresse: "",
    secteurActivite: "",
    tailleEntreprise: "",
    description: "",
    sitwebURL: "",
  });
  const [files, setFiles] = useState({
    imageProfil: null,
  });
  const [currentFiles, setCurrentFiles] = useState({
    imageProfil: null,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (entrepriseData) {
      setFormData({
        fullname: entrepriseData.fullname || "",
        email: entrepriseData.email || "",
        telephone: entrepriseData.telephone || "",
        adresse: entrepriseData.adresse || "",
        secteurActivite: entrepriseData.secteurActivite || "",
        tailleEntreprise: entrepriseData.tailleEntreprise || "",
        description: entrepriseData.description || "",
        sitwebURL: entrepriseData.sitwebURL || "",
      });

      setCurrentFiles({
        imageProfil: entrepriseData.imageProfil
          ? `http://localhost:5000${entrepriseData.imageProfil}`
          : null,
      });
    }
  }, [entrepriseData]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleFileChange = (e) => {
    const { name, files: selectedFiles } = e.target;
    setFiles({
      ...files,
      [name]: selectedFiles[0],
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const token = localStorage.getItem("token");
      const formDataToSend = new FormData();

      // Append form data
      Object.entries(formData).forEach(([key, value]) => {
        formDataToSend.append(key, value);
      });

      // Append file if it exists
      if (files.imageProfil) {
        formDataToSend.append("imageProfil", files.imageProfil);
      }

      const response = await axios.put(
        `http://localhost:5000/api/entreprise/${entrepriseData.id}`,
        formDataToSend,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );

      if (response.data.success) {
        setSuccess("Company profile updated successfully!");

        // Force full page reload after success
        setTimeout(() => {
          window.location.href = "/entreprise/profile"; // This will completely refresh the page
        }, 1500);
      }
    } catch (err) {
      setError(
        err.response?.data?.error ||
          "Failed to update profile. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const FileUploadCard = ({ name, label, currentFile, icon: Icon, accept }) => {
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef(null);

    const handleDragEnter = (e) => {
      e.preventDefault();
      setIsDragging(true);
    };

    const handleDragLeave = (e) => {
      e.preventDefault();
      setIsDragging(false);
    };

    const handleDrop = (e) => {
      e.preventDefault();
      setIsDragging(false);
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        setFiles({ ...files, [name]: e.dataTransfer.files[0] });
      }
    };

    const handleClick = () => {
      fileInputRef.current.click();
    };

    const file = files[name];
    const fileToShow = file ? URL.createObjectURL(file) : currentFile;

    return (
      <div
        className={`relative border-2 ${
          isDragging ? "border-blue-500 bg-blue-50" : "border-gray-200"
        } rounded-xl p-4 transition-all duration-200 hover:border-blue-300 cursor-pointer`}
        onDragEnter={handleDragEnter}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleClick}
      >
        <input
          type="file"
          name={name}
          onChange={handleFileChange}
          className="hidden"
          ref={fileInputRef}
          accept={accept}
        />

        <div className="flex flex-col items-center justify-center text-center p-4">
          <div className="p-3 bg-blue-100 rounded-full mb-3">
            <Icon className="text-blue-600 text-2xl" />
          </div>

          <h3 className="font-semibold text-gray-700 mb-1">{label}</h3>

          {fileToShow ? (
            <div className="mt-2 w-full">
              <div className="flex flex-col items-center">
                <div className="relative">
                  <img
                    src={fileToShow}
                    alt="Preview"
                    className="w-24 h-24 rounded-full object-cover border-2 border-white shadow-md"
                  />
                  <div className="absolute -bottom-2 -right-2 bg-white p-1 rounded-full shadow-md">
                    <CloudUploadIcon className="text-blue-500 text-sm" />
                  </div>
                </div>
                <span className="mt-2 text-sm text-gray-500 truncate max-w-full">
                  {file?.name || "Current profile image"}
                </span>
              </div>
            </div>
          ) : (
            <>
              <div className="relative mx-auto mb-3">
                <CloudUploadIcon className="text-gray-400 text-4xl" />
                <div className="absolute -bottom-1 -right-1 bg-white p-1 rounded-full shadow-sm">
                  <Icon className="text-blue-500 text-xs" />
                </div>
              </div>
              <p className="text-sm text-gray-500 mb-2">
                Drag & drop your file here or click to browse
              </p>
              <div className="text-xs text-gray-400 px-4">
                JPG, PNG (Max 5MB)
              </div>
            </>
          )}
        </div>

        {fileToShow && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setFiles({ ...files, [name]: null });
            }}
            className="absolute top-2 right-2 p-1 bg-red-100 text-red-600 rounded-full hover:bg-red-200 transition-colors"
            aria-label={`Remove ${label}`}
          >
            <CancelIcon fontSize="small" />
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="flex-grow p-4 md:p-6 bg-gray-50 min-h-screen">
      <div className="w-full mx-auto">
        <div className="bg-white rounded-xl shadow-md mb-8 p-6">
          <h1 className="text-3xl font-bold mb-6">Edit Company Profile</h1>

          {error && (
            <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-lg border border-red-200 flex items-start">
              <CancelIcon className="text-red-500 mr-2 mt-0.5" />
              <div>
                <p className="font-medium">Error</p>
                <p>{error}</p>
              </div>
            </div>
          )}
          {success && (
            <div className="mb-6 p-4 bg-green-50 text-green-700 rounded-lg border border-green-200 flex items-start">
              <CheckCircleIcon className="text-green-500 mr-2 mt-0.5" />
              <div>
                <p className="font-medium">Success</p>
                <p>{success}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Profile Image Section */}
            <section className="mb-10">
              <h2 className="text-xl font-semibold text-gray-800 mb-6 pb-2 border-b border-gray-200">
                Company Logo
              </h2>
              <div className="grid grid-cols-1 gap-6">
                <FileUploadCard
                  name="imageProfil"
                  label="Company Logo"
                  currentFile={currentFiles.imageProfil}
                  icon={BusinessIcon}
                  accept="image/*"
                />
              </div>
            </section>

            {/* Company Basic Information Section */}
            <section className="mb-10">
              <h2 className="text-xl font-semibold text-gray-800 mb-6 pb-2 border-b border-gray-200">
                Basic Information
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="flex flex-col">
                  <label className="font-medium text-gray-700 mb-2">
                    Company Name
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      name="fullname"
                      value={formData.fullname}
                      onChange={handleChange}
                      className="w-full border border-gray-300 rounded-lg p-3 pl-10 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                    <BusinessIcon className="absolute left-3 top-3.5 text-gray-400" />
                  </div>
                </div>

                <div className="flex flex-col">
                  <label className="font-medium text-gray-700 mb-2">
                    Email
                  </label>
                  <div className="relative">
                    <div className="flex items-center gap-2 border border-gray-300 rounded-lg p-3 pl-10 bg-gray-50">
                      <EmailIcon className="absolute left-3 top-3.5 text-gray-400" />
                      <span className="text-gray-700">{formData.email}</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Contact support to change your email
                    </p>
                  </div>
                </div>

                <div className="flex flex-col">
                  <label className="font-medium text-gray-700 mb-2">
                    Phone
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      name="telephone"
                      value={formData.telephone}
                      onChange={handleChange}
                      className="w-full border border-gray-300 rounded-lg p-3 pl-10 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                    <PhoneIcon className="absolute left-3 top-3.5 text-gray-400" />
                  </div>
                </div>

                <div className="flex flex-col">
                  <label className="font-medium text-gray-700 mb-2">
                    Address
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      name="adresse"
                      value={formData.adresse}
                      onChange={handleChange}
                      className="w-full border border-gray-300 rounded-lg p-3 pl-10 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                    <HomeIcon className="absolute left-3 top-3.5 text-gray-400" />
                  </div>
                </div>
              </div>
            </section>

            {/* Company Details Section */}
            <section className="mb-10">
              <h2 className="text-xl font-semibold text-gray-800 mb-6 pb-2 border-b border-gray-200">
                Company Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="flex flex-col">
                  <label className="font-medium text-gray-700 mb-2 flex items-center gap-2">
                    <BusinessIcon className="text-gray-500" />
                    Industry Sector
                  </label>
                  <input
                    type="text"
                    name="secteurActivite"
                    value={formData.secteurActivite}
                    onChange={handleChange}
                    className="border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="e.g., Technology, Healthcare"
                  />
                </div>

                <div className="flex flex-col">
                  <label className="font-medium text-gray-700 mb-2 flex items-center gap-2">
                    <PeopleIcon className="text-gray-500" />
                    Company Size
                  </label>
                  <select
                    name="tailleEntreprise"
                    value={formData.tailleEntreprise}
                    onChange={handleChange}
                    className="border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Select size</option>
                    <option value="1-10">1-10 employees</option>
                    <option value="11-50">11-50 employees</option>
                    <option value="51-200">51-200 employees</option>
                    <option value="201-500">201-500 employees</option>
                    <option value="501-1000">501-1000 employees</option>
                    <option value="1000+">1000+ employees</option>
                  </select>
                </div>

                <div className="flex flex-col sm:col-span-2">
                  <label className="font-medium text-gray-700 mb-2 flex items-center gap-2">
                    <LinkIcon className="text-gray-500" />
                    Website URL
                  </label>
                  <div className="relative">
                    <input
                      type="url"
                      name="sitwebURL"
                      value={formData.sitwebURL}
                      onChange={handleChange}
                      className="w-full border border-gray-300 rounded-lg p-3 pl-10 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="https://yourcompany.com"
                    />
                    <LinkIcon className="absolute left-3 top-3.5 text-gray-400" />
                  </div>
                </div>
              </div>
            </section>

            {/* Company Description Section */}
            <section className="mb-10">
              <h2 className="text-xl font-semibold text-gray-800 mb-6 pb-2 border-b border-gray-200">
                Company Description
              </h2>
              <div className="flex flex-col">
                <label className="font-medium text-gray-700 mb-2 flex items-center gap-2">
                  <DescriptionIcon className="text-gray-500" />
                  About Your Company
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  className="border border-gray-300 rounded-lg p-3 h-32 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Describe your company, mission, values, etc."
                />
              </div>
            </section>

            {/* Action Buttons */}
            <div className="flex justify-end gap-4 pt-6 border-t border-gray-200">
              <button
                type="button"
                onClick={() => navigate("/entreprise/profile")}
                className="px-6 py-3 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors disabled:opacity-70 flex items-center justify-center min-w-32 shadow-md"
              >
                {loading ? (
                  <>
                    <svg
                      className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    Saving...
                  </>
                ) : (
                  "Save Changes"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default EntrepriseEditProfile;
