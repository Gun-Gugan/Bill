import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { logout, loadFromStorage } from "../store/authSlice";
import api from "../api";

export default function AdminPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isAuthenticated, admin } = useSelector((state) => state.auth);

  const [newAdmin, setNewAdmin] = useState({ name: "", email: "", password: "" });
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [admins, setAdmins] = useState([]);

  useEffect(() => {
    dispatch(loadFromStorage());
  }, [dispatch]);

  useEffect(() => {
    if (!isAuthenticated) navigate("/login");
  }, [isAuthenticated, navigate]);

  const handleLogout = () => {
    dispatch(logout());
    navigate("/login");
  };

  const handleCreateAdmin = async () => {
    const { name, email, password } = newAdmin;
    if (!name || !email || !password) {
      setMessage("All fields required!");
      return;
    }

    setCreating(true);
    setMessage("");

    try {
      const res = await api.post("/admin/register", { name, email, password });

      if (res.data.success) {
        setMessage("New admin created!");
        setNewAdmin({ name: "", email: "", password: "" });
        setAdmins(prev => [...prev, res.data.admin]);
        setTimeout(() => {
          setShowForm(false);
          setMessage("");
        }, 1500);
      } else {
        setMessage("Warning: " + res.data.message);
      }
    } catch (err) {
      const msg = err.response?.data?.message || "Server error";
      setMessage("Failed: " + msg);
    } finally {
      setCreating(false);
    }
  };

  if (!isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-100">
      {/* Navbar */}
      <nav className="bg-white shadow-lg border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent cursor-pointer"
              onClick={() => navigate("/admin")}>
            Admin Dashboard
          </h1>
          <div className="flex gap-4">
            <button onClick={() => navigate("/stock")}
                    className="px-6 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-bold hover:shadow-xl transition">
              Stock
            </button>
            <button onClick={() => setShowForm(true)}
                    className="px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-bold hover:shadow-xl transition">
              + Create Admin
            </button>
            <button onClick={handleLogout}
                    className="px-6 py-3 bg-gradient-to-r from-red-500 to-rose-600 text-white rounded-xl font-bold hover:shadow-xl transition">
              Logout
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Welcome */}
        <div className="bg-white rounded-3xl shadow-2xl p-10 mb-10 border border-gray-100">
          <h2 className="text-4xl font-extrabold text-gray-800 mb-4">
            Welcome back, <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">{admin?.name}</span>!
          </h2>
          <p className="text-xl text-gray-600">Email: {admin?.email}</p>
        </div>

      </div>

      {/* Create Admin Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl p-10 w-full max-w-lg">
            <h2 className="text-3xl font-bold text-center mb-8 text-gray-800">Create New Admin</h2>

            <div className="space-y-6">
              <div>
                <label className="block text-lg font-semibold mb-2">Full Name</label>
                <input
                  type="text"
                  value={newAdmin.name}
                  onChange={(e) => setNewAdmin({ ...newAdmin, name: e.target.value })}
                  className="w-full px-5 py-4 border-2 border-gray-300 rounded-xl focus:border-purple-500 focus:ring-4 focus:ring-purple-100 transition text-lg"
                  placeholder="John Doe"
                  required
                />
              </div>

              <div>
                <label className="block text-lg font-semibold mb-2">Email</label>
                <input
                  type="email"
                  value={newAdmin.email}
                  onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
                  className="w-full px-5 py-4 border-2 border-gray-300 rounded-xl focus:border-purple-500 focus:ring-4 focus:ring-purple-100 transition text-lg"
                  placeholder="admin@shop.com"
                  required
                />
              </div>

              <div>
                <label className="block text-lg font-semibold mb-2">Password</label>
                <input
                  type="password"
                  value={newAdmin.password}
                  onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
                  className="w-full px-5 py-4 border-2 border-gray-300 rounded-xl focus:border-purple-500 focus:ring-4 focus:ring-purple-100 transition text-lg"
                  placeholder="••••••••"
                  minLength="6"
                  required
                />
              </div>
            </div>

            {message && (
              <div className={`mt-6 p-4 rounded-xl text-center font-bold text-lg ${
                message.includes("success") || message.includes("created")
                  ? "bg-green-100 text-green-800"
                  : "bg-red-100 text-red-800"
              }`}>
                {message}
              </div>
            )}

            <div className="flex justify-end gap-4 mt-8">
              <button
                onClick={() => {
                  setShowForm(false);
                  setMessage("");
                  setNewAdmin({ name: "", email: "", password: "" });
                }}
                className="px-8 py-4 border-2 border-gray-300 rounded-xl font-bold hover:bg-gray-100 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateAdmin}
                disabled={creating}
                className="px-10 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-bold hover:shadow-2xl transition disabled:opacity-60"
              >
                {creating ? "Creating..." : "Create Admin"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}