import { Link, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { logout } from "../store/authSlice";

export default function Navbar() {
  const { isAuthenticated } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = () => {
    dispatch(logout());
    navigate("/login");
  };

  return (
    <nav className="bg-blue-700 text-white p-4 shadow-lg">
      <div className="max-w-6xl mx-auto flex justify-between items-center">
        <Link to="/" className="text-xl font-bold">
          Shop Billing
        </Link>

        <div className="flex gap-4 items-center">
          <Link to="/" className="hover:underline">
            Billing
          </Link>

          {isAuthenticated && (
            <>
              <Link to="/admin" className="hover:underline">
                Admin
              </Link>
              <Link to="/stock" className="hover:underline">
                Stock
              </Link>
              <Link to="/admin-bills" className="hover:underline">
                View Bills
              </Link>
              <button
                onClick={handleLogout}
                className="bg-red-600 px-3 py-1 rounded text-sm hover:bg-red-700"
              >
                Logout
              </button>
            </>
          )}

          {!isAuthenticated && (
            <Link to="/login" className="hover:underline">
              AdminLogin
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}