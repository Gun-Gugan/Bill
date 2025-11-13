import { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { loginSuccess } from "../store/authSlice";

export default function AdminLogin() {
  const [step, setStep] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector((state) => state.auth);

  useEffect(() => {
    if (isAuthenticated) {
      navigate("/bills", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) return setMessage("Please fill all fields");

    setLoading(true);
    setMessage("");

    try {
      const res = await axios.post("/api/admin/login", { email, password });

      if (res.data.success) {
        dispatch(
          loginSuccess({
            token: res.data.token,
            admin: res.data.admin,
          })
        );

        setMessage("Login successful! Welcome back");
        
        setTimeout(() => {
          navigate("/bills", { replace: true });
        }, 1000);
      } else {
        setMessage(res.data.message || "Invalid credentials");
      }
    } catch (err) {
      setMessage(err.response?.data?.message || "Server error. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const sendOtp = async (e) => {
    e.preventDefault();
    if (!email) return setMessage("Enter your email");
    setLoading(true);
    setMessage("");
    try {
      const res = await axios.post("/api/admin/forgot", { email });
      if (res.data.success) {
        setMessage("OTP sent! Check inbox & spam");
        setStep("otp");
      }
    } catch (err) {
      setMessage("Failed to send OTP. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) return setMessage("Enter 6-digit OTP");
    if (newPassword.length < 6) return setMessage("Password must be 6+ characters");
    setLoading(true);
    setMessage("");
    try {
      const res = await axios.post("/api/admin/reset", {
        email,
        otp,
        newPassword,
      });
      if (res.data.success) {
        setMessage("Password reset! Login with new password");
        setStep("login");
        setOtp("");
        setNewPassword("");
      }
    } catch (err) {
      setMessage(err.response?.data?.message || "Invalid or expired OTP");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 p-4">
      <div className="w-full max-w-md rounded-3xl bg-white/95 backdrop-blur-xl p-10 shadow-2xl border border-white/30">
        <div className="text-center mb-10">
          <h1 className="text-5xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
            Admin Portal
          </h1>
          <p className="text-gray-600 mt-3 text-lg font-medium">
            {step === "login" && "Secure Access Control"}
            {step === "forgot" && "Recover Your Account"}
            {step === "otp" && "Enter OTP to Continue"}
          </p>
        </div>

        {/* LOGIN FORM */}
        {step === "login" && (
          <form onSubmit={handleLogin} className="space-y-6">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              required
              className="w-full px-6 py-4 rounded-2xl border border-gray-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 text-lg transition-all duration-200"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full px-6 py-4 rounded-2xl border border-gray-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 text-lg transition-all duration-200"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full py-5 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold text-xl hover:shadow-2xl transform hover:scale-105 transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? "Signing In..." : "Login Securely"}
            </button>
            <button
              type="button"
              onClick={() => setStep("forgot")}
              className="w-full text-center text-indigo-600 font-semibold hover:underline text-lg"
            >
              Forgot Password?
            </button>
          </form>
        )}

        {/* FORGOT PASSWORD */}
        {step === "forgot" && (
          <form onSubmit={sendOtp} className="space-y-6">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter registered email"
              required
              className="w-full px-6 py-4 rounded-2xl border border-gray-300 focus:border-green-500 focus:ring-4 focus:ring-green-100 text-lg"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full py-5 rounded-2xl bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold text-xl hover:shadow-2xl transform hover:scale-105 transition-all"
            >
              {loading ? "Sending..." : "Send OTP"}
            </button>
            <button
              type="button"
              onClick={() => setStep("login")}
              className="w-full text-center text-gray-600 hover:underline"
            >
              Back to Login
            </button>
          </form>
        )}

        {/* OTP + RESET */}
        {step === "otp" && (
          <form onSubmit={resetPassword} className="space-y-6">
            <input
              type="text"
              maxLength="6"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              placeholder="000000"
              className="w-full px-6 py-5 rounded-2xl border border-gray-300 text-center text-4xl font-bold tracking-widest focus:border-purple-500 focus:ring-4 focus:ring-purple-100"
              required
            />
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (6+ chars)"
              minLength="6"
              className="w-full px-6 py-4 rounded-2xl border border-gray-300 focus:border-purple-500 focus:ring-4 focus:ring-purple-100 text-lg"
              required
            />
            <button
              type="submit"
              disabled={loading || otp.length !== 6 || newPassword.length < 6}
              className="w-full py-5 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold text-xl hover:shadow-2xl transform hover:scale-105 transition-all disabled:opacity-60"
            >
              {loading ? "Resetting..." : "Reset Password"}
            </button>
            <button
              type="button"
              onClick={sendOtp}
              className="w-full text-center text-purple-600 font-medium hover:underline"
            >
              Resend OTP
            </button>
          </form>
        )}

        {/* MESSAGE */}
        {message && (
          <div
            className={`mt-8 p-5 rounded-2xl text-center font-bold text-lg border-2 transition-all ${
              message.includes("success") || message.includes("sent")
                ? "bg-green-100 text-green-800 border-green-400"
                : "bg-red-100 text-red-800 border-red-400"
            }`}
          >
            {message}
          </div>
        )}

        {/* DEFAULT CREDENTIALS */}
        <div className="mt-10 text-center text-sm text-gray-500 space-y-2">
          <p>
            Default: <code className="bg-gray-200 px-3 py-1 rounded font-mono">admin@example.com</code>
          </p>
          <p>
            Password: <code className="bg-gray-200 px-3 py-1 rounded font-mono">admin123</code>
          </p>
          <p className="text-xs mt-4">Check spam if OTP not received</p>
        </div>
      </div>
    </div>
  );
}