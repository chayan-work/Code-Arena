import React, { useCallback, useEffect, useMemo, useState } from "react";
import Markdown from "../components/Markdown";
import {
    AI_USE, BEHAVIOURAL, CATCH_UP, DAYS, DAY_BY_NUMBER, DIAGNOSTIC, DIFF_LABEL, JOB_STRATEGY, MATERIALS, MATERIAL_BY_ID,
    MENTOR_RULES, MISTAKE_CATEGORIES, MOCK_PLAN, MOCK_RUBRIC, PATTERNS, PHASES, PROBLEMS, PROBLEM_BY_ID, PROJECT,
    READINESS_LEVELS, REVISION_OFFSETS, REVISION_RULES, ROUNDS, SCHEDULES, SOLVE_PROTOCOL, STATUSES, WEEKS, WEEKLY_REVIEW,
    revisionsFor,
} from "../content/interviewPrep";

const STORE_KEY = "ca-prep-v2";
const TABS = [
    { id: "today", label: "Today" },
    { id: "roadmap", label: "90-Day Roadmap" },
    { id: "dsa", label: "DSA Tracker" },
    { id: "study", label: "Study Materials" },
    { id: "revision", label: "Revision & Mistakes" },
    { id: "playbook", label: "Playbook" },
    { id: "diagnostic", label: "Diagnostic" },
];
const DIFF_CLASS = { E: "diff-easy", M: "diff-medium", H: "diff-hard" };
const APP_STAGES = ["Shortlisted", "Referral asked", "Applied", "Recruiter call", "Technical rounds", "Offer", "Rejected"];
const EMPTY = { days: {}, dsa: {}, learned: {}, revised: {}, scores: {}, mistakes: [], diag: {}, mocks: [], apps: [], checks: {} };

const pad = (n) => String(n).padStart(2, "0");
const todayIso = () => {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
// Calendar-date arithmetic done in UTC so timezone offsets never shift the result.
const addDays = (iso, n) => {
    const d = new Date(`${iso}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
};

function loadState() {
    try {
        const raw = localStorage.getItem(STORE_KEY);
        return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY;
    } catch {
        return EMPTY;
    }
}

function useProgress() {
    const [state, setState] = useState(loadState);
    useEffect(() => {
        try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch { /* storage unavailable */ }
    }, [state]);
    const update = useCallback((fn) => setState((s) => fn(s)), []);
    return [state, update];
}

function dsaStats(state) {
    const counts = { solo: 0, hints: 0, solution: 0, resolved: 0 };
    Object.values(state.dsa).forEach((s) => { if (counts[s] !== undefined) counts[s] += 1; });
    const mastered = counts.solo + counts.resolved;
    return { ...counts, mastered, attempted: counts.solo + counts.hints + counts.solution + counts.resolved };
}

function dueRevisions(state) {
    const now = todayIso();
    const out = [];
    Object.entries(state.learned).forEach(([id, learned]) => {
        if (!MATERIAL_BY_ID[id]) return;
        REVISION_OFFSETS.forEach((off, idx) => {
            const due = addDays(learned, off);
            const done = (state.revised[id] || []).includes(idx);
            if (!done && due <= now) out.push({ id, idx, off, due, overdue: due < now });
        });
    });
    return out.sort((a, b) => a.due.localeCompare(b.due));
}

export default function InterviewPrep() {
    const [state, update] = useProgress();
    const [tab, setTab] = useState("today");
    const [openMaterial, setOpenMaterial] = useState(MATERIALS[0].id);

    const currentDay = useMemo(() => {
        for (const d of DAYS) if (!state.days[d.day]?.done) return d.day;
        return 90;
    }, [state.days]);
    const [viewDay, setViewDay] = useState(currentDay);

    const stats = dsaStats(state);
    const daysDone = Object.values(state.days).filter((d) => d.done).length;
    const learnedCount = Object.keys(state.learned).length;
    const due = useMemo(() => dueRevisions(state), [state]);

    const goStudy = (id) => { setOpenMaterial(id); setTab("study"); };
    const goDay = (n) => { setViewDay(n); setTab("today"); };

    return (
        <div className="page-shell interview-prep">
            <section className="prep-hero">
                <div className="prep-hero-copy">
                    <p className="eyebrow">Interview Prep · 90-day backend engineer program</p>
                    <h1>From fundamentals to interview-ready.</h1>
                    <p className="lede">
                        A day-by-day plan for Java, Spring, SQL, concurrency, design and DSA, with study materials,
                        spaced revision and mock interviews. Honest tracking: only problems you can re-solve alone count as mastered.
                    </p>
                </div>
                <div className="prep-stats">
                    <Stat label="Current day" value={`${currentDay}/90`} hint={`${daysDone} days completed`} />
                    <Stat label="DSA mastered" value={`${stats.mastered}/${PROBLEMS.length}`} hint={`${stats.attempted} attempted`} />
                    <Stat label="Topics learned" value={`${learnedCount}/${MATERIALS.length}`} hint="study materials" />
                    <Stat label="Revisions due" value={due.length} hint={due.length ? "do these first" : "all caught up"} />
                </div>
            </section>

            <div className="prep-toolbar">
                <div className="tab-row">
                    {TABS.map((t) => (
                        <button key={t.id} type="button" className={`tab-btn ${tab === t.id ? "active" : ""}`} onClick={() => setTab(t.id)}>
                            {t.label}
                        </button>
                    ))}
                </div>
            </div>

            {tab === "today" && (
                <TodayTab state={state} update={update} day={viewDay} setDay={setViewDay} currentDay={currentDay} goStudy={goStudy} />
            )}
            {tab === "roadmap" && <RoadmapTab state={state} currentDay={currentDay} goDay={goDay} />}
            {tab === "dsa" && <DsaTab state={state} update={update} stats={stats} />}
            {tab === "study" && <StudyTab state={state} update={update} openId={openMaterial} setOpenId={setOpenMaterial} />}
            {tab === "revision" && <RevisionTab state={state} update={update} due={due} goStudy={goStudy} />}
            {tab === "playbook" && <PlaybookTab state={state} update={update} />}
            {tab === "diagnostic" && <DiagnosticTab state={state} update={update} />}
        </div>
    );
}

function Stat({ label, value, hint }) {
    return (
        <div className="prep-stat">
            <span className="prep-stat-label">{label}</span>
            <strong className="prep-stat-value">{value}</strong>
            <span className="prep-stat-hint">{hint}</span>
        </div>
    );
}

function Section({ title, hint, children, open = true }) {
    const [isOpen, setIsOpen] = useState(open);
    return (
        <section className="panel ip-section">
            <header className="panel-header ip-clickable" onClick={() => setIsOpen(!isOpen)}>
                <div>
                    <h2>{title}</h2>
                    {hint && <p className="muted">{hint}</p>}
                </div>
                <span className="chip">{isOpen ? "Hide" : "Show"}</span>
            </header>
            {isOpen && <div className="ip-body">{children}</div>}
        </section>
    );
}

function ProgressBar({ value, max }) {
    const pct = max ? Math.round((value / max) * 100) : 0;
    return (
        <div className="ip-bar" title={`${pct}%`}>
            <div className="ip-bar-fill" style={{ width: `${pct}%` }} />
        </div>
    );
}

/* ------------------------------ Today ------------------------------ */

function StatusPicker({ value, onChange }) {
    return (
        <div className="ip-status">
            {STATUSES.map((s) => (
                <button key={s.id} type="button" className={`filter-chip ${value === s.id ? "active" : ""}`} title={s.label}
                    onClick={() => onChange(value === s.id ? null : s.id)}>
                    {s.short}
                </button>
            ))}
        </div>
    );
}

function ProblemRow({ id, state, update }) {
    const p = PROBLEM_BY_ID[id];
    const [showHints, setShowHints] = useState(false);
    const [hintLevel, setHintLevel] = useState(0);
    if (!p) return null;
    const pattern = PATTERNS.find((x) => x.id === p.pattern);
    const setStatus = (status) => update((s) => {
        const dsa = { ...s.dsa };
        if (status) dsa[id] = status; else delete dsa[id];
        return { ...s, dsa };
    });
    return (
        <li className="ip-problem">
            <div className="ip-problem-main">
                <a href={p.url} target="_blank" rel="noreferrer" className="problem-title-link">{p.title} ↗</a>
                <span className={`chip ${DIFF_CLASS[p.diff]}`}>{DIFF_LABEL[p.diff]}</span>
                <span className="chip">{p.patternName}</span>
            </div>
            <StatusPicker value={state.dsa[id]} onChange={setStatus} />
            <div>
                <button type="button" className="btn-sm" onClick={() => setShowHints(!showHints)}>
                    {showHints ? "Hide hints" : "Hint ladder"}
                </button>
            </div>
            {showHints && (
                <div className="ip-hints">
                    <p className="muted">Reveal one hint at a time. Try again after each one.</p>
                    <ol>
                        {pattern.hints.slice(0, hintLevel).map((h) => <li key={h}>{h}</li>)}
                    </ol>
                    {hintLevel < pattern.hints.length ? (
                        <button type="button" className="btn-sm" onClick={() => setHintLevel(hintLevel + 1)}>
                            Next hint ({hintLevel}/{pattern.hints.length})
                        </button>
                    ) : (
                        <p className="muted">No more hints. Log "Solved with hints" or "Needed the solution" honestly.</p>
                    )}
                </div>
            )}
        </li>
    );
}

function TodayTab({ state, update, day, setDay, currentDay, goStudy }) {
    const d = DAY_BY_NUMBER[day];
    const phase = PHASES.find((p) => p.id === d.phase);
    const record = state.days[day] || {};
    const revisions = useMemo(() => revisionsFor(day), [day]);
    const [pct, setPct] = useState(record.pct ?? 100);
    const [confidence, setConfidence] = useState(record.confidence ?? 3);
    const [weak, setWeak] = useState(record.weak || "");

    useEffect(() => {
        const r = state.days[day] || {};
        setPct(r.pct ?? 100);
        setConfidence(r.confidence ?? 3);
        setWeak(r.weak || "");
    }, [day, state.days]);

    const checkKey = (name) => `d${day}:${name}`;
    const toggleCheck = (name) => update((s) => ({ ...s, checks: { ...s.checks, [checkKey(name)]: !s.checks[checkKey(name)] } }));

    const speaking = [];
    d.study.forEach((id) => {
        const m = MATERIAL_BY_ID[id];
        if (m) { speaking.push(...m.recall.slice(0, 1)); speaking.push(m.questions.basic[0], m.questions.scenario[0]); }
    });
    if (!speaking.length) {
        const pats = [...new Set(d.problems.map((id) => PROBLEM_BY_ID[id].pattern))];
        pats.forEach((pid) => speaking.push(`Explain the ${PATTERNS.find((p) => p.id === pid).name} pattern and when you recognise it.`));
        if (!pats.length) speaking.push("Explain the three concepts you are least sure about, without notes.");
    }

    const complete = () => update((s) => {
        const learned = { ...s.learned };
        d.study.forEach((id) => { if (!learned[id]) learned[id] = todayIso(); });
        return { ...s, learned, days: { ...s.days, [day]: { done: true, date: todayIso(), pct: Number(pct), confidence: Number(confidence), weak } } };
    });
    const reopen = () => update((s) => ({ ...s, days: { ...s.days, [day]: { ...s.days[day], done: false } } }));

    return (
        <div className="ip-stack">
            <section className="panel">
                <header className="panel-header">
                    <div>
                        <p className="eyebrow">Phase {phase.id} · Week {d.week} · {d.weekend ? "Weekend" : "Weekday"}{d.review ? " · Weekly review" : ""}</p>
                        <h2>Day {d.day} / 90: {d.title}</h2>
                        <p className="muted">Today's objective: {phase.goal}</p>
                    </div>
                    <div className="ip-nav">
                        <button type="button" className="btn-sm" disabled={day <= 1} onClick={() => setDay(day - 1)}>← Prev</button>
                        <button type="button" className="btn-sm" disabled={day === currentDay} onClick={() => setDay(currentDay)}>Current</button>
                        <button type="button" className="btn-sm" disabled={day >= 90} onClick={() => setDay(day + 1)}>Next →</button>
                    </div>
                </header>
                {record.done && (
                    <p className="ip-banner ok">Completed on {record.date} · {record.pct}% done · confidence {record.confidence}/5. <button type="button" className="text-link" onClick={reopen}>Reopen</button></p>
                )}
                {d.note && <p className="ip-banner">{d.note}</p>}
                {day === currentDay && !record.done && d.day > 1 && (
                    <p className="ip-banner">Missed a day? Do not stack a backlog. Do today's plan, or use the minimum day below, and continue.</p>
                )}
            </section>

            {revisions.length > 0 && (
                <Section title="Revision scheduled for this day" hint="Active recall: explain aloud before opening notes.">
                    <ul className="ip-list">
                        {revisions.map((r, i) => (
                            <li key={`${r.kind}-${r.from}-${r.offset}-${i}`}>
                                {r.kind === "topic" ? (
                                    <>Day +{r.offset} revision: <button type="button" className="text-link" onClick={() => goStudy(r.id)}>{MATERIAL_BY_ID[r.id].title}</button></>
                                ) : (
                                    <>Re-solve 1-2 problems from Day {r.from} (start with ones you needed hints for): {r.problems.map((id) => PROBLEM_BY_ID[id].title).join(", ")}</>
                                )}
                            </li>
                        ))}
                    </ul>
                </Section>
            )}

            <Section title="Technical topic" hint={d.study.length ? "Study, code the example, do the hands-on task." : "No new material today; use the time for practice and revision."}>
                {d.study.length === 0 && <p className="muted">Focus on DSA and revision.</p>}
                {d.study.map((id) => {
                    const m = MATERIAL_BY_ID[id];
                    return (
                        <div key={id} className="ip-card">
                            <div>
                                <strong>{m.title}</strong>
                                <p className="muted">{m.area} · about {m.minutes} min</p>
                                <p><strong>Hands-on task:</strong> {m.task}</p>
                            </div>
                            <button type="button" className="btn-sm" onClick={() => goStudy(id)}>Open material →</button>
                        </div>
                    );
                })}
            </Section>

            <Section title={`DSA (${d.problems.length} problem${d.problems.length === 1 ? "" : "s"})`} hint="Solve alone first. Log how it really went; the log is what drives revision.">
                {d.problems.length === 0 ? (
                    <p className="muted">No new problems today. Re-solve earlier problems marked "hints" or "saw solution" and run the checkpoint tasks.</p>
                ) : (
                    <ul className="ip-problems">
                        {d.problems.map((id) => <ProblemRow key={id} id={id} state={state} update={update} />)}
                    </ul>
                )}
            </Section>

            <Section title="LLD / System design" hint="30 minutes.">
                <p>{d.design}</p>
                {d.mock && (
                    <p className="ip-banner"><strong>Mock interview today:</strong> {d.mock.type}. Focus: {d.mock.focus}.</p>
                )}
            </Section>

            {d.project && (
                <Section title={`Project: ${PROJECT.title}`} hint={`Milestone: ${d.project.title}. You implement it; the mentor reviews.`}>
                    <ul className="ip-list">{d.project.items.map((i) => <li key={i}>{i}</li>)}</ul>
                </Section>
            )}

            {d.job.length > 0 && (
                <Section title="Job search milestone">
                    <ul className="ip-list">{d.job.map((j) => <li key={j}>{j}</li>)}</ul>
                </Section>
            )}

            <Section title="Interview practice (answer aloud, 10 minutes)">
                <ul className="ip-list">{speaking.map((q) => <li key={q}>{q}</li>)}</ul>
            </Section>

            <Section title="Deliverables" hint="Tick these as you finish them.">
                <div className="ip-checks">
                    {["Solved/attempted today's DSA and logged honest status", "Finished the topic's hands-on task", "Recorded a 90-second spoken explanation", "Completed due revision items", "Added any mistakes to the journal"].map((name) => (
                        <label key={name} className="ip-check">
                            <input type="checkbox" checked={!!state.checks[checkKey(name)]} onChange={() => toggleCheck(name)} /> {name}
                        </label>
                    ))}
                </div>
            </Section>

            <Section title="Bad day? Minimum viable plan (30-45 minutes)" open={false}>
                <ul className="ip-list">
                    {SCHEDULES.minimum.blocks.map(([t, n, desc]) => <li key={n}><strong>{t} · {n}:</strong> {desc}</li>)}
                </ul>
                <p className="muted">{SCHEDULES.minimum.note}</p>
            </Section>

            <section className="panel ip-section">
                <header className="panel-header"><div><h2>End-of-day assessment</h2><p className="muted">Honest numbers; they adjust nothing by themselves and never shame you. The weekly review uses them.</p></div></header>
                <div className="ip-body ip-form">
                    <label>Completion %
                        <input type="number" min="0" max="100" value={pct} onChange={(e) => setPct(e.target.value)} className="search-input" />
                    </label>
                    <label>Confidence (1-5)
                        <select value={confidence} onChange={(e) => setConfidence(e.target.value)} className="search-input">
                            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
                        </select>
                    </label>
                    <label className="ip-wide">Weak areas / what to revisit
                        <input value={weak} onChange={(e) => setWeak(e.target.value)} className="search-input" placeholder="e.g. sliding window shrink condition" />
                    </label>
                    <button type="button" className="btn-primary" onClick={complete}>{record.done ? "Update assessment" : `Complete Day ${day}`}</button>
                </div>
            </section>
        </div>
    );
}

/* ------------------------------ Roadmap ------------------------------ */

function RoadmapTab({ state, currentDay, goDay }) {
    return (
        <div className="ip-stack">
            {PHASES.map((p) => {
                const days = DAYS.filter((d) => d.phase === p.id);
                const done = days.filter((d) => state.days[d.day]?.done).length;
                return (
                    <Section key={p.id} title={`Phase ${p.id}: ${p.name}`} hint={`Days ${p.days[0]}-${p.days[1]} · ${done}/${days.length} done · ${p.goal}`} open={currentDay >= p.days[0] && currentDay <= p.days[1]}>
                        <ProgressBar value={done} max={days.length} />
                        <p className="muted ip-focus">Focus: {p.focus.join(" · ")}</p>
                        <div className="ip-days">
                            {days.map((d) => {
                                const cls = state.days[d.day]?.done ? "done" : d.day === currentDay ? "current" : "";
                                return (
                                    <button key={d.day} type="button" className={`ip-day ${cls} ${d.weekend ? "weekend" : ""}`} onClick={() => goDay(d.day)}>
                                        <span className="ip-day-n">Day {d.day}</span>
                                        <span className="ip-day-t">{d.title}</span>
                                        <span className="ip-day-m">{d.problems.length} DSA{d.study.length ? ` · ${d.study.length} topic` : ""}{d.mock ? " · mock" : ""}</span>
                                    </button>
                                );
                            })}
                        </div>
                        <ul className="ip-list">
                            {WEEKS.filter((w) => w.week >= Math.ceil(p.days[0] / 7) && w.week <= Math.ceil(p.days[1] / 7)).map((w) => (
                                <li key={w.week}><strong>Week {w.week} milestone:</strong> {w.goal}</li>
                            ))}
                        </ul>
                    </Section>
                );
            })}
        </div>
    );
}

/* ------------------------------ DSA ------------------------------ */

function DsaTab({ state, update, stats }) {
    const [pattern, setPattern] = useState("all");
    const [diff, setDiff] = useState("all");
    const [status, setStatus] = useState("all");
    const [query, setQuery] = useState("");
    const pat = PATTERNS.find((p) => p.id === pattern);
    const dayOf = useMemo(() => {
        const m = {};
        DAYS.forEach((d) => d.problems.forEach((id) => { m[id] = d.day; }));
        return m;
    }, []);

    const rows = PROBLEMS.filter((p) => {
        if (pattern !== "all" && p.pattern !== pattern) return false;
        if (diff !== "all" && p.diff !== diff) return false;
        const st = state.dsa[p.id];
        if (status === "todo" && st) return false;
        if (status !== "all" && status !== "todo" && st !== status) return false;
        if (query && !p.title.toLowerCase().includes(query.toLowerCase())) return false;
        return true;
    });

    const setProblemStatus = (id, value) => update((s) => {
        const dsa = { ...s.dsa };
        if (value) dsa[id] = value; else delete dsa[id];
        return { ...s, dsa };
    });

    return (
        <div className="ip-stack">
            <section className="panel">
                <header className="panel-header">
                    <div>
                        <h2>{PROBLEMS.length} problems, organised by pattern</h2>
                        <p className="muted">
                            Mastered = solved alone or re-solved alone ({stats.mastered}). With hints: {stats.hints}. Needed solution: {stats.solution}. Untouched: {PROBLEMS.length - stats.attempted}.
                        </p>
                    </div>
                </header>
                <div className="ip-body"><ProgressBar value={stats.mastered} max={PROBLEMS.length} /></div>
            </section>

            <Section title="The solve protocol" hint="Same 8 steps for every problem." open={false}>
                <ol className="ip-list">{SOLVE_PROTOCOL.map((s) => <li key={s}>{s}</li>)}</ol>
            </Section>

            <div className="prep-filters">
                <input className="search-input" placeholder="Search problems…" value={query} onChange={(e) => setQuery(e.target.value)} />
                <select className="search-input" value={pattern} onChange={(e) => setPattern(e.target.value)}>
                    <option value="all">All patterns</option>
                    {PATTERNS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <select className="search-input" value={diff} onChange={(e) => setDiff(e.target.value)}>
                    <option value="all">All difficulties</option>
                    <option value="E">Easy</option><option value="M">Medium</option><option value="H">Hard</option>
                </select>
                <select className="search-input" value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="all">Any status</option>
                    <option value="todo">Not attempted</option>
                    {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
            </div>

            {pat && (
                <section className="panel">
                    <header className="panel-header"><div><h2>{pat.name}</h2><p className="muted"><strong>Recognise it when:</strong> {pat.signal}</p><p className="muted"><strong>Core idea:</strong> {pat.idea}</p></div></header>
                    <div className="ip-body"><strong>Hint ladder</strong><ol className="ip-list">{pat.hints.map((h) => <li key={h}>{h}</li>)}</ol></div>
                </section>
            )}

            <section className="panel">
                <div className="table-wrap">
                    <table className="data-table">
                        <thead><tr><th>Problem</th><th>Pattern</th><th>Level</th><th>Day</th><th>Status</th></tr></thead>
                        <tbody>
                            {rows.map((p) => (
                                <tr key={p.id} className={["solo", "resolved"].includes(state.dsa[p.id]) ? "row-solved" : ""}>
                                    <td><a href={p.url} target="_blank" rel="noreferrer" className="problem-title-link">{p.title} ↗</a></td>
                                    <td>{p.patternName}</td>
                                    <td className={DIFF_CLASS[p.diff]}>{DIFF_LABEL[p.diff]}</td>
                                    <td>{dayOf[p.id] ? `Day ${dayOf[p.id]}` : "-"}</td>
                                    <td><StatusPicker value={state.dsa[p.id]} onChange={(v) => setProblemStatus(p.id, v)} /></td>
                                </tr>
                            ))}
                            {rows.length === 0 && <tr><td colSpan="5" className="muted">No problems match these filters.</td></tr>}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}

/* ------------------------------ Study ------------------------------ */

function Questions({ q, answers }) {
    const levels = [["basic", "Basic"], ["intermediate", "Intermediate"], ["advanced", "Advanced"], ["scenario", "Scenario"]];
    return (
        <div className="ip-q-grid has-answers">
            {levels.map(([k, label]) => (
                <div key={k} className="ip-card ip-q">
                    <strong>{label}</strong>
                    <div className="ip-qa-list">
                        {(q[k] || []).map((x, i) => (
                            <details key={x} className="ip-qa">
                                <summary>{x}</summary>
                                <div className="ip-qa-answer"><Markdown>{(answers && answers[k] && answers[k][i]) || "Answer coming soon."}</Markdown></div>
                            </details>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}

function StudyTab({ state, update, openId, setOpenId }) {
    const [query, setQuery] = useState("");
    const m = MATERIAL_BY_ID[openId] || MATERIALS[0];
    const learned = state.learned[m.id];
    const score = state.scores[m.id];
    const list = MATERIALS.filter((x) => !query || `${x.title} ${x.area}`.toLowerCase().includes(query.toLowerCase()));
    const dayOfTopic = DAYS.find((d) => d.study.includes(m.id));

    const markLearned = () => update((s) => ({ ...s, learned: { ...s.learned, [m.id]: s.learned[m.id] || todayIso() } }));
    const setScore = (n) => update((s) => ({ ...s, scores: { ...s.scores, [m.id]: n } }));

    return (
        <div className="prep-layout">
            <aside className="panel ip-side">
                <div className="ip-body">
                    <input className="search-input" placeholder="Search topics…" value={query} onChange={(e) => setQuery(e.target.value)} />
                </div>
                {PHASES.map((p) => {
                    const items = list.filter((x) => x.phase === p.id);
                    if (!items.length) return null;
                    return (
                        <div key={p.id} className="ip-side-group">
                            <p className="panel-label">Phase {p.id}</p>
                            {items.map((x) => (
                                <button key={x.id} type="button" className={`ip-side-item ${x.id === m.id ? "active" : ""}`} onClick={() => setOpenId(x.id)}>
                                    <span>{state.learned[x.id] ? "✓ " : ""}{x.title}</span>
                                    <small className="muted">{x.area}</small>
                                </button>
                            ))}
                        </div>
                    );
                })}
            </aside>

            <article className="panel ip-reader">
                <header className="panel-header">
                    <div>
                        <p className="eyebrow">{m.area} · Phase {m.phase}{dayOfTopic ? ` · scheduled Day ${dayOfTopic.day}` : ""} · about {m.minutes} min</p>
                        <h2>{m.title}</h2>
                    </div>
                    <div className="ip-nav">
                        <button type="button" className="btn-sm" onClick={markLearned}>{learned ? `Learned ${learned}` : "Mark learned today"}</button>
                    </div>
                </header>
                <div className="ip-body ip-read">
                    <h3>1. Why this exists</h3><Markdown>{m.why}</Markdown>
                    <h3>2. Intuition</h3><Markdown>{m.intuition}</Markdown>
                    <h3>3. Fundamentals, depth and code</h3><Markdown>{m.depth}</Markdown>
                    <h3>4. Common mistakes</h3>
                    <ul className="ip-list">{m.mistakes.map((x) => <li key={x}><Markdown>{x}</Markdown></li>)}</ul>
                    <h3>5. Interview questions</h3>
                    <Questions q={m.questions} answers={m.answers} />
                    <h3>6. Hands-on task</h3><Markdown>{m.task}</Markdown>
                    <h3>7. Active recall (no notes)</h3>
                    <ul className="ip-list">{m.recall.map((x) => <li key={x}><Markdown>{x}</Markdown></li>)}</ul>
                    <h3>8. Revision schedule</h3>
                    <p className="muted">
                        {learned
                            ? `Learned ${learned}. Revise on: ${REVISION_OFFSETS.map((o) => addDays(learned, o)).join(", ")}.`
                            : `Mark it learned to schedule revision at +${REVISION_OFFSETS.join(", +")} days.`}
                    </p>
                    <div className="ip-status">
                        <span className="muted">Understanding:</span>
                        {[1, 2, 3, 4, 5].map((n) => (
                            <button key={n} type="button" className={`filter-chip ${score === n ? "active" : ""}`} onClick={() => setScore(n)}>{n}</button>
                        ))}
                    </div>
                </div>
            </article>
        </div>
    );
}

/* ------------------------------ Revision & mistakes ------------------------------ */

function RevisionTab({ state, update, due, goStudy }) {
    const [cat, setCat] = useState(MISTAKE_CATEGORIES[0]);
    const [text, setText] = useState("");
    const [cause, setCause] = useState("");
    const upcoming = useMemo(() => {
        const rows = [];
        Object.entries(state.learned).forEach(([id, learned]) => {
            if (!MATERIAL_BY_ID[id]) return;
            REVISION_OFFSETS.forEach((off, idx) => {
                const dueDate = addDays(learned, off);
                if (!(state.revised[id] || []).includes(idx) && dueDate > todayIso()) rows.push({ id, off, dueDate });
            });
        });
        return rows.sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 12);
    }, [state.learned, state.revised]);

    const done = (id, idx) => update((s) => ({ ...s, revised: { ...s.revised, [id]: [...(s.revised[id] || []), idx] } }));
    const lowConfidence = (id) => update((s) => ({ ...s, scores: { ...s.scores, [id]: 2 } }));
    const addMistake = () => {
        if (!text.trim()) return;
        update((s) => ({ ...s, mistakes: [{ id: Date.now(), date: todayIso(), cat, text: text.trim(), cause: cause.trim() }, ...s.mistakes] }));
        setText(""); setCause("");
    };
    const weak = Object.entries(state.scores).filter(([, v]) => v <= 3).map(([id]) => MATERIAL_BY_ID[id]).filter(Boolean);

    return (
        <div className="ip-stack">
            <Section title={`Revision due now (${due.length})`} hint="Use active recall: explain aloud or write the answer first, then check.">
                {due.length === 0 && <p className="muted">Nothing due. Mark topics as learned (Study tab or by completing a day) to schedule revision.</p>}
                <ul className="ip-problems">
                    {due.map((r) => (
                        <li key={`${r.id}-${r.idx}`} className="ip-problem">
                            <div className="ip-problem-main">
                                <button type="button" className="text-link" onClick={() => goStudy(r.id)}>{MATERIAL_BY_ID[r.id].title}</button>
                                <span className={`chip ${r.overdue ? "diff-hard" : "chip-accent"}`}>Day +{r.off}{r.overdue ? " · overdue" : " · today"}</span>
                            </div>
                            <div className="ip-status">
                                <button type="button" className="btn-sm" onClick={() => done(r.id, r.idx)}>Revised, confident</button>
                                <button type="button" className="btn-sm" onClick={() => { lowConfidence(r.id); done(r.id, r.idx); }}>Revised, shaky</button>
                            </div>
                        </li>
                    ))}
                </ul>
            </Section>

            <Section title="Upcoming" hint="Next revisions on your calendar." open={false}>
                <ul className="ip-list">
                    {upcoming.map((r) => <li key={`${r.id}-${r.off}`}>{r.dueDate}: {MATERIAL_BY_ID[r.id].title} (+{r.off})</li>)}
                    {upcoming.length === 0 && <li className="muted">None scheduled yet.</li>}
                </ul>
            </Section>

            <Section title={`Weak topics (${weak.length})`} hint="Topics where your understanding or revision confidence is 3 or below." open={false}>
                <ul className="ip-list">{weak.map((m) => <li key={m.id}><button type="button" className="text-link" onClick={() => goStudy(m.id)}>{m.title}</button></li>)}</ul>
            </Section>

            <Section title="Revision rules" open={false}>
                <ul className="ip-list">{REVISION_RULES.map((r) => <li key={r}>{r}</li>)}</ul>
            </Section>

            <Section title={`Mistake journal (${state.mistakes.length})`} hint="Write the root cause, not just the correct answer.">
                <div className="ip-form">
                    <label>Category
                        <select className="search-input" value={cat} onChange={(e) => setCat(e.target.value)}>
                            {MISTAKE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                        </select>
                    </label>
                    <label className="ip-wide">What went wrong
                        <input className="search-input" value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. used a.length-1 in the window shrink and skipped the last element" />
                    </label>
                    <label className="ip-wide">Root cause and how to avoid it
                        <input className="search-input" value={cause} onChange={(e) => setCause(e.target.value)} placeholder="e.g. did not dry-run the last iteration; always trace the final index" />
                    </label>
                    <button type="button" className="btn-primary" onClick={addMistake}>Add to journal</button>
                </div>
                <ul className="ip-problems">
                    {state.mistakes.map((x) => (
                        <li key={x.id} className="ip-problem">
                            <div className="ip-problem-main"><span className="chip chip-accent">{x.cat}</span><span className="muted">{x.date}</span></div>
                            <p>{x.text}</p>
                            {x.cause && <p className="muted"><strong>Root cause:</strong> {x.cause}</p>}
                            <div><button type="button" className="btn-sm" onClick={() => update((s) => ({ ...s, mistakes: s.mistakes.filter((m) => m.id !== x.id) }))}>Remove</button></div>
                        </li>
                    ))}
                </ul>
            </Section>
        </div>
    );
}

/* ------------------------------ Playbook ------------------------------ */

function PlaybookTab({ state, update }) {
    const [mock, setMock] = useState({ type: MOCK_PLAN[0].type, level: READINESS_LEVELS[2].id, notes: "" });
    const [app, setApp] = useState({ company: "", role: "", tier: "Realistic", stage: "Applied" });
    const addMock = () => update((s) => ({ ...s, mocks: [{ id: Date.now(), date: todayIso(), ...mock }, ...s.mocks] }));
    const addApp = () => {
        if (!app.company.trim()) return;
        update((s) => ({ ...s, apps: [{ id: Date.now(), date: todayIso(), ...app }, ...s.apps] }));
        setApp({ ...app, company: "", role: "" });
    };

    return (
        <div className="ip-stack">
            <Section title="Daily schedules" hint="Targets, not reasons to feel guilty.">
                {["weekday", "weekend", "minimum"].map((k) => (
                    <div key={k} className="ip-card ip-block">
                        <strong>{SCHEDULES[k].label}</strong>
                        <ul className="ip-list">{SCHEDULES[k].blocks.map(([t, n, d]) => <li key={n}><strong>{t} · {n}:</strong> {d}</li>)}</ul>
                        {SCHEDULES[k].note && <p className="muted">{SCHEDULES[k].note}</p>}
                    </div>
                ))}
            </Section>

            <Section title="Weekly review and catch-up" open={false}>
                <strong>Every 7 days, report:</strong>
                <ul className="ip-list">{WEEKLY_REVIEW.map((w) => <li key={w}>{w}</li>)}</ul>
                <strong>When you fall behind:</strong>
                <ul className="ip-list">{CATCH_UP.map((w) => <li key={w}>{w}</li>)}</ul>
            </Section>

            <Section title={`Capstone: ${PROJECT.title}`} hint={PROJECT.stack} open={false}>
                <p>{PROJECT.rule}</p>
                {PROJECT.milestones.map((ms) => (
                    <div key={ms.title} className="ip-card ip-block">
                        <strong>Weeks {ms.weeks[0]}-{ms.weeks[1]}: {ms.title}</strong>
                        <ul className="ip-list">{ms.items.map((i) => <li key={i}>{i}</li>)}</ul>
                    </div>
                ))}
                <strong>Final deliverables:</strong>
                <div className="chip-row">{PROJECT.deliverables.map((x) => <span key={x} className="chip">{x}</span>)}</div>
            </Section>

            <Section title="Interview rounds" open={false}>
                <div className="ip-q-grid">
                    {ROUNDS.map((r) => (
                        <div key={r.name} className="ip-card ip-q"><strong>{r.name}</strong><ul className="ip-list">{r.prep.map((p) => <li key={p}>{p}</li>)}</ul></div>
                    ))}
                </div>
            </Section>

            <Section title="Behavioural question bank" hint="Build an 8-story STAR bank; see the 'Behavioural answers with STAR' study material." open={false}>
                <ul className="ip-list">{BEHAVIOURAL.map((q) => <li key={q}>{q}</li>)}</ul>
            </Section>

            <Section title="Mock interviews" hint="Interviewers follow up, challenge assumptions, change requirements and add failure scenarios." open={false}>
                <ul className="ip-list">{MOCK_PLAN.map((m) => <li key={m.day}><strong>Day {m.day}:</strong> {m.type}. {m.focus}.</li>)}</ul>
                <strong>Evaluate on:</strong>
                <div className="chip-row">{MOCK_RUBRIC.map((x) => <span key={x} className="chip">{x}</span>)}</div>
                <strong>Honest readiness scale:</strong>
                <ul className="ip-list">{READINESS_LEVELS.map((l) => <li key={l.id}><strong>{l.label}:</strong> {l.note}</li>)}</ul>
                <div className="ip-form">
                    <label>Mock type
                        <select className="search-input" value={mock.type} onChange={(e) => setMock({ ...mock, type: e.target.value })}>
                            {MOCK_PLAN.map((m) => <option key={m.day}>{m.type}</option>)}
                        </select>
                    </label>
                    <label>Assessment
                        <select className="search-input" value={mock.level} onChange={(e) => setMock({ ...mock, level: e.target.value })}>
                            {READINESS_LEVELS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
                        </select>
                    </label>
                    <label className="ip-wide">Notes: what went wrong, what to fix
                        <input className="search-input" value={mock.notes} onChange={(e) => setMock({ ...mock, notes: e.target.value })} />
                    </label>
                    <button type="button" className="btn-primary" onClick={addMock}>Log mock</button>
                </div>
                <ul className="ip-problems">
                    {state.mocks.map((x) => (
                        <li key={x.id} className="ip-problem">
                            <div className="ip-problem-main"><span className="chip chip-accent">{READINESS_LEVELS.find((l) => l.id === x.level)?.label}</span><span className="muted">{x.date} · {x.type}</span></div>
                            {x.notes && <p>{x.notes}</p>}
                        </li>
                    ))}
                </ul>
            </Section>

            <Section title="Job search" hint={JOB_STRATEGY.note} open={false}>
                <div className="ip-q-grid">
                    {JOB_STRATEGY.tiers.map((t) => (
                        <div key={t.name} className="ip-card ip-q"><strong>{t.name}</strong><p>{t.desc}</p><p className="muted">Target: {t.target}</p></div>
                    ))}
                </div>
                <strong>Timeline:</strong>
                <ul className="ip-list">{JOB_STRATEGY.timeline.map((t) => <li key={t.day}><strong>Day {t.day}:</strong> {t.task}</li>)}</ul>
                <strong>Application tracker</strong>
                <div className="ip-form">
                    <label>Company<input className="search-input" value={app.company} onChange={(e) => setApp({ ...app, company: e.target.value })} /></label>
                    <label>Role<input className="search-input" value={app.role} onChange={(e) => setApp({ ...app, role: e.target.value })} /></label>
                    <label>Tier
                        <select className="search-input" value={app.tier} onChange={(e) => setApp({ ...app, tier: e.target.value })}>
                            {JOB_STRATEGY.tiers.map((t) => <option key={t.name}>{t.name}</option>)}
                        </select>
                    </label>
                    <label>Stage
                        <select className="search-input" value={app.stage} onChange={(e) => setApp({ ...app, stage: e.target.value })}>
                            {APP_STAGES.map((s) => <option key={s}>{s}</option>)}
                        </select>
                    </label>
                    <button type="button" className="btn-primary" onClick={addApp}>Add</button>
                </div>
                <div className="table-wrap">
                    <table className="data-table">
                        <thead><tr><th>Company</th><th>Role</th><th>Tier</th><th>Stage</th><th>Added</th><th /></tr></thead>
                        <tbody>
                            {state.apps.map((a) => (
                                <tr key={a.id}>
                                    <td>{a.company}</td><td>{a.role}</td><td>{a.tier}</td>
                                    <td>
                                        <select className="search-input" value={a.stage} onChange={(e) => update((s) => ({ ...s, apps: s.apps.map((x) => x.id === a.id ? { ...x, stage: e.target.value } : x) }))}>
                                            {APP_STAGES.map((s) => <option key={s}>{s}</option>)}
                                        </select>
                                    </td>
                                    <td>{a.date}</td>
                                    <td><button type="button" className="btn-sm" onClick={() => update((s) => ({ ...s, apps: s.apps.filter((x) => x.id !== a.id) }))}>Remove</button></td>
                                </tr>
                            ))}
                            {state.apps.length === 0 && <tr><td colSpan="6" className="muted">No applications yet. Start around Day 50.</td></tr>}
                        </tbody>
                    </table>
                </div>
            </Section>

            <Section title="Using AI without depending on it" open={false}>
                <ul className="ip-list">{AI_USE.map((x) => <li key={x}>{x}</li>)}</ul>
            </Section>

            <Section title="Operating principles" open={false}>
                <ul className="ip-list">{MENTOR_RULES.map((x) => <li key={x}>{x}</li>)}</ul>
            </Section>
        </div>
    );
}

/* ------------------------------ Diagnostic ------------------------------ */

function DiagnosticTab({ state, update }) {
    const rated = DIAGNOSTIC.filter((a) => state.diag[a.id]);
    const weakest = [...rated].sort((a, b) => state.diag[a.id] - state.diag[b.id]).slice(0, 3);
    const set = (id, n) => update((s) => ({ ...s, diag: { ...s.diag, [id]: n } }));
    return (
        <div className="ip-stack">
            <section className="panel">
                <header className="panel-header">
                    <div>
                        <h2>Starting diagnostic</h2>
                        <p className="muted">
                            Answer each starter question aloud or on paper without looking anything up, then rate yourself 1 (cannot) to 5 (could teach it).
                            Be honest: this sets your baseline, it is not a test you can fail.
                        </p>
                    </div>
                </header>
                {weakest.length > 0 && (
                    <p className="ip-banner">Weakest areas so far: {weakest.map((w) => `${w.area} (${state.diag[w.id]})`).join(", ")}. Spend extra revision time here.</p>
                )}
            </section>
            <div className="ip-q-grid">
                {DIAGNOSTIC.map((a) => (
                    <div key={a.id} className="ip-card ip-q">
                        <strong>{a.area}</strong>
                        <ul className="ip-list">{a.questions.map((q) => <li key={q}>{q}</li>)}</ul>
                        <div className="ip-status">
                            {[1, 2, 3, 4, 5].map((n) => (
                                <button key={n} type="button" className={`filter-chip ${state.diag[a.id] === n ? "active" : ""}`} onClick={() => set(a.id, n)}>{n}</button>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
