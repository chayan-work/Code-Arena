import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Problems from "./pages/Problems";
import ProblemDetail from "./pages/ProblemDetail";
import Dashboard from "./pages/Dashboard";
import InterviewPrep from "./pages/InterviewPrep";
import { CheatSheetIndex, CheatSheetDetail } from "./pages/CheatSheets";
import Submissions from "./pages/Submissions";
import SubmissionDetail from "./pages/SubmissionDetail";
import SubmitProblem from "./pages/SubmitProblem";
import AdminProblems from "./pages/AdminProblems";
import { AlgorithmKnowledgeBase, AlgorithmDetail, AlgorithmRoadmap } from "./pages/Algorithms";
import { SystemDesignRoadmap, SystemDesignTopic, SystemDesignWorkspace, SystemDesignInterview } from "./pages/SystemDesign";
import { SystemDesignProvider } from "./context/SystemDesignContext";

export default function App() {
    return (
        <AuthProvider>
            <SystemDesignProvider>
            <BrowserRouter>
                <Navbar />
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/signup" element={<Signup />} />
                    <Route path="/interview-prep" element={<InterviewPrep />} />
                    <Route path="/cheat-sheets" element={<CheatSheetIndex />} />
                    <Route path="/cheat-sheets/:sheetId" element={<CheatSheetDetail />} />
                    <Route path="/system-design" element={<SystemDesignRoadmap />} />
                    <Route path="/system-design/topic/:topicId" element={<SystemDesignTopic />} />
                    <Route path="/system-design/workspace" element={<SystemDesignWorkspace />} />
                    <Route path="/system-design/interview" element={<SystemDesignInterview />} />
                    <Route path="/algorithms" element={<AlgorithmKnowledgeBase />} />
                    <Route path="/algorithms/roadmap" element={<AlgorithmRoadmap />} />
                    <Route path="/algorithms/:slug" element={<AlgorithmDetail />} />
                    <Route path="/problems" element={<Problems />} />
                    <Route path="/problems/new" element={<SubmitProblem />} />
                    <Route path="/admin/problems" element={<AdminProblems />} />
                    <Route path="/problems/:id" element={<ProblemDetail />} />
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/submissions" element={<Submissions />} />
                    <Route path="/submissions/:id" element={<SubmissionDetail />} />
                </Routes>
            </BrowserRouter>
            </SystemDesignProvider>
        </AuthProvider>
    );
}
