import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authAPI } from "../api/client";
import Navbar from "../components/Navbar";
import logo from "../logo.jpeg";

export default function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await authAPI.login(form);
      localStorage.setItem("cognix_token", res.data.access);
      localStorage.setItem("cognix_user", JSON.stringify(res.data.user));
      if (res.data.profile) {
        const existing = JSON.parse(localStorage.getItem("cognix_profile") || "{}");
        localStorage.setItem("cognix_profile", JSON.stringify({ ...existing, ...res.data.profile, name: res.data.user.name, email: res.data.user.email }));
      }
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.detail || "Invalid credentials. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      <Navbar />
      <div className="orb orb-purple w-[400px] h-[400px] -top-20 -right-20 opacity-40" />
      <div className="orb orb-cyan w-[280px] h-[280px] bottom-0 -left-20 opacity-25" style={{ animationDelay: "3s" }} />

      <div className="flex items-center justify-center min-h-screen px-6 pt-20">
        <div className="w-full max-w-md animate-slide-up">
          <div className="text-center mb-8">
            <img src={logo} alt="SynaptView" className="w-16 h-16 rounded-2xl object-contain mx-auto mb-4"
              style={{ boxShadow: "0 4px 20px rgba(99,102,241,0.25)" }} />
            <h1 className="text-3xl font-bold text-slate-800 mb-2">Welcome back</h1>
            <p className="text-slate-500">Sign in to your SynaptView account</p>
          </div>

          <div className="card-neon p-8">
            {error && (
              <div className="mb-6 px-4 py-3 rounded-xl text-sm text-red-600 flex items-center gap-2"
                style={{ background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.2)" }}>
                <span>⚠</span> {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-2">Email address</label>
                <input type="email" className="input-field" placeholder="you@example.com"
                  value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-2">Password</label>
                <input type="password" className="input-field" placeholder="••••••••"
                  value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
              </div>
              <button type="submit" className="btn-primary w-full mt-2 py-4" disabled={loading}>
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    Signing in...
                  </span>
                ) : "Sign In →"}
              </button>
            </form>

            <div className="mt-6 pt-6 border-t text-center" style={{ borderColor: "rgba(99,102,241,0.1)" }}>
              <p className="text-slate-500 text-sm">
                Don't have an account?{" "}
                <Link to="/register" className="text-indigo-600 hover:text-indigo-500 font-medium transition-colors">
                  Create one free
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
