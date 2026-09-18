import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authAPI } from "../api/client";
import Navbar from "../components/Navbar";

const steps = ["Account", "Profile"];

export default function Register() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "", email: "", password: "", confirmPassword: "",
    education: "", skills: "", experience: "", resume: null,
  });

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (step === 0) {
      if (form.password.length < 8) { setError("Password must be at least 8 characters."); return; }
      if (form.password !== form.confirmPassword) { setError("Passwords do not match."); return; }
      setError("");
      setStep(1);
      return;
    }
    setError("");
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => { if (v) fd.append(k, v); });
      const res = await authAPI.register(fd);
      localStorage.setItem("cognix_token", res.data.access);
      localStorage.setItem("cognix_user", JSON.stringify(res.data.user));
      localStorage.setItem("cognix_profile", JSON.stringify({
        name: res.data.user?.name || form.name,
        email: res.data.user?.email || form.email,
        education: res.data.profile?.education || form.education,
        skills: res.data.profile?.skills || form.skills,
        experience: res.data.profile?.experience || form.experience,
        resume_text: res.data.profile?.resume_text || "",
        joined: new Date().toLocaleString("default", { month: "long", year: "numeric" }),
        sessions_count: 0, avg_score: null, avg_comm: null, avg_conf: null,
      }));
      navigate("/dashboard");
    } catch (err) {
      const data = err.response?.data;
      const msg = data?.detail
        || (data && typeof data === 'object'
            ? Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v[0] : v}`).join(' | ')
            : null)
        || "Registration failed. Please try again.";
      setError(msg);
      setStep(0);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      <Navbar />
      <div className="orb orb-pink w-[350px] h-[350px] -top-20 -left-20 opacity-30" />
      <div className="orb orb-purple w-[300px] h-[300px] bottom-0 right-0 opacity-25" style={{ animationDelay: "2s" }} />

      <div className="flex items-center justify-center min-h-screen px-6 pt-20 py-12">
        <div className="w-full max-w-lg animate-slide-up">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-slate-800 mb-2">Create Account</h1>
            <p className="text-slate-500">Join SynaptView and master your interviews</p>
          </div>

          {/* Step indicator */}
          <div className="flex items-center gap-3 mb-8">
            {steps.map((s, i) => (
              <React.Fragment key={s}>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300"
                    style={{
                      background: i <= step ? "linear-gradient(135deg, #6366f1, #8b5cf6)" : "rgba(99,102,241,0.08)",
                      border: i <= step ? "none" : "1px solid rgba(99,102,241,0.2)",
                      color: i <= step ? "white" : "#94a3b8",
                      boxShadow: i <= step ? "0 4px 12px rgba(99,102,241,0.3)" : "none",
                    }}>
                    {i < step ? "✓" : i + 1}
                  </div>
                  <span className="text-sm font-medium" style={{ color: i <= step ? "#6366f1" : "#94a3b8" }}>{s}</span>
                </div>
                {i < steps.length - 1 && (
                  <div className="flex-1 h-px transition-all duration-500"
                    style={{ background: i < step ? "linear-gradient(90deg, #6366f1, #8b5cf6)" : "rgba(99,102,241,0.12)" }} />
                )}
              </React.Fragment>
            ))}
          </div>

          <div className="card-neon p-8">
            {error && (
              <div className="mb-6 px-4 py-3 rounded-xl text-sm text-red-600 flex items-center gap-2"
                style={{ background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.2)" }}>
                <span>⚠</span> {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              {step === 0 && (
                <div className="flex flex-col gap-5 animate-fade-in">
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-2">Full Name</label>
                    <input className="input-field" placeholder="John Doe" value={form.name}
                      onChange={(e) => set("name", e.target.value)} required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-2">Email</label>
                    <input type="email" className="input-field" placeholder="you@example.com" value={form.email}
                      onChange={(e) => set("email", e.target.value)} required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-2">Password</label>
                    <input type="password" className="input-field" placeholder="Min 8 characters" value={form.password}
                      onChange={(e) => set("password", e.target.value)} required minLength={8} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-2">Confirm Password</label>
                    <input type="password" className="input-field" placeholder="Repeat password" value={form.confirmPassword}
                      onChange={(e) => set("confirmPassword", e.target.value)} required />
                  </div>
                  <button type="submit" className="btn-primary w-full py-4 mt-2">Continue →</button>
                </div>
              )}

              {step === 1 && (
                <div className="flex flex-col gap-5 animate-fade-in">
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-2">Education</label>
                    <input className="input-field" placeholder="e.g. B.Sc Computer Science" value={form.education}
                      onChange={(e) => set("education", e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-2">Skills</label>
                    <input className="input-field" placeholder="e.g. Python, React, Machine Learning" value={form.skills}
                      onChange={(e) => set("skills", e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-2">Experience</label>
                    <textarea className="input-field resize-none" rows={3}
                      placeholder="Brief work experience summary..." value={form.experience || ""}
                      onChange={(e) => set("experience", e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-2">Resume (PDF)</label>
                    <input type="file" accept=".pdf" id="resume-upload" className="hidden"
                      onChange={(e) => set("resume", e.target.files[0])} />
                    <label htmlFor="resume-upload"
                      className="flex flex-col items-center gap-3 p-6 rounded-xl cursor-pointer transition-all duration-200"
                      style={{
                        background: form.resume ? "rgba(99,102,241,0.06)" : "rgba(99,102,241,0.03)",
                        border: `2px dashed ${form.resume ? "rgba(99,102,241,0.4)" : "rgba(99,102,241,0.15)"}`,
                      }}>
                      <span className="text-3xl">{form.resume ? "✅" : "📄"}</span>
                      <span className="text-sm text-slate-500">
                        {form.resume ? form.resume.name : "Click to upload PDF resume"}
                      </span>
                    </label>
                  </div>
                  <div className="flex gap-3 mt-2">
                    <button type="button" className="btn-secondary flex-1 py-4" onClick={() => setStep(0)}>← Back</button>
                    <button type="submit" className="btn-primary flex-1 py-4" disabled={loading}>
                      {loading ? (
                        <span className="flex items-center justify-center gap-2">
                          <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                          Creating...
                        </span>
                      ) : "Create Account"}
                    </button>
                  </div>
                </div>
              )}
            </form>

            <div className="mt-6 pt-6 border-t text-center" style={{ borderColor: "rgba(99,102,241,0.1)" }}>
              <p className="text-slate-500 text-sm">
                Already have an account?{" "}
                <Link to="/login" className="text-indigo-600 hover:text-indigo-500 font-medium transition-colors">Sign in</Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
