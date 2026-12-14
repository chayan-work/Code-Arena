// Cheat-sheet helpers. In sheet text, § stands for a backtick (inline code) and
// code blocks use ~~~ fences, so content can live in JS template literals.
const tick = (s) => (typeof s === "string" ? s.replace(/§/g, "`") : s);
const deep = (v) => (Array.isArray(v) ? v.map(deep) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x)])) : tick(v));

// Shape of a sheet:
// { id, module, title, blurb, minutes,
//   sections: [{ no, id, title, view: "full" | "quick", type: "md" | "qa" | "scenarios", body | groups | items }],
//   flashcards: [{ q, a }], checklist: { Beginner: [], Intermediate: [], "Interview-ready": [], Strong: [] } }
export function sheet(s) {
    const required = ["id", "module", "title", "blurb", "sections", "flashcards", "checklist"];
    const missing = required.filter((k) => s[k] === undefined);
    if (missing.length) throw new Error(`Cheat sheet "${s.id || s.title}" is missing: ${missing.join(", ")}`);
    const ids = new Set();
    s.sections.forEach((x) => {
        if (ids.has(x.id)) throw new Error(`Cheat sheet "${s.id}" has a duplicate section id "${x.id}"`);
        ids.add(x.id);
    });
    return deep({ minutes: 30, ...s });
}
