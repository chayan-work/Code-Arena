import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { SHEETS, getSheet } from "../content/cheatSheets";
import Markdown from "../components/Markdown";

const load = (key, fallback) => {
    try { const raw = window.localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
};
const save = (key, value) => { try { window.localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ } };

export function CheatSheetIndex() {
    return (
        <div className="page-shell">
            <p className="eyebrow">Revision</p>
            <h1 className="page-title">Interview Cheat Sheets</h1>
            <p className="lede">One sheet per module: concepts, internals, comparisons, rules, code, a leveled question bank, scenarios, a 5-minute revision and a one-page sheet, plus flashcards and a self-assessment you can track.</p>
            <div className="cs-grid">
                {SHEETS.map((s) => (
                    <Link key={s.id} to={`/cheat-sheets/${s.id}`} className="panel cs-card">
                        <span className="chip chip-accent">{s.module}</span>
                        <h2>{s.title}</h2>
                        <p className="muted">{s.blurb}</p>
                        <small className="muted">{s.sections.length} sections · {s.flashcards.length} flashcards · about {s.minutes} min</small>
                    </Link>
                ))}
            </div>
        </div>
    );
}

const VIEWS = [["full", "Full sheet"], ["quick", "⚡ Quick revision"], ["cards", "Flashcards"], ["check", "Self-assessment"]];

export function CheatSheetDetail() {
    const { sheetId } = useParams();
    const sheet = getSheet(sheetId);
    const [view, setView] = useState("full");
    useEffect(() => { setView("full"); window.scrollTo(0, 0); }, [sheetId]);

    if (!sheet) {
        return <div className="page-shell"><p className="muted">Cheat sheet not found.</p><Link to="/cheat-sheets" className="btn-sm">← All cheat sheets</Link></div>;
    }
    const idx = SHEETS.findIndex((s) => s.id === sheet.id);
    const prev = SHEETS[idx - 1], next = SHEETS[idx + 1];

    return (
        <div className="page-shell cs-page">
            <Link to="/cheat-sheets" className="muted">← All cheat sheets</Link>
            <p className="eyebrow">{sheet.module}</p>
            <h1 className="page-title">{sheet.title}</h1>
            <p className="lede">{sheet.blurb}</p>
            <div className="tab-row cs-tabs">
                {VIEWS.map(([key, label]) => <button key={key} type="button" className={`tab-btn ${view === key ? "active" : ""}`} onClick={() => setView(key)}>{label}</button>)}
            </div>

            {(view === "full" || view === "quick") && <SectionsView sheet={sheet} view={view} />}
            {view === "cards" && <Flashcards sheet={sheet} />}
            {view === "check" && <Checklist sheet={sheet} />}

            <div className="cs-nav">
                {prev ? <Link className="btn-sm" to={`/cheat-sheets/${prev.id}`}>← {prev.title}</Link> : <span />}
                {next ? <Link className="btn-sm" to={`/cheat-sheets/${next.id}`}>{next.title} →</Link> : <span />}
            </div>
        </div>
    );
}

function SectionsView({ sheet, view }) {
    const sections = sheet.sections.filter((s) => s.view === view);
    const go = (id) => { const el = document.getElementById(`cs-${id}`); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); };
    return (
        <div className="cs-layout">
            <aside className="panel cs-toc">
                <p className="panel-label">Sections</p>
                {sections.map((s) => <button key={s.id} type="button" className="cs-toc-item" onClick={() => go(s.id)}><span>{s.no}</span>{s.title}</button>)}
            </aside>
            <div className="cs-content">
                {sections.map((s) => (
                    <section key={s.id} id={`cs-${s.id}`} className="panel cs-section">
                        <h2><span className="cs-no">{s.no}</span>{s.title}</h2>
                        <SectionBody section={s} />
                    </section>
                ))}
            </div>
        </div>
    );
}

function SectionBody({ section }) {
    if (section.type === "qa") {
        return section.groups.map((g) => (
            <div key={g.title} className="cs-group">
                <h3>{g.title}</h3>
                {g.items.map((it) => (
                    <details key={it.q} className="cs-qa">
                        <summary>🎯 {it.q}</summary>
                        <div className="cs-qa-body">
                            <Markdown>{it.a}</Markdown>
                            {it.follow && it.follow.length > 0 && <p className="cs-follow"><strong>Follow-ups:</strong> {it.follow.join(" · ")}</p>}
                        </div>
                    </details>
                ))}
            </div>
        ));
    }
    if (section.type === "scenarios") {
        return section.items.map((it) => (
            <details key={it.title} className="cs-qa">
                <summary>🔧 {it.title}</summary>
                <div className="cs-qa-body"><Markdown>{it.body}</Markdown></div>
            </details>
        ));
    }
    return <Markdown>{section.body}</Markdown>;
}

function Flashcards({ sheet }) {
    const key = `cs:${sheet.id}:known`;
    const [order, setOrder] = useState(() => sheet.flashcards.map((_, i) => i));
    const [pos, setPos] = useState(0);
    const [show, setShow] = useState(false);
    const [known, setKnown] = useState(() => load(key, []));
    const card = sheet.flashcards[order[pos]];
    const step = (d) => { setShow(false); setPos((p) => (p + d + order.length) % order.length); };
    const shuffle = () => { setOrder((o) => [...o].sort(() => Math.random() - 0.5)); setPos(0); setShow(false); };
    const mark = (isKnown) => {
        const id = order[pos];
        const nextKnown = isKnown ? Array.from(new Set([...known, id])) : known.filter((x) => x !== id);
        setKnown(nextKnown); save(key, nextKnown); step(1);
    };
    const isKnown = known.includes(order[pos]);
    return (
        <div className="panel cs-cards">
            <div className="cs-cards-head">
                <span className="chip">Card {pos + 1} / {order.length}</span>
                <span className="chip chip-accent">{known.length} known</span>
                <button type="button" className="btn-sm" onClick={shuffle}>Shuffle</button>
                <button type="button" className="btn-sm" onClick={() => { setKnown([]); save(key, []); }}>Reset progress</button>
            </div>
            <div className={`cs-card-face ${isKnown ? "known" : ""}`}>
                <p className="eyebrow">Question</p>
                <div className="cs-card-q"><Markdown>{card.q}</Markdown></div>
                {show ? <><p className="eyebrow">Answer</p><div className="cs-card-a"><Markdown>{card.a}</Markdown></div></> : <button type="button" className="btn-primary btn-sm" onClick={() => setShow(true)}>Show answer</button>}
            </div>
            <div className="cs-cards-actions">
                <button type="button" className="btn-sm" onClick={() => step(-1)}>← Previous</button>
                <button type="button" className="btn-sm" onClick={() => mark(false)}>Again</button>
                <button type="button" className="btn-sm" onClick={() => mark(true)}>Knew it ✓</button>
                <button type="button" className="btn-sm" onClick={() => step(1)}>Next →</button>
            </div>
        </div>
    );
}

function Checklist({ sheet }) {
    const key = `cs:${sheet.id}:check`;
    const [done, setDone] = useState(() => load(key, {}));
    const toggle = (id) => { const n = { ...done, [id]: !done[id] }; setDone(n); save(key, n); };
    const all = useMemo(() => Object.entries(sheet.checklist).flatMap(([lvl, items]) => items.map((t, i) => `${lvl}:${i}`)), [sheet]);
    const count = all.filter((id) => done[id]).length;
    return (
        <div className="cs-check">
            <div className="panel cs-progress">
                <strong>{count} / {all.length}</strong> checked
                <div className="mini-bar"><span style={{ width: `${all.length ? (count / all.length) * 100 : 0}%` }} /></div>
            </div>
            {Object.entries(sheet.checklist).map(([lvl, items]) => {
                const lvlDone = items.filter((_, i) => done[`${lvl}:${i}`]).length;
                return (
                    <div key={lvl} className="panel cs-section">
                        <h2>{lvl} <small className="muted">{lvlDone}/{items.length}</small></h2>
                        <ul className="cs-checklist">
                            {items.map((t, i) => (
                                <li key={t}><label><input type="checkbox" checked={!!done[`${lvl}:${i}`]} onChange={() => toggle(`${lvl}:${i}`)} /> <span>{t}</span></label></li>
                            ))}
                        </ul>
                    </div>
                );
            })}
        </div>
    );
}
