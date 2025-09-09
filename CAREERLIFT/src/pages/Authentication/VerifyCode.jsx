import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

function VerifyCode() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { state } = useLocation();
  const email = state?.email;
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        "http://localhost:5000/api/verify-reset-code",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email, code }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Invalid or expired code");
      }

      const { token } = await response.json();
      navigate("/reset-password", { state: { token } });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#f9f9f9] px-4">
      {/* Logo */}
      <img
        src="/src/assets/images/CLLOGOwithoutslog.png"
        alt="CareerLift AI Logo"
        className="w-32 h-auto mb-8"
      />

      {/* Card */}
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
        <h2 className="text-3xl font-bold text-center text-[#004080] mb-4">
          Verify Reset Code
        </h2>
        <p className="text-sm text-gray-600 text-center mb-6">
          We sent a 6-digit verification code to{" "}
          <span className="font-medium">{email}</span>.
        </p>

        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-md text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#004080] mb-1">
              6-Digit Code
            </label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength="6"
              value={code}
              onChange={(e) =>
                setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-[#004080] focus:border-[#004080] text-center text-lg tracking-widest"
              placeholder="123456"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-2 px-4 rounded-lg text-white text-sm font-semibold bg-[#004080] hover:bg-blue-900 transition duration-150 ease-in-out ${
              loading ? "opacity-50 cursor-not-allowed" : ""
            }`}
          >
            {loading ? "Verifying..." : "Verify Code"}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-gray-600">
          Didn't receive a code?{" "}
          <button
            onClick={() => navigate("/forgot-password")}
            className="text-[#004080] font-medium hover:underline"
          >
            Resend code
          </button>
        </div>
      </div>
    </div>
  );
}

export default VerifyCode;
