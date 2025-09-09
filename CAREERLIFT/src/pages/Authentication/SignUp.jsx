import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import logo from "/src/assets/images/CLLOGOwithoutslog.png";

function Signup() {
  const [userType, setUserType] = useState("candidat");
  const [formData, setFormData] = useState({
    fullname: "",
    email: "",
    motdepass: "",
    telephone: "",
    adresse: "",
    imageProfil: null,
    TwoFactorEnable: false,
    dateNaissance: "",
    competences: "",
    experience: "",
    formation: "",
    disponible: true,
    salaireAttendu: "",
    langues: [],
    profileURL: "",
    secteurActivite: "",
    tailleEntreprise: "",
    description: "",
    sitwebURL: "",
  });
  const [CV, setCV] = useState(null);
  const [lettreMotivation, setLettreMotivation] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleFileChange = (e) => {
    if (e.target.name === "CV") {
      setCV(e.target.files[0]);
    } else if (e.target.name === "lettreMotivation") {
      setLettreMotivation(e.target.files[0]);
    } else if (e.target.name === "imageProfil") {
      setFormData((prev) => ({ ...prev, imageProfil: e.target.files[0] }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const formDataToSend = new FormData();

      formDataToSend.append("fullname", formData.fullname);
      formDataToSend.append("email", formData.email);
      formDataToSend.append("motdepass", formData.motdepass);
      formDataToSend.append("telephone", formData.telephone);
      formDataToSend.append("adresse", formData.adresse);
      formDataToSend.append("TwoFactorEnable", formData.TwoFactorEnable);

      if (formData.imageProfil) {
        formDataToSend.append("imageProfil", formData.imageProfil);
      }

      if (userType === "candidat") {
        formDataToSend.append("dateNaissance", formData.dateNaissance);
        formDataToSend.append("competences", formData.competences);
        formDataToSend.append("experience", formData.experience);
        formDataToSend.append("formation", formData.formation);
        formDataToSend.append("disponible", formData.disponible);
        formDataToSend.append("salaireAttendu", formData.salaireAttendu);
        formDataToSend.append("langues", formData.langues.join(", "));
        formDataToSend.append("profileURL", formData.profileURL);

        if (CV) formDataToSend.append("CV", CV);
        if (lettreMotivation) {
          formDataToSend.append("lettreMotivation", lettreMotivation);
        }
      } else {
        formDataToSend.append("secteurActivite", formData.secteurActivite);
        formDataToSend.append("tailleEntreprise", formData.tailleEntreprise);
        formDataToSend.append("description", formData.description);
        formDataToSend.append("sitwebURL", formData.sitwebURL);
      }

      const response = await fetch(
        `http://localhost:5000/api/signup/${userType}`,
        {
          method: "POST",
          body: formDataToSend,
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Registration failed");
      }

      setSuccess(true);
      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      setError(err.message);
    }
  };

  const addLanguage = () => {
    setFormData((prev) => ({
      ...prev,
      langues: [...prev.langues, ""],
    }));
  };

  const removeLanguage = (index) => {
    setFormData((prev) => ({
      ...prev,
      langues: prev.langues.filter((_, i) => i !== index),
    }));
  };

  const handleLanguageChange = (index, type, value) => {
    setFormData((prev) => {
      const updatedLangues = [...prev.langues];
      const currentLang = updatedLangues[index] || "";

      if (type === "language") {
        const level = currentLang.split("-")[1] || "";
        updatedLangues[index] = `${value}-${level}`;
      } else {
        const language = currentLang.split("-")[0] || "";
        updatedLangues[index] = `${language}-${value}`;
      }

      return {
        ...prev,
        langues: updatedLangues,
      };
    });
  };

  return (
    <div className="min-h-screen bg-[#f9f9f9] flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-4xl bg-white rounded-xl shadow-xl p-10 md:p-14">
        {/* Logo and Title */}
        <div className="flex flex-col items-center mb-8">
          <img src={logo} alt="CareerLift AI Logo" className="w-40 mb-4" />
          <h2 className="text-4xl font-extrabold text-[#004080] tracking-wide">
            Sign Up
          </h2>
          <p className="mt-1 text-gray-600 max-w-md text-center">
            Join CareerLift AI — the smart way to connect talent with
            opportunity.
          </p>
        </div>

        {/* User Type Toggle */}
        <div className="flex mb-8 border rounded-lg overflow-hidden shadow-sm">
          <button
            className={`flex-1 py-3 text-lg font-semibold transition-colors duration-300 ${
              userType === "candidat"
                ? "bg-[#004080] text-white shadow-inner"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
            onClick={() => setUserType("candidat")}
          >
            Candidat
          </button>
          <button
            className={`flex-1 py-3 text-lg font-semibold transition-colors duration-300 ${
              userType === "entreprise"
                ? "bg-[#004080] text-white shadow-inner"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
            onClick={() => setUserType("entreprise")}
          >
            Entreprise
          </button>
        </div>

        {/* Error / Success Messages */}
        {error && (
          <div className="mb-6 rounded-md bg-red-50 border border-red-400 text-red-700 p-4 font-medium">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-6 rounded-md bg-green-50 border border-green-400 text-green-700 p-4 font-medium">
            Registration successful! Redirecting to login...
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <div>
            <label
              htmlFor="fullname"
              className="block mb-2 text-sm font-medium text-gray-700"
            >
              Full Name
            </label>
            <input
              id="fullname"
              name="fullname"
              type="text"
              required
              value={formData.fullname}
              onChange={handleChange}
              className="w-full rounded-md border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#004080] focus:border-[#004080] transition"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="block mb-2 text-sm font-medium text-gray-700"
            >
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              value={formData.email}
              onChange={handleChange}
              className="w-full rounded-md border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#004080] focus:border-[#004080] transition"
            />
          </div>

          <div>
            <label
              htmlFor="motdepass"
              className="block mb-2 text-sm font-medium text-gray-700"
            >
              Password
            </label>
            <input
              id="motdepass"
              name="motdepass"
              type="password"
              required
              value={formData.motdepass}
              onChange={handleChange}
              className="w-full rounded-md border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#004080] focus:border-[#004080] transition"
            />
          </div>

          <div>
            <label
              htmlFor="telephone"
              className="block mb-2 text-sm font-medium text-gray-700"
            >
              Phone
            </label>
            <input
              id="telephone"
              name="telephone"
              type="tel"
              value={formData.telephone}
              onChange={handleChange}
              className="w-full rounded-md border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#004080] focus:border-[#004080] transition"
            />
          </div>

          <div>
            <label
              htmlFor="adresse"
              className="block mb-2 text-sm font-medium text-gray-700"
            >
              Address
            </label>
            <input
              id="adresse"
              name="adresse"
              type="text"
              value={formData.adresse}
              onChange={handleChange}
              className="w-full rounded-md border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#004080] focus:border-[#004080] transition"
            />
          </div>

          <div>
            <label
              htmlFor="imageProfil"
              className="block mb-2 text-sm font-medium text-gray-700"
            >
              Profile Image
            </label>
            <input
              id="imageProfil"
              name="imageProfil"
              type="file"
              onChange={handleFileChange}
              accept="image/*"
              className="w-full rounded-md border border-gray-300 px-3 py-2 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#004080] focus:border-[#004080] transition"
            />
          </div>

          <div className="flex items-center space-x-3">
            <input
              id="TwoFactorEnable"
              name="TwoFactorEnable"
              type="checkbox"
              checked={formData.TwoFactorEnable}
              onChange={handleChange}
              className="h-5 w-5 rounded border-gray-300 text-[#004080] focus:ring-[#004080]"
            />
            <label
              htmlFor="TwoFactorEnable"
              className="text-sm font-medium text-gray-700"
            >
              Enable Two-Factor Authentication
            </label>
          </div>

          {/* Conditional User Type Sections */}
          {userType === "candidat" ? (
            <>
              <h3 className="mt-8 mb-4 text-2xl font-semibold text-[#004080] border-b-2 border-[#004080] pb-1">
                Candidat Information
              </h3>

              <div>
                <label
                  htmlFor="dateNaissance"
                  className="block mb-2 text-sm font-medium text-gray-700"
                >
                  Date of Birth
                </label>
                <input
                  id="dateNaissance"
                  name="dateNaissance"
                  type="date"
                  value={formData.dateNaissance}
                  onChange={handleChange}
                  className="w-full rounded-md border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#004080] focus:border-[#004080] transition"
                />
              </div>

              <div>
                <label
                  htmlFor="competences"
                  className="block mb-2 text-sm font-medium text-gray-700"
                >
                  Skills
                </label>
                <textarea
                  id="competences"
                  name="competences"
                  value={formData.competences}
                  onChange={handleChange}
                  rows={3}
                  className="w-full rounded-md border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#004080] focus:border-[#004080] transition"
                />
              </div>

              <div>
                <label
                  htmlFor="experience"
                  className="block mb-2 text-sm font-medium text-gray-700"
                >
                  Experience
                </label>
                <textarea
                  id="experience"
                  name="experience"
                  value={formData.experience}
                  onChange={handleChange}
                  rows={3}
                  className="w-full rounded-md border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#004080] focus:border-[#004080] transition"
                />
              </div>

              <div>
                <label
                  htmlFor="formation"
                  className="block mb-2 text-sm font-medium text-gray-700"
                >
                  Education
                </label>
                <textarea
                  id="formation"
                  name="formation"
                  value={formData.formation}
                  onChange={handleChange}
                  rows={3}
                  className="w-full rounded-md border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#004080] focus:border-[#004080] transition"
                />
              </div>

              <div>
                <label
                  htmlFor="CV"
                  className="block mb-2 text-sm font-medium text-gray-700"
                >
                  CV
                </label>
                <input
                  id="CV"
                  name="CV"
                  type="file"
                  onChange={handleFileChange}
                  accept=".pdf,.doc,.docx"
                  className="w-full rounded-md border border-gray-300 px-3 py-2 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#004080] focus:border-[#004080] transition"
                />
              </div>

              <div>
                <label
                  htmlFor="lettreMotivation"
                  className="block mb-2 text-sm font-medium text-gray-700"
                >
                  Motivation Letter
                </label>
                <input
                  id="lettreMotivation"
                  name="lettreMotivation"
                  type="file"
                  onChange={handleFileChange}
                  accept=".pdf,.doc,.docx"
                  className="w-full rounded-md border border-gray-300 px-3 py-2 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#004080] focus:border-[#004080] transition"
                />
              </div>

              <div className="flex items-center space-x-3">
                <input
                  id="disponible"
                  name="disponible"
                  type="checkbox"
                  checked={formData.disponible}
                  onChange={handleChange}
                  className="h-5 w-5 rounded border-gray-300 text-[#004080] focus:ring-[#004080]"
                />
                <label
                  htmlFor="disponible"
                  className="text-sm font-medium text-gray-700"
                >
                  Available for work
                </label>
              </div>

              <div>
                <label
                  htmlFor="salaireAttendu"
                  className="block mb-2 text-sm font-medium text-gray-700"
                >
                  Expected Salary
                </label>
                <input
                  id="salaireAttendu"
                  name="salaireAttendu"
                  type="number"
                  value={formData.salaireAttendu}
                  onChange={handleChange}
                  className="w-full rounded-md border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#004080] focus:border-[#004080] transition"
                />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-gray-700">
                  Languages
                </label>
                <div className="space-y-4">
                  {formData.langues.map((lang, index) => (
                    <div
                      key={index}
                      className="flex items-center space-x-3 rounded-md border border-gray-300 px-3 py-2"
                    >
                      <select
                        value={lang.split("-")[0]}
                        onChange={(e) =>
                          handleLanguageChange(
                            index,
                            "language",
                            e.target.value
                          )
                        }
                        className="flex-1 rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#004080] focus:border-[#004080]"
                      >
                        <option value="">Select Language</option>
                        {[
                          "English",
                          "French",
                          "Spanish",
                          "German",
                          "Arabic",
                          "Chinese",
                          "Russian",
                          "Portuguese",
                          "Japanese",
                          "Italian",
                          "Dutch",
                          "Korean",
                          "Hindi",
                          "Turkish",
                          "Polish",
                        ].map((language) => (
                          <option key={language} value={language}>
                            {language}
                          </option>
                        ))}
                      </select>

                      <select
                        value={lang.split("-")[1]}
                        onChange={(e) =>
                          handleLanguageChange(index, "level", e.target.value)
                        }
                        className="flex-1 rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#004080] focus:border-[#004080]"
                      >
                        <option value="">Select Level</option>
                        <option value="Native">Native</option>
                        <option value="C2">C2 - Proficient</option>
                        <option value="C1">C1 - Advanced</option>
                        <option value="B2">B2 - Upper Intermediate</option>
                        <option value="B1">B1 - Intermediate</option>
                        <option value="A2">A2 - Elementary</option>
                        <option value="A1">A1 - Beginner</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => removeLanguage(index)}
                        className="text-red-600 hover:text-red-800 font-bold text-2xl leading-none"
                        aria-label="Remove language"
                      >
                        ×
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={addLanguage}
                    className="text-[#004080] hover:text-[#002952] font-semibold text-sm transition"
                  >
                    + Add another language
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="profileURL"
                  className="block mt-6 mb-2 text-sm font-medium text-gray-700"
                >
                  Profile URL
                </label>
                <input
                  id="profileURL"
                  name="profileURL"
                  type="url"
                  value={formData.profileURL}
                  onChange={handleChange}
                  className="w-full rounded-md border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#004080] focus:border-[#004080] transition"
                />
              </div>
            </>
          ) : (
            <>
              <h3 className="mt-8 mb-4 text-2xl font-semibold text-[#004080] border-b-2 border-[#004080] pb-1">
                Entreprise Information
              </h3>

              <div>
                <label
                  htmlFor="secteurActivite"
                  className="block mb-2 text-sm font-medium text-gray-700"
                >
                  Sector
                </label>
                <input
                  id="secteurActivite"
                  name="secteurActivite"
                  type="text"
                  value={formData.secteurActivite}
                  onChange={handleChange}
                  className="w-full rounded-md border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#004080] focus:border-[#004080] transition"
                />
              </div>

              <div>
                <label
                  htmlFor="tailleEntreprise"
                  className="block mb-2 text-sm font-medium text-gray-700"
                >
                  Company Size
                </label>
                <select
                  id="tailleEntreprise"
                  name="tailleEntreprise"
                  value={formData.tailleEntreprise}
                  onChange={handleChange}
                  className="w-full rounded-md border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#004080] focus:border-[#004080] transition"
                >
                  <option value="">Select size</option>
                  <option value="Small (1-50)">Small (1-50)</option>
                  <option value="Medium (51-200)">Medium (51-200)</option>
                  <option value="Large (201-1000)">Large (201-1000)</option>
                  <option value="Enterprise (1000+)">Enterprise (1000+)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="description"
                  className="block mb-2 text-sm font-medium text-gray-700"
                >
                  Description
                </label>
                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows={4}
                  className="w-full rounded-md border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#004080] focus:border-[#004080] transition"
                />
              </div>

              <div>
                <label
                  htmlFor="sitwebURL"
                  className="block mb-2 text-sm font-medium text-gray-700"
                >
                  Website URL
                </label>
                <input
                  id="sitwebURL"
                  name="sitwebURL"
                  type="url"
                  value={formData.sitwebURL}
                  onChange={handleChange}
                  className="w-full rounded-md border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#004080] focus:border-[#004080] transition"
                />
              </div>
            </>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full mt-8 bg-[#004080] hover:bg-[#002952] text-white font-semibold py-3 rounded-md shadow-md transition-colors duration-300 focus:outline-none focus:ring-4 focus:ring-[#002952]"
          >
            Register
          </button>
        </form>

        {/* Footer Links */}
        <p className="mt-6 text-center text-gray-600">
          Already have an account?{" "}
          <Link
            to="/login"
            className="text-[#004080] font-semibold hover:text-[#002952] transition"
          >
            Login
          </Link>
        </p>
        <div className="mt-4 text-center">
          <Link
            to="/home"
            className="text-[#004080] hover:text-[#002952] font-semibold transition"
          >
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Signup;
