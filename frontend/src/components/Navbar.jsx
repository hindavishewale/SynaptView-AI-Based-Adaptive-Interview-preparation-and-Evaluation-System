import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import logo from "../logo.jpeg";

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const token = localStorage.getItem("cognix_token");
  const user = JSON.parse(localStorage.getItem("cognix_user") || "{}");
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("cognix_token");
    localStorage.removeItem("cognix_user");
    navigate("/");
  };

  const isActive = (path) => location.pathname === path;

  const NavLink = ({ to, children }) => (
    <Link
      to={to}
      className="relative text-sm font-medium transition-all duration-200 group"
      style={{ color: isActive(to) ? "#6366f1" : "#475569" }}
    >
      {children}
      <span
        className="absolute -bottom-1 left-0 h-0.5 rounded-full transition-all duration-300"
        style={{
          width: isActive(to) ? "100%" : "0%",
          background: "linear-gradient(90deg, #6366f1, #8b5cf6)",
        }}
      />
      <span className="absolute -bottom-1 left-0 h-0.5 rounded-full w-0 group-hover:w-full transition-all duration-300 opacity-40"
        style={{ background: "linear-gradient(90deg, #6366f1, #8b5cf6)" }} />
    </Link>
  );

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      style={{
        background: scrolled ? "rgba(255,255,255,0.97)" : "rgba(255,255,255,0.92)",
        backdropFilter: "blur(24px) saturate(180%)",
        WebkitBackdropFilter: "blur(24px) saturate(180%)",
        borderBottom: "1px solid rgba(99,102,241,0.12)",
        boxShadow: scrolled ? "0 4px 24px rgba(99,102,241,0.1)" : "0 2px 12px rgba(0,0,0,0.05)",
      }}
    >
      <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <img src={logo} alt="SynaptView Logo" className="w-9 h-9 rounded-xl object-contain"
            style={{ boxShadow: "0 2px 12px rgba(99,102,241,0.25)" }} />
          <span className="text-xl font-black gradient-text tracking-tight">SynaptView</span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-8">
          {token ? (
            <>
              <NavLink to="/dashboard">Dashboard</NavLink>
              <NavLink to="/interview">Live Interview</NavLink>
              <NavLink to="/tech">About</NavLink>
              <NavLink to="/profile">Profile</NavLink>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl"
                  style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.2)" }}>
                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white"
                    style={{ background: "linear-gradient(135deg, #6366f1, #8b5cf6)" }}>
                    {(user.name || "U")[0].toUpperCase()}
                  </div>
                  <span className="text-sm font-semibold text-slate-700">{user.name?.split(" ")[0] || "User"}</span>
                </div>
                <button onClick={handleLogout} className="btn-danger text-xs px-3 py-1.5">Logout</button>
              </div>
            </>
          ) : (
            <>
              <NavLink to="/">Home</NavLink>
              <NavLink to="/tech">About</NavLink>
              <Link to="/login" className="btn-secondary text-sm px-4 py-2">Sign In</Link>
              <Link to="/register" className="btn-primary text-sm px-4 py-2">Get Started</Link>
            </>
          )}
        </div>

        {/* Mobile toggle */}
        <button
          className="md:hidden w-9 h-9 rounded-lg flex items-center justify-center text-slate-500"
          style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.15)" }}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d={menuOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
          </svg>
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden border-t px-6 py-5 flex flex-col gap-4 animate-slide-up"
          style={{ background: "rgba(255,255,255,0.97)", borderColor: "rgba(99,102,241,0.1)" }}>
          {token ? (
            <>
              <Link to="/dashboard" className="text-sm font-medium text-slate-700">Dashboard</Link>
              <Link to="/interview" className="text-sm font-medium text-slate-700">Live Interview</Link>
              <Link to="/tech" className="text-sm font-medium text-slate-700">About</Link>
              <Link to="/profile" className="text-sm font-medium text-slate-700">Profile</Link>
              <button onClick={handleLogout} className="text-left text-red-500 text-sm font-medium">Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm font-medium text-slate-700">Sign In</Link>
              <Link to="/tech" className="text-sm font-medium text-slate-700">About</Link>
              <Link to="/register" className="btn-primary text-sm text-center">Get Started</Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
