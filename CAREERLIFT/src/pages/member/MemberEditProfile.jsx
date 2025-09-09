import React, { useState, useEffect, useRef } from "react";
import { useOutletContext, useNavigate } from "react-router-dom";

import {
  Email as EmailIcon,
  Phone as PhoneIcon,
  Home as HomeIcon,
  Cake as CakeIcon,
  School as SchoolIcon,
  Work as WorkIcon,
  Code as CodeIcon,
  Language as LanguageIcon,
  AttachMoney as AttachMoneyIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  Description as DescriptionIcon,
  Article as ArticleIcon,
  Person as PersonIcon,
  CloudUpload as CloudUploadIcon,
  Link as LinkIcon,
} from "@mui/icons-material";
import axios from "axios";

const MemberEditProfile = () => {
  const memberData = useOutletContext();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullname: "",
    email: "",
    telephone: "",
    adresse: "",
    dateNaissance: "",
    competences: "",
    experience: "",
    formation: "",
    disponible: false,
    salaireAttendu: "",
    langues: "",
    profileURL: "",
  });
  const [files, setFiles] = useState({
    imageProfil: null,
    CV: null,
    lettreMotivation: null,
  });
  const [currentFiles, setCurrentFiles] = useState({
    imageProfil: null,
    CV: null,
    lettreMotivation: null,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (memberData) {
      setFormData({
        fullname: memberData.fullname || "",
        email: memberData.email || "",
        telephone: memberData.telephone || "",
        adresse: memberData.adresse || "",
        dateNaissance: memberData.dateNaissance || "",
        competences: memberData.competences || "",
        experience: memberData.experience || "",
        formation: memberData.formation || "",
        disponible: memberData.disponible || false,
        salaireAttendu: memberData.salaireAttendu || "",
        langues: memberData.langues || "",
        profileURL: memberData.profileURL || "",
      });

      setCurrentFiles({
        imageProfil: memberData.imageProfil
          ? `http://localhost:5000${memberData.imageProfil}`
          : null,
        CV: memberData.files?.find((f) => f.type_fichier === "CV")?.fileUrl
          ? `http://localhost:5000${
              memberData.files.find((f) => f.type_fichier === "CV").fileUrl
            }`
          : null,
        lettreMotivation: memberData.files?.find(
          (f) => f.type_fichier === "LettreMotivation"
        )?.fileUrl
          ? `http://localhost:5000${
              memberData.files.find(
                (f) => f.type_fichier === "LettreMotivation"
              ).fileUrl
            }`
          : null,
      });
    }
  }, [memberData]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const handleFileChange = (e) => {
    const { name, files: selectedFiles } = e.target;
    if (selectedFiles && selectedFiles[0]) {
      setFiles({
        ...files,
        [name]: selectedFiles[0],
      });
    }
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

      // Append files
      if (files.imageProfil)
        formDataToSend.append("imageProfil", files.imageProfil);
      if (files.CV) formDataToSend.append("CV", files.CV);
      if (files.lettreMotivation)
        formDataToSend.append("lettreMotivation", files.lettreMotivation);

      const response = await axios.put(
        `http://localhost:5000/api/member/${memberData.id}`,
        formDataToSend,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );

      if (response.data.success) {
        setSuccess("Profile updated successfully!");

        // Force full page reload after success
        setTimeout(() => {
          window.location.href = "/member/profile"; // This will completely refresh the page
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
              {name === "imageProfil" ? (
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
              ) : (
                <div className="flex items-center justify-center gap-2 bg-gray-50 p-2 rounded-lg">
                  <DescriptionIcon className="text-blue-500" />
                  <span className="text-sm truncate max-w-xs">
                    {file?.name || currentFile?.split("/").pop()}
                  </span>
                </div>
              )}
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
                {name === "imageProfil"
                  ? "JPG, PNG (Max 5MB)"
                  : "PDF, DOCX (Max 10MB)"}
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
        {" "}
        {/* Changed to full width */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-8 overflow-hidden">
          <div className="p-6">
            <h1 className="text-2xl font-bold text-gray-800 mb-6">
              Edit Profile
            </h1>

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
                  Profile Image
                </h2>
                <div className="grid grid-cols-1 gap-6">
                  <FileUploadCard
                    name="imageProfil"
                    label="Profile Image"
                    currentFile={currentFiles.imageProfil}
                    icon={PersonIcon}
                    accept="image/*"
                  />
                </div>
              </section>

              {/* Documents Section */}
              <section className="mb-10">
                <h2 className="text-xl font-semibold text-gray-800 mb-6 pb-2 border-b border-gray-200">
                  Professional Documents
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FileUploadCard
                    name="CV"
                    label="CV/Resume"
                    currentFile={currentFiles.CV}
                    icon={DescriptionIcon}
                    accept=".pdf,.doc,.docx"
                  />
                  <FileUploadCard
                    name="lettreMotivation"
                    label="Motivation Letter"
                    currentFile={currentFiles.lettreMotivation}
                    icon={ArticleIcon}
                    accept=".pdf,.doc,.docx"
                  />
                </div>
              </section>

              {/* Personal Information Section */}
              <section className="mb-10">
                <h2 className="text-xl font-semibold text-gray-800 mb-6 pb-2 border-b border-gray-200">
                  Personal Information
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="flex flex-col">
                    <label className="font-medium text-gray-700 mb-2">
                      Full Name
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
                      <PersonIcon className="absolute left-3 top-3.5 text-gray-400" />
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

                  <div className="flex flex-col">
                    <label className="font-medium text-gray-700 mb-2">
                      Date of Birth
                    </label>
                    <div className="relative">
                      <input
                        type="date"
                        name="dateNaissance"
                        value={formData.dateNaissance}
                        onChange={handleChange}
                        className="w-full border border-gray-300 rounded-lg p-3 pl-10 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                      <CakeIcon className="absolute left-3 top-3.5 text-gray-400" />
                    </div>
                  </div>

                  <div className="flex items-center gap-4 mt-6">
                    <div className="relative flex items-center">
                      <input
                        type="checkbox"
                        name="disponible"
                        checked={formData.disponible}
                        onChange={handleChange}
                        className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                        id="availability-checkbox"
                      />
                      <label
                        htmlFor="availability-checkbox"
                        className="ml-2 font-medium text-gray-700"
                      >
                        Available for work
                      </label>
                    </div>
                    <div className="flex items-center">
                      {formData.disponible ? (
                        <>
                          <CheckCircleIcon className="text-green-500 mr-1" />
                          <span className="text-sm text-green-600">Active</span>
                        </>
                      ) : (
                        <>
                          <CancelIcon className="text-red-500 mr-1" />
                          <span className="text-sm text-red-600">
                            Not Available
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              {/* Professional Information Section */}
              <section className="mb-10">
                <h2 className="text-xl font-semibold text-gray-800 mb-6 pb-2 border-b border-gray-200">
                  Professional Information
                </h2>
                <div className="grid grid-cols-1 gap-6">
                  <div className="flex flex-col">
                    <label className="font-medium text-gray-700 mb-2 flex items-center gap-2">
                      <SchoolIcon className="text-gray-500" />
                      Education
                    </label>
                    <textarea
                      name="formation"
                      value={formData.formation}
                      onChange={handleChange}
                      className="border border-gray-300 rounded-lg p-3 h-32 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Degrees, certifications, etc."
                    />
                  </div>

                  <div className="flex flex-col">
                    <label className="font-medium text-gray-700 mb-2 flex items-center gap-2">
                      <WorkIcon className="text-gray-500" />
                      Work Experience
                    </label>
                    <textarea
                      name="experience"
                      value={formData.experience}
                      onChange={handleChange}
                      className="border border-gray-300 rounded-lg p-3 h-32 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Your professional experience"
                    />
                  </div>

                  <div className="flex flex-col">
                    <label className="font-medium text-gray-700 mb-2 flex items-center gap-2">
                      <CodeIcon className="text-gray-500" />
                      Skills
                    </label>
                    <textarea
                      name="competences"
                      value={formData.competences}
                      onChange={handleChange}
                      className="border border-gray-300 rounded-lg p-3 h-24 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="List your skills separated by commas"
                    />
                  </div>

                  <div className="flex flex-col">
                    <label className="font-medium text-gray-700 mb-2 flex items-center gap-2">
                      <LanguageIcon className="text-gray-500" />
                      Languages
                    </label>
                    <input
                      type="text"
                      name="langues"
                      value={formData.langues}
                      onChange={handleChange}
                      className="border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Languages you speak (e.g., English, French)"
                    />
                  </div>

                  <div className="flex flex-col">
                    <label className="font-medium text-gray-700 mb-2 flex items-center gap-2">
                      <AttachMoneyIcon className="text-gray-500" />
                      Expected Salary
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="relative flex-grow">
                        <input
                          type="number"
                          name="salaireAttendu"
                          value={formData.salaireAttendu}
                          onChange={handleChange}
                          className="w-full border border-gray-300 rounded-lg p-3 pl-10 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          placeholder="Amount"
                        />
                        <AttachMoneyIcon className="absolute left-3 top-3.5 text-gray-400" />
                      </div>
                      <span className="text-gray-500 whitespace-nowrap">
                        /month
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Online Presence Section */}
              <section className="mb-10">
                <h2 className="text-xl font-semibold text-gray-800 mb-6 pb-2 border-b border-gray-200">
                  Online Presence
                </h2>
                <div className="flex flex-col">
                  <label className="font-medium text-gray-700 mb-2">
                    Profile URL
                  </label>
                  <div className="relative">
                    <input
                      type="url"
                      name="profileURL"
                      value={formData.profileURL}
                      onChange={handleChange}
                      className="w-full border border-gray-300 rounded-lg p-3 pl-10 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="https://yourportfolio.com"
                    />
                    <LinkIcon className="absolute left-3 top-3.5 text-gray-400" />
                  </div>
                </div>
              </section>

              {/* Action Buttons */}
              <div className="flex justify-end gap-4 pt-6 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => navigate("/member/profile")}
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
    </div>
  );
};

export default MemberEditProfile;
