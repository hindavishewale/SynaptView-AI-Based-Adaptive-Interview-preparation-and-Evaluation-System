import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import LiveInterview from "./pages/LiveInterview";
import Results from "./pages/Results";
import FinalReport from "./pages/FinalReport";
import TechStack from "./pages/TechStack";
import Profile from "./pages/Profile";
import MyProgress from "./pages/MyProgress";
import LipSyncAvatar from "./components/LipSyncAvatar";

const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem("cognix_token");
  return token ? children : <Navigate to="/login" replace />;
};

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
        <Route path="/interview" element={<PrivateRoute><LiveInterview /></PrivateRoute>} />
        <Route path="/results/:sessionId" element={<PrivateRoute><Results /></PrivateRoute>} />
        <Route path="/report/:sessionId" element={<PrivateRoute><FinalReport /></PrivateRoute>} />
        <Route path="/tech" element={<TechStack />} />
        <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
        <Route path="/progress" element={<PrivateRoute><MyProgress /></PrivateRoute>} />
        <Route path="/lip-sync-demo" element={<LipSyncAvatar />} />
      </Routes>
    </BrowserRouter>
  );
}
