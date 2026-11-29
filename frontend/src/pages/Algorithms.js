import "../algorithms.css";
import React, { useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import catalog from "../content/algorithms/catalog.json";
import { algorithmDetails } from "../content/algorithms/details";
import AlgorithmVisualizer from "../components/AlgorithmVisualizer";

const algorithms = algorithmDetails;
const bySlug = Object.fromEntries(algorithms.map((algorithm) => [algorithm.slug, algorithm]));
const progressKey = "code-arena-algorithm-progress";
const practiceKey = "code-arena-algorithm-practice";
const difficultyOrder = { Easy: 0, Medium: 1, Hard: 2 };

// An algorithm can sit in several categories (e.g. Tree DP); breadcrumbs use the first one.
const categoryOf = (slug) => catalog.categories.find((category) => category.algorithms.includes(slug));
const uniqueProblems = (algorithm) => {
    const seen = new Map();
    algorithm.variants.forEach((variant) => variant.practice.forEach((problem) => {
        if (!seen.has(problem.url)) seen.set(problem.url, { ...problem, variants: [] });
        seen.get(problem.url).variants.push(variant.name);
    }));
    return [...seen.values()].sort((a, b) => (difficultyOrder[a.difficulty] ?? 3) - (difficultyOrder[b.difficulty] ?? 3));
};
const problemCount = (algorithm) => uniqueProblems(algorithm).length;
const totalProblems = new Set(algorithms.flatMap((algorithm) => algorithm.variants.flatMap((variant) => variant.practice.map((problem) => problem.url)))).size;

function useStoredState(key) {
    const [state, setState] = useState(() => {
        try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
    });
    const update = (next) => setState((current) => {
        const value = typeof next === "function" ? next(current) : next;
        try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
        return value;
    });
    return [state, update];
}
const useProgress = () => useStoredState(progressKey);
const usePractice = () => useStoredState(practiceKey);

export function AlgorithmKnowledgeBase() {
    const [query, setQuery] = useState("");
    const [params] = useSearchParams();
    const categoryId = params.get("category");
    const activeCategory = catalog.categories.find((category) => category.id === categoryId);
    const [progress, setProgress] = useProgress();
    const result = useMemo(() => {
        const normalized = query.trim().toLowerCase();
        const scoped = activeCategory ? activeCategory.algorithms.map((slug) => bySlug[slug]).filter(Boolean) : algorithms;
        if (!normalized) return scoped;
        return scoped.filter((algorithm) => [algorithm.title, algorithm.category, algorithm.summary, ...algorithm.patterns, ...algorithm.variants.flatMap((variant) => [variant.name, variant.idea, ...variant.practice.map((problem) => problem.title)])].join(" ").toLowerCase().includes(normalized));
    }, [query, activeCategory]);
    const showCards = Boolean(query || categoryId);
    const completed = Object.values(progress).filter(Boolean).length;
    const toggle = (slug) => setProgress((current) => ({ ...current, [slug]: !current[slug] }));
    const variantTotal = algorithms.reduce((sum, algorithm) => sum + algorithm.variants.length, 0);

    return <div className="knowledge-shell"><KnowledgeSidebar query={query} setQuery={setQuery} progress={progress} />
        <main className="knowledge-main">
            <section className="knowledge-hero"><div><p className="eyebrow">Algorithms & Data Structures</p><h1>Think in patterns. <span>See the algorithm.</span></h1><p className="lede">A visual, interview-focused knowledge base. Learn the invariant, step through it, then practice every variant with hand-picked problems.</p><div className="knowledge-actions"><Link to="/algorithms/roadmap" className="btn-primary">Open learning roadmap →</Link><Link to="/problems" className="btn-ghost">Practice problems</Link></div></div><div className="knowledge-hero-orbit"><div className="orbit-ring ring-one" /><div className="orbit-ring ring-two" /><span className="orbit-core">O(n)</span><span className="orbit-chip chip-one">intuition</span><span className="orbit-chip chip-two">patterns</span><span className="orbit-chip chip-three">dry run</span></div></section>
            <section className="knowledge-metrics"><Metric label="Algorithms" value={algorithms.length} hint="each fully written up" /><Metric label="Variants" value={variantTotal} hint="every one with practice" /><Metric label="Practice problems" value={totalProblems} hint="curated, linked" /><Metric label="Your progress" value={`${completed}/${algorithms.length}`} hint="tracked locally" /></section>
            <section className="knowledge-section"><div className="knowledge-section-head"><div><p className="eyebrow">Browse the library</p><h2>{query ? `Results for “${query}”` : activeCategory?.name || "Choose a concept to start"}</h2></div><span className="muted">{showCards ? `${result.length} topics` : `${catalog.categories.length} categories`}</span></div>
                {showCards ? <div className="algorithm-grid search-results">{result.map((algorithm) => <AlgorithmCard key={algorithm.slug} algorithm={algorithm} done={!!progress[algorithm.slug]} onToggle={() => toggle(algorithm.slug)} />)}</div> : <div className="category-grid">{catalog.categories.map((category) => <CategoryCard key={category.id} category={category} />)}</div>}
            </section>
            <section className="knowledge-section featured-section"><div className="knowledge-section-head"><div><p className="eyebrow">Start here</p><h2>High-signal interview patterns</h2></div><Link to="/algorithms/roadmap" className="text-link">See roadmap →</Link></div><div className="algorithm-grid">{["two-pointers", "sliding-window", "dijkstra", "tree-dfs", "knapsack-01", "union-find"].map((slug) => bySlug[slug]).map((algorithm) => <AlgorithmCard key={algorithm.slug} algorithm={algorithm} done={!!progress[algorithm.slug]} onToggle={() => toggle(algorithm.slug)} />)}</div></section>
        </main></div>;
}

export function AlgorithmDetail() {
    const { slug } = useParams();
    const algorithm = bySlug[slug] || algorithms[0];
    const [progress, setProgress] = useProgress();
    const [solved, setSolved] = usePractice();
    const [codeTab, setCodeTab] = useState("Java");
    const [aiPrompt, setAiPrompt] = useState("");
    const [aiMessage, setAiMessage] = useState("");
    const category = categoryOf(algorithm.slug);
    const related = (category?.algorithms || []).filter((item) => item !== algorithm.slug && bySlug[item]).slice(0, 5).map((item) => bySlug[item]);
    const problems = useMemo(() => uniqueProblems(algorithm), [algorithm]);
    const solvedCount = problems.filter((problem) => solved[problem.url]).length;
    const toggleSolved = (url) => setSolved((current) => ({ ...current, [url]: !current[url] }));
    const flow = catalog.studyFlow;
    const kicker = (index) => <SectionKicker index={index} text={flow[index]} />;

    const askAi = () => {
        const prompt = aiPrompt.trim() || `Explain ${algorithm.title} like I'm 10. Include a dry run and compare it with the brute-force approach.`;
        navigator.clipboard?.writeText(`${prompt}\n\nContext: ${algorithm.title} — ${algorithm.summary}`);
        setAiMessage("Context prompt copied. Connect your OpenAI endpoint to turn this into a live tutor.");
    };

    return <div className="knowledge-shell"><KnowledgeSidebar progress={progress} /><main className="knowledge-main detail-main">
        <div className="breadcrumb"><Link to="/algorithms">Knowledge Base</Link><span>/</span><Link to={`/algorithms?category=${category?.id || ""}`}>{category?.name || algorithm.category}</Link><span>/</span><strong>{algorithm.title}</strong></div>
        <section className="detail-hero"><div><div className="detail-tags"><span className="tag tag-accent">{algorithm.level}</span><span className="tag">{category?.name || algorithm.category}</span><span className="tag">{algorithm.variants.length} variants</span><span className="tag">{problems.length} problems</span></div><h1>{algorithm.title}</h1><p className="lede">{algorithm.summary}</p><div className="detail-actions"><button type="button" className={`btn-primary ${progress[algorithm.slug] ? "is-done" : ""}`} onClick={() => setProgress((current) => ({ ...current, [algorithm.slug]: !current[algorithm.slug] }))}>{progress[algorithm.slug] ? "✓ Marked studied" : "Mark as studied"}</button><a href="#section-9" className="btn-ghost">Jump to practice ↓</a></div></div><div className="complexity-hero"><span>At a glance</span><strong>{algorithm.complexity.worst}</strong><small>time · {algorithm.complexity.space} space</small></div></section>
        <div className="detail-layout"><article className="detail-content">
            {kicker(0)}
            <section className="content-panel"><h2>What is {algorithm.title}?</h2><p>{algorithm.overview}</p><div className="use-case-grid"><MiniCard title="Why it exists" text={algorithm.why} /><MiniCard title="Real-world use" text={algorithm.realWorld} /><MiniCard title="Recognition cue" text={algorithm.patterns[0]} /></div></section>

            {kicker(1)}
            <section className="content-panel intuition-panel"><div className="intuition-copy"><h2>See the invariant before the code</h2><p>{algorithm.intuition}</p></div><div className="intuition-badge"><span>Invariant</span><strong>{algorithm.invariant}</strong></div></section>

            {kicker(2)}
            <section className="compare-grid"><div className="content-panel compare-card brute"><span className="panel-label">Brute force</span><h3>{algorithm.bruteForce.complexity}</h3><p>{algorithm.bruteForce.approach}</p></div><div className="compare-arrow">→</div><div className="content-panel compare-card optimized"><span className="panel-label">Optimized</span><h3>{algorithm.optimized.complexity}</h3><p>{algorithm.optimized.approach}</p><b>Why it works: {algorithm.optimized.proof}</b></div></section>

            {kicker(3)}
            <AlgorithmVisualizer type={algorithm.visualizer} title={`${algorithm.title} · step-by-step`} />

            {kicker(4)}
            <section className="content-panel"><ComplexityTable complexity={algorithm.complexity} /><div className="complexity-note"><span className="pulse-dot" />Interview habit: state the complexity before you code, then explain what creates it.</div></section>

            {kicker(5)}
            <section className="variant-grid">{algorithm.variants.map((variant, index) => {
                const done = variant.practice.filter((problem) => solved[problem.url]).length;
                return <div className="variant-card" key={variant.name}><div className="variant-head"><span className="variant-index">{String(index + 1).padStart(2, "0")}</span><span className="muted">{done}/{variant.practice.length} solved</span></div><h3>{variant.name}</h3><p>{variant.idea}</p><dl className="variant-meta"><div><dt>Use it when</dt><dd>{variant.whenToUse}</dd></div><div><dt>Cost</dt><dd>{variant.complexity}</dd></div></dl><div className="variant-practice"><span className="panel-label">Practice this variant</span>{variant.practice.map((problem) => <ProblemRow key={problem.url} problem={problem} solved={!!solved[problem.url]} onToggle={() => toggleSolved(problem.url)} compact />)}</div></div>;
            })}</section>

            {kicker(6)}
            <section className="content-panel"><div className="pattern-banner"><span className="pattern-icon">⌁</span><div><h2>Recognition patterns</h2><p className="muted">When you see these signals, reach for {algorithm.title}.</p></div></div><div className="pattern-list">{algorithm.patterns.map((pattern) => <div key={pattern}><strong>{pattern}</strong><span>Ask: what repeats, what is dominated, and what can move only forward?</span></div>)}</div></section>

            {kicker(7)}
            <CodePanel algorithm={algorithm} tab={codeTab} setTab={setCodeTab} />

            {kicker(8)}
            <section className="content-panel practice-hub"><div className="practice-summary"><div><h2>{problems.length} problems, easiest first</h2><p className="muted">Each problem is tied to the variant(s) it trains. Tick them off as you solve them — progress is saved in this browser.</p></div><div className="practice-meter"><strong>{solvedCount}/{problems.length}</strong><span>solved</span></div></div><div className="practice-list">{problems.map((problem, index) => <ProblemRow key={problem.url} index={index + 1} problem={problem} solved={!!solved[problem.url]} onToggle={() => toggleSolved(problem.url)} />)}</div></section>

            {kicker(9)}
            <section className="revision-sheet"><div><span className="eyebrow">One-minute recall</span><h2>{algorithm.title} in the interview</h2></div><ul>{algorithm.revision.map((note) => <li key={note}>{note}</li>)}</ul><div className="pitfalls"><span className="eyebrow">Common mistakes</span><ul>{algorithm.mistakes.map((note) => <li key={note}>{note}</li>)}</ul></div></section>

            <div className="section-kicker">Ask the tutor</div>
            <section className="ai-panel"><div><span className="eyebrow">AI-assisted explanations</span><h2>Ask about {algorithm.title}</h2><p>Use the knowledge-base context to generate a kid-friendly explanation, comparison, dry run, or practice set.</p></div><div className="ai-form"><input value={aiPrompt} onChange={(event) => setAiPrompt(event.target.value)} placeholder={`Explain ${algorithm.title} like I'm 10…`} /><button type="button" className="btn-primary" onClick={askAi}>Prepare prompt</button>{aiMessage && <small className="muted">{aiMessage}</small>}</div></section>
        </article>
        <aside className="detail-aside"><div className="aside-card"><span className="eyebrow">In this page</span>{flow.map((item, index) => <a href={`#section-${index + 1}`} key={item}>{String(index + 1).padStart(2, "0")} {item}</a>)}</div><div className="aside-card"><span className="eyebrow">Related concepts</span>{related.map((item) => <Link to={`/algorithms/${item.slug}`} key={item.slug}>{item.title}<span>→</span></Link>)}</div></aside></div>
    </main></div>;
}

export function AlgorithmRoadmap() {
    const [progress] = useProgress();
    const stages = [
        { title: "Foundations", detail: "Arrays, hashing, searching, strings, and recursion", items: ["two-pointers", "sliding-window", "prefix-sum", "hash-map-patterns", "binary-search", "sorting", "recursion-basics", "bit-tricks"] },
        { title: "Core structures", detail: "Lists, stacks, queues, trees, heaps", items: ["reverse-linked-list", "cycle-detection", "merge-linked-lists", "monotonic-stack", "min-stack", "tree-dfs", "tree-bfs", "bst-search", "heap-priority-queue", "trie-matching"] },
        { title: "Optimization", detail: "DP, greedy, backtracking, and matching", items: ["kadane", "linear-dp", "knapsack-01", "unbounded-knapsack", "lis", "lcs", "grid-dp", "interval-scheduling", "activity-selection", "permutations", "subsets-combinations", "n-queens", "kmp"] },
        { title: "Graphs", detail: "Traversal, shortest paths, spanning trees, ordering", items: ["graph-bfs", "graph-dfs", "bipartite-check", "topological-sort", "dijkstra", "bellman-ford", "floyd-warshall", "mst", "union-find"] },
        { title: "Advanced systems", detail: "Range queries, advanced DP, and tree/graph decomposition", items: ["fenwick-tree", "segment-tree", "sparse-table", "lowest-common-ancestor", "tree-dp", "interval-dp", "bitmask-dp", "digit-dp", "scc", "bridges-articulation", "heavy-light-decomposition", "huffman-coding", "sudoku", "manacher", "number-theory"] },
    ];
    return <div className="knowledge-shell"><KnowledgeSidebar progress={progress} /><main className="knowledge-main"><div className="breadcrumb"><Link to="/algorithms">Knowledge Base</Link><span>/</span><strong>Learning roadmap</strong></div><section className="roadmap-hero"><p className="eyebrow">Dependency graph</p><h1>From first invariant to advanced graph thinking.</h1><p className="lede">Move through the concepts in order, but jump to any node whenever an interview exposes a weak spot.</p></section><div className="roadmap-flow">{stages.map((stage, stageIndex) => <section className="roadmap-stage" key={stage.title}><div className="stage-marker">0{stageIndex + 1}</div><div><p className="eyebrow">Stage {stageIndex + 1}</p><h2>{stage.title}</h2><p className="muted">{stage.detail}</p><div className="roadmap-nodes">{stage.items.map((slug) => <Link className={`roadmap-node ${progress[slug] ? "node-complete" : ""}`} to={`/algorithms/${slug}`} key={slug}><span>{progress[slug] ? "✓" : "○"}</span>{bySlug[slug].title}</Link>)}</div></div>{stageIndex < stages.length - 1 && <span className="stage-connector">↓</span>}</section>)}</div></main></div>;
}

function KnowledgeSidebar({ query = "", setQuery, progress = {} }) {
    return <aside className="knowledge-sidebar"><div className="knowledge-sidebar-brand"><span className="brand-orb">⌬</span><div><strong>Algorithm KB</strong><small>Code Arena</small></div></div>{setQuery && <div className="kb-search"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search concepts, variants, problems…" /></div>}<nav className="kb-nav"><Link to="/algorithms" className="kb-home-link">⌂ Overview</Link>{catalog.categories.map((category) => <div className="kb-category" key={category.id}><span>{category.name}</span>{category.algorithms.slice(0, 3).map((slug) => bySlug[slug] ? <Link to={`/algorithms/${slug}`} key={slug}>{bySlug[slug].title}</Link> : null)}{category.algorithms.length > 3 && <Link to={`/algorithms?category=${category.id}`}><small>+ {category.algorithms.length - 3} more</small></Link>}</div>)}</nav><Link to="/algorithms/roadmap" className="kb-roadmap-link"><span>↗</span><div><strong>Learning roadmap</strong><small>{Object.values(progress).filter(Boolean).length} concepts studied</small></div></Link></aside>;
}

function CategoryCard({ category }) { return <Link to={`/algorithms?category=${category.id}`} className="kb-category-card"><div className="category-icon">{category.name.slice(0, 1)}</div><div><h3>{category.name}</h3><p>{category.description}</p><small>{category.algorithms.length} concepts <span>→</span></small></div></Link>; }
function AlgorithmCard({ algorithm, done, onToggle }) { return <article className={`algorithm-card ${done ? "card-done" : ""}`}><div className="algorithm-card-top"><span className="tag">{algorithm.category}</span><button type="button" className="check-button" onClick={onToggle} aria-label="Toggle studied">{done ? "✓" : "○"}</button></div><Link to={`/algorithms/${algorithm.slug}`}><h3>{algorithm.title}</h3><p>{algorithm.summary}</p></Link><div className="algorithm-card-bottom"><span>{algorithm.complexity.worst}</span><span>{algorithm.variants.length} variants · {problemCount(algorithm)} problems</span></div></article>; }
function Metric({ label, value, hint }) { return <div className="kb-metric"><span>{label}</span><strong>{value}</strong><small>{hint}</small></div>; }
function SectionKicker({ index, text }) { return <div className="section-kicker" id={`section-${index + 1}`}>{String(index + 1).padStart(2, "0")} · {text}</div>; }
function MiniCard({ title, text }) { return <div className="mini-card"><strong>{title}</strong><p>{text}</p></div>; }
function ComplexityTable({ complexity }) { return <table className="complexity-table"><thead><tr><th>Case</th><th>Time</th><th>Space</th></tr></thead><tbody><tr><td>Best</td><td>{complexity.best}</td><td>{complexity.space}</td></tr><tr><td>Average</td><td>{complexity.average}</td><td>{complexity.space}</td></tr><tr><td>Worst</td><td>{complexity.worst}</td><td>{complexity.space}</td></tr></tbody></table>; }

function ProblemRow({ problem, solved, onToggle, index, compact }) {
    return <div className={`practice-row ${compact ? "practice-row-compact" : ""} ${solved ? "practice-solved" : ""}`}>
        <button type="button" className="check-button" onClick={onToggle} aria-label={`Mark ${problem.title} as solved`}>{solved ? "✓" : "○"}</button>
        <div><strong>{index ? <span className="practice-number">{String(index).padStart(2, "0")}</span> : null}{problem.title}</strong><small>{problem.why}{!compact && problem.variants?.length ? ` · Trains: ${problem.variants.join("; ")}` : ""}</small></div>
        <div className="practice-actions"><span className={`difficulty difficulty-${problem.difficulty.toLowerCase()}`}>{problem.difficulty}</span><a href={problem.url} target="_blank" rel="noreferrer">Solve ↗</a></div>
    </div>;
}

function CodePanel({ algorithm, tab, setTab }) {
    const tabs = Object.keys(algorithm.code);
    return <section className="code-panel"><div className="code-tabs">{tabs.map((item) => <button type="button" key={item} className={tab === item ? "active" : ""} onClick={() => setTab(item)}>{item}</button>)}</div><pre><code>{algorithm.code[tab] || algorithm.code[tabs[0]]}</code></pre><div className="code-footer"><span>Commented implementation · dry-run friendly</span><span>{algorithm.complexity.worst} time · {algorithm.complexity.space} space</span></div></section>;
}
