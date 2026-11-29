import React, { useEffect, useMemo, useState } from "react";

const DEFAULT_VALUES = [4, 1, 7, 2, 6, 3, 9, 5];

export default function AlgorithmVisualizer({ type = "array", title = "Interactive walkthrough" }) {
    const [step, setStep] = useState(0);
    const [playing, setPlaying] = useState(false);
    const [speed, setSpeed] = useState(1);
    const total = type === "graph" ? 7 : type === "tree" ? 6 : type === "union-find" ? 5 : type === "dp" ? 8 : 7;

    useEffect(() => {
        if (!playing) return undefined;
        const timer = window.setInterval(() => {
            setStep((current) => {
                if (current >= total - 1) {
                    setPlaying(false);
                    return current;
                }
                return current + 1;
            });
        }, 1000 / speed);
        return () => window.clearInterval(timer);
    }, [playing, speed, total]);

    const message = useMemo(() => {
        const messages = {
            "two-pointers": ["Start with a pointer at each end.", "Compare the boundary values.", "Move the pointer that cannot improve the answer.", "The unknown region keeps shrinking.", "One candidate is fixed; continue inward.", "Pointers meet after one pass.", "Invariant preserved: no pair was skipped."],
            "sliding-window": ["Window is empty.", "Expand right to include a new value.", "Update the window state.", "Constraint is still valid.", "Shrink left while the constraint is violated.", "Record the best valid window.", "Every value entered and left once."],
            graph: ["Pick the source node.", "Add the frontier to the priority queue.", "Relax the cheapest outgoing edge.", "A shorter path was found.", "Mark the closest unsettled node.", "Repeat until the target is settled.", "Shortest-path invariant holds."],
            tree: ["Start at the root.", "Visit the left subtree.", "Return information from the left child.", "Visit the right subtree.", "Combine child results at the parent.", "Traversal complete."],
            "union-find": ["Each item starts in its own component.", "Find the root of the first item.", "Find the root of the second item.", "Attach the smaller tree below the larger root.", "Compress the path for future queries."],
            dp: ["Define the base state.", "Consider the first choice.", "Consider the skip choice.", "Reuse the best smaller state.", "Write the transition.", "Fill the next state.", "Read the final answer.", "State table complete."],
            array: ["Read the first element.", "Update the running state.", "Compare against the current best.", "Carry forward the useful aggregate.", "Discard dominated state.", "Update the answer.", "One linear scan complete."],
        };
        return messages[type]?.[step] || messages.array[step] || "Walk through the invariant.";
    }, [step, type]);

    return (
        <div className={`algo-visualizer visualizer-${type}`}>
            <div className="visualizer-topline">
                <div><span className="eyebrow">Interactive diagram</span><h3>{title}</h3></div>
                <span className="step-counter">Step {step + 1} / {total}</span>
            </div>
            <div className="visualizer-stage">
                {type === "graph" ? <GraphStage step={step} /> : type === "tree" ? <TreeStage step={step} /> : type === "union-find" ? <UnionFindStage step={step} /> : type === "dp" ? <DpStage step={step} /> : <ArrayStage type={type} step={step} />}
                <div className="visualizer-caption"><span className="pulse-dot" />{message}</div>
            </div>
            <div className="visualizer-controls">
                <button type="button" className="btn-sm" onClick={() => setStep((current) => Math.max(0, current - 1))}>← Previous</button>
                <button type="button" className="btn-primary visualizer-play" onClick={() => setPlaying((value) => !value)}>{playing ? "Pause" : "Play"}</button>
                <button type="button" className="btn-sm" onClick={() => setStep((current) => Math.min(total - 1, current + 1))}>Next →</button>
                <label className="speed-control">Speed <select value={speed} onChange={(event) => setSpeed(Number(event.target.value))}><option value="0.5">0.5×</option><option value="1">1×</option><option value="2">2×</option></select></label>
            </div>
        </div>
    );
}

function ArrayStage({ type, step }) {
    return <div className="array-stage"><div className="array-label">{type === "sliding-window" ? "active window" : type === "two-pointers" ? "search space" : "running state"}</div><div className="array-cells">{DEFAULT_VALUES.map((value, index) => <div key={index} className={`array-cell ${index === step % DEFAULT_VALUES.length ? "active" : ""} ${type === "sliding-window" && index >= Math.max(0, step - 2) && index <= step ? "window-cell" : ""}`}><b>{value}</b><small>{index}</small></div>)}</div><div className="array-pointers"><span style={{ marginLeft: `${Math.min(84, step * 12)}%` }}>L</span><span style={{ marginLeft: `${Math.max(4, 84 - step * 10)}%` }}>R</span></div></div>;
}

function GraphStage({ step }) {
    const nodes = [["A", 12, 50], ["B", 35, 25], ["C", 35, 75], ["D", 62, 30], ["E", 62, 72], ["F", 87, 50]];
    return <div className="graph-stage">{[[12,50,35,25],[12,50,35,75],[35,25,62,30],[35,75,62,72],[62,30,87,50],[62,72,87,50]].map((edge, index) => <span key={index} className={`graph-edge ${index < step ? "edge-active" : ""}`} style={{ left: `${edge[0]}%`, top: `${edge[1]}%`, width: `${Math.hypot(edge[2] - edge[0], edge[3] - edge[1])}%`, transform: `rotate(${Math.atan2(edge[3] - edge[1], edge[2] - edge[0]) * 180 / Math.PI}deg)` }} />)}{nodes.map(([label, left, top], index) => <span key={label} className={`graph-node ${index <= step ? "node-active" : ""}`} style={{ left: `${left}%`, top: `${top}%` }}>{label}</span>)}</div>;
}

function TreeStage({ step }) {
    return <div className="tree-stage"><span className="tree-line tl1" /><span className="tree-line tl2" /><span className="tree-line tl3" /><span className="tree-line tl4" />{[["8",50,16],["4",25,47],["12",75,47],["2",13,78],["6",37,78],["10",63,78],["14",87,78]].map(([value, left, top], index) => <span key={value} className={`tree-node ${index <= step ? "node-active" : ""}`} style={{ left: `${left}%`, top: `${top}%` }}>{value}</span>)}</div>;
}

function UnionFindStage({ step }) {
    return <div className="uf-stage">{[0,1,2,3,4].map((value) => <div key={value} className="uf-item"><span className={`uf-node ${value <= step ? "node-active" : ""}`}>{value}</span>{value < 4 && <span className="uf-connector" />}</div>)}</div>;
}

function DpStage({ step }) {
    return <div className="dp-stage">{Array.from({ length: 8 }, (_, index) => <div key={index} className={`dp-cell ${index <= step ? "dp-filled" : ""}`}>{index <= step ? index * 3 + 2 : "·"}</div>)}</div>;
}
