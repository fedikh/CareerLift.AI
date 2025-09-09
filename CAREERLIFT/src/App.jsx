import "./App.css";
import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import Navbar from "./pages/Startpage/Navbarhome";
import Home from "./pages/Startpage/Home";
import About from "./pages/Startpage/About";
import Services from "./pages/Startpage/Services";
import FAQ from "./pages/Startpage/FAQ";
import Login from "./pages/Authentication/Login";
import Signup from "./pages/Authentication/SignUp";
import Auth from "./pages/Authentication/Auth";
import { jwtDecode } from "jwt-decode";
import ForgotPassword from "./pages/Authentication/ForgotPassword";
import ResetPassword from "./pages/Authentication/ResetPassword";
import VerifyCode from "./pages/Authentication/VerifyCode";
// Add these imports at the top
import MemberLayout from "./pages/member/MemberLayout";
import EntrepriseLayout from "./pages/entreprise/EnterpriseLayout";
import MemberProfile from "./pages/member/MemberProfile";
import EntrepriseProfile from "./pages/entreprise/EntrepriseProfile";
import MemberJobSearch from "./pages/member/MemberJobSearch";
import MemberChatbot from "./pages/member/MemberChatbot";
import MemberMessages from "./pages/member/MemberMessages";
import MemberEditProfile from "./pages/member/MemberEditProfile";
import EntrepriseEditProfile from "./pages/entreprise/EntrepriseEditProfile";
import MemberJobDetails from "./pages/member/MemberJobDetails";
import EntreprisePostJobOffer from "./pages/entreprise/EntreprisePostJobOffer";
import EntrepriseJobOffers from "./pages/entreprise/EntrepriseJobOffers";
import EntrepriseJobOfferDetail from "./pages/entreprise/EntrepriseJobOfferDetail.jsx";
import EnterpriseChatbot from "./pages/entreprise/EnterpriseChatbot.jsx";
import MemberJobApplication from "./pages/member/MemberJobApplication.jsx";
import MemberJobApplicationSubmit from "./pages/member/MemberJobApplicationSubmit.jsx";
import EntrepriseCandidateDetail from "./pages/entreprise/EntrepriseCandidateDetail.jsx";
import EntrepriseJobApplications from "./pages/entreprise/EntrepriseJobApplications.jsx";
import MemberRoadmapGenerater from "./pages/member/MemberRoadmapGenerater.jsx";
import MemberCVTester from "./pages/member/MemberCvTester.jsx";
import MemberJobDetailsAfterSubmit from "./pages/member/MemberJobDetailsAfterSubmit.jsx";
import EnterpriseMessages from "./pages/entreprise/EnterpriseMessages.jsx";
import EnterpriseCVTester from "./pages/entreprise/EnterpriseCVTester.jsx";
import AITools from "./pages/member/AITools.jsx";
import MemberInterviewAI from "./pages/member/MemberInterviewAI.jsx";
import MemberResumeAtsTester from "./pages/member/MemberResumeAtsTester.jsx";

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userType, setUserType] = useState(null);
  const [authChecked, setAuthChecked] = useState(false); // Add loading state

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      try {
        const decoded = jwtDecode(token);
        if (decoded && decoded.exp * 1000 > Date.now()) {
          setIsAuthenticated(true);
          setUserType(decoded.userType);
          localStorage.setItem("userType", decoded.userType);
        } else {
          localStorage.removeItem("token");
          localStorage.removeItem("userType");
        }
      } catch (error) {
        console.error("Token decoding failed:", error);
        localStorage.removeItem("token");
        localStorage.removeItem("userType");
      }
    }
    setAuthChecked(true); // Mark auth check as complete
  }, []);

  const handleLogin = (token, userType) => {
    localStorage.setItem("token", token);
    localStorage.setItem("userType", userType);
    setIsAuthenticated(true);
    setUserType(userType);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("userType");
    setIsAuthenticated(false);
    setUserType(null);
  };

  // Show loading state while checking auth
  if (!authChecked) {
    return (
      <div className="flex justify-center items-center h-screen">
        Loading...
      </div>
    );
  }

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <BrowserRouter>
        <Routes>
          {/* Start page with all sections - unchanged */}
          <Route
            path="/"
            element={
              <>
                <Navbar />
                <Home />
                <About />
                <Services />
                <FAQ />
              </>
            }
          />

          {/* Authentication pages - separate from start page */}
          <Route
            path="/login"
            element={
              !isAuthenticated ? (
                <Login onLogin={handleLogin} />
              ) : (
                <Navigate to="/auth" replace />
              )
            }
          />

          <Route path="/signup" element={<Signup />} />

          {/* New auth route that checks for existing session */}
          <Route
            path="/auth"
            element={
              <Auth
                onLogin={handleLogin}
                onLogout={handleLogout}
                isAuthenticated={isAuthenticated}
              />
            }
          />

          {/* Protected dashboard - completely separate from start page */}
          <Route
            path="/member"
            element={
              isAuthenticated && userType === "membre" ? (
                <MemberLayout onLogout={handleLogout} />
              ) : (
                <Navigate to="/auth" replace />
              )
            }
          >
            <Route path="profile" element={<MemberProfile />} />
            {/* Add other member routes here */}
            <Route index element={<Navigate to="chatbot" replace />} />
            <Route
              path="roadmapgenerater"
              element={<MemberRoadmapGenerater />}
            />
            <Route path="jobsearch" element={<MemberJobSearch />} />
            <Route path="cvtester" element={<MemberCVTester />} />
            <Route path="atstester" element={<MemberResumeAtsTester />} />
            <Route path="interview-ai" element={<MemberInterviewAI />} />
            <Route path="ai-tools" element={<AITools />} />
            <Route path="job-offers/:id" element={<MemberJobDetails />} />
            <Route path="chatbot" element={<MemberChatbot />} />
            <Route path="messages" element={<MemberMessages />} />
            <Route
              path="applications"
              element={<MemberJobApplicationSubmit />}
            />
            <Route path="profile/edit" element={<MemberEditProfile />} />
            <Route
              path="job-application/:id"
              element={<MemberJobApplication />}
            />
            <Route path="job-details/:id" element={<MemberJobDetails />} />
            <Route
              path="job-details-after-submit/:id"
              element={<MemberJobDetailsAfterSubmit />}
            />
          </Route>

          <Route
            path="/entreprise"
            element={
              isAuthenticated && userType === "entreprise" ? (
                <EntrepriseLayout onLogout={handleLogout} />
              ) : (
                <Navigate to="/auth" replace />
              )
            }
          >
            <Route path="chatbot" element={<EnterpriseChatbot />} />
            {/* Add other entreprise routes here */}
            <Route index element={<Navigate to="chatbot" replace />} />
            <Route path="profile" element={<EntrepriseProfile />} />
            <Route path="chatbot" element={<EnterpriseChatbot />} />
            <Route path="profile/edit" element={<EntrepriseEditProfile />} />
            <Route path="messages" element={<EnterpriseMessages />} />
            <Route path="cv-tester" element={<EnterpriseCVTester />} />
            <Route path="post-job" element={<EntreprisePostJobOffer />} />
            <Route path="job-offers" element={<EntrepriseJobOffers />} />
            <Route
              path="applications"
              element={<EntrepriseJobApplications />}
            />
            <Route
              path="candidate/:candidateId"
              element={<EntrepriseCandidateDetail />}
            />
            <Route
              path="joboffers/:id"
              element={<EntrepriseJobOfferDetail />}
            />
          </Route>
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/verify-code" element={<VerifyCode />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* Redirect any unknown paths to home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </LocalizationProvider>
  );
}

export default App;
