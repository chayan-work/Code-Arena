import React, { useEffect, useRef, useState } from "react";
import mermaid from "mermaid";

let initialized = false;
function ensureInit() {
    if (initialized) return;
    mermaid.initialize({
        startOnLoad: false,
        theme: "dark",
        securityLevel: "strict",
        themeVariables: {
            background: "#0b1626",
            primaryColor: "#12253c",
            primaryTextColor: "#e8eef7",
            primaryBorderColor: "#2dd4bf",
            lineColor: "#93a4bd",
            secondaryColor: "#1a2f4a",
            tertiaryColor: "#0f1c2e",
            fontFamily: "Inter, system-ui, sans-serif"
        }
    });
    initialized = true;
}

let renderCounter = 0;

export default function MermaidDiagram({ definition, caption }) {
    const containerRef = useRef(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        let cancelled = false;
        ensureInit();
        renderCounter += 1;
        const id = `sd-mermaid-${renderCounter}`;
        mermaid.render(id, definition)
            .then(({ svg }) => { if (!cancelled && containerRef.current) containerRef.current.innerHTML = svg; })
            .catch((err) => { if (!cancelled) setError(err.message || "Diagram failed to render"); });
        return () => { cancelled = true; };
    }, [definition]);

    return (
        <figure className="diagram-figure">
            {error ? <div className="diagram-error">Diagram unavailable: {error}</div> : <div className="diagram-canvas" ref={containerRef} />}
            {caption && <figcaption className="muted">{caption}</figcaption>}
        </figure>
    );
}
