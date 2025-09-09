import { useState } from "react";
import { useDropzone } from "react-dropzone";
import {
  Upload,
  FileText,
  Briefcase,
  Star,
  X,
  Check,
  AlertCircle,
  Lightbulb,
  TrendingUp,
  UserCheck,
  GraduationCap,
  Heart,
  Flag,
  Shield,
  Eye,
} from "lucide-react";

const EnterpriseCVTester = () => {
  const [file, setFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [showPreview, setShowPreview] = useState(false);

  const onDrop = (acceptedFiles) => {
    if (acceptedFiles.length > 0) {
      const selectedFile = acceptedFiles[0];
      setFile(selectedFile);

      // Create a preview of the PDF
      const reader = new FileReader();
      reader.onload = () => {
        setFilePreview(reader.result);
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
    },
    maxFiles: 1,
  });

  const removeFile = () => {
    setFile(null);
    setFilePreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file || !jobDescription.trim()) return;

    setLoading(true);
    const formData = new FormData();
    formData.append("cv_file", file);
    formData.append("job_description", jobDescription);

    try {
      const response = await fetch(
        "http://localhost:8001/api/entreprise/cvtester",
        {
          method: "POST",
          body: formData,
        }
      );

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

  const getScoreColor = (score) => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-blue-600";
    if (score >= 40) return "text-yellow-600";
    return "text-red-600";
  };

  const getRecommendationColor = (recommendation) => {
    switch (recommendation) {
      case "Strongly Recommend":
        return "text-green-600 bg-green-100";
      case "Recommend":
        return "text-blue-600 bg-blue-100";
      case "Neutral":
        return "text-yellow-600 bg-yellow-100";
      case "Not Recommended":
        return "text-red-600 bg-red-100";
      default:
        return "text-gray-600 bg-gray-100";
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-gray-100 to-gray-200 p-8">
      {/* Simple CV Preview Modal - Changed background to be visible */}
      {showPreview && filePreview && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 mx-auto">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[100vh] flex flex-col border-2 border-gray-300">
            {/* Header */}
            <div className="flex justify-between items-center p-4 border-b bg-gray-50">
              <h3 className="text-lg font-semibold">CV Preview</h3>
              <button
                onClick={() => setShowPreview(false)}
                className="text-gray-500 hover:text-gray-700 p-1"
              >
                <X size={24} />
              </button>
            </div>
            {/* Preview Content */}
            <div className="flex-1 overflow-auto p-4">
              <iframe
                src={filePreview}
                className="w-full h-full min-h-[700px]"
                title="CV Preview"
                frameBorder="0"
              />
            </div>
          
          </div>
        </div>
      )}

      <div className="max-w-full mx-auto">
        {/* Title */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center mb-6">
            <h1 className="text-6xl font-extrabold bg-gradient-to-r from-[#004080] to-[#006699] bg-clip-text text-transparent">
              Enterprise CV Analyser
            </h1>
          </div>
          <p className="text-gray-600 text-xl">
            AI-powered candidate evaluation against job descriptions
          </p>
        </div>

        {/* Upload + Job Description Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl shadow-xl p-10 mb-12 border border-gray-200 w-full"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-6">
            {/* Upload CV */}
            <div>
              <label className="block text-lg font-semibold text-gray-700 mb-3">
                <FileText className="inline h-5 w-5 mr-1" />
                Candidate CV (PDF)
              </label>
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                  isDragActive
                    ? "border-[#006699] bg-blue-50"
                    : "border-gray-300 hover:border-gray-400"
                }`}
              >
                <input {...getInputProps()} />
                <Upload className="mx-auto h-14 w-14 text-gray-400 mb-3" />
                {file ? (
                  <div className="flex flex-col items-center">
                    <FileText className="h-9 w-9 text-[#004080] mb-2" />
                    <p className="text-sm text-gray-700">{file.name}</p>
                    <div className="flex space-x-2 mt-3">
                      <button
                        type="button"
                        onClick={() => setShowPreview(true)}
                        className="flex items-center text-sm bg-[#004080] hover:bg-[#006699] text-white px-4 py-2 rounded-md transition-colors"
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        Preview
                      </button>
                      <button
                        type="button"
                        onClick={removeFile}
                        className="flex items-center text-sm bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md transition-colors"
                      >
                        <X className="h-4 w-4 mr-1" />
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm text-gray-600">
                      Drag & drop CV here, or click to select
                    </p>
                    <p className="text-xs text-gray-500 mt-1">PDF files only</p>
                  </div>
                )}
              </div>
            </div>

            {/* Job Description */}
            <div>
              <label className="block text-lg font-semibold text-gray-700 mb-3">
                <Briefcase className="inline h-5 w-5 mr-1" />
                Job Description
              </label>
              <textarea
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the job description here..."
                rows="12"
                className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#006699] focus:border-transparent text-base"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={!file || !jobDescription.trim() || loading}
            className="w-full bg-[#004080] text-white py-4 px-6 rounded-lg hover:bg-[#006699] focus:outline-none focus:ring-2 focus:ring-[#004080] font-bold text-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-[1.02]"
          >
            {loading ? (
              <div className="flex items-center justify-center">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white mr-2"></div>
                Analyzing CV...
              </div>
            ) : (
              "Analyze Candidate Fit"
            )}
          </button>
        </form>

        {/* Results Section */}
        {results && (
          <div className="space-y-10">
            <div className="bg-white rounded-2xl shadow-xl p-10">
              <h2 className="text-3xl font-bold text-gray-800 mb-8 flex items-center">
                <Star className="h-7 w-7 mr-2 text-yellow-500" />
                ATS Analysis Results
              </h2>

              {/* Score + Recommendation */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10 mb-10">
                <div className="text-center">
                  <div className="inline-flex items-center justify-center relative">
                    <div className="relative">
                      <svg className="w-40 h-40" viewBox="0 0 36 36">
                        <path
                          d="M18 2.0845
                            a 15.9155 15.9155 0 0 1 0 31.831
                            a 15.9155 15.9155 0 0 1 0 -31.831"
                          fill="none"
                          stroke="#eee"
                          strokeWidth="3"
                        />
                        <path
                          d="M18 2.0845
                            a 15.9155 15.9155 0 0 1 0 31.831
                            a 15.9155 15.9155 0 0 1 0 -31.831"
                          fill="none"
                          stroke="currentColor"
                          className={getScoreColor(results.overall_score)}
                          strokeWidth="3"
                          strokeDasharray={`${results.overall_score}, 100`}
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span
                          className={`text-4xl font-extrabold ${getScoreColor(
                            results.overall_score
                          )}`}
                        >
                          {results.overall_score}%
                        </span>
                      </div>
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 mt-3">
                    Overall Match Score
                  </p>
                </div>

                <div className="flex flex-col justify-center">
                  <div
                    className={`inline-flex items-center justify-center px-6 py-4 rounded-full ${getRecommendationColor(
                      results.recommendation
                    )} mb-6`}
                  >
                    <UserCheck className="h-6 w-6 mr-2" />
                    <span className="font-bold text-lg">
                      {results.recommendation}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div className="text-center p-5 bg-blue-50 rounded-lg">
                      <TrendingUp className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                      <div className="text-2xl font-bold text-blue-600">
                        {results.strengths.length}
                      </div>
                      <div className="text-sm text-gray-600">Strengths</div>
                    </div>

                    <div className="text-center p-5 bg-red-50 rounded-lg">
                      <AlertCircle className="h-8 w-8 text-red-600 mx-auto mb-2" />
                      <div className="text-2xl font-bold text-red-600">
                        {results.weaknesses.length}
                      </div>
                      <div className="text-sm text-gray-600">Weaknesses</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Detailed Analysis */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                {/* Strengths */}
                <div className="bg-green-50 p-6 rounded-lg">
                  <h3 className="font-semibold text-green-800 mb-4 flex items-center">
                    <Check className="h-5 w-5 mr-2" />
                    Key Strengths
                  </h3>
                  <ul className="space-y-2">
                    {results.strengths.map((strength, index) => (
                      <li key={index} className="flex items-start">
                        <Check className="h-4 w-4 text-green-600 mt-1 mr-2 flex-shrink-0" />
                        <span className="text-green-700">{strength}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Weaknesses */}
                <div className="bg-red-50 p-6 rounded-lg">
                  <h3 className="font-semibold text-red-800 mb-4 flex items-center">
                    <AlertCircle className="h-5 w-5 mr-2" />
                    Areas for Improvement
                  </h3>
                  <ul className="space-y-2">
                    {results.weaknesses.map((weakness, index) => (
                      <li key={index} className="flex items-start">
                        <X className="h-4 w-4 text-red-600 mt-1 mr-2 flex-shrink-0" />
                        <span className="text-red-700">{weakness}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Skills Match */}
                <div className="bg-blue-50 p-6 rounded-lg">
                  <h3 className="font-semibold text-blue-800 mb-4 flex items-center">
                    <GraduationCap className="h-5 w-5 mr-2" />
                    Skills Match ({results.skills_match.length})
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {results.skills_match.slice(0, 12).map((skill, index) => (
                      <span
                        key={index}
                        className="bg-blue-100 text-blue-800 text-sm px-2 py-1 rounded"
                      >
                        {skill}
                      </span>
                    ))}
                    {results.skills_match.length > 12 && (
                      <span className="text-blue-600 text-sm">
                        +{results.skills_match.length - 12} more
                      </span>
                    )}
                  </div>
                </div>

                {/* Missing Skills */}
                <div className="bg-orange-50 p-6 rounded-lg">
                  <h3 className="font-semibold text-orange-800 mb-4 flex items-center">
                    <Flag className="h-5 w-5 mr-2" />
                    Missing Skills ({results.missing_skills.length})
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {results.missing_skills.slice(0, 12).map((skill, index) => (
                      <span
                        key={index}
                        className="bg-orange-100 text-orange-800 text-sm px-2 py-1 rounded"
                      >
                        {skill}
                      </span>
                    ))}
                    {results.missing_skills.length > 12 && (
                      <span className="text-orange-600 text-sm">
                        +{results.missing_skills.length - 12} more
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Additional Insights */}
              <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="bg-purple-50 p-6 rounded-lg">
                  <h4 className="font-semibold text-purple-800 mb-3 flex items-center">
                    <TrendingUp className="h-4 w-4 mr-1" />
                    Experience Match
                  </h4>
                  <p className="text-purple-700">{results.experience_match}</p>
                </div>

                <div className="bg-indigo-50 p-6 rounded-lg">
                  <h4 className="font-semibold text-indigo-800 mb-3 flex items-center">
                    <GraduationCap className="h-4 w-4 mr-1" />
                    Education Match
                  </h4>
                  <p className="text-indigo-700">{results.education_match}</p>
                </div>

                <div className="bg-pink-50 p-6 rounded-lg">
                  <h4 className="font-semibold text-pink-800 mb-3 flex items-center">
                    <Heart className="h-4 w-4 mr-1" />
                    Cultural Fit
                  </h4>
                  <p className="text-pink-700">{results.cultural_fit}</p>
                </div>
              </div>

             

              {/* Red Flags */}
              {results.red_flags && results.red_flags.length > 0 && (
                <div className="mt-10 bg-red-50 p-6 rounded-lg">
                  <h3 className="font-semibold text-red-800 mb-4 flex items-center">
                    <AlertCircle className="h-5 w-5 mr-2" />
                    Potential Red Flags
                  </h3>
                  <ul className="space-y-2">
                    {results.red_flags.map((flag, index) => (
                      <li key={index} className="flex items-start">
                        <Flag className="h-4 w-4 text-red-600 mt-1 mr-2 flex-shrink-0" />
                        <span className="text-red-700">{flag}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EnterpriseCVTester;