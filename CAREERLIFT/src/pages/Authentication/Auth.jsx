import React, { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";

function Auth({ onLogin, onLogout, isAuthenticated }) {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const [userData, setUserData] = React.useState(null);
  const [tokenExpired, setTokenExpired] = React.useState(false);

  // Check token when component mounts
  useEffect(() => {
    if (token) {
      try {
        const decoded = jwtDecode(token);

        // Check if token is expired
        if (decoded.exp * 1000 < Date.now()) {
          setTokenExpired(true);
          onLogout();
          return;
        }

        setUserData({
          email: decoded.email,
          userType: decoded.userType,
          fullname: decoded.fullname,
          expiresAt: new Date(decoded.exp * 1000).toLocaleString(),
        });
      } catch (error) {
        console.error("Invalid token", error);
        onLogout();
      }
    }
  }, [token, onLogout]);

  const handleContinue = () => {
    if (!userData) return;

    switch (userData.userType) {
      case "membre":
        navigate("/member");
        break;
      case "entreprise":
        navigate("/entreprise");
        break;
      case "admin":
        navigate("/admin");
        break;
      default:
        navigate("/auth");
    }
  };

  const handleLoginAsDifferentUser = () => {
    onLogout();
    navigate("/login");
  };

  if (tokenExpired) {
    return (
      <div className="max-w-md mx-auto bg-white p-8 rounded-lg shadow-md mt-10">
        <h2 className="text-2xl font-bold text-center mb-6">Session Expired</h2>
        <p className="mb-6 text-center">
          Your session has expired. Please log in again.
        </p>
        <button
          onClick={() => navigate("/login")}
          className="w-full py-2 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          Go to Login Page
        </button>
        <div className="mt-4 text-center">
          <Link
            to="/"
            className="text-blue-600 hover:text-blue-800 font-medium"
          >
            ← Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto bg-white p-8 rounded-lg shadow-md mt-10">
      <h2 className="text-2xl font-bold text-center mb-6">Welcome Back</h2>

      {userData ? (
        <>
          <div className="mb-6 p-4 bg-gray-50 rounded-lg">
            <p className="text-lg mb-2">You have an active session:</p>
            {userData.fullname && (
              <p className="font-semibold">{userData.fullname}</p>
            )}
            <p className="font-semibold">{userData.email}</p>
            <p className="text-sm text-gray-600 capitalize">
              Account type: {userData.userType}
            </p>
            <p className="text-sm text-gray-600">
              Session expires: {userData.expiresAt}
            </p>
          </div>

          <div className="space-y-4">
            <button
              onClick={handleContinue}
              className="w-full py-2 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              Continue with this account
            </button>

            <button
              onClick={handleLoginAsDifferentUser}
              className="w-full py-2 px-4 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500"
            >
              Login as different user
            </button>
          </div>
        </>
      ) : (
        <div className="text-center">
          <p className="mb-6">No active session found.</p>
          <button
            onClick={() => navigate("/login")}
            className="w-full py-2 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Go to Login Page
          </button>
        </div>
      )}

      <div className="mt-4 text-center">
        <Link to="/" className="text-blue-600 hover:text-blue-800 font-medium">
          ← Back to Home
        </Link>
      </div>
    </div>
  );
}

export default Auth;
