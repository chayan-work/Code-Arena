import { buildTopic } from "./schema";

export const topics = [
    buildTopic({
        id: "end-to-end-design-method",
        module: "interview-mastery",
        order: 1601,
        title: "The End-to-End Design Method",
        track: "HLD",
        prerequisites: ["requirements-and-scope", "capacity-estimation", "tradeoffs-and-decision-making"],
        relatedTopics: ["case-study-url-shortener", "case-study-ride-sharing"],
        estimatedMinutes: 30,
        theory: {
            definition: `A repeatable, ten-step method for answering any **system design interview** question within a fixed time budget:

1. **Clarify requirements**
2. **Estimate capacity**
3. **Define APIs**
4. **Sketch the data model**
5. **Draw the high-level architecture**
6. **Identify bottlenecks**
7. **Discuss failure modes and mitigations**
8. **Drill into the low-level design** of 1-2 critical components
9. **Apply relevant design patterns**
10. **State trade-offs** explicitly`,
            whyItExists: `Without a method, candidates either freeze on a vague prompt like "design Twitter," or dive straight into technology choices ("I'll use Kafka and Redis") without ever justifying them against actual requirements.

Interviewers aren't grading whether you produce a production-ready architecture in 45 minutes — that's impossible. They're grading whether you have a **repeatable process** for turning ambiguity into a defensible design under time pressure.

The method exists to make that process visible and auditable to the interviewer at every step, not just in your head.`,
            coreConcepts: [
                "**Clarify requirements**: convert a one-line prompt into an explicit list of functional requirements and non-functional priorities, and state what's out of scope.",
                "**Estimate capacity**: a quick back-of-envelope pass on QPS, storage, and bandwidth — this isn't decoration, it directly determines whether you need sharding, caching, or a single database is enough.",
                "**Define APIs**: the contract between client and system, which forces you to nail down exactly what operations exist before you design anything underneath them.",
                "**Sketch the data model**: entities, relationships, and which store(s) they belong in.",
                "**Draw the high-level architecture**: components, data flow, and how requests move through the system.",
                "**Identify bottlenecks**: the single highest-traffic or highest-risk path in your own design — this is where most of the interesting conversation happens.",
                "**Discuss failure modes**: what happens when any one component in your diagram is down, slow, or partitioned from the rest.",
                "**Drill into LLD**: pick the one or two components where the interesting object-design decisions live (e.g. the matching algorithm, the state machine) and go deep.",
                "**Apply design patterns**: where a GoF pattern genuinely clarifies the LLD drill-down (Strategy for pricing, State for a workflow), name it explicitly.",
                "**State trade-offs**: for every non-trivial decision, say what you gave up and why that's the right call given the stated requirements."
            ],
            howItWorks: `A 45-minute interview breaks down into a workable time budget across the ten steps:

| Phase | Time budget | What happens |
|---|---|---|
| Requirements & scope | 5 min | Clarify functional and non-functional requirements, and state what's out of scope. |
| Capacity estimation | 5 min | Back-of-envelope pass on QPS, storage, and bandwidth. |
| API & data model | 5 min | Define the client-system contract, then sketch entities and relationships. |
| High-level architecture + deep-dive | 15 min | Draw components and data flow, then go deep on the 1-2 most interesting components. |
| Bottlenecks, failure modes & trade-offs | 10 min | Discuss where risk concentrates, what breaks, and what you gave up. |
| Buffer | 5 min | Room for interviewer questions. |

The method is deliberately **front-loaded**: the first 10 minutes (requirements + estimation) look slow, but they're what let every later decision be justified instead of asserted.

If you skip them, you'll either over-engineer for a scale nobody asked for, or under-engineer past a requirement the interviewer explicitly stated.`,
            internalMechanics: `The method works because each step **constrains** the next one, forming a chain of dependencies:

1. **Requirements** bound what capacity estimation needs to cover.
2. **Capacity estimation** tells you whether a single database is enough, or whether you need to talk about sharding at all.
3. **API definition** forces the data model to actually support every operation you promised.
4. **Data model** constrains which architecture components are even necessary.

Skipping a step doesn't just lose that step's content — it removes the justification for every step that follows. That's exactly when candidates start making unmotivated, technology-name-dropping choices.`,
            analogy: "It's the same discipline as a doctor's differential diagnosis: ask questions first (history), run the cheap tests before the expensive ones (vitals before imaging), and never jump straight to a treatment plan (technology choice) before you've actually characterized the problem (requirements)."
        },
        mentalModel: "The interviewer is not looking for the one correct architecture — they're looking for evidence that you can navigate from an ambiguous prompt to a defensible, trade-off-aware design without either freezing or guessing. Treat every step of the method as a checkpoint you narrate out loud, not a checklist you silently complete in your head.",
        examples: {
            realWorld: [
                "Applying this method to 'design a URL shortener': 2 minutes of requirements clarification immediately surfaces that it's overwhelmingly read-heavy, which then justifies caching and a Key Generation Service later — the method turns a memorized answer into a derived one.",
                "Applying it to 'design a ride-sharing app': capacity estimation surfaces that location pings, not ride requests, are the dominant write load, which correctly redirects the whole conversation toward geospatial indexing and streaming ingestion instead of just CRUD on a rides table."
            ],
            code: null
        },
        diagram: {
            kind: "flowchart",
            mermaid: "flowchart TD\n    A[Clarify requirements & scope] --> B[Estimate capacity]\n    B --> C[Define APIs]\n    C --> D[Sketch data model]\n    D --> E[Draw high-level architecture]\n    E --> F[Identify bottlenecks]\n    F --> G[Discuss failure modes]\n    G --> H[Drill into LLD for 1-2 components]\n    H --> I[Apply relevant design patterns]\n    I --> J[State trade-offs explicitly]",
            caption: "The ten-step method, in the order it should be narrated in an interview."
        },
        application: {
            whenToUse: ["Any open-ended system design interview prompt, regardless of the specific system asked about.", "Structuring your own practice sessions so you build the habit of narrating each step instead of jumping to a diagram."],
            whenNotToUse: ["Don't treat the time budget as rigid — if the interviewer is clearly probing one area (e.g. they keep asking about consistency), follow their lead rather than mechanically moving to the next step.", "Don't recite every step for a narrow, already-scoped follow-up question (e.g. 'how would you add rate limiting to what you just designed') — that only needs the relevant later steps."],
            comparisons: [{ vs: "Jumping straight to architecture", note: "Skipping requirements/estimation produces a design that looks confident but can't be defended when the interviewer asks 'why did you choose that' — the method exists precisely to make every choice traceable to a stated requirement." }],
            advantages: ["Works for literally any prompt, since it doesn't assume a specific system.", "Makes your reasoning auditable to the interviewer at every step, which is what's actually being graded.", "Naturally produces the trade-off discussion interviewers are listening for, instead of you having to remember to add one at the end."],
            disadvantages: ["Rigidly followed step-by-step with no adaptation to interviewer signals, it can feel scripted or waste time on steps the interviewer doesn't care about for this particular question.", "Under real time pressure it's easy to over-invest in early steps (estimation) and run out of time for the LLD drill-down, which is often where the most differentiating conversation happens."],
            tradeoffs: ["Breadth vs depth: spending the full budget on every step gives broad coverage but shallow depth everywhere; skipping straight to a deep dive on one component risks never covering the required breadth — the time budget above is a starting point to adapt live."],
            commonMistakes: [
                "Treating capacity estimation as a box-ticking exercise disconnected from the design that follows, instead of using the numbers to justify later decisions.",
                "Never stating an explicit trade-off out loud, leaving the interviewer to infer whether you understood there was one.",
                "Going deep on LLD for a component nobody asked about while never finishing the high-level architecture.",
                "Presenting only one architecture with no acknowledgment that alternatives existed and were considered."
            ]
        },
        practice: {
            think: "Before your next mock interview, write the ten steps on a sticky note and decide, in advance, roughly how many minutes you'll spend on each — then notice in the mock which step you actually overran, and why.",
            attempt: "Take the prompt 'design a parking garage payment system' and run the first three steps only: clarify requirements (what payment methods? attended or unattended? multiple garages?), estimate capacity (how many transactions/day is 'a parking garage' — pick a number and justify it), and define the core API.",
            hint: "For capacity estimation here, the scale is almost certainly small (a single garage serves a few hundred cars/day) — the point isn't to make the numbers big, it's to notice that a small estimated scale should change your later architecture choices (no need for sharding or a message queue) just as much as a large one would.",
            solution: "Requirements: functional — pay by card/cash/app, print/validate a ticket, handle a lost-ticket flat fee; non-functional — must work offline briefly if the network blips, latency under 2s per transaction. Out of scope: reservation system. Capacity: ~500 cars/day at one garage → ~1 transaction/3 minutes average, trivially low QPS, so no need to design for horizontal scaling — a single instance with a local SQLite/Postgres and an async retry queue for the network-dependent card processor is entirely sufficient. API: `POST /entry {plate}` returns a ticketId; `POST /exit {ticketId, paymentMethod}` returns a receipt.",
            explanation: "This demonstrates the method's real value: correctly-run capacity estimation for a small system justifies deliberately NOT building a complex distributed architecture, which is just as important an interview signal as knowing how to shard a large one — over-engineering a small system is exactly the mistake the method is meant to prevent."
        },
        interviewQuestions: {
            beginner: ["What are the ten steps of the end-to-end design method, in order?", "Why does the method start with requirements instead of jumping to architecture?", "What's a reasonable time budget for each phase in a 45-minute interview?"],
            intermediate: ["How does capacity estimation change your architecture decisions later in the interview — give a concrete example?", "What should you do if the interviewer keeps steering you toward one specific area instead of following your planned steps?", "How do you decide which one or two components deserve a full LLD drill-down?"],
            advanced: ["How would you adapt this method for a 20-minute phone screen versus a 60-minute onsite round?", "What's the difference between stating a trade-off convincingly versus just listing pros and cons without a recommendation?", "How do you recover mid-interview if you realize ten minutes in that your initial scope was wrong?"],
            followUps: ["If you had to cut one of the ten steps under severe time pressure, which would you cut and why?", "How would you signal to the interviewer that you're aware of a shortcut you're deliberately taking due to time?"]
        },
        videos: [{ title: "How to Pass a System Design Interview (The 45-Minute Blueprint)", creator: "Code with Lucian", url: "https://www.youtube.com/watch?v=HcC9Du6RWwk" }],
        revisionCheatSheet: [
            "Clarify → Estimate → APIs → Data model → HLD → Bottlenecks → Failure modes → LLD → Patterns → Trade-offs.",
            "Suggested 45-min budget: ~5/5/5/15/10/5 minutes across the phases above.",
            "Every later decision should be traceable back to a stated requirement or estimated number — never assert a technology choice unjustified.",
            "Always end with an explicit trade-off statement, not just a finished diagram.",
            "Adapt the budget live to what the interviewer is actually probing — the method is a checklist to narrate, not a script to recite unchanged."
        ],
        assessment: {
            questions: [
                { q: "Why does the method put requirements and capacity estimation before architecture?", options: ["Because interviewers require it as a formality", "Because every later decision (caching, sharding, technology choice) needs to be justified against a stated requirement or estimated number", "Because architecture diagrams take too long to draw first", "There is no real reason, it's just convention"], correctIndex: 1, explanation: "Skipping straight to architecture removes the justification for every choice that follows — the early steps are what make later decisions defensible rather than asserted." },
                { q: "In the parking-garage practice exercise, what did correctly running capacity estimation justify?", options: ["Building a globally sharded, multi-region system", "Deliberately NOT building complex distributed infrastructure, since the real scale was small", "Skipping the API design step entirely", "Using Kafka for all transactions"], correctIndex: 1, explanation: "A small, honestly-estimated scale should lead to a deliberately simple design — over-engineering a small system is exactly the failure mode good capacity estimation prevents." },
                { q: "What should you do if the interviewer keeps steering the conversation toward one specific area?", options: ["Ignore them and finish your planned steps in order", "Follow their lead — the method is a guide to adapt live, not a rigid script", "End the interview early", "Insist on covering every step in equal time regardless"], correctIndex: 1, explanation: "The method's steps are checkpoints to narrate, not a fixed script — adapting to what the interviewer is actually probing is expected and rewarded." },
                { q: "What is the actual purpose of the LLD drill-down step in this method?", options: ["To design every class in the entire system", "To go deep on the one or two components where the most interesting object-design decisions live", "To replace the high-level architecture step entirely", "It's optional and can always be skipped"], correctIndex: 1, explanation: "Time is limited, so the method asks you to select the highest-value component(s) for a deep dive rather than spreading LLD effort thinly across the whole system." }
            ]
        }
    })
];
