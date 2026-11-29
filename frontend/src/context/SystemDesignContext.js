import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { topics, modules } from "../content/systemDesign";

const KEY = "codeArena.systemDesignProgress.v2";
const emptyTopicProgress = () => ({ theory: false, practice: false, interview: false, video: false, revision: false, notes: "", assessment: { attempted: false, score: 0, lastAnswers: [] }, confidence: 0 });
const initial = { byTopic: {}, mockScores: [], lastStudyDate: null };
const read = () => { try { const parsed = JSON.parse(localStorage.getItem(KEY)); return parsed && parsed.byTopic ? { ...initial, ...parsed } : initial; } catch { return initial; } };

// Weighted blend of real performance signals, not a completion checkbox:
// assessment score carries the most weight, then practice/confidence, then lighter engagement signals.
function computeMastery(p) {
    if (!p) return 0;
    const assessmentPart = p.assessment.attempted ? p.assessment.score : 0;
    const confidencePart = p.confidence ? (p.confidence / 5) * 100 : 0;
    const engagement = (p.theory ? 1 : 0) + (p.practice ? 1 : 0) + (p.interview ? 1 : 0) + (p.video ? 1 : 0) + (p.revision ? 1 : 0);
    const engagementPart = (engagement / 5) * 100;
    return Math.round(assessmentPart * 0.45 + confidencePart * 0.2 + engagementPart * 0.35) || 0;
}

function masteryLabel(score) {
    if (score >= 85) return "Mastered";
    if (score >= 60) return "Proficient";
    if (score >= 25) return "Learning";
    return "Novice";
}

const ProgressContext = createContext(null);
export function SystemDesignProvider({ children }) {
    const [progress, setProgress] = useState(read);
    useEffect(() => localStorage.setItem(KEY, JSON.stringify(progress)), [progress]);
    const update = (fn) => setProgress((prev) => fn({ ...prev, byTopic: { ...prev.byTopic } }));
    const touch = (p) => { p.lastStudyDate = new Date().toISOString().slice(0, 10); return p; };

    const getProgress = (topicId) => progress.byTopic[topicId] || emptyTopicProgress();
    const setFlag = (topicId, field, value) => update((p) => { p.byTopic[topicId] = { ...emptyTopicProgress(), ...getProgress(topicId), [field]: value }; return touch(p); });
    const saveNote = (topicId, value) => setFlag(topicId, "notes", value);
    const submitAssessment = (topicId, score, answers) => update((p) => { p.byTopic[topicId] = { ...emptyTopicProgress(), ...getProgress(topicId), assessment: { attempted: true, score, lastAnswers: answers } }; return touch(p); });
    const setConfidence = (topicId, value) => setFlag(topicId, "confidence", value);
    const addMockScore = (score) => update((p) => { p.mockScores = [...p.mockScores, score]; return touch(p); });

    const mastery = (topicId) => computeMastery(getProgress(topicId));

    const stats = useMemo(() => {
        const masteryByTopic = Object.fromEntries(topics.map((t) => [t.id, computeMastery(progress.byTopic[t.id])]));
        const masteredCount = topics.filter((t) => masteryByTopic[t.id] >= 60).length;
        const moduleProgress = modules.map((m) => {
            const total = m.topics.length;
            const avg = total ? Math.round(m.topics.reduce((sum, t) => sum + masteryByTopic[t.id], 0) / total) : 0;
            return { module: m.id, title: m.title, total, avgMastery: avg };
        });
        const overallMastery = topics.length ? Math.round(topics.reduce((sum, t) => sum + masteryByTopic[t.id], 0) / topics.length) : 0;
        return {
            overallMastery, masteredCount, totalTopics: topics.length, moduleProgress,
            mockInterviews: progress.mockScores.length,
            readinessScore: progress.mockScores.length ? Math.round(progress.mockScores.reduce((a, b) => a + b, 0) / progress.mockScores.length) : 0,
            streak: progress.lastStudyDate ? 1 : 0
        };
    }, [progress]);

    return <ProgressContext.Provider value={{ progress, stats, getProgress, setFlag, saveNote, submitAssessment, setConfidence, addMockScore, mastery, masteryLabel }}>{children}</ProgressContext.Provider>;
}
export const useSystemDesign = () => useContext(ProgressContext);
