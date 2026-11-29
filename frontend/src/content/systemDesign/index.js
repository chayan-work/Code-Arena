import { topics as hldFoundationsTopics } from "./hldFoundations";
import { topics as hldDataStorageTopics } from "./hldDataStorage";
import { topics as hldDataStorageExtraTopics } from "./hldDataStorageExtra";
import { topics as hldDistributedSystemsTopics } from "./hldDistributedSystems";
import { topics as hldScalabilityReliabilityTopics } from "./hldScalabilityReliability";
import { topics as hldMessagingMicroservicesTopics } from "./hldMessagingMicroservices";
import { topics as hldSecurityObservabilitySynthesisTopics } from "./hldSecurityObservabilitySynthesis";
import { topics as lldOopPrinciplesTopics } from "./lldOopPrinciples";
import { topics as lldOopPrinciplesExtraTopics } from "./lldOopPrinciplesExtra";
import { topics as lldModelingArchitectureTopics } from "./lldModelingArchitecture";
import { topics as lldRobustCodeTopics } from "./lldRobustCode";
import { topics as patternsCreationalTopics } from "./patternsCreational";
import { topics as patternsStructuralTopics } from "./patternsStructural";
import { topics as patternsBehavioralTopics } from "./patternsBehavioral";
import { topics as patternsBehavioralExtraTopics } from "./patternsBehavioralExtra";
import { topics as caseStudiesHldTopics } from "./caseStudiesHld";
import { topics as caseStudiesHldExtraTopics } from "./caseStudiesHldExtra";
import { topics as caseStudiesLldTopics } from "./caseStudiesLld";
import { topics as interviewMasteryTopics } from "./interviewMastery";

const hldSecurityObservabilityTopics = hldSecurityObservabilitySynthesisTopics.filter((t) => t.module === "hld-security-observability");
const hldSynthesisTopics = hldSecurityObservabilitySynthesisTopics.filter((t) => t.module === "hld-synthesis");

// Every module below is real (matches the reference roadmap image).
const moduleDefs = [
    { id: "hld-foundations", title: "HLD Foundations", track: "HLD", blurb: "Requirements, capacity estimation, networking, and the vocabulary every design starts from.", topics: hldFoundationsTopics },
    { id: "hld-data-storage", title: "Data & Storage", track: "HLD", blurb: "Databases, caching, object storage, search, and transactions.", topics: [...hldDataStorageTopics, ...hldDataStorageExtraTopics] },
    { id: "hld-distributed-systems", title: "Distributed Systems Core", track: "HLD", blurb: "CAP theorem, replication, sharding, distributed locks, idempotency.", topics: hldDistributedSystemsTopics },
    { id: "hld-scalability-reliability", title: "Scalability & Reliability", track: "HLD", blurb: "Load balancing, fault tolerance, rate limiting, disaster recovery.", topics: hldScalabilityReliabilityTopics },
    { id: "hld-messaging-microservices", title: "Messaging & Microservices", track: "HLD", blurb: "Queues vs streams, event-driven architecture, service discovery.", topics: hldMessagingMicroservicesTopics },
    { id: "hld-security-observability", title: "Security & Observability", track: "HLD", blurb: "AuthN/AuthZ, encryption, logs, metrics, traces, SLOs.", topics: hldSecurityObservabilityTopics },
    { id: "hld-synthesis", title: "HLD Synthesis", track: "HLD", blurb: "Turning trade-offs into a defensible design decision.", topics: hldSynthesisTopics },
    { id: "lld-oop-principles", title: "OOP & Principles", track: "LLD", blurb: "OOP fundamentals, SOLID, composition vs inheritance.", topics: [...lldOopPrinciplesTopics, ...lldOopPrinciplesExtraTopics] },
    { id: "lld-modeling-architecture", title: "Modeling & Architecture", track: "LLD", blurb: "UML, domain modeling, clean architecture, API contracts.", topics: lldModelingArchitectureTopics },
    { id: "lld-robust-code", title: "Robust Code Design", track: "LLD", blurb: "Immutability, error handling, concurrency, testability.", topics: lldRobustCodeTopics },
    { id: "patterns-creational", title: "Design Patterns: Creational", track: "Design Pattern", blurb: "Factory Method, Abstract Factory, Builder, Prototype, Singleton.", topics: patternsCreationalTopics },
    { id: "patterns-structural", title: "Design Patterns: Structural", track: "Design Pattern", blurb: "Adapter, Bridge, Composite, Decorator, Facade, Flyweight, Proxy.", topics: patternsStructuralTopics },
    { id: "patterns-behavioral", title: "Design Patterns: Behavioral", track: "Design Pattern", blurb: "Chain of Responsibility, Command, Observer, Strategy, State, and more.", topics: [...patternsBehavioralTopics, ...patternsBehavioralExtraTopics] },
    { id: "case-studies-hld", title: "HLD Case Studies", track: "Case Study", blurb: "URL Shortener through Ride Sharing — full end-to-end designs.", topics: [...caseStudiesHldTopics, ...caseStudiesHldExtraTopics] },
    { id: "case-studies-lld", title: "LLD Case Studies", track: "Case Study", blurb: "Parking Lot, Elevator, Tic-Tac-Toe, and other object-design classics.", topics: caseStudiesLldTopics },
    { id: "interview-mastery", title: "Interview Mastery", track: "HLD", blurb: "The end-to-end method, mock interviews, and a final readiness check.", topics: interviewMasteryTopics }
];

export const modules = moduleDefs.map((m, i) => ({ ...m, order: i + 1, topicCount: m.topics.length }));
export const topics = moduleDefs.flatMap((m) => m.topics).sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
export const getTopic = (id) => topics.find((t) => t.id === id);
export const getModule = (id) => modules.find((m) => m.id === id);

const expectedConceptsByTrack = {
    HLD: ["requirements", "APIs", "data stores", "scaling", "trade-offs"],
    "Case Study": ["requirements", "capacity estimate", "API design", "data model", "scaling", "trade-offs"],
    LLD: ["classes", "interfaces", "SOLID", "patterns", "extensibility"],
    "Design Pattern": ["intent", "structure", "consequences", "alternatives"]
};

function toDesignProblem(topic, caseStudyType) {
    return {
        id: topic.id,
        problem: topic.title.replace(/^Case Study:\s*/, ""),
        type: caseStudyType,
        difficulty: topic.difficulty,
        requirements: topic.theory.coreConcepts.slice(0, 4),
        expectedConcepts: expectedConceptsByTrack[topic.track] || [],
        hints: [topic.practice.hint].filter(Boolean),
        solution: topic.theory.howItWorks || topic.theory.definition,
        commonMistakes: topic.application.commonMistakes,
        interviewFollowUps: topic.interviewQuestions.followUps
    };
}

// Kept for SystemDesignWorkspace / SystemDesignInterview, which consume this
// exact shape and are otherwise unchanged.
export const designProblems = [
    ...[...caseStudiesHldTopics, ...caseStudiesHldExtraTopics].map((t) => toDesignProblem(t, "HLD")),
    ...caseStudiesLldTopics.map((t) => toDesignProblem(t, "LLD"))
];
