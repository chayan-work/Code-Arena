// Everything that is not a day or a lesson: schedules, revision, mocks, project, rounds, jobs, diagnostic.

export const SCHEDULES = {
    weekday: {
        label: "Full weekday (about 2.5 h)",
        blocks: [
            ["45 min", "DSA", "1-2 problems using the solve protocol. Hint ladder, no solutions first."],
            ["45 min", "Technical topic", "Today's study material: read, code the example, do the task."],
            ["30 min", "LLD / System design", "The day's design exercise or reading."],
            ["20 min", "Revision + interview questions", "Active recall on the due revision items; answer questions aloud."],
            ["10 min", "Speaking practice", "Explain today's concept in 90 seconds, recorded."],
        ],
    },
    minimum: {
        label: "Minimum viable day (30-45 min) for bad days",
        blocks: [
            ["20 min", "One DSA exercise", "Re-solve an old problem or attempt one new Easy/Medium. Hints allowed; log honestly."],
            ["15 min", "One concept", "Read one study-material section and answer its basic questions aloud."],
            ["5 min", "Brief revision", "Flip through the due revision list; mark one item done."],
        ],
        note: "A minimum day counts as a kept streak. The goal is never to let one missed day become a missed week.",
    },
    weekend: {
        label: "Weekend day (4-6 h)",
        blocks: [
            ["90 min", "DSA", "Timed practice (2-3 problems at 35-45 min each) and revision of the week's weakest problems."],
            ["75 min", "Backend deep dive", "The week's hardest topic plus the hands-on task."],
            ["60 min", "LLD or System design", "Full exercise on paper or code, timeboxed."],
            ["90 min", "Project", "Implement this week's capstone milestone yourself; review with the mentor."],
            ["45 min", "Mock interview or weekly review", "One mock round or the weekly review report."],
        ],
    },
};

export const REVISION_OFFSETS = [1, 3, 7, 14, 30];

export const REVISION_RULES = [
    "Revise by active recall: close the notes, explain aloud or write the answer, then check.",
    "Each topic is scheduled at +1, +3, +7, +14 and +30 days after you learned it.",
    "Rate your confidence 1-5 after each revision. Anything 3 or below goes back into the weak-topic list.",
    "Every wrong answer goes into the mistake journal with a root cause, not just the right answer.",
    "Problems solved with hints or the solution are re-solved from scratch within a week.",
];

export const WEEKLY_REVIEW = [
    "Topics completed and topics skipped",
    "DSA: attempted / solved alone / solved with hints / needed solution",
    "Java, backend and design progress (one line each)",
    "Project milestone status",
    "Revision completed vs due",
    "Weakest 3 topics for next week",
    "Biggest recurring mistake (from the mistake journal)",
    "Consistency: days practised out of 7 (minimum days count)",
    "Plan for next week: if behind, cut optional items; if ahead, raise difficulty",
];

export const CATCH_UP = [
    "Missed one day: do not double up. Resume with today's plan and add only the missed *essential* topic if it blocks tomorrow.",
    "Missed 2-3 days: do two minimum days, then continue. Drop optional DSA problems first, never revision.",
    "Missed a week: re-run the diagnostic on the last topics, pick the weakest three, and shift the plan by up to 3 days. Do not restack a backlog.",
    "Feeling overwhelmed: do exactly one clear next action (one problem or one concept). Stop planning.",
    "Never change the whole roadmap because of anxiety. Adjust only after the weekly review.",
];

export const MOCK_PLAN = [
    { day: 14, type: "DSA mock (2 problems, 60 min)", focus: "Arrays, hashing, two pointers, sliding window; communication structure" },
    { day: 21, type: "Coding + Java fundamentals (75 min)", focus: "Phase 1 checkpoint; OOP, collections, HashMap" },
    { day: 28, type: "Core Java + concurrency (60 min)", focus: "Threads, executors, JVM, scenario questions" },
    { day: 35, type: "Spring + SQL round (60 min)", focus: "IoC, proxies, transactions, SQL window functions" },
    { day: 42, type: "Coding + backend (90 min)", focus: "Trees/linked lists + REST/Spring/SQL; Phase 2 checkpoint" },
    { day: 49, type: "Hibernate + security + testing (60 min)", focus: "N+1, locking, JWT, test design" },
    { day: 56, type: "LLD machine-coding mock (60 min)", focus: "Parking lot / rate limiter, runnable code" },
    { day: 63, type: "HLD mock (45 min)", focus: "URL shortener, Kafka/Redis choices; Phase 3 checkpoint" },
    { day: 70, type: "HLD + project (60 min)", focus: "Notification service / order system; project deep dive" },
    { day: 77, type: "Full loop, part 1 (3 rounds)", focus: "Coding, backend, design; Phase 4 checkpoint" },
    { day: 84, type: "Full loop, part 2 (behavioural + project + HLD)", focus: "STAR stories, resume walkthrough" },
    { day: 90, type: "Final full-loop mock", focus: "Everything; honest readiness assessment" },
];

export const MOCK_RUBRIC = [
    "Technical accuracy", "Problem solving", "Coding quality", "Communication", "Confidence",
    "Complexity analysis", "Design decisions and trade-offs", "Handling follow-ups and changed requirements",
];

export const READINESS_LEVELS = [
    { id: "not-ready", label: "Not ready", note: "Frequent blockers on basics; cannot finish Easy problems or explain core concepts." },
    { id: "beginner", label: "Beginner", note: "Understands concepts but needs heavy hints; struggles to communicate and code under time." },
    { id: "developing", label: "Developing", note: "Solves Easy/some Medium alone; knows internals partly; gaps show under follow-ups." },
    { id: "ready", label: "Interview-ready for realistic roles", note: "Solves most Medium problems; explains Java/Spring/SQL clearly; completes LLD and basic HLD." },
    { id: "strong", label: "Strong mid-level candidate", note: "Consistent performance across rounds; confident trade-off reasoning; strong project depth." },
];

export const PROJECT = {
    title: "Scalable Order Management Platform",
    stack: "Java, Spring Boot, PostgreSQL/MySQL, Redis, Kafka, Docker, JUnit/Testcontainers, Prometheus/Grafana",
    rule: "You implement every feature yourself. The mentor reviews your code, asks questions, suggests improvements and helps debug. Never paste generated code you cannot defend.",
    milestones: [
        { weeks: [1, 2], title: "Foundation", items: ["Repo, Maven/Gradle, Docker Compose with Postgres", "Entities: User, Product, Order, OrderLine", "Flyway/Liquibase migrations", "Basic CRUD + validation + global exception handler"] },
        { weeks: [3, 4], title: "Core order flow", items: ["Create order with transaction boundaries", "Inventory reservation with atomic UPDATE or optimistic lock", "Order state machine (NEW, PAID, SHIPPED, CANCELLED)", "Idempotency-Key on create order"] },
        { weeks: [5, 6], title: "Security and quality", items: ["JWT auth, roles, ownership checks", "Pagination/filtering, DTO mapping", "Unit tests (Mockito) + @WebMvcTest + Testcontainers repo tests", "Fix an N+1 and prove it with a query-count test"] },
        { weeks: [7, 8], title: "Caching and concurrency", items: ["Redis cache-aside for product reads with TTL + jitter", "Rate limiter on public endpoints", "Concurrency test: 50 threads buying the last item", "Distributed-safe stock handling"] },
        { weeks: [9, 10], title: "Event-driven", items: ["Outbox table + relay publishing OrderCreated to Kafka", "Idempotent consumers: Inventory, Notification", "Retry topic + dead-letter topic", "Payment simulation + saga with compensation"] },
        { weeks: [11, 12], title: "Operability and polish", items: ["Structured logs + correlation id, Micrometer metrics, Grafana panel", "Multi-stage Dockerfile, CI pipeline (build + tests)", "Architecture diagram, schema, API docs, README", "Failure scenarios doc, resume bullets, 10-minute walkthrough script"] },
    ],
    deliverables: ["Architecture diagram", "Database schema", "API documentation", "README", "Design decisions and trade-offs", "Failure scenarios", "Testing strategy", "Resume bullets", "Interview walkthrough"],
};

export const ROUNDS = [
    { name: "Coding round", prep: ["DSA patterns in Java", "Complexity and edge cases", "Narrating the approach", "Writing compilable code on a plain editor"] },
    { name: "Core Java round", prep: ["Collections and HashMap internals", "Concurrency and memory model", "JVM, GC, memory leaks", "Scenario questions (deadlock, leak, pool exhaustion)"] },
    { name: "Backend round", prep: ["Spring internals: IoC, proxies, auto-config", "Hibernate: N+1, lazy loading, locking", "Transactions and isolation", "REST design, security, debugging"] },
    { name: "LLD round", prep: ["Requirements to entities", "SOLID and the right patterns", "Runnable code in 45-60 minutes", "Extensibility and concurrency"] },
    { name: "HLD round", prep: ["The 7-step framework", "Estimation", "Caching, queues, consistency", "Failure handling and trade-offs"] },
    { name: "Project deep dive", prep: ["Architecture and request flow", "Your exact contribution", "Production bugs and fixes", "Trade-offs and what you would change"] },
    { name: "Behavioural", prep: ["8-story STAR bank", "Why switching", "Conflict, mistake, deadline", "AI usage as an engineer"] },
];

export const BEHAVIOURAL = [
    "Tell me about yourself.", "Why are you switching?", "What is your biggest technical challenge?", "Tell me about a production issue.",
    "Tell me about a mistake.", "Tell me about a disagreement.", "How do you handle deadlines?", "How do you handle unclear requirements?",
    "Why should we hire you?", "Strengths and weaknesses?", "How do you use AI as an engineer?",
];

export const JOB_STRATEGY = {
    tiers: [
        { name: "Stretch", desc: "Top product, fintech and large tech companies. Apply later (Day 60+) with referrals; expect harder DSA and HLD.", target: "5-8 applications" },
        { name: "Strong targets", desc: "Growth-stage product/SaaS and strong engineering orgs. Core of your effort from Day 55.", target: "10-15 applications" },
        { name: "Realistic", desc: "Mid-size product companies and GCCs. Start at Day 50; use them as live practice.", target: "10-15 applications" },
        { name: "Backup", desc: "Solid startups and services with good engineering. Keep a few warm for leverage.", target: "5 applications" },
    ],
    timeline: [
        { day: 35, task: "Draft resume and LinkedIn; list 30 target companies across tiers." },
        { day: 45, task: "Resume final; story bank drafted; tracker created." },
        { day: 50, task: "Start applying to Realistic tier; ask 5 referrals." },
        { day: 56, task: "Apply to Strong tier; 5 recruiter outreach messages." },
        { day: 63, task: "First interviews are practice: record what was asked." },
        { day: 70, task: "Apply to Stretch tier with referrals." },
        { day: 77, task: "Targeted plan per scheduled interview from its job description." },
        { day: 84, task: "Negotiation preparation: research ranges from fresh sources, never old numbers." },
    ],
    tracker: ["Company", "Role", "Tier", "Source / referral", "Applied on", "Stage", "Next step", "Feedback", "Prep needed"],
    note: "Do not wait to feel perfect. Check current Indian market data (skills, salary ranges) from fresh sources before negotiating. No outcome is guaranteed; the aim is to maximise skill and interview performance.",
};

export const AI_USE = [
    "Use AI to explain code you are reading, then re-explain it in your own words.",
    "Use AI to generate extra test cases and edge cases, then reason about whether each is right.",
    "Use AI to review your solution after you finish, never to produce it before you try.",
    "Use AI to explore architecture options, then verify claims in docs or by running code.",
    "Rule: if you cannot explain and defend a line, it does not go into your project.",
    "Rule: no AI while solving DSA or writing interview-style code; practise the way you will be tested.",
];

export const MISTAKE_CATEGORIES = [
    "DSA mistake", "Java misconception", "Spring misconception", "SQL mistake", "Design mistake",
    "Debugging mistake", "Communication mistake", "Interview mistake",
];

export const MENTOR_RULES = [
    "Learn from fundamentals, progressively. Four years of experience is not proof of mastery.",
    "Think and code independently before looking at any answer.",
    "Explain concepts aloud; watching a tutorial is not mastery.",
    "Track mistakes, revisit weak topics, adapt the plan only after the weekly review.",
    "Start applying before Day 90. Keep the goal realistic. Never shame a missed day.",
];

// Diagnostic: 12 areas, each with 2 starter questions answered on paper, plus a 1-5 self rating.
export const DIAGNOSTIC = [
    { id: "java", area: "Java", questions: ["Explain what happens in HashMap.put(key, value) including collision and resize.", "Difference between abstract class and interface; when to use each?"] },
    { id: "dsa", area: "DSA", questions: ["Find two numbers in an array that sum to a target. Give brute force and optimal, with complexity.", "Reverse a linked list iteratively. What are the edge cases?"] },
    { id: "sql", area: "SQL", questions: ["Write a query for the second highest salary per department.", "INNER vs LEFT JOIN; WHERE vs HAVING."] },
    { id: "spring", area: "Spring Boot", questions: ["What does @SpringBootApplication do and how does auto-configuration decide to create a bean?", "Why can @Transactional be ignored on a method call?"] },
    { id: "hibernate", area: "Hibernate", questions: ["What is the N+1 problem and how do you fix it?", "Explain lazy vs eager loading and LazyInitializationException."] },
    { id: "concurrency", area: "Concurrency", questions: ["What does volatile guarantee and what does it not?", "How can two threads deadlock and how do you prevent it?"] },
    { id: "lld", area: "LLD", questions: ["Sketch the classes for a Parking Lot. Where would Strategy apply?", "Explain Open/Closed with an example from your code."] },
    { id: "hld", area: "System Design", questions: ["How would you estimate QPS and storage for a URL shortener?", "Where would you add a cache and how would you invalidate it?"] },
    { id: "kafka", area: "Kafka", questions: ["What is a partition and what does it guarantee?", "How do you make a consumer idempotent?"] },
    { id: "redis", area: "Redis", questions: ["Explain cache-aside and one failure mode.", "How would you implement a rate limiter with Redis?"] },
    { id: "docker", area: "Docker / DevOps", questions: ["Image vs container; why multi-stage builds?", "How do you roll back a failed deployment?"] },
    { id: "testing", area: "Testing", questions: ["How would you test a method that calls a payment service that sometimes times out?", "Unit vs integration test; when do you use Testcontainers?"] },
];
