import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function Login({ onLogin }) {
  const [formData, setFormData] = useState({
    email: "",
    motdepass: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("http://localhost:5000/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Login failed");
      }

      const { token, userType } = await response.json();
      onLogin(token, userType);

      // Redirect based on user type
      if (userType === "membre") {
        navigate("/member");
      } else if (userType === "entreprise") {
        navigate("/entreprise");
      } else if (userType === "admin") {
        navigate("/admin"); // If you have an admin route
      } else {
        navigate("/auth");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f9f9f9] not-odd:px-4 py-12">
      <div className="max-w-md w-full space-y-8">
        <div className="flex flex-col items-center">
          <img
            className="h-16 w-auto mb-4"
            src="/src/assets/images/CLLOGOwithoutslog.png"
            alt="CareerLift.AI"
          />
          <h2 className="mt-2 text-center text-3xl font-extrabold text-[#004080]">
            Sign in to your account
          </h2>
          <p className="mt-2 text-center text-sm text-gray-500">
            Empowering your career with AI.
          </p>
        </div>

        {error && (
          <div className="p-3 bg-red-100 border border-red-400 text-red-700 rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          <div className="rounded-md shadow-sm -space-y-px">
            <div className="mb-4">
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={formData.email}
                onChange={handleChange}
                className="appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-400 focus:outline-none focus:ring-[#004080] focus:border-[#004080] sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="motdepass"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Password
              </label>
              <input
                id="motdepass"
                name="motdepass"
                type="password"
                autoComplete="current-password"
                required
                value={formData.motdepass}
                onChange={handleChange}
                className="appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-400 focus:outline-none focus:ring-[#004080] focus:border-[#004080] sm:text-sm"
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className={`group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-[#004080] hover:bg-[#003366] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#004080] ${
                loading ? "opacity-50 cursor-not-allowed" : ""
              }`}
            >
              {loading ? "Logging in..." : "Sign in"}
            </button>
          </div>
        </form>

        <div className="flex justify-between text-sm">
          <Link
            to="/forgot-password"
            className="font-medium text-[#004080] hover:text-[#003366]"
          >
            Forgot password?
          </Link>
          <Link
            to="/signup"
            className="font-medium text-[#004080] hover:text-[#003366]"
          >
            Don't have an account?
          </Link>
        </div>

        <div className="mt-6 text-center">
          <Link
            to="/"
            className="text-[#004080] hover:text-[#003366] font-medium"
          >
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Login;
