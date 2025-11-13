import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [step, setStep] = useState(1);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const API = "http://localhost:5000/api/admin";

  const sendOtp = async () => {
    if (!email) return setMessage("Enter email");
    setLoading(true);
    try {
      const res = await axios.post(`${API}/forgot`, { email });
      setMessage(res.data.message);
      if (res.data.success) setStep(2);
    } catch {
      setMessage("Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async () => {
    if (!otp || !newPassword) return setMessage("Fill all fields");
    setLoading(true);
    try {
      const res = await axios.post(`${API}/reset`, { email, otp, newPassword });
      setMessage(res.data.message);
      if (res.data.success) setTimeout(() => navigate("/admin-login"), 2000);
    } catch (err) {
      setMessage(err.response?.data?.message || "Invalid OTP");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex justify-center items-center h-screen bg-gray-100">
      <div className="bg-white p-8 rounded-lg shadow-lg w-96">
        <h2 className="text-2xl font-bold text-center mb-6">
          {step === 1 ? "Reset Password" : "Enter OTP"}
        </h2>

        {step === 1 ? (
          <>
            <input
              className="border p-3 w-full mb-4 rounded"
              placeholder="Your Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button
              onClick={sendOtp}
              disabled={loading}
              className="bg-indigo-600 text-white w-full py-3 rounded"
            >
              {loading ? "Sending..." : "Send OTP"}
            </button>
          </>
        ) : (
          <>
            <p className="text-sm text-gray-600 mb-3">Check your email for 6-digit OTP</p>
            <input
              className="border p-3 w-full mb-3 rounded text-center text-xl tracking-widest"
              placeholder="000000"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              maxLength={6}
            />
            <input
              type="password"
              className="border p-3 w-full mb-3 rounded"
              placeholder="New Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <button
              onClick={resetPassword}
              disabled={loading}
              className="bg-green-600 text-white w-full py-3 rounded"
            >
              {loading ? "Resetting..." : "Reset Password"}
            </button>
          </>
        )}

        {message && (
          <p className={`mt-4 text-center text-sm ${message.includes("success") ? "text-green-600" : "text-red-600"}`}>
            {message}
          </p>
        )}

        <button
          onClick={() => navigate("/admin-login")}
          className="mt-4 text-sm text-blue-600 underline w-full text-center"
        >
          Back to Login
        </button>
      </div>
    </div>
  );
}