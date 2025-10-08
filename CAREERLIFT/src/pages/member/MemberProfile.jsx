import { useNavigate, useOutletContext } from "react-router-dom";
import DescriptionIcon from "@mui/icons-material/Description";
import ArticleIcon from "@mui/icons-material/Article";
import InsertDriveFileIcon from "@mui/icons-material/InsertDriveFile";
import {
  Email as EmailIcon,
  Phone as PhoneIcon,
  Home as HomeIcon,
} from "@mui/icons-material";

const MemberProfile = () => {
  const memberData = useOutletContext();
  const navigate = useNavigate();

  if (!memberData) return <div>Loading...</div>;

  const getFileIconAndColor = (type) => {
    const lc = type.toLowerCase();
    if (lc.includes("cv")) {
      return { IconComponent: DescriptionIcon, color: "text-blue-700" };
    } else if (lc.includes("motivation") || lc.includes("cover letter")) {
      return { IconComponent: ArticleIcon, color: "text-orange-500" };
    } else {
      return { IconComponent: InsertDriveFileIcon, color: "text-gray-600" };
    }
  };

  return (
    <div className="flex-grow p-4 bg-gray-100 min-h-screen">
      {/* Profile Header */}
      <div className="bg-white rounded-xl shadow-md mb-8 p-6 flex flex-col md:flex-row items-center gap-6 text-black">
        <img
          src={
            memberData.imageProfil
              ? `http://localhost:5000${memberData.imageProfil}`
              : ""
          }
          alt="Profile"
          className="w-36 h-36 rounded-full border-4 border-white shadow-lg object-cover"
        />
        <div>
          <h1 className="text-4xl font-extrabold">{memberData.fullname}</h1>
          <p className="text-gray-700 opacity-90">Member</p>
          <span
            className={`inline-block mt-2 px-3 py-1 rounded-full text-sm font-semibold ${
              memberData.disponible
                ? "bg-green-200 text-green-800"
                : "bg-red-200 text-red-800"
            }`}
          >
            {memberData.disponible ? "Available" : "Not Available"}
          </span>
        </div>
        <div className="flex-grow" />
        <button
          type="button"
          className="bg-[#004080] hover:bg-[#003366] transition-colors rounded-lg px-6 py-3 text-white font-bold text-lg shadow-md hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-[#002244]"
          onClick={() => navigate("/member/profile/edit")}
        >
          Edit Profile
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
              <div className="text-gray-600">{memberData.email}</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <PhoneIcon className="text-blue-600" />
            <div>
              <div className="font-semibold">Phone</div>
              <div className="text-gray-600">
                {memberData.telephone || "Not provided"}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <HomeIcon className="text-blue-600" />
            <div>
              <div className="font-semibold">Address</div>
              <div className="text-gray-600">
                {memberData.adresse || "Not provided"}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Professional Info */}
      <section className="bg-white rounded-xl shadow-md p-6 mb-8">
        <h2 className="text-xl font-bold mb-4">Professional Information</h2>
        <hr className="mb-6 border-gray-300" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <h3 className="font-semibold mb-1">Experience</h3>
            <p className="text-gray-600 whitespace-pre-line">
              {memberData.experience || "No experience provided"}
            </p>
          </div>
          <div>
            <h3 className="font-semibold mb-1">Education</h3>
            <p className="text-gray-600 whitespace-pre-line">
              {memberData.formation || "No education provided"}
            </p>
          </div>
          <div>
            <h3 className="font-semibold mb-1">Skills</h3>
            <p className="text-gray-600 whitespace-pre-line">
              {memberData.competences || "No skills provided"}
            </p>
          </div>
          <div>
            <h3 className="font-semibold mb-1">Languages</h3>
            <p className="text-gray-600 whitespace-pre-line">
              {memberData.langues || "No languages provided"}
            </p>
          </div>
          <div>
            <h3 className="font-semibold mb-1">Expected Salary</h3>
            <p className="text-gray-600">
              {memberData.salaireAttendu || "No salary provided"} $
            </p>
          </div>
        </div>
      </section>

      {/* Documents */}
      {memberData.files && memberData.files.length > 0 && (
        <section className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-bold mb-6">Documents</h2>
          <hr className="mb-6 border-gray-300" />

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {memberData.files.map((file) => {
              const { IconComponent, color } = getFileIconAndColor(
                file.type_fichier
              );
              return (
                <div
                  key={file.id}
                  className="bg-gray-50 rounded-lg p-6 text-center shadow hover:shadow-lg transition-transform transform hover:-translate-y-1 flex flex-col justify-between"
                  style={{ minHeight: "220px" }}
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
                    href={`http://localhost:5000${file.fileUrl}`}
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
    </div>
  );
};

export default MemberProfile;