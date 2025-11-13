import { createSlice } from "@reduxjs/toolkit";

const loadAuthState = () => {
  try {
    const token = localStorage.getItem("adminToken");
    const adminData = localStorage.getItem("adminData");
    if (token && adminData) {
      return {
        isAuthenticated: true,
        token,
        admin: JSON.parse(adminData),
      };
    }
  } catch (err) {
    console.error("Failed to load auth", err);
  }
  return { isAuthenticated: false, token: null, admin: null };
};

const initialState = loadAuthState();

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    loginSuccess(state, action) {
      state.isAuthenticated = true;
      state.token = action.payload.token;
      state.admin = action.payload.admin;
      localStorage.setItem("adminToken", action.payload.token);
      localStorage.setItem("adminData", JSON.stringify(action.payload.admin));
    },
    logout(state) {
      state.isAuthenticated = false;
      state.token = null;
      state.admin = null;
      localStorage.removeItem("adminToken");
      localStorage.removeItem("adminData");
    },
    loadFromStorage: () => initialState,
  },
});

export const { loginSuccess, logout, loadFromStorage } = authSlice.actions;
export default authSlice.reducer;