// Interview-answer helper for System Design topics. In answer text, § stands for
// a backtick (inline code) and code blocks use ~~~ fences, so answers can live in
// template literals. Each topic's answers mirror its interviewQuestions shape:
// { beginner: [], intermediate: [], advanced: [], followUps: [] }, aligned by index.
const tick = (s) => (typeof s === "string" ? s.replace(/§/g, "`") : s);

export function a(answers) {
    return Object.fromEntries(
        Object.entries(answers).map(([k, v]) => [k, v.map(tick)])
    );
}
