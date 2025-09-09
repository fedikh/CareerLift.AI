import React, { useState, useEffect } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, Star, ExternalLink } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ArrowBack as ArrowBackIcon } from "@mui/icons-material";
const JobMatcher = () => {
  const [file, setFile] = useState(null);
  const [fileURL, setFileURL] = useState(null); // preview link
  const [country, setCountry] = useState("US");
  const [region, setRegion] = useState("");
  const [city, setCity] = useState("");
  const [countriesData, setCountriesData] = useState({});
  const [regions, setRegions] = useState([]);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingCountries, setLoadingCountries] = useState(true);
  const [results, setResults] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchCountriesData();
  }, []);

  useEffect(() => {
    if (country && countriesData[country]) {
      const countryInfo = countriesData[country];
      setRegions(countryInfo.regions || []);
      setRegion(countryInfo.regions[0] || "");
    }
  }, [country, countriesData]);

  useEffect(() => {
    if (country && region && countriesData[country]) {
      const countryInfo = countriesData[country];
      const regionCities = countryInfo.cities[region] || [region];
      setCities(regionCities);
      setCity(regionCities[0] || "");
    }
  }, [country, region, countriesData]);

  const fetchCountriesData = async () => {
    try {
      setLoadingCountries(true);
      const response = await fetch("http://localhost:8000/countries");
      if (response.ok) {
        const data = await response.json();
        setCountriesData(data);
      }
    } catch (error) {
      console.error("Error fetching countries:", error);
    } finally {
      setLoadingCountries(false);
    }
  };

  const onDrop = (acceptedFiles) => {
    if (acceptedFiles.length > 0) {
      const uploadedFile = acceptedFiles[0];
      setFile(uploadedFile);
      setFileURL(URL.createObjectURL(uploadedFile)); // preview pdf
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"] },
    maxFiles: 1,
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    const formData = new FormData();
    formData.append("cv_file", file);
    formData.append("country", country);
    if (region) formData.append("region", region);
    if (city) formData.append("city", city);

    try {
      const response = await fetch("http://localhost:8000/analyze-cv", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Failed to analyze CV");
      }

      const data = await response.json();
      setResults(data);
    } catch (error) {
      console.error("Error:", error);
      alert(error.message || "Failed to analyze CV. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (loadingCountries) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#004080] to-[#006699] flex items-center justify-center">
        <div className="text-center text-white">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-lg">Loading countries data...</p>
        </div>
      </div>
    );
  }

  const availableCountries = Object.entries(countriesData).map(
    ([code, data]) => ({ code, name: data.name })
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-10">
      <div className="w-full mx-auto px-4">
        <button
          className="flex items-center text-[#004080] mb-6 font-medium"
          onClick={() => navigate("/member/ai-tools")}
        >
          <ArrowBackIcon className="mr-2" />
          Back to AI Tools
        </button>

        {/* HEADER */}
        <div className="text-center mb-10">
          <h1 className="text-4xl font-extrabold text-[#004080] mb-2">
            AI-Powered Job Matcher
          </h1>
          <p className="text-gray-600 text-lg">
            Upload your CV and explore futuristic job matches tailored to you
          </p>
        </div>

        {/* UPLOAD + FORM */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl shadow-xl p-8 mb-10 border border-gray-200"
        >
          {/* Upload CV */}
          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              Upload Your CV (PDF)
            </label>
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                isDragActive
                  ? "border-[#006699] bg-blue-50"
                  : "border-gray-300 hover:border-[#004080]"
              }`}
            >
              <input {...getInputProps()} />
              <Upload className="mx-auto h-14 w-14 text-[#006699] mb-4" />
              {file ? (
                <p className="text-base text-gray-700 font-medium">
                  {file.name}
                </p>
              ) : (
                <p className="text-sm text-gray-600">
                  Drag & drop your CV here, or click to select
                </p>
              )}
            </div>

            {/* PDF Preview */}
            {fileURL && (
              <div className="mt-6 h-[400px] border rounded-lg overflow-hidden shadow-inner">
                <iframe
                  src={fileURL}
                  title="CV Preview"
                  className="w-full h-full"
                />
              </div>
            )}
          </div>

          {/* Location Filters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Country
              </label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#006699]"
              >
                {availableCountries.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Region/State
              </label>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#006699]"
              >
                {regions.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                City
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#006699]"
              >
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={!file || loading}
            className="w-full py-3 px-6 rounded-xl text-white font-semibold text-lg shadow-md transition-all 
              bg-gradient-to-r from-[#004080] to-[#006699] hover:scale-102 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Analyzing CV..." : "🔍 Find Matching Jobs"}
          </button>
        </form>

        {/* Results */}
        {results && (
          <div className="space-y-8">
            {/* CV Analysis */}
            <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200">
              <h2 className="text-2xl font-bold text-[#004080] mb-6">
                CV Analysis Results
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">
                    Job Titles
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {results.cv_info.job_titles.map((t, i) => (
                      <span
                        key={i}
                        className="bg-[#004080]/10 text-[#004080] text-sm px-3 py-1 rounded-full"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">
                    Skills
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {results.cv_info.skills.slice(0, 10).map((s, i) => (
                      <span
                        key={i}
                        className="bg-[#006699]/10 text-[#006699] text-sm px-3 py-1 rounded-full"
                      >
                        {s}
                      </span>
                    ))}
                    {results.cv_info.skills.length > 10 && (
                      <span className="bg-gray-100 text-gray-600 text-sm px-3 py-1 rounded-full">
                        +{results.cv_info.skills.length - 10} more
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Job Matches */}
            <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200">
              <h2 className="text-2xl font-bold text-[#004080] mb-6">
                Matching Jobs in{" "}
                {results.location.city || results.location.region},{" "}
                {results.location.country}
              </h2>
              <div className="space-y-5">
                {results.matched_jobs.map((job, i) => (
                  <div
                    key={i}
                    className="border border-gray-200 rounded-xl p-5 hover:shadow-lg transition-all"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="text-lg font-bold text-gray-900">
                          {job.title}
                        </h3>
                        <p className="text-gray-600">
                          {job.company} • {job.location}
                        </p>
                      </div>
                      <div className="flex items-center bg-[#006699]/10 text-[#006699] px-3 py-1 rounded-full">
                        <Star className="h-4 w-4 mr-1" />
                        <span className="text-sm font-medium">
                          {job.similarity_score}% Match
                        </span>
                      </div>
                    </div>

                    <p className="text-gray-700 mb-3 line-clamp-2">
                      {job.description}
                    </p>

                    <div className="flex justify-between items-center">
                      <span className="text-sm font-semibold text-[#004080]">
                        {job.salary}
                      </span>
                      <a
                        href={job.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center text-[#006699] hover:text-[#004080] text-sm font-medium"
                      >
                        Apply Now
                        <ExternalLink className="h-4 w-4 ml-1" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default JobMatcher;
