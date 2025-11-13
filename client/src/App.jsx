import { BrowserRouter, Routes, Route, useNavigate, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { loadFromStorage } from "./store/authSlice";

import AdminLogin from "./pages/AdminLogin.jsx";
import AdminStock from "./components/AdminStock.jsx";
import Billing from "./components/Billing.jsx";
import Navbar from "./components/Navbar.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import BillsList from "./components/BillsLIst.jsx"; 
import AdminPage from "./pages/AdminPage.jsx";
import NotFound from "./pages/NotFound";

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login", { 
        replace: true, 
        state: { from: location.pathname } 
      });
    }
  }, [isAuthenticated, navigate, location]);

  return isAuthenticated ? children : null;
}

function AppContent() {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(loadFromStorage());
  }, [dispatch]);

  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Billing />} />
        <Route path="/login" element={<AdminLogin />} />
        <Route path="/forgot" element={<ForgotPassword />} />
        
        <Route
          path="/bills"
          element={
            <ProtectedRoute>
              <BillsList />
            </ProtectedRoute>
          }
        />
        <Route path="/stock" element={<ProtectedRoute><AdminStock /></ProtectedRoute>} />
        <Route path="/admin-bills" element={<ProtectedRoute><BillsList /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute><AdminPage/></ProtectedRoute>} />
                <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter basename="/ShopBilling">
      <AppContent />
    </BrowserRouter>
  );
}