import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

const TOPIC_ACCENTS = {
    "Arrays + Hashing": "accent-teal",
    "Two Pointers": "accent-cyan",
    "Sliding Window": "accent-lime",
    "Prefix Sum": "accent-amber",
    "Binary Search": "accent-sky",
    Stack: "accent-indigo",
    Heap: "accent-orange",
    Intervals: "accent-rose",
    Trees: "accent-emerald",
    Recursion: "accent-violet",
    "Linked List": "accent-pink",
};

export default function Home() {
    const [topics, setTopics] = useState([]);
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([
            api.get("/problems"),
            api.get("/interview-prep").catch(() => null),
        ])
            .then(([problemsRes, prepRes]) => {
                const counts = problemsRes.data.reduce((acc, problem) => {
                    acc[problem.topic] = (acc[problem.topic] || 0) + 1;
                    return acc;
                }, {});

                const topicCards = Object.entries(counts)
                    .sort((a, b) => a[0].localeCompare(b[0]))
                    .map(([name, count]) => ({
                        name,
                        count,
                        accent: TOPIC_ACCENTS[name] || "accent-slate",
                    }));

                setTopics(topicCards);
                if (prepRes?.data?.summary) setSummary(prepRes.data.summary);
            })
            .finally(() => setLoading(false));
    }, []);

    return (
        <div className="home-page">
            <section className="home-hero">
                <div className="home-hero-inner">
                    <p className="brand-mark">Code Arena</p>
                    <h1>Train like the interview is tomorrow.</h1>
                    <p className="lede">
                        Pattern-first DSA from the Backend Engineer Interview Roadmap — proper problem names,
                        runnable Java judge, and an 8-week prep path.
                    </p>
                    <div className="hero-actions">
                        <Link to="/interview-prep" className="btn-primary">Open Interview Prep</Link>
                        <Link to="/problems" className="btn-ghost">Browse problems</Link>
                    </div>
                    {summary && (
                        <div className="hero-metrics">
                            <span>{summary.arenaAvailable} arena problems</span>
                            <span>{summary.top50Available} of Top 50 ready</span>
                            <span>{topics.length} patterns</span>
                        </div>
                    )}
                </div>
            </section>

            <section className="page-shell home-topics">
                <div className="section-head">
                    <div>
                        <h2>Practice by pattern</h2>
                        <p className="muted">Roadmap-aligned topics with canonical interview names.</p>
                    </div>
                    <Link to="/interview-prep" className="text-link">Full roadmap →</Link>
                </div>

                {loading ? (
                    <p className="muted">Loading topics…</p>
                ) : (
                    <div className="topic-grid">
                        {topics.map((topic) => (
                            <Link
                                key={topic.name}
                                to={`/problems?topic=${encodeURIComponent(topic.name)}`}
                                className={`topic-card ${topic.accent}`}
                            >
                                <h3>{topic.name}</h3>
                                <p>{topic.count} problems</p>
                                <span>View set →</span>
                            </Link>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}
