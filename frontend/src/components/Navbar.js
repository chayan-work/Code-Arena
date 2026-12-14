import React from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    return (
        <nav className="site-nav">
            <Link to="/" className="nav-brand">
                Code Arena
            </Link>
            <div className="nav-links">
                <NavLink to="/interview-prep" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
                    Interview Prep
                </NavLink>
                <NavLink to="/cheat-sheets" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
                    Cheat Sheets
                </NavLink>
                <NavLink to="/system-design" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
                    System Design
                </NavLink>
                <NavLink to="/algorithms" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
                    Algorithms
                </NavLink>
                <NavLink to="/problems" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
                    Problems
                </NavLink>
                {user && (
                    <NavLink to="/problems/new" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
                        Submit
                    </NavLink>
                )}
                {user?.role === "ADMIN" && (
                    <NavLink to="/admin/problems" className={({ isActive }) => isActive ? "nav-link active nav-admin" : "nav-link nav-admin"}>
                        Moderation
                    </NavLink>
                )}
                {user && (
                    <NavLink to="/submissions" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
                        Submissions
                    </NavLink>
                )}
                {user && (
                    <NavLink to="/dashboard" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
                        Dashboard
                    </NavLink>
                )}
                {user ? (
                    <>
                        <span className="nav-user">@{user.username}</span>
                        <button
                            type="button"
                            onClick={() => { logout(); navigate("/"); }}
                            className="btn-logout"
                        >
                            Logout
                        </button>
                    </>
                ) : (
                    <>
                        <Link to="/login" className="nav-link">Login</Link>
                        <Link to="/signup" className="btn-primary btn-sm">Sign Up</Link>
                    </>
                )}
            </div>
        </nav>
    );
}
