import { ANSWERS } from "./answers";

// Shared shape for every System Design topic. Fields that don't apply to a
// topic's track are left as sane empty defaults (never fabricated content)
// so a track's UI section just renders nothing instead of guessing.
const emptyTheory = { definition: "", whyItExists: "", coreConcepts: [], howItWorks: "", internalMechanics: "", analogy: "" };
const emptyExamples = { realWorld: [], code: null };
const emptyApplication = { whenToUse: [], whenNotToUse: [], comparisons: [], advantages: [], disadvantages: [], tradeoffs: [], commonMistakes: [] };
const emptyPractice = { think: "", attempt: "", hint: "", solution: "", explanation: "" };
const emptyInterview = { beginner: [], intermediate: [], advanced: [], followUps: [] };
const emptyAssessment = { questions: [] };

export function buildTopic(t) {
    const required = ["id", "module", "order", "title", "track", "theory", "practice", "interviewQuestions", "assessment"];
    const missing = required.filter((k) => t[k] === undefined || t[k] === null);
    if (missing.length) throw new Error(`System Design topic "${t.id || t.title}" is missing required field(s): ${missing.join(", ")}`);
    if (!t.assessment.questions || t.assessment.questions.length < 3) throw new Error(`Topic "${t.id}" needs at least 3 assessment questions.`);
    // Model answers live in ./answers (keyed by topic id) and must line up one-to-one
    // with interviewQuestions, level by level, so a question can never lose its answer.
    const questions = { ...emptyInterview, ...t.interviewQuestions };
    const answers = { beginner: [], intermediate: [], advanced: [], followUps: [], ...ANSWERS[t.id] };
    ["beginner", "intermediate", "advanced", "followUps"].forEach((level) => {
        if (questions[level].length !== answers[level].length) {
            throw new Error(`System Design topic "${t.id}" has ${questions[level].length} ${level} question(s) but ${answers[level].length} answer(s).`);
        }
    });
    return {
        id: t.id,
        module: t.module,
        order: t.order,
        title: t.title,
        track: t.track, // "HLD" | "LLD" | "Design Pattern" | "Case Study"
        category: t.category || null, // "Creational" | "Structural" | "Behavioral" for patterns
        prerequisites: t.prerequisites || [],
        relatedTopics: t.relatedTopics || [],
        estimatedMinutes: t.estimatedMinutes || 25,
        difficulty: t.difficulty || "Medium", // used by case-study-driven workspace/interview modes
        theory: { ...emptyTheory, ...t.theory },
        mentalModel: t.mentalModel || "",
        examples: { ...emptyExamples, ...t.examples },
        diagram: t.diagram || null, // { kind, mermaid, caption }
        application: { ...emptyApplication, ...t.application },
        practice: { ...emptyPractice, ...t.practice },
        interviewQuestions: questions,
        interviewAnswers: answers, // same shape as interviewQuestions, aligned by index
        videos: t.videos || [], // [{ title, creator, url }] — verified only
        revisionCheatSheet: t.revisionCheatSheet || [],
        assessment: t.assessment
    };
}
