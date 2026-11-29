import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const DIFF = {
    Easy: "diff-easy",
    Medium: "diff-medium",
    Hard: "diff-hard",
};

export default function Problems() {
    const { user } = useAuth();
    const [params, setParams] = useSearchParams();
    const topic = params.get("topic");
    const difficulty = params.get("difficulty");
    const q = params.get("q") || "";
    const [problems, setProblems] = useState([]);
    const [allTopics, setAllTopics] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState(q);

    useEffect(() => {
        api.get("/problems")
            .then((r) => {
                const topics = [...new Set(r.data.map((problem) => problem.topic))].sort((a, b) =>
                    a.localeCompare(b)
                );
                setAllTopics(topics);
            })
            .catch(() => { });
    }, []);

    useEffect(() => {
        setLoading(true);
        setError("");
        api
            .get("/problems", { params: topic ? { topic } : {} })
            .then((r) => setProblems(r.data))
            .catch((e) => setError(e.message))
            .finally(() => setLoading(false));
    }, [topic]);

    useEffect(() => {
        setSearch(q);
    }, [q]);

    const filtered = useMemo(() => {
        return problems.filter((p) => {
            if (difficulty && p.difficulty !== difficulty) return false;
            if (q && !p.title.toLowerCase().includes(q.toLowerCase())) return false;
            return true;
        });
    }, [problems, difficulty, q]);

    const updateParam = (key, value) => {
        const next = new URLSearchParams(params);
        if (!value) next.delete(key);
        else next.set(key, value);
        setParams(next);
    };

    return (
        <div className="page-shell">
            <div className="section-head mb-6">
                <div>
                    <h1 className="page-title">
                        Problems {topic && <span className="title-accent">/ {topic}</span>}
                    </h1>
                    <p className="muted">Canonical interview names, grouped by roadmap patterns.</p>
                </div>
                <div className="flex gap-2">
                    <Link to="/interview-prep" className="btn-ghost">Interview Prep</Link>
                    {user && (
                        <Link to="/problems/new" className="btn-primary">+ Submit a Problem</Link>
                    )}
                </div>
            </div>

            {allTopics.length > 0 && (
                <div className="chip-filters mb-5">
                    <button
                        type="button"
                        onClick={() => updateParam("topic", null)}
                        className={`filter-chip ${!topic ? "active" : ""}`}
                    >
                        All Patterns
                    </button>
                    {allTopics.map((name) => (
                        <button
                            key={name}
                            type="button"
                            onClick={() => updateParam("topic", name)}
                            className={`filter-chip ${topic === name ? "active" : ""}`}
                        >
                            {name}
                        </button>
                    ))}
                </div>
            )}

            <div className="prep-filters mb-5">
                <input
                    className="search-input"
                    placeholder="Search by name…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") updateParam("q", search.trim() || null);
                    }}
                />
                <select
                    className="filter-select"
                    value={difficulty || ""}
                    onChange={(e) => updateParam("difficulty", e.target.value || null)}
                >
                    <option value="">All difficulties</option>
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                </select>
                <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => updateParam("q", search.trim() || null)}
                >
                    Search
                </button>
            </div>

            {loading && <p className="muted">Loading…</p>}
            {error && <p className="text-rose-400">{error}</p>}

            <div className="table-wrap panel">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th className="w-14">#</th>
                            <th>Title</th>
                            <th>Pattern</th>
                            <th>Difficulty</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.map((p) => (
                            <tr key={p.id}>
                                <td className="muted">{p.id}</td>
                                <td>
                                    {p.externalOnly && p.leetcodeUrl ? (
                                        <a href={p.leetcodeUrl} target="_blank" rel="noreferrer" className="problem-title-link">
                                            {p.title} ↗
                                        </a>
                                    ) : (
                                        <Link to={`/problems/${p.id}`} className="problem-title-link">
                                            {p.title}
                                        </Link>
                                    )}
                                </td>
                                <td className="muted">{p.topic}</td>
                                <td>
                                    <span className={`diff-tag ${DIFF[p.difficulty] || ""}`}>
                                        {p.difficulty}
                                    </span>
                                </td>
                            </tr>
                        ))}
                        {!loading && filtered.length === 0 && (
                            <tr>
                                <td colSpan="4" className="empty-state">No problems found.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
