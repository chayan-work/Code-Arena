import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const DIFF = {
    Easy: "diff-easy",
    Medium: "diff-medium",
    Hard: "diff-hard",
};

const TABS = [
    { id: "plan90", label: "90-Day Plan" },
    { id: "patterns", label: "DSA Patterns" },
    { id: "top50", label: "Top 50" },
    { id: "weeks", label: "8-Week Plan" },
];

export default function InterviewPrep() {
    const { user } = useAuth();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [tab, setTab] = useState("plan90");
    const [activePattern, setActivePattern] = useState(null);
    const [query, setQuery] = useState("");
    const [filter, setFilter] = useState("all"); // all | available | highFreq

    useEffect(() => {
        setLoading(true);
        api.get("/interview-prep")
            .then((r) => {
                setData(r.data);
                if (r.data?.patterns?.length) {
                    setActivePattern(r.data.patterns[0].id);
                }
            })
            .catch((e) => setError(e.response?.data?.error || e.message))
            .finally(() => setLoading(false));
    }, [user]);

    const pattern = useMemo(
        () => data?.patterns?.find((p) => p.id === activePattern) || data?.patterns?.[0],
        [data, activePattern]
    );

    const filteredPatternProblems = useMemo(() => {
        if (!pattern) return [];
        return pattern.problems.filter((p) => {
            if (filter === "available" && !p.available) return false;
            if (filter === "highFreq" && !p.highFreq) return false;
            if (query && !p.title.toLowerCase().includes(query.toLowerCase())) return false;
            return true;
        });
    }, [pattern, filter, query]);

    const filteredTop50 = useMemo(() => {
        if (!data?.top50) return [];
        return data.top50.filter((p) => {
            if (filter === "available" && !p.available) return false;
            if (query && !p.title.toLowerCase().includes(query.toLowerCase())) return false;
            return true;
        });
    }, [data, filter, query]);

    if (loading) {
        return <div className="page-shell"><p className="muted">Loading interview roadmap…</p></div>;
    }
    if (error) {
        return <div className="page-shell"><p className="text-rose-400">{error}</p></div>;
    }
    if (!data) return null;

    const s = data.summary || {};

    return (
        <div className="page-shell interview-prep">
            <section className="prep-hero">
                <div className="prep-hero-copy">
                    <p className="eyebrow">Interview Prep · Roadmap dashboard</p>
                    <h1>{data.title}</h1>
                    <p className="lede">{data.subtitle}</p>
                    {!user && (
                        <p className="muted mt-3">
                            <Link to="/login" className="text-link">Log in</Link> to track solved progress across the roadmap.
                        </p>
                    )}
                </div>
                <div className="prep-stats">
                    <Stat label="Arena ready" value={`${s.arenaAvailable}`} hint="solvable here" />
                    <Stat label="Your solves" value={`${s.arenaSolved}`} hint={user ? "accepted" : "login to track"} />
                    <Stat label="Top 50 covered" value={`${s.top50Available}/${s.top50Total}`} hint="in Code Arena" />
                    <Stat label="Pattern bank" value={`${s.roadmapAvailable}`} hint={`of ${s.roadmapTotal} listed`} />
                </div>
            </section>

            <div className="prep-toolbar">
                <div className="tab-row">
                    {TABS.map((t) => (
                        <button
                            key={t.id}
                            type="button"
                            className={`tab-btn ${tab === t.id ? "active" : ""}`}
                            onClick={() => setTab(t.id)}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
                {(
                <div className="prep-filters">
                    <input
                        className="search-input"
                        placeholder="Search problems…"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                    />
                    <select className="filter-select" value={filter} onChange={(e) => setFilter(e.target.value)}>
                        <option value="all">All problems</option>
                        <option value="available">Available to solve</option>
                        {tab === "patterns" && <option value="highFreq">High-frequency only</option>}
                    </select>
                </div>
                )}
            </div>

            {tab === "patterns" && pattern && (
                <div className="prep-layout">
                    <aside className="pattern-nav">
                        {data.patterns.map((p) => {
                            const pct = p.total ? Math.round((p.available / p.total) * 100) : 0;
                            return (
                                <button
                                    key={p.id}
                                    type="button"
                                    className={`pattern-nav-item ${pattern.id === p.id ? "active" : ""}`}
                                    onClick={() => setActivePattern(p.id)}
                                >
                                    <span className="pattern-nav-title">{p.name}</span>
                                    <span className="pattern-nav-meta">{p.available}/{p.total} ready</span>
                                    <span className="mini-bar"><span style={{ width: `${pct}%` }} /></span>
                                </button>
                            );
                        })}
                    </aside>

                    <div className="pattern-panel">
                        <header className="pattern-header">
                            <div>
                                <h2>{pattern.name}</h2>
                                <p className="muted">{pattern.hint}</p>
                            </div>
                            <div className="chip-row">
                                <span className="chip">Trick: {pattern.tricks}</span>
                                <span className="chip chip-accent">{pattern.solved} solved</span>
                            </div>
                        </header>

                        <ProblemTable
                            rows={filteredPatternProblems}
                            empty="No problems match this filter."
                            showHighFreq
                        />
                    </div>
                </div>
            )}

            {tab === "top50" && (
                <section className="panel">
                    <header className="panel-header">
                        <div>
                            <h2>Top 50 Must-Solve</h2>
                            <p className="muted">If you solve only 50 — make them these. Covers ~80% of mid-level backend interviews.</p>
                        </div>
                        <span className="chip chip-accent">{s.top50Solved}/{s.top50Available} available solved</span>
                    </header>
                    <ProblemTable
                        rows={filteredTop50}
                        empty="No Top 50 problems match this filter."
                        showRank
                        showPattern
                    />
                </section>
            )}

            {tab === "plan90" && data.plan90 && (
                <Plan90 plan={data.plan90} query={query} authenticated={!!user} />
            )}

            {tab === "weeks" && (
                <section className="week-grid">
                    {data.weeks.map((week) => (
                        <article key={week.week} className="week-card">
                            <div className="week-card-top">
                                <span className="week-badge">Week {week.week}</span>
                                <span className="level-pill">{week.level}</span>
                            </div>
                            <h3>{week.title}</h3>
                            <p className="muted">DSA focus: {week.dsaFocus} · Target {week.problemTarget} problems</p>
                            <div className="week-progress">
                                <div className="flex justify-between text-sm mb-1">
                                    <span>{week.solved}/{week.practice.length} practice set</span>
                                    <span className="muted">{week.available} in arena</span>
                                </div>
                                <div className="progress-track">
                                    <div
                                        className="progress-fill"
                                        style={{
                                            width: `${week.practice.length ? Math.round((week.solved / week.practice.length) * 100) : 0}%`,
                                        }}
                                    />
                                </div>
                            </div>
                            <ul className="week-list">
                                {week.practice.map((p) => (
                                    <li key={`${week.week}-${p.title}`}>
                                        <ProblemLink problem={p} />
                                        <span className={`diff-tag ${DIFF[p.difficulty] || ""}`}>{p.difficulty || "—"}</span>
                                    </li>
                                ))}
                            </ul>
                        </article>
                    ))}
                </section>
            )}
        </div>
    );
}

function Stat({ label, value, hint }) {
    return (
        <div className="prep-stat">
            <div className="prep-stat-label">{label}</div>
            <div className="prep-stat-value">{value}</div>
            <div className="prep-stat-hint">{hint}</div>
        </div>
    );
}

function ProblemTable({ rows, empty, showRank, showPattern, showHighFreq }) {
    if (!rows.length) {
        return <div className="empty-state">{empty}</div>;
    }

    return (
        <div className="table-wrap">
            <table className="data-table">
                <thead>
                    <tr>
                        {showRank && <th className="w-14">#</th>}
                        <th>Problem</th>
                        {showPattern && <th>Pattern</th>}
                        <th>Difficulty</th>
                        <th>Status</th>
                        <th></th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((p) => (
                        <tr key={`${p.rank || ""}-${p.title}`} className={p.solved ? "row-solved" : ""}>
                            {showRank && <td className="muted">{p.rank}</td>}
                            <td>
                                <div className="title-cell">
                                    <ProblemLink problem={p} />
                                    {showHighFreq && p.highFreq && <span className="hf-badge">High-Freq</span>}
                                </div>
                            </td>
                            {showPattern && <td className="muted">{p.pattern}</td>}
                            <td><span className={`diff-tag ${DIFF[p.difficulty] || ""}`}>{p.difficulty}</span></td>
                            <td>
                                {p.solved ? (
                                    <span className="status-pill solved">Solved</span>
                                ) : p.external ? (
                                    <span className="status-pill external">LeetCode</span>
                                ) : p.available ? (
                                    <span className="status-pill ready">Ready</span>
                                ) : (
                                    <span className="status-pill soon">Roadmap</span>
                                )}
                            </td>
                            <td className="text-right">
                                {p.external && p.leetcodeUrl ? (
                                    <a href={p.leetcodeUrl} target="_blank" rel="noreferrer" className="btn-sm">LeetCode ↗</a>
                                ) : p.available && p.problemId ? (
                                    <Link to={`/problems/${p.problemId}`} className="btn-sm">Solve →</Link>
                                ) : (
                                    <span className="muted text-xs">Track externally</span>
                                )}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function ProblemLink({ problem }) {
    if (problem.external && problem.leetcodeUrl) {
        return <a href={problem.leetcodeUrl} target="_blank" rel="noreferrer" className="problem-title-link">{problem.title} ↗</a>;
    }
    if (problem.available && problem.problemId) {
        return (
            <Link to={`/problems/${problem.problemId}`} className="problem-title-link">
                {problem.title}
            </Link>
        );
    }
    return <span className="problem-title-muted">{problem.title}</span>;
}

const PLAN_KEY = "ca-plan90-v1";
const MOCK_RESULTS = ["Not taken", "Pass", "Borderline", "Fail"];

function loadPlanState() {
    try {
        const raw = localStorage.getItem(PLAN_KEY);
        return raw ? JSON.parse(raw) : { done: {}, mocks: {} };
    } catch {
        return { done: {}, mocks: {} };
    }
}

function parseDay(s) {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
}

function Plan90({ plan, query, authenticated }) {
    const [state, setState] = useState(loadPlanState);

    const update = (next) => {
        setState(next);
        try {
            localStorage.setItem(PLAN_KEY, JSON.stringify(next));
        } catch {
            /* storage unavailable: state lives for this session only */
        }
    };

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = parseDay(plan.start);
    const target = parseDay(plan.target);
    const dayNo = Math.floor((today - start) / 864e5) + 1;
    const currentWeek = dayNo < 1 ? 0 : Math.min(Math.floor((dayNo - 1) / 7) + 1, plan.weeks.length);
    const daysToTarget = Math.max(0, Math.round((target - today) / 864e5));
    const nextCheckpoint = plan.weeks.find((w) => w.checkpoint && parseDay(w.endDate) >= today);

    const isDone = (p) => p.solved || !!state.done[p.title];
    const toggleDone = (title) =>
        update({ ...state, done: { ...state.done, [title]: !state.done[title] } });
    const setMock = (week, patch) =>
        update({ ...state, mocks: { ...state.mocks, [week]: { ...(state.mocks[week] || {}), ...patch } } });

    const allProblems = plan.weeks.flatMap((w) => w.practice);
    const totalDone = allProblems.filter(isDone).length;
    const mocksTaken = Object.values(state.mocks).filter((m) => m.result && m.result !== "Not taken").length;

    return (
        <section className="plan90">
            <div className="prep-stats plan90-stats">
                <Stat label="Plan day" value={dayNo < 1 ? "—" : `${Math.min(dayNo, 91)}`} hint={`week ${currentWeek || "–"} of ${plan.weeks.length}`} />
                <Stat label="Days to target" value={`${daysToTarget}`} hint={`offer goal ${plan.target}`} />
                <Stat label="Independent solves" value={`${totalDone}/${allProblems.length}`} hint="no hints, no solution" />
                <Stat
                    label="Next checkpoint"
                    value={nextCheckpoint ? `Wk ${nextCheckpoint.week}` : "—"}
                    hint={nextCheckpoint ? nextCheckpoint.endDate : "all done"}
                />
                <Stat label="Mocks logged" value={`${mocksTaken}/${plan.weeks.length}`} hint="one per week" />
            </div>
            <p className="muted plan90-note">
                Count a problem only if you solved it with no hints and never viewed the solution. Checkboxes and mock
                results are saved in this browser only. The official record is the mock log and DSA log in
                <code> personal-progress/career/logs/</code>. Apply to top-target companies only after Checkpoint 3 passes.
                {!authenticated && " Log in to auto-track solves of problems that can be run in the arena."}
            </p>

            <div className="week-grid">
                {plan.weeks.map((week) => {
                    const rows = week.practice.filter(
                        (p) => !query || p.title.toLowerCase().includes(query.toLowerCase())
                    );
                    if (query && !rows.length) return null;
                    const doneCount = week.practice.filter(isDone).length;
                    const pct = week.practice.length ? Math.round((doneCount / week.practice.length) * 100) : 0;
                    const mock = state.mocks[week.week] || {};
                    const isCurrent = week.week === currentWeek;
                    return (
                        <article
                            key={week.week}
                            className={`week-card ${isCurrent ? "week-current" : ""} ${week.checkpoint ? "week-checkpoint" : ""}`}
                        >
                            <div className="week-card-top">
                                <span className="week-badge">Week {week.week}</span>
                                <span className="level-pill">{isCurrent ? "This week" : week.phase}</span>
                            </div>
                            <h3>{week.dsaFocus}</h3>
                            <p className="muted">{week.startDate} → {week.endDate} · {week.phase}</p>
                            <p className="plan90-line"><b>Backend:</b> {week.backendFocus}</p>
                            <p className="plan90-line"><b>Weekend:</b> {week.weekend}</p>

                            <div className="week-progress">
                                <div className="flex justify-between text-sm mb-1">
                                    <span>{doneCount}/{week.practice.length} solved independently</span>
                                </div>
                                <div className="progress-track">
                                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                                </div>
                            </div>

                            <ul className="week-list">
                                {rows.map((p) => (
                                    <li key={`${week.week}-${p.title}`}>
                                        <span className="plan90-problem">
                                            <input
                                                type="checkbox"
                                                aria-label={`Solved ${p.title} independently`}
                                                checked={isDone(p)}
                                                disabled={p.solved}
                                                onChange={() => toggleDone(p.title)}
                                            />
                                            <ProblemLink problem={p} />
                                        </span>
                                        <span className={`diff-tag ${DIFF[p.difficulty] || ""}`}>{p.difficulty || "—"}</span>
                                    </li>
                                ))}
                            </ul>

                            <div className="mock-box">
                                <div className="mock-title">{week.checkpoint ? "Checkpoint mock" : "Weekly mock"}</div>
                                <p className="muted">{week.mock}</p>
                                <div className="mock-controls">
                                    <select
                                        className="filter-select"
                                        aria-label={`Week ${week.week} mock result`}
                                        value={mock.result || "Not taken"}
                                        onChange={(e) => setMock(week.week, { result: e.target.value })}
                                    >
                                        {MOCK_RESULTS.map((r) => <option key={r}>{r}</option>)}
                                    </select>
                                    <input
                                        className="search-input mock-score"
                                        type="number"
                                        min="0"
                                        max="100"
                                        placeholder="Score /100"
                                        aria-label={`Week ${week.week} mock score`}
                                        value={mock.score ?? ""}
                                        onChange={(e) => setMock(week.week, { score: e.target.value })}
                                    />
                                </div>
                                <input
                                    className="search-input"
                                    placeholder="Weak spots from this mock"
                                    aria-label={`Week ${week.week} mock notes`}
                                    value={mock.note || ""}
                                    onChange={(e) => setMock(week.week, { note: e.target.value })}
                                />
                            </div>
                        </article>
                    );
                })}
            </div>
        </section>
    );
}
