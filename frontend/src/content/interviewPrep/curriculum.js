import { PATTERNS, PROBLEMS } from "./dsa";
import { REVISION_OFFSETS, MOCK_PLAN, PROJECT, JOB_STRATEGY } from "./playbook";

export const PHASES = [
    { id: 1, name: "Fundamentals and problem-solving foundation", days: [1, 21], goal: "Build the base so later topics stop being confusing.", focus: ["Complexity and problem solving", "Java OOP, collections, HashMap, strings", "SQL basics, Git", "Arrays, hashing, two pointers, sliding window", "Interview communication"] },
    { id: 2, name: "Core Java and backend fundamentals", days: [22, 42], goal: "Become strong in Java internals and the framework you use at work.", focus: ["Exceptions, generics, streams, JVM", "Concurrency: threads, executors, locks", "Advanced SQL, transactions", "Spring IoC, Boot, AOP, REST", "Binary search, linked lists, stack/queue, trees"] },
    { id: 3, name: "Backend engineering and design", days: [43, 63], goal: "Move from writing APIs to understanding production backends.", focus: ["Hibernate, JPA performance, security, testing", "Redis, Kafka, microservices", "Design patterns and LLD machine coding", "Heap, graphs, backtracking", "Start applying from Day 50"] },
    { id: 4, name: "System design and production engineering", days: [64, 77], goal: "Design, implement and explain a medium-sized backend system.", focus: ["HLD framework and trade-offs", "Scaling, caching, queues, reliability", "Observability and debugging", "Docker, CI/CD, AWS", "Greedy and dynamic programming"] },
    { id: 5, name: "Interview preparation and job switching", days: [78, 90], goal: "Be interview-ready and actively interviewing.", focus: ["Mocks across all rounds", "Behavioural and project deep dive", "Weak-topic revision", "Applications, recruiters, negotiation"] },
];

export const WEEKS = [
    { week: 1, goal: "Set up the tracker, take the diagnostic, rebuild complexity, OOP, HashMap and collections." },
    { week: 2, goal: "Prefix sums and two pointers; first mini-mock; speak your reasoning aloud." },
    { week: 3, goal: "Sliding window, strings, Phase 1 checkpoint mock." },
    { week: 4, goal: "Exceptions, streams, JVM, concurrency foundations; binary search." },
    { week: 5, goal: "Advanced SQL, transactions, Spring IoC/Boot/AOP; linked lists." },
    { week: 6, goal: "REST design, stacks and queues, tree traversals; Phase 2 mock." },
    { week: 7, goal: "Hibernate, N+1, BSTs, security, resume draft." },
    { week: 8, goal: "Testing, Redis, Kafka, heaps; start applying to realistic companies." },
    { week: 9, goal: "Kafka reliability, microservices, design patterns, LLD, graphs." },
    { week: 10, goal: "Graph and backtracking mastery; LLD mock; HLD mock." },
    { week: 11, goal: "HLD framework, scaling, observability, Docker/AWS; greedy and DP." },
    { week: 12, goal: "DP; capstone project finished; full-loop mocks." },
    { week: 13, goal: "Behavioural, project deep dive, final mocks, offers and negotiation prep." },
];

const CODE = { ah: "arrays-hashing", str: "strings", ps: "prefix-sum", tp: "two-pointers", sw: "sliding-window", bs: "binary-search", ll: "linked-list", sq: "stack-queue", tr: "trees", bst: "bst", hp: "heap", gr: "graphs", bt: "backtracking", gi: "greedy-intervals", d1: "dp-1d", d2: "dp-2d" };

// [day, title, studyIds, dsa "code:count,...", optional note]
const ROWS = [
    // Phase 1
    [1, "Diagnostic and foundations kickoff", ["complexity"], "ah:2", "Take the diagnostic first (Diagnostic tab) and record your three weakest areas."],
    [2, "OOP and SOLID", ["java-oop-solid"], "ah:2"],
    [3, "HashMap internals", ["hashmap-internals"], "ah:2"],
    [4, "Collections: choosing structures", ["collections-tour"], "ah:2"],
    [5, "Strings in Java", ["strings-java"], "str:2"],
    [6, "SQL fundamentals (weekend)", ["sql-basics"], "ah:3"],
    [7, "Weekly review and Git", ["git-workflow"], "str:1"],
    [8, "Explaining your thinking", ["interview-communication"], "ah:2"],
    [9, "Prefix sums", [], "ps:2", "SQL practice: three join queries on your own schema."],
    [10, "Prefix sums II", [], "ps:2"],
    [11, "Two pointers", [], "tp:2"],
    [12, "Two pointers II", [], "tp:2"],
    [13, "Weekend: timed practice", [], "ah:2,tp:2"],
    [14, "Weekly review and mini-mock", [], "ah:2"],
    [15, "Sliding window", [], "sw:2"],
    [16, "Sliding window II", [], "sw:2"],
    [17, "Strings: parsing and palindromes", [], "str:2"],
    [18, "Two pointers III", [], "tp:2"],
    [19, "Sliding window III", [], "sw:2"],
    [20, "Weekend: windows and strings", [], "sw:2,str:2"],
    [21, "Phase 1 checkpoint", [], "", "No new material. Re-solve the five hardest problems of Phase 1 and fill the revision backlog."],
    // Phase 2
    [22, "Exceptions and generics", ["exceptions-generics"], "bs:2"],
    [23, "Lambdas, streams, Optional", ["lambdas-streams"], "bs:2"],
    [24, "JVM memory and GC", ["jvm-memory-gc"], "bs:2"],
    [25, "Threads and the memory model", ["threads-basics"], "bs:2"],
    [26, "Executors and CompletableFuture", ["concurrency-executors"], "bs:1"],
    [27, "Locks, deadlocks (weekend)", ["synchronization-locks"], "bs:2,ll:2"],
    [28, "Weekly review and mock", [], "ll:2"],
    [29, "Advanced SQL", ["sql-advanced"], "ll:2"],
    [30, "Transactions and isolation", ["transactions-isolation"], "ll:2"],
    [31, "Spring IoC and DI", ["spring-ioc-di"], "ll:2"],
    [32, "Spring Boot internals", ["spring-boot-internals"], "ll:2"],
    [33, "AOP and proxies", ["spring-aop-proxies"], "ll:2"],
    [34, "REST API design (weekend)", ["rest-api-design"], "sq:3,tr:1"],
    [35, "Weekly review and mock", [], "sq:2"],
    [36, "Stack and queue", [], "sq:2"],
    [37, "Monotonic stack", [], "sq:2"],
    [38, "Trees: DFS", [], "tr:2"],
    [39, "Trees: DFS II", [], "tr:2"],
    [40, "Trees: BFS", [], "tr:2"],
    [41, "Weekend: trees", [], "tr:4"],
    [42, "Phase 2 checkpoint", [], "tr:3", "Full Java + Spring + SQL revision pass; fix the weakest three topics."],
    // Phase 3
    [43, "Hibernate and JPA", ["hibernate-jpa"], "tr:2"],
    [44, "N+1 and JPA locking", ["jpa-performance-locking"], "bst:3"],
    [45, "Spring Security and JWT", ["spring-security-jwt"], "bst:3"],
    [46, "Testing", ["testing-java"], "hp:2"],
    [47, "Redis and caching", ["redis-caching"], "hp:2"],
    [48, "Kafka fundamentals (weekend)", ["kafka-fundamentals"], "hp:2,gr:1"],
    [49, "Weekly review and resume", ["resume-job-search"], "hp:2"],
    [50, "Kafka reliability", ["kafka-reliability"], "gr:2"],
    [51, "Microservices and resilience", ["microservices-resilience"], "gr:2"],
    [52, "Design patterns", ["design-patterns"], "gr:2"],
    [53, "LLD method", ["lld-machine-coding"], "gr:2"],
    [54, "LLD practice", [], "gr:2"],
    [55, "Weekend: LLD machine coding", [], "gr:3"],
    [56, "Weekly review and LLD mock", [], "gr:2"],
    [57, "Backtracking", [], "bt:2"],
    [58, "Backtracking II", [], "bt:2"],
    [59, "Backtracking III", [], "bt:2"],
    [60, "Backtracking IV", [], "bt:2"],
    [61, "Backtracking V", [], "bt:1"],
    [62, "Weekend: backtracking and LLD", [], "bt:2"],
    [63, "Phase 3 checkpoint and HLD mock", [], "", "Re-solve graph and backtracking problems you needed hints for."],
    // Phase 4
    [64, "HLD framework", ["hld-framework"], "gi:2"],
    [65, "Scaling, caching, queues", ["scaling-caching-queues"], "gi:2"],
    [66, "Observability and debugging", ["observability-debugging"], "gi:2"],
    [67, "Docker and CI/CD", ["docker-cicd"], "gi:2"],
    [68, "AWS essentials", ["aws-essentials"], "gi:2"],
    [69, "OS, networking, security (weekend)", ["os-networking-security"], "gi:2,d1:2"],
    [70, "Weekly review and HLD mock", [], "gi:2"],
    [71, "DP 1D", [], "d1:2"],
    [72, "DP 1D II", [], "d1:2"],
    [73, "DP 1D III", [], "d1:2"],
    [74, "DP 1D IV", [], "d1:2"],
    [75, "DP 1D V", [], "d1:2"],
    [76, "Weekend: DP and project polish", [], "d1:3"],
    [77, "Phase 4 checkpoint and full-loop mock", [], "", "Finish the capstone README and diagram."],
    // Phase 5
    [78, "Behavioural with STAR", ["behavioural-star"], "d2:2"],
    [79, "Project deep dive", ["project-walkthrough"], "d2:2"],
    [80, "DP 2D", [], "d2:2"],
    [81, "DP 2D II", [], "d2:2"],
    [82, "DP 2D III", [], "d2:2"],
    [83, "Weekend: DP 2D and mock", [], "d2:2"],
    [84, "Weekly review and behavioural mock", [], "", "Prepare negotiation notes from fresh market data."],
    [85, "Revision: Java, collections, concurrency", [], "", "Revision day: rapid-fire questions from your weakest areas."],
    [86, "Revision: Spring, Hibernate, SQL", [], "", "Revision day: re-explain proxies, N+1, isolation levels aloud."],
    [87, "Revision: LLD and HLD", [], "", "Revision day: one LLD and one HLD end to end, timeboxed."],
    [88, "Revision: DSA weak patterns", [], "", "Re-solve the problems you marked 'needed solution' or 'hints'."],
    [89, "Mock interview day", [], "", "Two full rounds back-to-back with honest scoring."],
    [90, "Final assessment", [], "", "Final full-loop mock, readiness assessment, and the next 30 days of the job search."],
];

function dsaQueue() {
    const q = {};
    PATTERNS.forEach((p) => { q[p.id] = PROBLEMS.filter((x) => x.pattern === p.id).map((x) => x.id); });
    return q;
}

const queue = dsaQueue();

const LLD_EXERCISES = ["Parking Lot", "Splitwise", "Notification System", "Elevator", "ATM", "BookMyShow", "Rate Limiter", "Food Ordering System", "Inventory Management", "Task Scheduler"];
const HLD_EXERCISES = ["URL Shortener", "Notification Service", "Order Management System", "E-commerce System", "Rate Limiter", "Payment System", "File Upload Service", "Ride Booking System", "Job Scheduler"];
const P1_DESIGN = ["Write the entities and relationships of your Order-Shipment system from memory.", "List three SOLID violations in code you have written.", "Draw the request flow of your busiest API.", "Explain one design decision from your project and its alternative."];
const P2_DESIGN = ["Review one service for responsibilities; propose a split.", "Write the REST contract for your Order system.", "Draw the transaction boundary for create-order.", "Sketch where Spring proxies are involved in a request."];

function designFor(d) {
    if (d <= 21) return `Design thinking: ${P1_DESIGN[d % P1_DESIGN.length]}`;
    if (d <= 42) return `Design thinking: ${P2_DESIGN[d % P2_DESIGN.length]}`;
    if (d <= 63) {
        const i = Math.floor((d - 43) / 2) % LLD_EXERCISES.length;
        return `LLD ${(d - 43) % 2 === 0 ? "design" : "code"}: ${LLD_EXERCISES[i]}`;
    }
    if (d <= 77) return `HLD: ${HLD_EXERCISES[(d - 64) % HLD_EXERCISES.length]} (full 7-step framework)`;
    return "Mock design round: pick a random HLD or LLD prompt and run it timed.";
}

function projectFor(d) {
    const week = Math.ceil(d / 7);
    const m = PROJECT.milestones.find((x) => week >= x.weeks[0] && week <= x.weeks[1]);
    return m ? { title: m.title, items: m.items } : null;
}

function jobFor(d) {
    return JOB_STRATEGY.timeline.filter((t) => t.day === d).map((t) => t.task);
}

function mockFor(d) {
    return MOCK_PLAN.find((x) => x.day === d) || null;
}

export const DAYS = ROWS.map(([day, title, study, dsaSpec, note]) => {
    const problems = [];
    if (dsaSpec) {
        dsaSpec.split(",").forEach((part) => {
            const [code, n] = part.split(":");
            const id = CODE[code];
            for (let i = 0; i < Number(n); i++) {
                const next = queue[id].shift();
                if (next) problems.push(next);
            }
        });
    }
    const dow = (day - 1) % 7;
    return {
        day,
        title,
        study,
        problems,
        note: note || "",
        weekend: dow >= 5,
        review: dow === 6,
        phase: PHASES.find((p) => day >= p.days[0] && day <= p.days[1]).id,
        week: Math.ceil(day / 7),
        design: designFor(day),
        project: dow >= 5 ? projectFor(day) : null,
        job: jobFor(day),
        mock: mockFor(day),
    };
});

export const DAY_BY_NUMBER = Object.fromEntries(DAYS.map((d) => [d.day, d]));

// Spaced revision: topics learned on day L resurface at L+1, +3, +7, +14, +30.
export function revisionsFor(day) {
    const out = [];
    DAYS.forEach((d) => {
        REVISION_OFFSETS.forEach((off) => {
            if (d.day + off !== day) return;
            d.study.forEach((sid) => out.push({ kind: "topic", id: sid, from: d.day, offset: off }));
            if (off >= 3 && d.problems.length) out.push({ kind: "dsa", from: d.day, offset: off, problems: d.problems });
        });
    });
    return out;
}

// Problems that did not fit the day-by-day plan (none today, but kept so the DSA tab never loses items).
export const UNSCHEDULED = Object.values(queue).flat();
