// Study-material helper. In material text, § stands for a backtick (inline code)
// and code blocks use ~~~ fences, so the content can live in template literals.
const tick = (s) => (typeof s === "string" ? s.replace(/§/g, "`") : s);

export function m(material) {
    const out = { minutes: 45, ...material };
    ["why", "intuition", "depth", "task"].forEach((k) => { out[k] = tick(out[k]); });
    out.mistakes = (out.mistakes || []).map(tick);
    out.recall = (out.recall || []).map(tick);
    out.questions = Object.fromEntries(
        Object.entries(out.questions || {}).map(([k, v]) => [k, v.map(tick)])
    );
    return out;
}

// Interview-answer helper. Same conventions as m(): § is a backtick, code uses
// ~~~ fences. Answers are arrays aligned by index with the material's
// `questions` arrays (basic / intermediate / advanced / scenario).
export function a(answers) {
    return Object.fromEntries(
        Object.entries(answers).map(([k, v]) => [k, v.map(tick)])
    );
}
