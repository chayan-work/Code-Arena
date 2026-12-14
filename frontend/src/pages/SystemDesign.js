import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { designProblems, modules, topics } from "../content/systemDesign";
import { useSystemDesign } from "../context/SystemDesignContext";
import MermaidDiagram from "../components/MermaidDiagram";
import Markdown from "../components/Markdown";

const pct = (n) => `${Math.max(0, Math.min(100, n))}%`;
function ProgressBar({ value }) { return <div className="progress-track"><div className="progress-fill" style={{ width: pct(value) }} /></div>; }
function MasteryBadge({ value, labelFn }) { return <span className={`mastery-badge mastery-${value >= 85 ? "mastered" : value >= 60 ? "proficient" : value >= 25 ? "learning" : "novice"}`}>{labelFn(value)} · {value}%</span>; }

const TRACKS = ["All", "HLD", "LLD", "Design Pattern", "Case Study"];

export function SystemDesignRoadmap() {
    const { stats, mastery, masteryLabel } = useSystemDesign();
    const [track, setTrack] = useState("All");
    const nextTopic = useMemo(() => topics.find((t) => mastery(t.id) < 60) || topics[0], [mastery]);
    const visibleModules = modules.filter((m) => track === "All" || m.track === track).filter((m) => m.topics.length > 0);

    return <div className="page-shell system-design-page">
        <section className="sd-hero">
            <div>
                <p className="eyebrow">System Design · HLD + LLD Curriculum</p>
                <h1 className="page-title">Master <span className="title-accent">System Design</span> from theory to interview</h1>
                <p className="lede">A full HLD + LLD course: theory, mental models, diagrams, hands-on practice, interview questions, and assessments for every topic — {stats.totalTopics} topics and counting.</p>
                <div className="hero-actions">
                    {nextTopic && <Link to={`/system-design/topic/${nextTopic.id}`} className="btn-primary">Continue: {nextTopic.title} →</Link>}
                    <Link to="/system-design/interview" className="btn-ghost">Start mock interview</Link>
                </div>
            </div>
            <div className="sd-overview-card"><span className="muted">Overall mastery</span><strong>{stats.overallMastery}%</strong><ProgressBar value={stats.overallMastery} /><span className="muted">{stats.masteredCount}/{stats.totalTopics} topics proficient or better</span></div>
        </section>
        <div className="sd-stat-grid">{[["Topics", stats.totalTopics], ["Proficient+", stats.masteredCount], ["Mock interviews", stats.mockInterviews], ["Readiness", `${stats.readinessScore}%`]].map(([label, value]) => <div className="dashboard-stat" key={label}><div className="dashboard-stat-label">{label}</div><div className="dashboard-stat-value text-emerald-400">{value}</div></div>)}</div>

        <div className="section-head"><div><p className="eyebrow">The curriculum</p><h2>HLD, LLD, design patterns &amp; case studies</h2></div><Link to="/system-design/workspace" className="btn-ghost">Open design workspace ↗</Link></div>
        <div className="track-filter-bar">{TRACKS.map((t) => <button key={t} className={`tab-btn ${track === t ? "active" : ""}`} onClick={() => setTrack(t)}>{t}</button>)}</div>

        <div className="sd-week-list">{visibleModules.map((m) => <section className="panel sd-week" key={m.id}>
            <header className="panel-header"><div><span className="week-badge">{m.track}</span><h2>{m.title}</h2><p className="muted">{m.blurb}</p></div><div className="week-score">{m.topics.length} topics</div></header>
            <div className="sd-day-grid">{m.topics.map((topic) => <TopicCard topic={topic} mastery={mastery(topic.id)} labelFn={masteryLabel} key={topic.id} />)}</div>
        </section>)}
        {visibleModules.length === 0 && <p className="muted">No topics published for this track yet.</p>}
        </div>
    </div>;
}

function TopicCard({ topic, mastery, labelFn }) {
    return <Link to={`/system-design/topic/${topic.id}`} className={`sd-day-card ${mastery >= 60 ? "done" : ""}`}>
        <div className="sd-day-top"><span className="day-number">{topic.category || topic.track}</span><span className="chip">{topic.estimatedMinutes} min</span></div>
        <h3>{topic.title}</h3>
        <p className="muted">{topic.theory.definition ? topic.theory.definition.slice(0, 90) + "…" : "Case study walkthrough"}</p>
        <MasteryBadge value={mastery} labelFn={labelFn} />
    </Link>;
}

function Section({ title, children, action }) { return <section className="lesson-section"><div className="section-head-row"><p className="eyebrow">{title}</p>{action}</div>{children}</section>; }

export function SystemDesignTopic() {
    const { topicId } = useParams();
    const navigate = useNavigate();
    const { getProgress, setFlag, saveNote, submitAssessment, setConfidence, mastery, masteryLabel } = useSystemDesign();
    const topic = topics.find((t) => t.id === topicId) || topics[0];
    const idx = topics.findIndex((t) => t.id === topic.id);
    const p = getProgress(topic.id);
    const [note, setNote] = useState(p.notes || "");
    useEffect(() => setNote(p.notes || ""), [topic.id]);

    if (!topic) return null;
    const score = mastery(topic.id);

    return <div className="page-shell lesson-page">
        <div className="lesson-breadcrumb"><Link to="/system-design">System Design</Link> <span>›</span> {topic.track}{topic.category ? ` · ${topic.category}` : ""} <span>›</span> {topic.title}</div>
        <section className="lesson-header">
            <div><span className="week-badge">{topic.track}{topic.category ? ` · ${topic.category}` : ""}</span><h1 className="page-title">{topic.title}</h1><p className="lede">{topic.mentalModel || topic.theory.definition}</p></div>
            <MasteryBadge value={score} labelFn={masteryLabel} />
        </section>

        <main className="lesson-main lesson-main-wide">
            {topic.theory.definition && <Section title="Theory">
                <h3>Definition</h3><Markdown>{topic.theory.definition}</Markdown>
                {topic.theory.whyItExists && <><h3>Why it exists</h3><Markdown>{topic.theory.whyItExists}</Markdown></>}
                {topic.theory.coreConcepts.length > 0 && <><h3>Core concepts</h3><Markdown>{topic.theory.coreConcepts.map((c) => `- ${c}`).join("\n")}</Markdown></>}
                {topic.theory.howItWorks && <><h3>How it works</h3><Markdown>{topic.theory.howItWorks}</Markdown></>}
                {topic.theory.internalMechanics && <><h3>Internal mechanics</h3><Markdown>{topic.theory.internalMechanics}</Markdown></>}
            </Section>}

            {topic.theory.analogy && <Section title="Mental Model"><div className="example-callout"><strong>Simple explanation</strong><p>{topic.theory.analogy}</p>{topic.mentalModel && <p className="muted">{topic.mentalModel}</p>}</div></Section>}

            {(topic.examples.realWorld.length > 0 || topic.examples.code) && <Section title="Examples">
                {topic.examples.realWorld.length > 0 && <><h3>Real-world examples</h3><ul>{topic.examples.realWorld.map((e) => <li key={e}>{e}</li>)}</ul></>}
                {topic.examples.code && <><h3>Code example</h3><pre className="code-block"><code>{topic.examples.code.snippet}</code></pre><p className="muted">{topic.examples.code.explanation}</p></>}
            </Section>}

            {topic.diagram && <Section title="Visual / Diagram"><MermaidDiagram definition={topic.diagram.mermaid} caption={topic.diagram.caption} /></Section>}

            <Section title="Practical Application" action={<ToggleButton active={p.theory} onClick={() => setFlag(topic.id, "theory", !p.theory)} labelOn="✓ Theory reviewed" labelOff="Mark theory reviewed" />}>
                <ApplicationBlock application={topic.application} />
            </Section>

            <Section title="Practice" action={<ToggleButton active={p.practice} onClick={() => setFlag(topic.id, "practice", !p.practice)} labelOn="✓ Practice done" labelOff="Mark practice done" />}>
                <PracticeStepper practice={topic.practice} />
            </Section>

            <Section title="Interview Questions" action={<ToggleButton active={p.interview} onClick={() => setFlag(topic.id, "interview", !p.interview)} labelOn="✓ Reviewed" labelOff="Mark reviewed" />}>
                <InterviewQuestions questions={topic.interviewQuestions} answers={topic.interviewAnswers} />
            </Section>

            {topic.videos.length > 0 && <Section title="Video Resources" action={<ToggleButton active={p.video} onClick={() => setFlag(topic.id, "video", !p.video)} labelOn="✓ Watched" labelOff="Mark watched" />}>
                <div className="video-list">{topic.videos.map((v) => <a key={v.url} href={v.url} target="_blank" rel="noreferrer" className="video-card"><strong>{v.title}</strong><span className="muted">{v.creator}</span></a>)}</div>
            </Section>}

            <Section title="Notes"><textarea value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => saveNote(topic.id, note)} placeholder="Capture assumptions, mistakes, and trade-offs…" /><p className="muted text-xs">Saved locally on blur</p></Section>

            {topic.revisionCheatSheet.length > 0 && <Section title="Revision" action={<ToggleButton active={p.revision} onClick={() => setFlag(topic.id, "revision", !p.revision)} labelOn="✓ Revised" labelOff="Mark revised" />}>
                <ul className="cheat-sheet-list">{topic.revisionCheatSheet.map((r) => <li key={r}>{r}</li>)}</ul>
            </Section>}

            <Section title="Assessment"><AssessmentQuiz topic={topic} progress={p} onSubmit={(score, answers) => submitAssessment(topic.id, score, answers)} onConfidence={(v) => setConfidence(topic.id, v)} /></Section>

            <div className="lesson-nav">
                <button className="btn-ghost" disabled={idx <= 0} onClick={() => navigate(`/system-design/topic/${topics[idx - 1].id}`)}>← Previous</button>
                <button className="btn-primary" disabled={idx >= topics.length - 1} onClick={() => navigate(`/system-design/topic/${topics[idx + 1].id}`)}>Next topic →</button>
            </div>
        </main>
    </div>;
}

function ToggleButton({ active, onClick, labelOn, labelOff }) { return <button className={active ? "btn-ghost" : "btn-sm"} onClick={onClick}>{active ? labelOn : labelOff}</button>; }

function ApplicationBlock({ application }) {
    const a = application;
    return <>
        {a.whenToUse.length > 0 && <><h3>When to use</h3><ul>{a.whenToUse.map((x) => <li key={x}>{x}</li>)}</ul></>}
        {a.whenNotToUse.length > 0 && <><h3>When not to use</h3><ul>{a.whenNotToUse.map((x) => <li key={x}>{x}</li>)}</ul></>}
        {a.comparisons.length > 0 && <><h3>Comparisons</h3><ul>{a.comparisons.map((c) => <li key={c.vs}><strong>vs {c.vs}:</strong> {c.note}</li>)}</ul></>}
        {(a.advantages.length > 0 || a.disadvantages.length > 0) && <div className="board-grid two-col">
            {a.advantages.length > 0 && <div className="board-card"><strong>Advantages</strong><ul>{a.advantages.map((x) => <li key={x}>{x}</li>)}</ul></div>}
            {a.disadvantages.length > 0 && <div className="board-card"><strong>Disadvantages</strong><ul>{a.disadvantages.map((x) => <li key={x}>{x}</li>)}</ul></div>}
        </div>}
        {a.tradeoffs.length > 0 && <><h3>Trade-offs</h3><ul>{a.tradeoffs.map((x) => <li key={x}>{x}</li>)}</ul></>}
        {a.commonMistakes.length > 0 && <><h3>Common mistakes</h3><ul>{a.commonMistakes.map((x) => <li key={x}>{x}</li>)}</ul></>}
    </>;
}

const STEP_ORDER = [["think", "Think"], ["attempt", "Attempt"], ["hint", "Hint"], ["solution", "Solution"], ["explanation", "Explanation"]];
function PracticeStepper({ practice }) {
    const [revealed, setRevealed] = useState(2); // Think + Attempt shown immediately
    const steps = STEP_ORDER.filter(([key]) => practice[key]);
    return <div className="practice-stepper">
        {steps.slice(0, revealed).map(([key, label]) => <div className="practice-step" key={key}><span className="chip chip-accent">{label}</span><p>{practice[key]}</p></div>)}
        {revealed < steps.length && <button className="btn-sm" onClick={() => setRevealed((r) => r + 1)}>Show {steps[revealed][1]} →</button>}
    </div>;
}

function InterviewQuestions({ questions, answers }) {
    const [tab, setTab] = useState("beginner");
    const tabs = [["beginner", "Beginner"], ["intermediate", "Intermediate"], ["advanced", "Advanced"]].filter(([key]) => questions[key].length > 0);
    const qa = (level, q, i) => (
        <details className="sd-qa" key={q}>
            <summary>{q}</summary>
            <div className="sd-qa-answer"><Markdown>{(answers && answers[level] && answers[level][i]) || "Answer coming soon."}</Markdown></div>
        </details>
    );
    return <div>
        <div className="tab-row">{tabs.map(([key, label]) => <button key={key} className={`tab-btn ${tab === key ? "active" : ""}`} onClick={() => setTab(key)}>{label}</button>)}</div>
        <div className="question-card">{questions[tab].map((q, i) => qa(tab, q, i))}</div>
        {questions.followUps.length > 0 && <><h3>Interview follow-ups</h3><div className="question-card">{questions.followUps.map((q, i) => qa("followUps", q, i))}</div></>}
    </div>;
}

function AssessmentQuiz({ topic, progress, onSubmit, onConfidence }) {
    const questions = topic.assessment.questions;
    const [answers, setAnswers] = useState(Array(questions.length).fill(null));
    const [submitted, setSubmitted] = useState(progress.assessment.attempted);
    const choose = (qIdx, optIdx) => setAnswers((a) => a.map((v, i) => (i === qIdx ? optIdx : v)));
    const submit = () => {
        const correct = questions.filter((q, i) => answers[i] === q.correctIndex).length;
        const score = Math.round((correct / questions.length) * 100);
        onSubmit(score, answers);
        setSubmitted(true);
    };
    return <div className="quiz-block">
        {questions.map((q, qi) => <div className="quiz-question" key={q.q}>
            <p><strong>{qi + 1}. {q.q}</strong></p>
            <div className="quiz-options">{q.options.map((opt, oi) => <button key={opt} className={`quiz-option ${answers[qi] === oi ? "selected" : ""} ${submitted ? (oi === q.correctIndex ? "correct" : answers[qi] === oi ? "incorrect" : "") : ""}`} disabled={submitted} onClick={() => choose(qi, oi)}>{opt}</button>)}</div>
            {submitted && <p className="muted quiz-explanation">{q.explanation}</p>}
        </div>)}
        {!submitted ? <button className="btn-primary" disabled={answers.includes(null)} onClick={submit}>Submit assessment</button> : <>
            <p className="quiz-result">Score: {progress.assessment.score}%</p>
            <div className="confidence-row"><span className="muted">How confident do you feel now?</span>{[1, 2, 3, 4, 5].map((v) => <button key={v} className={`confidence-btn ${progress.confidence === v ? "active" : ""}`} onClick={() => onConfidence(v)}>{v}</button>)}</div>
        </>}
    </div>;
}

export function SystemDesignWorkspace() {
    const { getProgress, saveNote } = useSystemDesign();
    const scratch = getProgress("workspace-scratch");
    const [mode, setMode] = useState("HLD"); const [selected, setSelected] = useState(designProblems[0]); const [notes, setNotes] = useState(scratch.notes || "");
    const options = designProblems.filter((p) => p.type === mode); useEffect(() => setSelected(options[0]), [mode]);
    if (!selected) return <div className="page-shell workspace-page"><p className="muted">No {mode} case studies published yet.</p></div>;
    return <div className="page-shell workspace-page"><div className="section-head"><div><p className="eyebrow">Interview whiteboard</p><h1 className="page-title">System Design Workspace</h1><p className="lede">Turn a prompt into a defendable design. Everything here is a scratchpad, not a code submission.</p></div><Link to="/system-design/interview" className="btn-primary">Timed interview →</Link></div><div className="workspace-toolbar"><div className="tab-row">{["HLD", "LLD"].map((x) => <button key={x} className={`tab-btn ${mode === x ? "active" : ""}`} onClick={() => setMode(x)}>{x} mode</button>)}</div><select className="filter-select" value={selected.id} onChange={(e) => setSelected(designProblems.find((p) => p.id === e.target.value))}>{options.map((p) => <option key={p.id} value={p.id}>{p.problem}</option>)}</select></div><div className="workspace-layout"><aside className="panel workspace-prompt"><div className="panel-header"><div><span className="chip chip-accent">{selected.type} · {selected.difficulty}</span><h2>{selected.problem}</h2></div></div><h3>Problem</h3><p>{selected.solution}</p><h3>Requirements</h3><ul>{selected.requirements.map((x) => <li key={x}>{x}</li>)}</ul><h3>Expected concepts</h3><div className="chip-row">{selected.expectedConcepts.map((x) => <span className="chip" key={x}>{x}</span>)}</div></aside><main className="workspace-board"><div className="board-grid">{(mode === "HLD" ? ["Requirements", "Capacity", "Components", "APIs", "Database", "Cache / Queue", "Scaling", "Trade-offs"] : ["Problem", "Classes", "Interfaces", "Methods", "UML", "Patterns", "Java implementation", "Extensibility"]).map((label) => <div className="board-card" key={label}><strong>{label}</strong><span>+ add notes</span></div>)}</div><textarea className="workspace-notes" value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => saveNote("workspace-scratch", notes)} placeholder="Draw your architecture in words: arrows, boundaries, data ownership, failure paths…" /><div className="board-footer"><span className="muted">Hint: {selected.hints[0]}</span><span className="muted">Autosave on blur</span></div></main></div></div>;
}

export function SystemDesignInterview() {
    const { addMockScore } = useSystemDesign(); const [seconds, setSeconds] = useState(45 * 60); const [score, setScore] = useState(68); const [submitted, setSubmitted] = useState(false); const problem = useMemo(() => designProblems[Math.floor(Math.random() * designProblems.length)], []);
    useEffect(() => { if (submitted || seconds <= 0) return undefined; const id = setInterval(() => setSeconds((s) => s - 1), 1000); return () => clearInterval(id); }, [submitted, seconds]);
    const finish = () => { setSubmitted(true); addMockScore(Number(score)); };
    if (!problem) return <div className="page-shell interview-mode"><p className="muted">No case studies published yet.</p></div>;
    return <div className="page-shell interview-mode"><div className="section-head"><div><p className="eyebrow">System Design Interview · 45 minutes</p><h1 className="page-title">{problem.problem}</h1><p className="lede">Move through requirements, capacity, architecture, data, scaling, failures, trade-offs, and detailed design.</p></div><div className="timer">{String(Math.floor(seconds / 60)).padStart(2, "0")}:{String(seconds % 60).padStart(2, "0")}</div></div>{submitted ? <div className="readiness-card"><p className="eyebrow">Final evaluation</p><h2>System Design Readiness Score</h2><strong>{score}/100</strong><p className="muted">You completed the simulation. Review the weak areas below and repeat with a new prompt.</p><Link className="btn-primary" to="/system-design">Return to roadmap</Link></div> : <><div className="interview-flow">{["Problem", "Requirements", "Capacity Estimation", "High-Level Architecture", "API Design", "Database Design", "Scaling", "Failure Scenarios", "Trade-offs", "LLD / Detailed Design", "Final Evaluation"].map((x, i) => <div className="flow-step" key={x}><span>{i + 1}</span>{x}</div>)}</div><div className="interview-work"><textarea placeholder="Your answer, assumptions, diagrams, and trade-offs…" /><aside className="panel self-eval"><h2>Self-evaluation</h2>{["Requirement gathering", "HLD", "LLD", "Scalability", "Trade-offs", "OOP", "Design patterns", "Communication"].map((x) => <label key={x}>{x}<input type="range" min="0" max="100" defaultValue="65" /></label>)}<label>Overall score<input type="number" min="0" max="100" value={score} onChange={(e) => setScore(e.target.value)} /></label><button className="btn-primary" onClick={finish}>Submit final evaluation</button></aside></div></>}</div>;
}
