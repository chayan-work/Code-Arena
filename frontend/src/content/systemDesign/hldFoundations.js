import { buildTopic } from "./schema";

export const topics = [
    buildTopic({
        id: "requirements-and-scope",
        module: "hld-foundations",
        order: 101,
        title: "Requirements & Scope",
        track: "HLD",
        prerequisites: [],
        relatedTopics: ["functional-vs-nonfunctional", "capacity-estimation", "tradeoffs-and-decision-making", "end-to-end-design-method"],
        estimatedMinutes: 25,
        theory: {
            definition: `**Requirements and scope gathering** is the disciplined first step of any system design exercise. It converts an intentionally vague prompt ("design X") into an explicit, prioritized, bounded list of what the system must do, how well it must do it, and — just as importantly — what it will deliberately NOT do.

This happens before a single box or arrow is drawn.`,
            whyItExists: `Prompts like "design Twitter" or "design a URL shortener" are open-ended on purpose — there is no single correct system behind them. A URL shortener could mean a simple redirect service, or a full analytics platform with custom aliases, expiry, and fraud detection; each version implies a completely different architecture.

If you start designing before agreeing on scope, you either build the wrong thing extremely well, or you try to build every possible feature and run out of time having designed nothing well.

**Requirements gathering exists to align you and the interviewer** (or you and the actual stakeholder in real engineering work) on a shared, achievable target before any effort is spent. It also gives you a paper trail you can point back to when trade-off decisions get questioned later — "we deprioritized X because we scoped it out as should-have, not must-have."`,
            coreConcepts: [
                "**Clarifying questions**: the interviewer/prompt is intentionally underspecified — your job is to ask questions that materially change the design, not trivia. \"Should users be able to edit a posted comment?\" changes the data model; \"what font does the button use?\" does not.",
                "**Functional scope**: the concrete list of user-facing capabilities the system must support, phrased as verbs (\"a user can upload a photo\", \"a user can follow another user\").",
                "**MoSCoW prioritization**: **Must-have** (system is broken without it), **Should-have** (important but the system works without it), **Could-have** (nice-to-have, first cut if time runs short), **Won't-have** (explicitly excluded this round).",
                "**Out-of-scope statement**: an explicit, spoken-aloud list of adjacent features you are NOT designing, and why — this is what separates a candidate who ran out of time from one who deliberately controlled scope.",
                "**Assumptions**: when the interviewer can't or won't answer a question, state a reasonable assumption out loud and move on, rather than blocking on it."
            ],
            howItWorks: `A practical requirements pass has four moves, done in order:

1. **Restate** the prompt in your own words to confirm you understood it.
2. **Ask 3-6 clarifying questions** that would each change your architecture if answered differently — favor questions about actors (who uses this: end users, other services, admins?), core actions (what are the 2-4 things this system is fundamentally for?), and constraints (scale, existing systems it must integrate with).
3. **Convert the answers** into a short bullet list of functional requirements, then run each one through MoSCoW. A system with 10 "must-haves" hasn't been scoped, it's been transcribed — force yourself down to 3-5 must-haves.
4. **State explicitly what's out of scope** ("I will not design payment processing / admin moderation tools / analytics in this session — I'm focusing on the core post-and-feed flow") so everyone knows the boundary of the exercise.`,
            internalMechanics: `This isn't a technical mechanism so much as a repeatable checklist — but the failure modes are mechanical and predictable:

1. **Anchoring** on the first feature mentioned and designing only for that, missing that the interviewer actually cares about a different axis — e.g. spending 20 minutes on the URL-encoding scheme for a shortener when the interviewer wanted to talk about handling 100M redirects/day.
2. **Treating every requirement as equally important**, which produces a design with no clear bottleneck to defend.
3. **Skipping the out-of-scope statement**, so 30 minutes in, the interviewer asks "what about search?" and you have no ready answer for why you didn't cover it.`,
            analogy: "A contractor who starts pouring a foundation before asking 'how many floors, and is this for living in or for storage?' will build something structurally sound and completely wrong for the client's needs. The blueprint conversation (requirements) is cheap; redoing the foundation (architecture) is not. Ten minutes of clarifying questions is the cheapest insurance in the entire design process."
        },
        mentalModel: "Every open-ended design prompt hides a decision tree of possible systems. Requirements gathering is the act of picking one path down that tree explicitly, out loud, before you start building — so that everything you design afterward is defensible as 'given what we agreed to build, this is the right architecture,' rather than a guess the interviewer has to reverse-engineer your intent from.",
        examples: {
            realWorld: [
                "Interview prompt 'design a ride-sharing app': a candidate who asks 'are we matching riders to nearby drivers in real time, or is this more like a scheduled-ride booking system?' has just identified that the entire matching/geo-indexing architecture depends on that one answer.",
                "Real engineering: a product manager asks for 'search on the dashboard.' A requirements pass surfaces that 'search' actually means five different things to five stakeholders (search my own data vs. search everyone's, exact match vs. fuzzy, real-time vs. overnight-indexed) — scoping this in a doc before writing code avoids building the wrong kind of search entirely.",
                "Case-study prep: for 'design Pastebin', explicitly scoping out 'user accounts and paste ownership' as a could-have lets you spend the bulk of interview time on the core must-haves — generating unique IDs, storage, and expiry — instead of spreading thin."
            ],
            code: null
        },
        diagram: {
            kind: "flowchart",
            mermaid: "flowchart TD\n    A[Open-ended prompt: 'Design X'] --> B[Restate prompt in own words]\n    B --> C[Ask clarifying questions: actors, core actions, constraints]\n    C --> D[List functional requirements]\n    D --> E[Apply MoSCoW: Must / Should / Could / Won't]\n    E --> F[State out-of-scope items explicitly]\n    F --> G[Proceed to NFRs and capacity estimation]",
            caption: "The requirements-and-scope pass: from a vague prompt to a bounded, prioritized, explicitly-scoped design target."
        },
        application: {
            whenToUse: [
                "At the very start of every system design interview or design document, before any architecture diagram.",
                "When a stakeholder's request is phrased as a solution ('add a cache') rather than a need — requirements gathering surfaces the underlying need ('reads are too slow') which may have a better solution.",
                "Whenever scope creep threatens a project timeline — re-running MoSCoW prioritization is the fastest way to renegotiate what 'done' means."
            ],
            whenNotToUse: [
                "Not a substitute for capacity estimation or NFR definition — it's the step before those, not instead of them.",
                "Don't over-invest in this phase: 5-10 minutes of an interview, not 20 — the goal is to unblock design, not to fully specify a PRD.",
                "Skip re-litigating scope once it's agreed; revisiting it repeatedly mid-design signals indecision rather than rigor."
            ],
            comparisons: [
                { vs: "Functional vs non-functional requirements (the next topic)", note: "Requirements-and-scope is about WHICH functional requirements make the cut and in what priority order; functional-vs-nonfunctional is about the two different KINDS of requirement you gather once scope is set." },
                { vs: "Full product requirements document (PRD)", note: "A PRD is exhaustive and written for a multi-month roadmap; interview/design-session scoping is a fast, verbal, 80/20 version aimed at unblocking an architecture discussion in minutes." }
            ],
            advantages: [
                "Prevents wasted design effort on features nobody asked for.",
                "Creates a shared, explicit contract you can point back to when trade-offs are questioned later.",
                "Signals seniority in an interview — jumping straight to boxes and arrows is a classic junior-level tell."
            ],
            disadvantages: [
                "Adds a few minutes of upfront overhead before any 'visible' design work starts.",
                "Over-doing it (10+ minutes of questions) can read as stalling rather than rigor.",
                "Requirements can still change mid-design in real systems — this step reduces but doesn't eliminate that risk."
            ],
            tradeoffs: [
                "Breadth vs depth: covering more must-have features means less time to go deep on any one of them — MoSCoW exists precisely to make you choose.",
                "Asking vs assuming: too many clarifying questions stalls momentum; too few and you design the wrong system — calibrate to 3-6 high-leverage questions."
            ],
            commonMistakes: [
                "Diving straight into architecture because the prompt 'sounds familiar' (e.g. assuming 'design Twitter' means exactly what a previous prep video covered).",
                "Asking clarifying questions that don't actually change the design ('what programming language?') instead of ones that do ('read-heavy or write-heavy?').",
                "Producing a requirements list with 12 'must-haves' — an un-prioritized list is not a scoped list.",
                "Never stating what's out of scope, leaving the interviewer to wonder whether you forgot a feature or deliberately excluded it."
            ]
        },
        practice: {
            think: "Before answering, ask yourself: if I got three different truthful answers to my clarifying question, would I actually design three different systems? If not, it wasn't a high-leverage question.",
            attempt: "You're asked to 'design a notification system.' Write down 5 clarifying questions you'd ask, then convert your best-guess answers into a MoSCoW-prioritized functional requirements list, and one sentence stating what's explicitly out of scope.",
            hint: "Think about the axes that change architecture the most: delivery channels (push/email/SMS — fan-out strategy differs per channel), delivery guarantees (best-effort vs at-least-once), and whether notifications are triggered by other services (event-driven) or generated on a schedule (batch).",
            solution: "Clarifying questions: (1) Which channels — push, email, SMS, in-app, or all four? (2) Who triggers a notification — other internal services via an event, or a scheduled/batch job, or both? (3) Do we need delivery guarantees (at-least-once, must-not-duplicate) or is best-effort acceptable? (4) What's the expected volume — thousands or hundreds of millions of notifications/day? (5) Do users need read/unread state and a notification history/inbox, or is this fire-and-forget?\nMust-have: accept a notification request from internal services (event-driven), deliver via push and email, at-least-once delivery, basic templating.\nShould-have: user preference center (mute a channel/category), delivery status tracking.\nCould-have: SMS channel, in-app notification inbox with read/unread state.\nWon't-have (this session): building a full marketing-campaign scheduling UI, or in-app chat.",
            explanation: "Each clarifying question maps directly to an architectural fork: channel count determines fan-out complexity, trigger source determines whether you need a queue consumer or a cron scheduler, and delivery guarantees determine whether you need idempotency keys and dedup logic downstream. Scoping SMS and the inbox as could/won't-have lets you spend the bulk of design time on the push+email at-least-once path, which is where most of the real complexity (retries, rate limits per user, template rendering) actually lives."
        },
        interviewQuestions: {
            beginner: ["Why do we ask clarifying questions before designing a system instead of just starting?", "What is MoSCoW prioritization and what do each of the four letters stand for?", "Give an example of a clarifying question that would change your architecture, and one that wouldn't."],
            intermediate: ["How would you handle an interviewer who says 'just design whatever you think is best' when you ask for scope?", "Why is explicitly stating out-of-scope items considered good practice rather than an admission of incompleteness?", "How do you decide how many clarifying questions is 'enough' before moving on?"],
            advanced: ["In a real production setting, requirements can shift mid-project — how would you design your first architecture to be resilient to likely scope changes rather than just the requirements as stated on day one?", "How would you scope a system differently if you knew it needed to support 10x growth in 12 months versus a fixed, known user base?"],
            followUps: ["If the interviewer's answer to a clarifying question surprises you and invalidates an assumption you already started building on, how do you recover mid-interview?", "How would your must-have list change if this were a real 2-week sprint deliverable instead of a 45-minute interview?"]
        },
        videos: [{ title: "Understanding & Clarifying Requirements in System Design Interviews", creator: "Software Interviews Prep", url: "https://www.youtube.com/watch?v=YueZhOofC1E" }],
        revisionCheatSheet: [
            "Always restate the prompt in your own words first — confirms shared understanding.",
            "Ask 3-6 clarifying questions that would each change the architecture if answered differently.",
            "MoSCoW: Must-have, Should-have, Could-have, Won't-have — force a short must-have list (3-5 items).",
            "Always state out-of-scope items out loud — it signals deliberate control, not forgetfulness.",
            "State assumptions explicitly when a question can't be answered, and move on.",
            "This step precedes, and feeds into, functional/non-functional requirements and capacity estimation."
        ],
        assessment: {
            questions: [
                { q: "What is the primary purpose of asking clarifying questions before designing a system?", options: ["To fill interview time", "To align on which of many possible systems is being built before investing design effort", "To show off technical vocabulary", "To avoid writing any code"], correctIndex: 1, explanation: "Open-ended prompts hide many possible systems; clarifying questions pick one path so the rest of the design effort isn't wasted on the wrong target." },
                { q: "In MoSCoW prioritization, what does a 'Won't-have' item represent?", options: ["A bug to fix later", "A feature explicitly excluded from this round of design, stated out loud", "The lowest-priority must-have", "A feature nobody thought of"], correctIndex: 1, explanation: "Won't-have is a deliberate, explicit exclusion — different from simply forgetting a feature, and it's called out so everyone shares the same understanding of scope." },
                { q: "Which of these is a high-leverage clarifying question that would likely change your architecture?", options: ["What color should the UI buttons be?", "Should we use tabs or spaces in the code?", "Is this read-heavy or write-heavy, and what's the expected scale?", "What should we name the git repository?"], correctIndex: 2, explanation: "Read/write ratio and scale directly drive decisions like caching strategy, database choice, and indexing — that's the hallmark of a high-leverage question." },
                { q: "Why is it considered a mistake to produce a requirements list where every item is marked 'must-have'?", options: ["Because must-haves are always wrong", "Because an unprioritized list hasn't actually been scoped — it just restates the prompt", "Because interviewers dislike long lists", "Because MoSCoW requires exactly one must-have"], correctIndex: 1, explanation: "If nothing is deprioritized, no real scoping decision was made — the point of MoSCoW is forcing hard choices about what matters most given limited time." }
            ]
        }
    }),
    buildTopic({
        id: "functional-vs-nonfunctional",
        module: "hld-foundations",
        order: 102,
        title: "Functional vs Non-Functional Requirements",
        track: "HLD",
        prerequisites: ["requirements-and-scope"],
        relatedTopics: ["capacity-estimation", "scalability-and-performance", "reliability-and-availability", "consistency-cap-theorem", "tradeoffs-and-decision-making"],
        estimatedMinutes: 30,
        theory: {
            definition: `A **functional requirement (FR)** describes WHAT a system does — a concrete, user-facing capability ("a user can post a photo", "a user can search for a product by name").

A **non-functional requirement (NFR)** describes HOW WELL the system does it — a quality attribute like latency, throughput, availability, consistency, durability, security, or cost that constrains every architectural decision regardless of which feature is being discussed.`,
            whyItExists: `Two systems can share an identical functional requirements list — "users can post and read messages" — and still be entirely different pieces of engineering depending on their NFRs. A system that needs 99.99% availability with sub-100ms \`p99\` latency at 1M QPS is a fundamentally harder (and more expensive) problem than the same feature set serving 100 users with best-effort uptime.

NFRs exist because "it works" is not the same question as "it works well enough, for enough people, reliably enough, for an acceptable cost." It's almost always the NFRs, not the feature list, that determine whether you need a single server or a globally distributed, sharded, multi-region system.`,
            coreConcepts: [
                "**Latency percentiles (p50/p99)**: `p50` is the median response time; `p99` is the time within which 99% of requests complete. `p99` matters more than average latency because it reflects the worst experience a meaningful fraction of real users actually have — averages hide long-tail pain caused by GC pauses, lock contention, or a slow downstream dependency.",
                "**Throughput**: the number of requests (or bytes) a system can process per unit time, usually expressed as `QPS` (queries per second) or `RPS`. It's distinct from latency — a system can have low latency per request yet low throughput if it can't handle many requests concurrently.",
                "**Availability**: the fraction of time a system is capable of successfully serving requests, conventionally expressed in \"nines\" (99.9% = ~8.7 hours of downtime/year, 99.99% = ~52 minutes/year). Each additional nine is disproportionately more expensive to achieve.",
                "**Durability**: the guarantee that once data is acknowledged as written, it will not be lost, even across hardware failure. It's distinct from availability — a durable system can be temporarily unreachable but must never lose committed data.",
                "**Consistency**: how up-to-date and mutually agreeing different replicas/reads of the same data are, ranging from **strong consistency** (every read sees the latest write) to **eventual consistency** (reads may lag briefly but converge over time).",
                "**Security and cost as NFRs**: security (authn/authz, encryption, least privilege) and cost (infrastructure spend per unit of scale) are quality attributes just like latency. They're rarely 'features' a user asks for directly, but they constrain the design just as hard."
            ],
            howItWorks: `In practice, you gather FRs first (from the requirements-and-scope pass) because they tell you what components must exist at all. You gather NFRs next because they tell you how those components must be built.

The critical habit is to make every NFR a **number, not an adjective**: "fast" is not a requirement, "\`p99\` read latency under 200ms" is. Vague NFRs ("should be scalable", "should be reliable") can't be designed against or tested against — a numeric NFR can be turned directly into a capacity estimate, a choice of consistency model, a replication factor, or an SLA.`,
            internalMechanics: `NFRs interact with and constrain each other, which is why they must be gathered together rather than one at a time:

- Pushing **availability** up (more replicas, multi-region) often pushes **consistency** down (harder to keep replicas in sync instantly) — this is the CAP theorem in practice.
- Pushing **latency** down (aggressive caching) often pushes **consistency** down too, since cached data can be stale.
- Pushing **durability** up (synchronous replication to multiple disks/regions) pushes write latency up.

This is why a mature design discussion states NFR priorities as an ordered list ("for this system, availability and latency matter more than strong consistency") rather than pretending you can maximize all of them simultaneously.`,
            analogy: "Functional requirements are the destination and stops on a delivery route ('deliver these 5 packages'); non-functional requirements are the service-level promise around that route ('same-day, no more than 1 in 10,000 packages lost, deliverable even if one truck breaks down'). Two delivery companies can serve the identical stops and still require utterly different fleets, warehouses, and staffing based purely on those promises — that's exactly the relationship between FRs and NFRs in system design."
        },
        mentalModel: "If someone can change a requirement by answering 'how fast', 'how often', 'how many nines', or 'how stale can this be', it's an NFR — and NFRs, not the feature list, are what actually decide your architecture. Ask 'what does it do' to get FRs; ask 'what happens under load, under failure, and at scale' to get NFRs.",
        examples: {
            realWorld: [
                "For Twitter: FR — 'a user can post a tweet, follow other users, and view a home timeline.' NFR — 'the home timeline must load in under 200ms at p99 for 300M daily active users, and can tolerate a few seconds of staleness (eventual consistency) on newly posted tweets.'",
                "For a banking ledger service: FR — 'a user can transfer money between accounts.' NFR — 'every transfer must be strongly consistent and durable — no double-spends, no lost transactions, even if a data center fails mid-transfer' — this single NFR (strong consistency + durability over raw latency) is why banking systems favor ACID transactional databases over eventually-consistent NoSQL stores for balances.",
                "For a video-on-demand platform: FR — 'a user can watch a video.' NFR — 'video start time under 2 seconds globally' drives the need for a CDN with edge caching — a purely functional reading of the requirement ('serve the video file') would never surface the need for global edge infrastructure."
            ],
            code: null
        },
        diagram: {
            kind: "flowchart",
            mermaid: "flowchart LR\n    A[Requirement] --> B{Describes a capability\\nor a quality?}\n    B -- Capability --> C[Functional Requirement\\ne.g. 'user can post a comment']\n    B -- Quality --> D[Non-Functional Requirement]\n    D --> E[Latency: p50/p99]\n    D --> F[Throughput: QPS]\n    D --> G[Availability: nines]\n    D --> H[Consistency: strong vs eventual]\n    D --> I[Durability]\n    C --> J[Defines WHAT components must exist]\n    E --> K[Defines HOW those components\\nmust be built and scaled]\n    F --> K\n    G --> K\n    H --> K\n    I --> K",
            caption: "FRs determine what the system must do; NFRs determine how the underlying architecture must be built to deliver it."
        },
        application: {
            whenToUse: [
                "Immediately after scoping functional requirements, before choosing any specific technology or data store.",
                "Whenever comparing two architectures for the same feature set — the right choice is almost always decided by which NFRs matter most, not by the feature list.",
                "When writing SLAs/SLOs for a service — NFRs are the direct source of the numeric targets in an SLA."
            ],
            whenNotToUse: [
                "Don't invent NFRs the stakeholder never asked for and doesn't need (e.g. demanding 99.999% availability for an internal admin tool used by 10 employees) — over-engineering to unnecessary NFRs wastes cost and complexity.",
                "Don't substitute vague adjectives ('robust', 'scalable') for NFRs — if it can't be turned into a number, it isn't actionable yet."
            ],
            comparisons: [
                { vs: "Requirements-and-scope", note: "Scope decides WHICH functional requirements are in play; this topic is about classifying and quantifying requirements into the two kinds that drive different design decisions." },
                { vs: "SLA / SLO", note: "An SLO (service level objective) is an internal numeric target derived directly from NFRs (e.g. 'p99 < 200ms'); an SLA is the external contractual promise, often a looser version of the SLO with consequences for breach." }
            ],
            advantages: [
                "Turns vague quality expectations into measurable, testable targets.",
                "Surfaces conflicts early (e.g. 'strongly consistent' + 'always available' can't both be perfectly true under a partition) before they become production incidents.",
                "Provides an objective basis for architecture trade-off discussions instead of subjective preference."
            ],
            disadvantages: [
                "Precisely quantifying NFRs (especially cost and security) can be hard without production data — early estimates are often just informed guesses.",
                "Chasing every NFR maximally (lowest latency AND highest availability AND strongest consistency AND lowest cost) is usually impossible — this list must be prioritized, not treated as a checklist to max out."
            ],
            tradeoffs: [
                "Availability vs consistency: under a network partition, you must choose to serve possibly-stale data (available) or refuse to serve until consistency is restored (CP) — this is the CAP theorem in NFR form.",
                "Latency vs durability: waiting for a write to be durably replicated to multiple nodes/regions before acknowledging it is safer but slower than acknowledging immediately and replicating asynchronously.",
                "Cost vs every other NFR: more nines of availability, lower latency, and stronger durability all cost more infrastructure — NFRs must be prioritized against a budget, not maximized independently."
            ],
            commonMistakes: [
                "Writing NFRs as adjectives ('the system should be fast and reliable') instead of numbers ('p99 < 200ms, 99.95% availability').",
                "Treating all NFRs as equally important instead of ranking them for the specific system (a chat app should rank low-latency delivery above strict consistency; a payment ledger should rank the reverse).",
                "Forgetting that NFRs conflict with each other — designing as if you can simultaneously maximize availability, consistency, and latency without trade-off.",
                "Confusing a functional requirement phrased as a performance goal ('the search must return results') with the actual NFR hiding inside it ('...within 100ms, ranked by relevance')."
            ]
        },
        practice: {
            think: "For any requirement you're handed, ask: if I violate this by being 10x slower, 10x less available, or eventually-instead-of-strongly consistent, does anyone actually notice or care? If yes, it's a real NFR worth designing for explicitly.",
            attempt: "You are designing a ride-sharing app's driver-location tracking feature. Write the functional requirement, then write 4 concrete, numeric non-functional requirements for it, and explain which one you'd prioritize if you had to trade one off against another under a network partition.",
            hint: "Think about what actually breaks the user experience: is it worse for a rider to see a driver's position that's 3 seconds stale, or for the app to show no driver position at all for those 3 seconds?",
            solution: "FR: 'A rider can see their matched driver's current location updating on a map in real time.'\nNFRs: (1) Location updates must be delivered to the rider's app within 2 seconds of the driver's device reporting them (latency). (2) The system must sustain location pings from up to 500,000 concurrently active drivers (throughput). (3) The feature must remain available (degraded is acceptable, fully down is not) even if one data center is unreachable (availability over strict consistency). (4) Location data can be eventually consistent — a few seconds of staleness is acceptable and imperceptible to the user (consistency).\nUnder a network partition, prioritize availability over consistency: it's far better to show the rider a driver position that's a few seconds stale than to show no driver at all — riders tolerate slight staleness but not a blank map.",
            explanation: "This mirrors the real trade-off ride-sharing systems make: location tracking is inherently a best-effort, high-frequency, low-durability-need stream, so the system is designed AP (available + partition-tolerant) rather than CP in CAP terms. Framing the NFRs numerically (2 seconds, 500K concurrent, eventual consistency) makes the design defensible and testable, versus vaguely saying the feature 'should be real-time and reliable.'"
        },
        interviewQuestions: {
            beginner: ["What's the difference between a functional and a non-functional requirement? Give one example of each.", "What does p99 latency mean, and why do engineers care about it more than average latency?", "What does '99.99% availability' mean in terms of actual downtime per year?"],
            intermediate: ["Why can two systems with an identical feature list require completely different architectures?", "Explain the difference between availability and durability with an example where a system could have one without the other.", "Why is 'the system should be scalable' not a usable non-functional requirement, and how would you rewrite it?"],
            advanced: ["How do the CAP theorem trade-offs show up directly as a conflict between two NFRs (availability and consistency) during a network partition?", "Walk through how you'd prioritize NFRs differently for a banking ledger versus a social media like-count — and why the same feature ('increment a counter') has opposite NFR priorities in each case.", "How would you design an SLA around a set of NFRs, and what happens architecturally when the SLA gets stricter (e.g. 99.9% to 99.99%)?"],
            followUps: ["If a stakeholder demands both 'strongly consistent' and 'always available' with no compromise, how do you push back using CAP theorem reasoning?", "How would your NFRs differ for the same feature if it's an internal admin tool versus a customer-facing product at global scale?"]
        },
        videos: [{ title: "Functional vs Non Functional Requirements - System Design Interview", creator: "LeetJourney", url: "https://www.youtube.com/watch?v=gerIf2DYQ0I" }],
        revisionCheatSheet: [
            "FR = what the system does (user-facing capability). NFR = how well it does it (quality attribute).",
            "p50/p99 latency: p99 reflects the worst experience a meaningful share of real users have; averages hide it.",
            "Throughput (QPS) is distinct from latency — high throughput with low latency both matter, separately.",
            "Availability (nines) is about uptime; durability is about never losing acknowledged data — not the same thing.",
            "Consistency ranges from strong (always latest) to eventual (converges over time, may lag briefly).",
            "NFRs conflict with each other (CAP: availability vs consistency; latency vs durability) — always prioritize, never assume you can max out all of them.",
            "Always write NFRs as numbers, never adjectives."
        ],
        assessment: {
            questions: [
                { q: "Which of the following is a non-functional requirement rather than a functional one?", options: ["A user can reset their password", "A user can upload a profile picture", "The system must serve 99.9% of requests within 300ms", "A user can search for other users by name"], correctIndex: 2, explanation: "This describes a quality attribute (latency) rather than a user-facing capability, making it a non-functional requirement." },
                { q: "Why do engineers typically care more about p99 latency than average latency?", options: ["p99 is always a smaller number and looks better in reports", "Average latency hides long-tail pain that a meaningful fraction of real users actually experience", "p99 is easier to measure than an average", "Average latency is only used for non-functional requirements"], correctIndex: 1, explanation: "Averages can look fine even when a significant fraction of requests are slow; p99 exposes that worst-case experience directly." },
                { q: "A system acknowledges a write immediately and replicates it to other nodes asynchronously afterward. What NFR trade-off does this represent?", options: ["Higher availability at the cost of higher cost", "Lower write latency at the cost of risking durability if the node crashes before replicating", "Stronger consistency at the cost of lower throughput", "Better security at the cost of lower availability"], correctIndex: 1, explanation: "Acknowledging before replication minimizes write latency but creates a window where an unreplicated write could be lost if that node fails — a latency/durability trade-off." },
                { q: "Why is 'the system should be reliable and scalable' considered a poorly written non-functional requirement?", options: ["Because reliability and scalability aren't real NFRs", "Because it can't be turned into a measurable, testable target", "Because it should be a functional requirement instead", "Because only security can be an NFR"], correctIndex: 1, explanation: "A usable NFR must be quantifiable (e.g. '99.95% availability', 'handles 50K QPS') so it can actually be designed against and verified — vague adjectives can't." }
            ]
        }
    }),
    buildTopic({
        id: "capacity-estimation",
        module: "hld-foundations",
        order: 103,
        title: "Capacity Estimation",
        track: "HLD",
        prerequisites: ["functional-vs-nonfunctional"],
        relatedTopics: ["scalability-and-performance", "databases-sql-vs-nosql", "load-balancing", "replication-and-sharding"],
        estimatedMinutes: 35,
        theory: {
            definition: `**Capacity estimation** (also called "back-of-the-envelope" estimation) is the practice of using simple arithmetic and a handful of stated assumptions to derive rough, order-of-magnitude numbers for a system's expected traffic (\`QPS\`), storage growth, bandwidth, and memory needs — well before any real usage data exists.`,
            whyItExists: `Architectural decisions differ by orders of magnitude, not by percentages. A system needing 50 writes/second fits comfortably on a single well-tuned relational database; the same feature at 500,000 writes/second requires sharding, a different database model, and asynchronous write paths entirely.

Without a numeric estimate, "how should we store this" has no answer — you can't choose between a single Postgres instance and a horizontally-sharded NoSQL cluster on vibes.

**Capacity estimation exists to catch a wildly wrong architecture** (over- or under-engineered) in five minutes of arithmetic, before it's caught in production six months later.`,
            coreConcepts: [
                "**QPS (queries/requests per second)**: total requests divided by the time window they arrive in — the core traffic number everything else derives from.",
                "**Average vs peak traffic**: real traffic is never uniform across the day. A common rule of thumb is peak traffic = 2-3x average (sometimes called a 'peak factor'), and system capacity must be sized for peak, not average.",
                "**Storage estimation**: (size per record) x (records created per unit time) x (retention period) gives raw storage; multiply by a replication factor (commonly 3x) for durability.",
                "**Bandwidth estimation**: (requests per second) x (average payload size) gives bytes/second, which converts to a required network throughput.",
                "**Powers-of-two / round numbers**: estimations intentionally round aggressively (1 million ~ 10^6, 1 KB ~ 10^3 bytes) because the goal is the right order of magnitude, not a precise figure — precision here is false confidence.",
                "**Read:write ratio**: most systems are read-heavy (e.g. 100:1 for a social feed). This ratio determines whether you optimize primarily for read scaling (caching, read replicas) or write scaling (sharding, write-optimized storage)."
            ],
            howItWorks: `A standard estimation walks a fixed sequence:

1. **Start** from a stated or assumed user count (e.g. 100 million users) and an activity rate (e.g. 10% daily active users, \`DAU\`).
2. **Derive daily actions per user** for the core functional requirement (e.g. each DAU posts 2 times/day) to get total daily events.
3. **Convert daily events to average QPS** by dividing by seconds/day (86,400 ~ 100,000 for round numbers), then multiply by a peak factor (2-3x) to get peak QPS — this is the number that sizes your servers and connection pools.
4. **Multiply the per-event data size** by daily event count to get daily storage growth, then multiply by 365 and the retention period to get total storage, then multiply again by the replication factor for the real disk footprint.
5. **Sanity-check**: does this number feel like "fits on one server", "needs a cluster", or "needs a globally sharded, multi-datacenter system"? That qualitative bucket, not the precise digit, is the actual output that shapes the architecture discussion that follows.`,
            internalMechanics: `The arithmetic itself is simple, but the estimation is only as good as its assumptions, which is why stating them explicitly matters as much as the math.

DAU percentage, actions per user per day, average payload size, and retention period are all judgment calls that should be said out loud ("assuming 10% of users are active daily and each posts twice") so a reviewer (or interviewer) can push back on a specific assumption rather than the whole calculation.

A good estimation is also structured so each derived number is checkable independently — QPS, storage, and bandwidth should each be re-derivable from the stated assumptions without re-doing the whole chain.`,
            analogy: "A caterer estimating food for a wedding doesn't wait for the exact headcount to buy ingredients — they estimate '150 guests x 1.5 plates x 300g per plate = ~67kg of food' from a rough guest count and known consumption patterns, then round up for safety margin. They'd be foolish to either buy for exactly 150 plates with zero buffer, or to buy for 10,000 plates 'just in case.' Capacity estimation in system design is the same instinct: derive a defensible order-of-magnitude number from known ratios, and design for that magnitude, not a precise digit."
        },
        mentalModel: "Capacity estimation isn't about getting an exact number right — it's about answering one question decisively: does this system need to fit on one machine, a handful of machines, or a globally distributed fleet? Getting that bucket right from 10 minutes of arithmetic is worth more than being precise to the second decimal place.",
        examples: {
            realWorld: [
                "Estimating storage for a photo-sharing app: 100M DAU, each uploading 2 photos/day averaging 2MB each = 100M x 2 x 2MB = 400TB of new photo data per day (before replication) — instantly signals this needs object storage (like S3) and a CDN, not a single filesystem.",
                "Estimating QPS for a URL shortener: 500M URLs created per month and a 100:1 read:write ratio implies roughly 190 writes/sec average and ~19,000 reads/sec average — the read path, not the write path, is what needs the aggressive caching layer.",
                "Estimating peak load for a ticket-sale flash sale: average QPS across the day might be modest, but a peak factor of 10-50x (not the usual 2-3x) applies at the exact moment tickets go on sale — this is why flash-sale systems need queueing/rate-limiting at the front door, which a naive average-based estimate would completely miss."
            ],
            code: null
        },
        diagram: {
            kind: "flowchart",
            mermaid: "flowchart TD\n    A[Total users + DAU %] --> B[Daily active users]\n    B --> C[Actions per user per day]\n    C --> D[Total daily events]\n    D --> E[Divide by seconds/day = Average QPS]\n    E --> F[Multiply by peak factor 2-3x = Peak QPS]\n    D --> G[Multiply by payload size = Daily storage growth]\n    G --> H[Multiply by retention period + replication factor = Total storage]\n    F --> I[Sizing decision: single server, cluster, or sharded fleet?]\n    H --> I",
            caption: "The standard back-of-the-envelope chain: from user count and behavior assumptions to QPS, storage, and an architecture-sizing decision."
        },
        application: {
            whenToUse: [
                "Immediately after NFRs are gathered and before any component is chosen — capacity numbers directly inform whether you need sharding, caching, or a single database.",
                "Whenever comparing two candidate architectures for the same feature — capacity estimation tells you if the simpler option is actually sufficient.",
                "When justifying infrastructure cost or headcount for a proposed system, to a non-technical stakeholder."
            ],
            whenNotToUse: [
                "Don't chase false precision — spending 15 minutes debating whether average payload is 1.9KB or 2.1KB wastes time the estimation isn't built to reward.",
                "Don't skip stating assumptions explicitly and just present a final number — an unstated assumption ('I assumed 5% DAU') is impossible for anyone to sanity-check or challenge.",
                "Not a substitute for real load testing before launch — it's a directional tool for architecture choice, not a performance guarantee."
            ],
            comparisons: [
                { vs: "Load testing", note: "Capacity estimation is a 10-minute paper exercise done before any code exists; load testing is an empirical measurement against a real running system — estimation picks the architecture, load testing validates it." },
                { vs: "Functional/non-functional requirements", note: "NFRs state qualitative/numeric targets (e.g. 'p99 < 200ms'); capacity estimation is the arithmetic that turns user-count assumptions into the QPS/storage numbers those targets must be met against." }
            ],
            advantages: [
                "Extremely cheap (minutes of arithmetic) relative to the cost of discovering a wrong architecture in production.",
                "Forces explicit, challengeable assumptions instead of implicit ones.",
                "Immediately reveals which axis (read QPS, write QPS, storage growth, bandwidth) is the actual bottleneck to design around."
            ],
            disadvantages: [
                "Estimates are only as good as the assumed DAU%, actions/user, and payload sizes — bad inputs produce a confidently wrong output.",
                "Doesn't account for non-uniform, bursty traffic patterns unless a peak factor is explicitly applied.",
                "Can create false precision if the rounding discipline (powers-of-two, order-of-magnitude) is abandoned."
            ],
            tradeoffs: [
                "Speed vs precision: back-of-envelope math trades exactness for speed — that's the entire point, not a flaw, as long as the output is used for architecture bucket decisions, not fine-grained provisioning.",
                "Average-based vs peak-based sizing: sizing only for average traffic saves cost but risks outages during predictable peaks (flash sales, breaking news); sizing for peak wastes idle capacity most of the time — autoscaling exists to soften this trade-off."
            ],
            commonMistakes: [
                "Forgetting to apply a peak multiplier and sizing a system only for average traffic, which then falls over during real-world traffic spikes.",
                "Forgetting the replication factor when estimating storage, understating real disk needs by 2-3x.",
                "Chasing decimal-level precision instead of the correct order of magnitude.",
                "Not stating assumptions out loud, making the estimate impossible for anyone else to sanity-check or challenge."
            ]
        },
        practice: {
            think: "Before calculating anything, write down your assumptions as a short numbered list (users, DAU%, actions/user/day, payload size, retention) — if you can't state them, you can't defend the number that comes out.",
            attempt: "Estimate the storage and average/peak write QPS needed for a chat application with 50 million daily active users, where each user sends an average of 20 messages/day, each message averaging 200 bytes of text, retained for 5 years, with a 3x replication factor for durability. Use a peak factor of 3x.",
            hint: "Work top-down: total daily messages first, then divide by ~86,400 seconds/day (round to 100,000 for easy math) to get average QPS, then multiply by the peak factor. For storage, multiply daily messages by payload size to get daily bytes, then scale up by days in the retention period and the replication factor.",
            solution: "Daily messages = 50M users x 20 messages = 1 billion messages/day.\nAverage QPS = 1,000,000,000 / 100,000 (rounded seconds/day) = ~10,000 messages/sec average.\nPeak QPS = 10,000 x 3 = ~30,000 messages/sec at peak — this is the number the write path must be provisioned for.\nDaily storage = 1 billion messages x 200 bytes = 200GB/day (before replication).\n5-year storage = 200GB x 365 x 5 = ~365TB raw.\nWith 3x replication = ~1.1PB total storage footprint.\nConclusion: ~30K peak writes/sec and over a petabyte of 5-year storage both signal this needs a horizontally sharded, distributed message store (not a single database instance), with the write path optimized above the read path only if reads are proportionally lighter (which for chat they typically are not — message reads are roughly as frequent as writes, so both paths need to scale together).",
            explanation: "The exercise shows the full estimation chain end-to-end: user count and behavior assumptions become daily event counts, which fan out into both a QPS number (drives compute/connection sizing) and a storage number (drives database/sharding strategy) via two independent multiplications. Applying the peak factor at the QPS stage, and the replication factor at the storage stage, are the two most commonly skipped steps — skipping either produces an estimate that looks reassuring but would fail under real conditions."
        },
        interviewQuestions: {
            beginner: ["What is back-of-the-envelope estimation and why is it done before any code is written?", "Why do estimations round to powers of two or clean numbers (e.g. 100,000 seconds/day) instead of using exact figures?", "What is a 'peak factor' and why must peak QPS, not average QPS, be used to size a system?"],
            intermediate: ["Walk through how you'd estimate storage growth for a system, from daily active users to total disk footprint including replication.", "Why does capacity estimation usually come after NFRs are defined but before any specific database or architecture is chosen?", "If your average QPS estimate is 500 but the interviewer mentions the product runs a scheduled daily promotion, how does that change your sizing approach?"],
            advanced: ["How would you estimate capacity differently for a system with highly bursty, unpredictable traffic (e.g. breaking news) versus one with smooth, predictable daily cycles?", "Explain how a wrong assumption about read:write ratio early in capacity estimation can lead you to over-invest in caching when the real bottleneck is write throughput.", "How do capacity numbers directly influence the decision between a single relational database, read replicas, and full sharding?"],
            followUps: ["If your capacity estimate later turns out to be off by 10x once real production data arrives, how would you re-architect incrementally rather than rebuilding from scratch?", "How would you communicate the uncertainty in a back-of-envelope estimate to a stakeholder who wants a precise number?"]
        },
        videos: [{ title: "Capacity Estimation & Planning | System Design Interview | Back of Envelope Estimation", creator: "MsDeep Singh", url: "https://www.youtube.com/watch?v=i6gQtBvasSQ" }],
        revisionCheatSheet: [
            "Chain: users x DAU% x actions/day = daily events -> /86,400s = average QPS -> x peak factor (2-3x) = peak QPS.",
            "Storage: daily events x payload size = daily bytes -> x retention days x replication factor (commonly 3x) = total storage.",
            "Bandwidth: QPS x average payload size = bytes/sec of required network throughput.",
            "Always round to clean powers of ten/two — the goal is order of magnitude, not precision.",
            "Always state assumptions (DAU%, actions/user, payload size, retention) explicitly so they can be challenged.",
            "Never size only for average traffic — always apply a peak multiplier, and a much larger one for known spike events."
        ],
        assessment: {
            questions: [
                { q: "Why does back-of-the-envelope estimation intentionally round numbers to powers of ten or two instead of using exact figures?", options: ["Because exact figures are classified information", "Because the goal is the correct order of magnitude for an architecture decision, not decimal precision", "Because calculators can't handle large exact numbers", "Because interviewers penalize exact math"], correctIndex: 1, explanation: "The purpose of the estimate is to decide between architecture buckets (single server vs cluster vs sharded fleet); chasing decimal precision wastes time without changing that decision." },
                { q: "A system has an average of 5,000 QPS. Using a peak factor of 3x, what should the system be provisioned to handle at peak?", options: ["5,000 QPS", "8,000 QPS", "15,000 QPS", "1,667 QPS"], correctIndex: 2, explanation: "Peak QPS = average QPS x peak factor = 5,000 x 3 = 15,000 QPS — systems must be sized for peak, not average, traffic." },
                { q: "When estimating total storage footprint, why must the replication factor be included in addition to raw data size?", options: ["Replication factor accounts for compressing the data", "Replication factor accounts for the extra copies of data kept for durability/failover, which consume real disk space", "Replication factor is only relevant for read replicas, not storage", "It shouldn't be included — raw data size is the correct total"], correctIndex: 1, explanation: "Data is typically stored on multiple nodes (commonly 3x) for durability and failover; ignoring this understates real disk requirements by that same factor." },
                { q: "Why is it important to explicitly state assumptions like DAU% and actions-per-user when presenting a capacity estimate?", options: ["It's a formality with no real purpose", "So the specific assumption, not the whole calculation, can be challenged or corrected if wrong", "Because the math is otherwise invalid", "Assumptions are only needed for storage estimates, not QPS"], correctIndex: 1, explanation: "Stating assumptions explicitly lets a reviewer pinpoint exactly which input might be wrong and correct it, rather than having to distrust the entire estimate." }
            ]
        }
    }),
    buildTopic({
        id: "networking-basics",
        module: "hld-foundations",
        order: 104,
        title: "Networking Basics",
        track: "HLD",
        prerequisites: [],
        relatedTopics: ["api-design", "load-balancing", "security-fundamentals", "architecture-styles"],
        estimatedMinutes: 35,
        theory: {
            definition: `**Networking basics** covers how two machines actually exchange data over the internet in a way that matters for system design.

This includes the HTTP request-response cycle, the transport-layer choice between \`TCP\` and \`UDP\`, how DNS resolves a name into an address, and the intermediary components — forward proxies, reverse proxies, load balancers, API gateways — that sit between a client and the servers that ultimately handle a request.`,
            whyItExists: `Every distributed system, no matter how elegant its data model, ultimately has to move bytes across an unreliable network between physically separate machines. The specific guarantees and costs of that movement — does data arrive in order? can packets be lost silently? how does a client even find the right server? — shape decisions everywhere above them.

Choosing \`UDP\` over \`TCP\` for a video call isn't a preference, it's a direct consequence of what each protocol guarantees. Putting a load balancer in front of a fleet isn't decoration, it's the mechanism that makes horizontal scaling possible at all.

**Understanding these basics is what lets you reason about latency, failure modes, and scaling** instead of treating "the network" as a black box.`,
            coreConcepts: [
                "**HTTP/HTTPS request-response**: a client sends a request (method, path, headers, optional body) to a server, which returns a response (status code, headers, body). `HTTPS` wraps this in TLS for encryption and integrity, at the cost of an additional handshake.",
                "**TCP vs UDP**: `TCP` is connection-oriented, guarantees ordered, reliable delivery via acknowledgements and retransmission — at the cost of handshake overhead and head-of-line blocking. `UDP` is connectionless, fire-and-forget, with no ordering or delivery guarantee, but far lower latency and overhead, which is why it's chosen for video/voice/gaming where a dropped packet is preferable to a delayed one.",
                "**DNS resolution flow**: a client's resolver asks a recursive resolver, which (on a cache miss) queries a root server for the TLD (e.g. `.com`) nameserver, then the TLD server for the domain's authoritative nameserver, then the authoritative server returns the actual IP. Each hop's answer is cached with a TTL so most real-world lookups short-circuit at the recursive resolver.",
                "**Forward proxy vs reverse proxy**: a forward proxy sits in front of clients and makes requests on their behalf, hiding the client's identity from the destination server (used for corporate content filtering, anonymity, or bypassing geo-restriction). A reverse proxy sits in front of servers and receives requests on their behalf, hiding backend topology from the client (used for load balancing, TLS termination, caching, and centralized logging).",
                "**Load balancer vs API gateway**: a load balancer's job is purely traffic distribution across a pool of interchangeable backend instances, typically at layer 4 (TCP/UDP, IP+port only) or layer 7 (HTTP-aware routing on path/header/cookie). An API gateway is a layer-7 reverse proxy specialized for APIs that adds cross-cutting concerns beyond pure distribution — authentication, rate limiting, request/response transformation, and routing to different backend services by path.",
                "**Connection keep-alive and pooling**: re-establishing a TCP (and TLS) connection for every single request is expensive — multiple round trips just to negotiate the connection. `Keep-alive` reuses an existing connection for multiple requests, and connection pooling maintains a small set of already-open connections a client can borrow from, avoiding handshake cost on the hot path."
            ],
            howItWorks: `A typical request from browser to backend touches nearly every one of these layers in sequence:

1. The browser resolves the hostname via **DNS** (recursive resolver -> cached, or walks root/TLD/authoritative).
2. It opens a **TCP connection** to the resolved IP (three-way handshake: \`SYN\`, \`SYN-ACK\`, \`ACK\`).
3. It negotiates **TLS** if HTTPS (certificate exchange, key agreement) — all before a single byte of the actual HTTP request is sent.
4. The request typically first hits a **reverse proxy or load balancer**, which picks one of many backend instances (round-robin, least-connections, or consistent-hashing based on some key) and forwards the request, often reusing a pooled connection to that backend rather than opening a fresh one.
5. If an **API gateway** sits in this path, it may additionally validate an auth token, check a rate limit, and rewrite the path before the request ever reaches application code.`,
            internalMechanics: `**DNS resolution** is hierarchical and heavily cached by design, specifically to avoid hammering root servers. Every answer carries a TTL, and browsers, operating systems, and ISP resolvers each cache independently, so the full root -> TLD -> authoritative walk actually happens rarely in practice.

**TCP's reliability** comes from sequence numbers and acknowledgements: the sender retransmits any segment not \`ACK\`ed within a timeout, and a sliding window controls how much unacknowledged data can be in flight for throughput. This same reliability machinery is exactly why TCP has more latency overhead than UDP, which simply sends and forgets.

**Layer-7 (HTTP-aware) load balancers** can inspect the request (path, cookie, header) to make smarter routing decisions than layer-4 balancers, but that inspection costs more CPU per request — a direct latency/intelligence trade-off mirrored throughout networking infrastructure.`,
            analogy: "DNS is the internet's phone book lookup: you don't memorize a company's phone number, you look up their name in directory assistance (recursive resolver), which might ask a regional directory (TLD) which points you to the company's own switchboard (authoritative server) which gives you the actual extension (IP). A reverse proxy is a company's receptionist: callers only ever dial the main line and never know which of the 50 employees behind it actually picks up — the receptionist (and, at higher volume, an automatic call router acting as a load balancer) decides that for them, and the company's internal structure stays hidden from the outside."
        },
        mentalModel: "Every network hop trades one of speed, reliability, or visibility for the other two. TCP trades speed for reliability; UDP trades reliability for speed; a reverse proxy trades a small amount of latency for hiding backend complexity and enabling scaling. When you see a networking component in a system design, ask what it's trading away and why that trade was worth it for this specific system.",
        examples: {
            realWorld: [
                "A video call app (Zoom, Google Meet) uses UDP for the actual audio/video stream because a briefly garbled frame is far less disruptive than the stall TCP's retransmission-and-reordering would introduce — but often uses TCP for signaling (call setup, chat) where correctness matters more than raw speed.",
                "A CDN edge node acts as a reverse proxy: it terminates the client's TLS connection close to them geographically, serves cached content directly when possible, and only forwards a request back to the origin server on a cache miss — reducing both latency (fewer round trips to a distant origin) and origin load.",
                "An API gateway (e.g. AWS API Gateway, Kong) in a microservices architecture is the single entry point that validates a JWT, enforces a per-client rate limit, and routes /orders/* to the order service and /users/* to the user service — centralizing concerns that would otherwise be duplicated in every backend service."
            ],
            code: null
        },
        diagram: {
            kind: "sequenceDiagram",
            mermaid: "sequenceDiagram\n    participant C as Client\n    participant R as Recursive Resolver\n    participant LB as Load Balancer / Reverse Proxy\n    participant S as Backend Server\n    C->>R: DNS query for api.example.com\n    R-->>C: Resolved IP (cached or walked root->TLD->authoritative)\n    C->>LB: TCP handshake + TLS handshake\n    C->>LB: HTTP request\n    LB->>S: Forward request to chosen backend instance\n    S-->>LB: HTTP response\n    LB-->>C: HTTP response",
            caption: "A request's journey: DNS resolution, connection setup, and reverse-proxy/load-balancer routing before it reaches application code."
        },
        application: {
            whenToUse: [
                "TCP: whenever correctness and ordering matter more than raw latency — web pages, APIs, file transfers, financial transactions.",
                "UDP: whenever low latency matters more than guaranteed delivery — live video/audio, multiplayer games, DNS queries themselves.",
                "Reverse proxy / load balancer: any system with more than one backend instance that needs traffic distributed, TLS centralized, or backend topology hidden from clients.",
                "API gateway: any system with multiple backend services needing centralized auth, rate limiting, and routing by path."
            ],
            whenNotToUse: [
                "Don't choose UDP for anything requiring guaranteed delivery or strict ordering unless you're prepared to reimplement reliability yourself on top of it (as QUIC/HTTP-3 does).",
                "Don't add an API gateway layer to a single-service system with no cross-cutting concerns to centralize — it's pure added latency and operational overhead with no benefit.",
                "Don't rely on DNS TTLs for fast failover — DNS caching at multiple layers means TTL expiry is not instantaneous, so it's a poor primary mechanism for sub-second failover."
            ],
            comparisons: [
                { vs: "Forward proxy vs reverse proxy", note: "A forward proxy is deployed on the client's side and hides the client from servers (e.g. corporate network egress); a reverse proxy is deployed on the server's side and hides servers from clients — same mechanical shape, opposite side of the conversation." },
                { vs: "Layer 4 vs Layer 7 load balancing", note: "Layer 4 balances on IP/port alone, is fast and protocol-agnostic; layer 7 balances on HTTP-aware attributes (path, header, cookie), enabling smarter routing at the cost of more CPU per request." }
            ],
            advantages: [
                "TCP: guarantees ordered, reliable delivery, simplifying application logic that assumes bytes arrive correctly.",
                "UDP: minimal overhead and latency, ideal when speed matters more than perfection.",
                "Reverse proxies/load balancers: enable horizontal scaling, zero-downtime deployments (route around an instance being replaced), and centralized TLS/caching."
            ],
            disadvantages: [
                "TCP: handshake and retransmission overhead add latency, and head-of-line blocking can stall unrelated data behind one lost packet.",
                "UDP: no delivery guarantee means the application must handle loss, reordering, or duplication itself if it needs any reliability at all.",
                "Reverse proxies/gateways: add a hop (and thus some latency) and become a new potential single point of failure if not themselves made highly available."
            ],
            tradeoffs: [
                "Reliability vs latency: this is the core TCP-vs-UDP trade-off, and it recurs at every networking layer.",
                "Centralization vs single point of failure: putting cross-cutting concerns (auth, rate limiting) in one API gateway simplifies backends but means the gateway itself must now be built highly available.",
                "Caching aggressiveness vs freshness: DNS and reverse-proxy caching both trade a small risk of staleness for large reductions in load and latency."
            ],
            commonMistakes: [
                "Assuming HTTPS/TLS is 'free' and ignoring its handshake cost when reasoning about latency, especially for many small, frequent requests without connection reuse.",
                "Confusing a load balancer with an API gateway and expecting simple traffic distribution to also provide auth/rate-limiting, or vice versa expecting a gateway to be as low-overhead as a pure L4 load balancer.",
                "Treating DNS as instantaneous and centrally controllable, when in reality multiple layers of caching (browser, OS, ISP resolver) mean propagation of a DNS change can take as long as the longest cached TTL in the chain.",
                "Choosing UDP for a use case that actually needs reliability, then having to hand-roll a worse version of what TCP already provides."
            ]
        },
        practice: {
            think: "For any two machines that need to talk, ask: does an occasional lost or out-of-order message actually break this feature, or would it just be a minor, tolerable glitch? That answer alone should decide TCP vs UDP before anything else.",
            attempt: "You're designing the transport for a multiplayer game showing 60 player-position updates per second, and separately, the game's in-app chat feature. Decide TCP or UDP for each, and design where a load balancer would sit for the matchmaking servers behind it.",
            hint: "Position updates are sent so frequently that losing one update is irrelevant (the next one, a fraction of a second later, supersedes it) — but a chat message being silently dropped is very noticeable to a user and needs to be reliably delivered.",
            solution: "Player-position updates: use UDP. At 60 updates/second, if one packet is lost, the next arrives 16ms later and is already more current — retransmitting a stale position (which is what TCP would do) is actively worse than just dropping it. Chat messages: use TCP (or a reliable layer built on UDP, as QUIC does) because a silently dropped chat message is a visible, confusing bug users would notice and complain about — ordering and delivery matter here. Matchmaking servers: put a layer-4 (or layer-7, if routing needs to inspect a matchmaking region/mode header) load balancer in front of a pool of matchmaking server instances, so new player sessions are distributed evenly and a matchmaking instance can be drained and replaced without dropping incoming match requests.",
            explanation: "The exercise highlights that transport protocol choice is a direct function of what each specific data stream actually needs — reliability is not free, and paying for it (TCP's retransmission/ordering) only makes sense when losing data is worse than the latency cost of guaranteeing it isn't lost. Position data and chat data live in the same application but have opposite answers precisely because their tolerance for loss is opposite."
        },
        interviewQuestions: {
            beginner: ["What is the core difference between TCP and UDP, and why does that difference matter for application design?", "What does a reverse proxy do, and how is it different from a forward proxy?", "Describe, at a high level, how DNS resolves a domain name into an IP address."],
            intermediate: ["Why do live video calls typically use UDP instead of TCP, even though UDP doesn't guarantee delivery?", "What's the difference between a load balancer and an API gateway, and when would a system need both?", "Explain why connection keep-alive/pooling matters for latency, especially for HTTPS connections."],
            advanced: ["How does a layer-7 load balancer make routing decisions that a layer-4 load balancer cannot, and what's the CPU/latency cost of that extra intelligence?", "Why is DNS TTL a poor mechanism for fast failover, and what alternative would you use instead for sub-second failover?", "Design the networking path (DNS, TLS, proxy, load balancer) for a globally distributed API and explain where each component reduces latency or adds resilience."],
            followUps: ["If your reverse proxy itself becomes a bottleneck under high load, how would you scale it without reintroducing the problem it was solving?", "How would QUIC/HTTP-3 (UDP-based but with built-in reliability) change your TCP-vs-UDP calculus for a modern web API?"]
        },
        videos: [{ title: "Networking Fundamentals for System Design | TCP vs UDP, DNS, HTTP/HTTPS, Load Balancing", creator: "Aseesh", url: "https://www.youtube.com/watch?v=Uii5SPoi1Uk" }],
        revisionCheatSheet: [
            "TCP: reliable, ordered, connection-oriented, higher overhead — use when correctness matters more than latency.",
            "UDP: unreliable, unordered, connectionless, low overhead — use when latency matters more than guaranteed delivery.",
            "DNS resolution: recursive resolver -> root -> TLD -> authoritative nameserver, heavily cached with TTLs at every layer.",
            "Forward proxy hides the client from the server; reverse proxy hides the server from the client.",
            "Load balancer distributes traffic across interchangeable backends (L4: IP/port, L7: HTTP-aware); API gateway adds auth/rate-limiting/routing on top of L7 distribution.",
            "Keep-alive/connection pooling avoids repeated TCP+TLS handshake cost on the hot path."
        ],
        assessment: {
            questions: [
                { q: "Why would a live video call application typically choose UDP over TCP for the video stream?", options: ["UDP is more secure than TCP", "A stale retransmitted frame is worse than a briefly dropped one, and UDP avoids TCP's retransmission/ordering overhead", "UDP guarantees delivery while TCP does not", "TCP cannot be used for streaming media at all"], correctIndex: 1, explanation: "For real-time media, a dropped frame quickly superseded by the next one is preferable to TCP's delay-inducing retransmission and in-order delivery guarantees." },
                { q: "What is the key functional difference between a forward proxy and a reverse proxy?", options: ["A forward proxy only works with UDP; a reverse proxy only works with TCP", "A forward proxy hides the client from the destination server; a reverse proxy hides the server from the client", "There is no functional difference, only naming convention", "A reverse proxy is only used for DNS resolution"], correctIndex: 1, explanation: "Forward proxies act on behalf of clients (hiding them from servers); reverse proxies act on behalf of servers (hiding backend topology from clients)." },
                { q: "In the DNS resolution flow, what is the role of the recursive resolver?", options: ["It is the final authoritative source for every domain's IP address", "It performs the multi-step lookup (root -> TLD -> authoritative) on the client's behalf and caches the result", "It only handles reverse DNS lookups", "It replaces the need for a TLD server entirely"], correctIndex: 1, explanation: "The recursive resolver is the component clients query directly; it walks the hierarchy on the client's behalf when it doesn't already have a cached answer." },
                { q: "What distinguishes an API gateway from a plain load balancer?", options: ["An API gateway can only operate at layer 4", "An API gateway adds cross-cutting concerns like authentication, rate limiting, and path-based routing on top of traffic distribution", "A load balancer requires HTTPS while an API gateway does not", "There is no meaningful distinction between the two"], correctIndex: 1, explanation: "A load balancer's job is purely distributing traffic across backend instances; an API gateway is a specialized layer-7 reverse proxy that also handles auth, rate limiting, and routing across distinct backend services." }
            ]
        }
    }),
    buildTopic({
        id: "api-design",
        module: "hld-foundations",
        order: 105,
        title: "APIs & API Design",
        track: "HLD",
        prerequisites: ["networking-basics"],
        relatedTopics: ["api-contracts", "idempotency", "rate-limiting-and-throttling", "microservices", "messaging-event-driven"],
        estimatedMinutes: 35,
        theory: {
            definition: `**API design** is the set of decisions that define how clients and servers communicate over a network.

This includes the architectural style (REST, gRPC, GraphQL), how the API evolves without breaking existing clients (versioning), how large result sets are returned in pages (pagination), how a server proactively notifies a client of an event (webhooks) versus a client repeatedly asking (polling), and which operations are safe to retry blindly (idempotency).`,
            whyItExists: `An **API is a contract** between two systems that are deployed, scaled, and evolved independently. The server team can't force every client to upgrade the instant an endpoint changes, and clients can't assume a request always succeeds on the first try over an unreliable network.

**API design exists to make that independent evolution possible without breaking things**:

- **Versioning** lets a server add v2 behavior while v1 clients keep working.
- **Idempotency** lets a client safely retry a request after a timeout without accidentally double-charging a customer.
- **Pagination** lets an endpoint return a billion rows without a single response ever transferring more than a client can handle at once.`,
            coreConcepts: [
                "**REST**: models the API around resources (nouns, e.g. `/orders/123`) manipulated via standard HTTP verbs (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`). It's stateless — each request carries everything needed to understand it, with no server-side session between requests.",
                "**gRPC**: a binary, contract-first RPC framework built on HTTP/2 and Protocol Buffers. The client and server share a strict schema (`.proto` file), payloads are compact and fast to (de)serialize, and it natively supports bidirectional streaming — well suited to internal service-to-service calls where both sides are controlled and performance matters.",
                "**Webhooks (push) vs polling (pull)**: polling means the client repeatedly asks 'has anything changed?' on an interval, wasting requests when nothing has. A webhook means the server calls a URL the client registered the moment something happens — lower latency and less wasted traffic, but requires the client to expose a reachable endpoint and handle retries/at-least-once delivery from the server.",
                "**API versioning**: URI-path versioning (`/v1/orders`, `/v2/orders`) is explicit and simple to route/cache but clutters the URL and can encourage indefinite parallel versions. Header-based versioning (`Accept: application/vnd.api+json;version=2`) keeps URLs clean and resource-identity stable but is less visible/discoverable and harder to test by just pasting a URL into a browser.",
                "**Pagination — offset vs cursor**: offset pagination (`?limit=20&offset=100`) is simple and lets a client jump to an arbitrary page, but is `O(offset)` work for the database (it must scan/skip past all preceding rows) and gives inconsistent results if rows are inserted/deleted between page requests. Cursor-based pagination (`?after=<opaque_id>&limit=20`) points to a specific row's position via an indexed key, so each page fetch is `O(limit)` regardless of how deep you are, and it's stable under concurrent writes — which is why every API operating at real scale (Twitter, Stripe, Slack) uses cursors instead of offsets.",
                "**Idempotency**: an operation is idempotent if performing it multiple times has the exact same effect as performing it once. `GET`, `PUT`, and `DELETE` are idempotent by HTTP semantics (repeating them produces the same end state); `POST` is not idempotent by default (repeating it typically creates a second resource) — this single distinction is why retrying a `POST` after a network timeout is dangerous unless the client supplies an idempotency key the server can use to detect and collapse duplicate attempts."
            ],
            howItWorks: `In practice, an API's shape is chosen based on who the client is and what the network between them looks like:

| Client type | Style | Why |
|---|---|---|
| Public-facing API, many unknown third-party clients over the open internet | **REST** | Universal client support, cacheable \`GET\` responses, human-debuggability |
| Internal service-to-service calls within a company's own infrastructure | **gRPC** | Both ends are controlled and can share a strict schema; smaller binary payloads and HTTP/2 multiplexing pay off at high call volumes |

Two more defaults follow the same logic:

- For any endpoint returning a potentially large or growing list, **cursor pagination** is chosen by default in modern systems, with offset pagination reserved for small, rarely-changing datasets where "jump to page 7" is a genuine, valuable feature.
- For any write operation a client might need to retry (network timeout, ambiguous response), the server exposes an **idempotency mechanism** — either relying on the operation's natural idempotency (\`PUT\`, \`DELETE\`) or requiring an explicit client-supplied idempotency key on \`POST\`.`,
            internalMechanics: `**Cursor pagination** works because the cursor directly encodes a position in an already-sorted index (commonly the primary key or a \`(created_at, id)\` tuple). The query becomes \`WHERE (created_at, id) > (cursor_created_at, cursor_id) ORDER BY created_at, id LIMIT 20\`, which the database can satisfy with a single indexed range scan regardless of how far into the dataset the cursor points.

Offset pagination's \`OFFSET 100000 LIMIT 20\` forces the database to count past 100,000 rows first even though it returns only 20 — and that scan cost grows linearly with the offset.

**Idempotency keys** work by having the server persist a mapping from (idempotency key -> result) the first time a request with that key is processed. If the same key arrives again — because the client's original response was lost to a network error, not because the server actually failed — the server returns the stored result instead of re-executing the operation, converting an unsafe-to-retry \`POST\` into a safe one.`,
            analogy: "Offset pagination is like asking a librarian 'give me the 20 books starting from the 100,000th book on the shelf' — they have to physically count past 99,999 books first, every single time, even though a book was added or removed since your last visit and the count has shifted underneath you. Cursor pagination is like asking 'give me the 20 books shelved right after The Great Gatsby' — the librarian jumps straight to that spot using the shelf's alphabetical order (the index) and reads off the next 20, unaffected by how many books came before, and unaffected by additions/removals elsewhere on the shelf."
        },
        mentalModel: "Every API design choice is really a question of 'what does the client need to be able to safely assume, and what is the server willing to guarantee?' Idempotency asks 'can a retry be assumed safe?' Pagination asks 'can page N be assumed stable while paging?' Versioning asks 'can an old client be assumed to keep working forever?' Answering these deliberately, rather than by accident, is what API design actually is.",
        examples: {
            realWorld: [
                "Stripe's payments API requires an Idempotency-Key header on every POST that creates a charge — if a client's network call times out and it retries with the same key, Stripe returns the original charge result instead of creating a second, duplicate charge.",
                "Slack and GitHub's REST APIs both use cursor-based pagination (a 'next' link or cursor token in the response) for listing messages/commits, specifically because these are high-volume, constantly-growing, concurrently-written datasets where offset pagination would both be slow and return duplicate/missing rows across pages.",
                "GitHub webhooks let a CI system react the instant a pull request is opened, instead of polling the GitHub API every few seconds to check for new PRs — dramatically reducing both latency (near-instant reaction) and wasted API calls (no polling when nothing has changed)."
            ],
            code: {
                language: "java",
                snippet: "@PostMapping(\"/payments\")\npublic ResponseEntity<PaymentResult> createPayment(\n        @RequestHeader(\"Idempotency-Key\") String idempotencyKey,\n        @RequestBody PaymentRequest request) {\n\n    Optional<PaymentResult> existing = idempotencyStore.find(idempotencyKey);\n    if (existing.isPresent()) {\n        return ResponseEntity.ok(existing.get()); // safe retry: return the original result\n    }\n\n    PaymentResult result = paymentService.charge(request); // actually executes once\n    idempotencyStore.save(idempotencyKey, result);\n    return ResponseEntity.ok(result);\n}",
                explanation: "This is the standard idempotency-key pattern: the server checks whether it has already processed this exact client-supplied key before doing any real work. A client that times out waiting for a response and retries with the same key gets back the original charge result instead of triggering a second charge — turning an inherently unsafe-to-retry POST into a safe one."
            }
        },
        diagram: {
            kind: "flowchart",
            mermaid: "flowchart TD\n    A[Client sends POST /payments\\nwith Idempotency-Key: K] --> B{Has key K\\nbeen seen before?}\n    B -- No --> C[Execute charge]\n    C --> D[Store result under key K]\n    D --> E[Return result to client]\n    B -- Yes, e.g. client retried\\nafter a timeout --> F[Return the stored result\\nwithout charging again]",
            caption: "Idempotency-key pattern: a retried POST with the same key returns the original result instead of re-executing the operation."
        },
        application: {
            whenToUse: [
                "REST: public-facing APIs with many unknown/third-party clients, where cacheability, universality, and human-readability matter.",
                "gRPC: internal, high-volume service-to-service calls where both ends are controlled and low latency/strict typing matter more than human-debuggability.",
                "Webhooks: when near-real-time notification matters and the receiving client can reliably expose an endpoint and handle retries.",
                "Cursor pagination: any endpoint over a large or actively-written dataset (feeds, logs, transaction history).",
                "Idempotency keys: any write endpoint a client might retry after an ambiguous failure (timeout, connection drop) — payments, order creation, any at-least-once delivery consumer."
            ],
            whenNotToUse: [
                "Don't use gRPC for a public API consumed by arbitrary third-party developers or browsers — it lacks REST's universal tooling, caching, and easy debuggability.",
                "Don't use polling when data changes rarely and latency doesn't matter — the overhead of building/maintaining webhook infrastructure isn't worth it for infrequent updates.",
                "Don't use offset pagination for large, frequently-changing datasets — it gets slower with depth and returns inconsistent pages under concurrent writes.",
                "Don't add idempotency-key complexity to naturally idempotent, low-stakes GETs — the mechanism is for unsafe, effectful operations."
            ],
            comparisons: [
                { vs: "REST vs gRPC", note: "REST favors universal interoperability, human-readability, and HTTP-native caching; gRPC favors raw performance, strict typing, and streaming, at the cost of needing generated client stubs and being harder to debug with a browser or curl." },
                { vs: "Webhooks vs polling", note: "Webhooks give lower latency and less wasted traffic but push complexity (retry handling, endpoint availability, signature verification) onto the receiving client; polling is simpler to implement on both sides but wastes requests and adds latency proportional to the poll interval." },
                { vs: "Offset vs cursor pagination", note: "Offset is simpler and allows jumping to an arbitrary page number; cursor is stable under concurrent writes and stays fast (O(limit), not O(offset)) at any depth into a large dataset." }
            ],
            advantages: [
                "REST: near-universal client support, cacheable GETs, easy to debug with standard tools.",
                "gRPC: compact binary payloads, strong typing via a shared schema, native streaming support, lower latency at high call volumes.",
                "Cursor pagination: consistent performance and correctness regardless of dataset size or concurrent writes.",
                "Idempotency keys: makes retries safe, which is essential for any client operating over an unreliable network."
            ],
            disadvantages: [
                "REST: less efficient wire format than gRPC, no built-in streaming, and 'resource-oriented' modeling can feel awkward for pure actions/verbs.",
                "gRPC: poor browser support without a proxy layer (gRPC-Web), harder to inspect/debug manually, requires generated stubs and shared schema management.",
                "Cursor pagination: can't jump directly to an arbitrary page number the way offset pagination can.",
                "Idempotency keys: require the server to store and expire key->result mappings, adding storage and cleanup overhead."
            ],
            tradeoffs: [
                "Universality (REST) vs performance/type-safety (gRPC): choose based on whether clients are external/unknown or internal/controlled.",
                "URI-path versioning (visible, simple, but clutters URLs and can accumulate stale versions) vs header versioning (clean URLs, but less discoverable/testable).",
                "Push (webhooks: low latency, more integration complexity) vs pull (polling: simple, but wasteful and higher latency)."
            ],
            commonMistakes: [
                "Using POST for an operation that's logically idempotent (like 'set the resource to this exact state') instead of PUT, missing out on idempotency for free.",
                "Offering offset pagination on a fast-growing, heavily-written dataset and being surprised when users see duplicate or missing rows across pages.",
                "Building a webhook receiver that isn't itself idempotent — since most webhook providers deliver at-least-once, the same event can arrive twice and must not be double-processed.",
                "Choosing gRPC for a public API primarily because it's 'faster', without accounting for the loss of easy caching, browser support, and third-party developer familiarity."
            ]
        },
        practice: {
            think: "Before designing an endpoint, ask two questions: can the client safely retry this exact request if the response is lost, and could the underlying dataset ever be large or actively written enough that 'page number 500' stops meaning anything stable?",
            attempt: "Design the API for an e-commerce 'place order' endpoint (must not double-charge on retry) and a 'list order history' endpoint (must handle millions of orders across users) — specify the HTTP method, idempotency handling for the first, and pagination style for the second, with justification for each choice.",
            hint: "For 'place order', think about what happens if the client's connection drops right after the server processed the charge but before the response arrived — the client doesn't know if it succeeded, so what must it be able to safely do next? For 'list order history', think about what happens to a page number when new orders are constantly being inserted at the top.",
            solution: "Place order: POST /orders with a required Idempotency-Key header generated once by the client per logical order attempt. The server checks for an existing result under that key before processing; if found (meaning this is a retry, not a new order), it returns the original result instead of creating a second order/charge. This makes an inherently non-idempotent POST safe to retry after a timeout or dropped connection.\nList order history: GET /orders?after=<cursor>&limit=20, cursor-based, where the cursor encodes (created_at, order_id) of the last item on the previous page. This avoids the O(offset) scan cost and page-shifting problem that offset pagination would have as new orders are continuously inserted — a user paging through history won't see the same order twice or skip one because of concurrent writes.",
            explanation: "The two endpoints require opposite design instincts to get right: 'place order' is a write whose safety-under-retry is the central concern, solved with an idempotency key; 'list order history' is a read over a large, growing dataset whose stability-under-concurrent-writes is the central concern, solved with cursor pagination. Recognizing which concern dominates each endpoint — rather than applying a one-size-fits-all pattern — is the actual skill being tested."
        },
        interviewQuestions: {
            beginner: ["What does it mean for an HTTP method to be idempotent, and which standard methods are idempotent by default?", "What's the difference between a webhook and polling?", "Why does offset-based pagination get slower as you page deeper into a large dataset?"],
            intermediate: ["Compare REST and gRPC — when would you choose each for a given system?", "Why is cursor-based pagination considered more correct than offset-based pagination under concurrent writes, not just faster?", "Design an idempotency mechanism for a POST endpoint that creates an order — what does the server need to store, and for how long?"],
            advanced: ["How would you version an API in a way that lets you evolve the contract without breaking existing third-party clients indefinitely?", "A webhook provider delivers events at-least-once — how do you design your webhook receiver to avoid double-processing the same event?", "Design the pagination strategy for a feed that's sorted by a constantly-changing ranking score rather than a stable timestamp — does cursor pagination still work cleanly, and if not, what would you change?"],
            followUps: ["If your idempotency-key store itself needs to scale to millions of keys, how would you expire old entries safely without risking a legitimate retry being treated as a brand-new request?", "How would your API design change if you needed to support both a public third-party integration and a high-volume internal caller for the same underlying functionality?"]
        },
        videos: [{ title: "23 REST vs GraphQL vs gRPC Recap (Apiprotocol Design) Full Course", creator: "Java Brains", url: "https://www.youtube.com/watch?v=8VUnw_1ga9k" }],
        revisionCheatSheet: [
            "REST: resource-oriented, HTTP verbs, stateless, cacheable — best for public/third-party APIs.",
            "gRPC: binary, contract-first (Protobuf), HTTP/2, supports streaming — best for internal, high-volume service calls.",
            "Webhooks (push): low latency, less wasted traffic, requires reliable receiving endpoint + retry handling.",
            "Polling (pull): simple, but wasteful and higher latency, proportional to poll interval.",
            "Versioning: URI-path (simple, visible, clutters URL) vs header-based (clean URL, less discoverable).",
            "Pagination: offset is O(offset) and unstable under writes; cursor is O(limit) and stable — prefer cursor at scale.",
            "Idempotent by default: GET, PUT, DELETE. Not idempotent by default: POST — use an idempotency key to make retries safe."
        ],
        assessment: {
            questions: [
                { q: "Why is cursor-based pagination generally preferred over offset-based pagination for large, actively-written datasets?", options: ["Cursor pagination allows jumping directly to any page number", "Cursor pagination is O(limit) regardless of depth and stays stable under concurrent inserts/deletes, unlike offset pagination", "Offset pagination cannot be implemented in SQL", "Cursor pagination requires no database index"], correctIndex: 1, explanation: "Offset pagination forces the database to scan past all preceding rows (cost grows with offset) and can return duplicate/missing rows if data changes between page requests; cursor pagination avoids both problems by using an indexed position." },
                { q: "Which standard HTTP method is NOT idempotent by default, meaning repeating it can produce a different effect than performing it once?", options: ["GET", "PUT", "DELETE", "POST"], correctIndex: 3, explanation: "POST typically creates a new resource on each call, so repeating it (e.g. after a client retry) can create duplicates — unlike GET, PUT, and DELETE, which are idempotent by HTTP semantics." },
                { q: "What problem does an idempotency key solve for a payment-creation endpoint?", options: ["It speeds up the database query", "It prevents a client's retry after a timeout from creating a second, duplicate charge", "It replaces the need for authentication", "It enables cursor-based pagination on the endpoint"], correctIndex: 1, explanation: "The server stores the result keyed by the client-supplied idempotency key; if the same key arrives again (a retry), it returns the original result instead of charging again." },
                { q: "In what scenario is gRPC generally preferred over REST?", options: ["A public API consumed by many unknown third-party developers via a browser", "High-volume, low-latency internal service-to-service communication where both ends share a strict schema", "An API that needs to be easily tested by pasting a URL into a browser address bar", "An API whose responses need to be cached by standard HTTP intermediaries"], correctIndex: 1, explanation: "gRPC's binary Protobuf payloads, HTTP/2 multiplexing, and strict contract-first schema make it well suited to internal, high-volume, low-latency calls between services you control on both ends." }
            ]
        }
    }),
    buildTopic({
        id: "architecture-styles",
        module: "hld-foundations",
        order: 106,
        title: "Architecture Styles",
        track: "HLD",
        prerequisites: ["api-design"],
        relatedTopics: ["microservices", "components-and-services", "messaging-event-driven", "clean-architecture-layering", "tradeoffs-and-decision-making"],
        estimatedMinutes: 35,
        theory: {
            definition: `An **architecture style** is a high-level pattern for organizing a system's components and their communication. The major styles are:

- **Monolith**: one deployable unit containing all functionality.
- **Microservices**: many small, independently deployable services, each owning a bounded piece of functionality.
- **SOA (service-oriented architecture)**: services organized around shared, often centrally-governed integration infrastructure.
- **Event-driven architecture**: components react to published events rather than calling each other directly.
- **Client-server model with layered/N-tier structuring**: the underlying split that most of these styles are built on top of.`,
            whyItExists: `No single way of organizing a codebase and its deployment is right for every team size, traffic pattern, and organizational structure. A 4-person startup validating a product idea and a 400-engineer company running a global platform face opposite constraints: the startup needs speed of iteration and minimal operational overhead, while the large company needs independent team ownership and the ability to deploy 50 services without coordinating a single release.

**Architecture styles exist as named, well-understood trade-off bundles** so teams don't have to invent an organizing principle from scratch. A team facing a specific pain — deploys are slow and risky, one team's bug takes down an unrelated feature, scaling requires scaling everything even though only one piece is hot — can recognize which named style specifically addresses that pain.`,
            coreConcepts: [
                "**Monolith**: a single codebase, single deployable artifact, typically a single database — internal calls are just function calls, not network calls.",
                "**Microservices**: many independently deployable services, each typically owning its own data store, communicating over the network (REST/gRPC/events). The network boundary is drawn deliberately along business-domain lines.",
                "**SOA (Service-Oriented Architecture)**: a precursor/relative of microservices where services are integrated through shared middleware (often an **Enterprise Service Bus**) that handles routing, transformation, and orchestration centrally — more centrally governed and typically coarser-grained than microservices.",
                "**Event-driven architecture**: components communicate by publishing and subscribing to events through a broker rather than calling each other directly. Producers don't know or care who (if anyone) consumes an event, which decouples them in time and in knowledge of each other.",
                "**Client-server model**: the foundational split where clients (initiate requests) and servers (respond to them) are distinct roles — nearly every other style here is a way of structuring what happens on the server side of that split.",
                "**Layered / N-tier architecture**: organizing a single application internally into horizontal layers (presentation, business logic, data access) where each layer only calls the layer directly below it. This is an internal-structuring concern that applies within a monolith or within any individual microservice, orthogonal to the monolith-vs-microservices choice.",
                "**Strangler-fig pattern**: an incremental migration technique where new functionality (or extracted pieces of old functionality) is built as microservices behind a routing layer that gradually redirects traffic away from the monolith, piece by piece, until the monolith is 'strangled' down to nothing — avoiding a risky big-bang rewrite."
            ],
            howItWorks: `The choice between monolith and microservices is driven primarily by two factors working together:

- **Team size/structure (Conway's Law)**: a system's architecture tends to mirror the communication structure of the organization that builds it, so many small independent teams naturally push toward many small independent services, while one team naturally produces one cohesive codebase.
- **Independent scaling/deployment needs**: if one part of the system is 100x hotter than another, or needs to deploy 10x more often, splitting it out lets it scale and ship independently without dragging the rest of the system along.

**Event-driven architecture** is layered on top of either style when components need to react to state changes without being tightly coupled to who caused them — an order-placed event can be consumed by an inventory service, a notification service, and an analytics service simultaneously, none of which the order service needs to know exist.

The **strangler-fig pattern** is the practical bridge between these worlds: rather than rewriting a monolith in one risky release, a reverse proxy is placed in front of it, and new/extracted functionality is routed to new services one route at a time, while everything not yet migrated continues to hit the monolith unchanged.`,
            internalMechanics: `The mechanical cost that microservices pay in exchange for independent deployability is that what used to be a single in-process **function call** (nanoseconds, always succeeds unless the process itself crashes) becomes a **network call** (milliseconds, can fail, time out, or arrive out of order).

This is why microservices architectures require an entire additional layer of concerns a monolith doesn't:

- **Service discovery**: finding the current address of a service instance.
- **Distributed tracing**: following one logical request across many services.
- **Resilience patterns** (retries, circuit breakers): handling calls that can now partially fail.

A monolith avoids all of this because everything lives in one process and one transaction boundary. Its cost instead shows up as coupling: a bug or a slow query in one module can degrade or crash the entire application, and every deploy ships the entire system even if only one small feature changed.`,
            analogy: "A monolith is a single restaurant kitchen with one head chef overseeing every station — fast to coordinate for a small menu, but if the fryer breaks, the whole kitchen's throughput suffers, and every new dish requires retraining everyone on the line. Microservices are a food court: each stall (service) has its own staff, its own equipment, its own supply chain, and can add a new dish or even shut down for maintenance without affecting the stall next door — but now a customer wanting a combo meal has to coordinate across stalls, and the food court needs shared plumbing (signage/routing = service discovery, a shared payment system = a gateway) that a single kitchen never needed."
        },
        mentalModel: "Architecture style is a bet on where your organization's pain will come from: monolith bets that coordination overhead (network calls, service discovery, distributed debugging) will hurt more than coupling (one team's change breaking another's code); microservices bets the opposite. Neither bet is universally correct — it depends on team size, deployment frequency needs, and how independently different parts of the system actually need to scale.",
        examples: {
            realWorld: [
                "Most successful startups (including early Amazon, early Shopify, early Twitter) began as a monolith — a small team benefits far more from the simplicity of one codebase and one deploy pipeline than from microservices' independent-scaling benefits they don't yet need.",
                "Netflix famously migrated from a monolith to hundreds of microservices as it grew, specifically because different parts of its system (video encoding, recommendation, billing, streaming playback) needed to scale at wildly different rates and be owned by different autonomous teams shipping independently.",
                "An event-driven e-commerce system publishes an 'OrderPlaced' event to a broker (e.g. Kafka); the inventory service, the email-notification service, and the analytics pipeline each independently consume that same event without the order service needing to know any of them exist — adding a new consumer later requires zero changes to the order service."
            ],
            code: null
        },
        diagram: {
            kind: "flowchart",
            mermaid: "flowchart TB\n    subgraph Monolith\n    M1[Presentation Layer] --> M2[Business Logic Layer]\n    M2 --> M3[Data Access Layer]\n    M3 --> M4[(Single Database)]\n    end\n    subgraph Microservices\n    C[Client] --> GW[API Gateway]\n    GW --> S1[Order Service]\n    GW --> S2[User Service]\n    GW --> S3[Inventory Service]\n    S1 --> DB1[(Order DB)]\n    S2 --> DB2[(User DB)]\n    S3 --> DB3[(Inventory DB)]\n    S1 -.publishes event.-> EB[[Event Broker]]\n    EB -.consumes.-> S3\n    EB -.consumes.-> S4[Notification Service]\n    end",
            caption: "Monolith (single deployable, layered internally) vs microservices (independently deployable services with their own data, communicating via API gateway and events)."
        },
        application: {
            whenToUse: [
                "Monolith: small teams, early-stage products, uncertain/rapidly-changing requirements where the cost of premature service boundaries (getting them wrong and needing to redraw them) outweighs any scaling benefit not yet needed.",
                "Microservices: larger organizations with multiple autonomous teams, clear and stable domain boundaries, and genuinely different scaling/deployment-frequency needs across parts of the system.",
                "Event-driven architecture: when components need to react to changes without tight coupling, especially when multiple independent consumers need the same event, or producers and consumers should be decoupled in time (consumer can be down temporarily without losing events).",
                "Strangler-fig pattern: any organization migrating a live, business-critical monolith to microservices without a large-scale, high-risk rewrite."
            ],
            whenNotToUse: [
                "Don't adopt microservices for a small team or early-stage product 'because large companies use them' — the operational overhead (service discovery, distributed tracing, network failure handling) is a tax paid regardless of whether you need the independent-scaling benefit yet.",
                "Don't split a monolith along unclear or unstable domain boundaries — services designed around the wrong boundaries produce constant cross-service coupling and chatty network calls, which is often worse than the monolith it replaced.",
                "Don't reach for event-driven architecture when a simple, synchronous request-response is sufficient and traceability/debuggability matters more than decoupling."
            ],
            comparisons: [
                { vs: "SOA vs microservices", note: "SOA typically integrates coarser-grained services through centralized middleware (an ESB) that owns routing/transformation logic; microservices favor smaller, more independently owned services with 'smart endpoints, dumb pipes' — logic lives in the services themselves, not in shared centralized middleware." },
                { vs: "Layered architecture vs monolith/microservices", note: "Layered/N-tier is about how you structure code within one deployable unit (presentation -> business logic -> data access); monolith vs microservices is about how many deployable units exist and how they communicate — you can (and usually should) have layered internal structure inside each microservice too." }
            ],
            advantages: [
                "Monolith: simple to develop, test, deploy, and debug (one process, one transaction boundary, no network calls between internal modules).",
                "Microservices: independent deployability and scaling per service, fault isolation (one service's crash doesn't necessarily take down others), and clear team ownership boundaries.",
                "Event-driven: strong decoupling between producers and consumers, natural fit for fan-out (many consumers reacting to one event), and resilience to a consumer being temporarily unavailable."
            ],
            disadvantages: [
                "Monolith: scaling requires scaling the entire application even if only one piece is hot; a single team's mistake or slow query can degrade the whole system; large codebases become harder to onboard into and reason about over time.",
                "Microservices: distributed systems complexity (network failures, partial failures, eventual consistency), operational overhead (service discovery, per-service monitoring/deployment pipelines), and harder end-to-end debugging across service boundaries.",
                "Event-driven: harder to trace a request's full effect across the system (it's not a single call stack anymore), and eventual consistency between producer and consumer state must be explicitly designed for."
            ],
            tradeoffs: [
                "Simplicity (monolith) vs independent scalability/ownership (microservices) — this is the central trade-off, and it should be driven by actual team size and scaling needs, not by trend-following.",
                "Synchronous coupling (clear, traceable call chains, but tightly coupled and blocking) vs asynchronous/event-driven decoupling (resilient and scalable, but harder to trace and reason about end-to-end).",
                "Big-bang rewrite (fast to commit to, high risk, all-or-nothing) vs strangler-fig migration (slower, but each step is small, reversible, and low-risk)."
            ],
            commonMistakes: [
                "Adopting microservices prematurely for a small team, paying the full operational complexity tax before there's any real independent-scaling need to justify it.",
                "Drawing service boundaries around technical layers (a 'database service', a 'UI service') instead of business domains, producing services that must be deployed together anyway and defeating the purpose of splitting them.",
                "Attempting a full monolith-to-microservices rewrite in one release instead of an incremental strangler-fig migration, risking a long, high-stakes cutover.",
                "Using event-driven architecture everywhere by default, even for simple request-response interactions where the added indirection and harder traceability aren't worth it."
            ]
        },
        practice: {
            think: "Before picking a style, ask: does this team actually have more than one group that needs to ship independently on different schedules, and does the system have a part that genuinely needs to scale far more aggressively than the rest? If the honest answer to both is no, a monolith is very likely the correct choice right now, not a compromise.",
            attempt: "A 6-person startup is building an MVP e-commerce platform (catalog browsing, cart, checkout, order history) and expects to iterate on features weekly based on user feedback. Recommend an architecture style, then describe how you'd structure it internally so it could migrate toward microservices later without a painful rewrite, if the company grows.",
            hint: "Think about what a 6-person team actually needs most right now (iteration speed, low operational overhead) versus what a 200-person company needs (independent team ownership, independent scaling) — and consider that 'modular internal structure' can be a stepping stone rather than a final architecture.",
            solution: "Recommend a monolith for the MVP stage: one deployable unit, one database, layered internally (presentation / business logic / data access), which lets a 6-person team iterate and deploy quickly without paying for service discovery, distributed tracing, or network-call failure handling they don't need yet. Crucially, structure the monolith as a 'modular monolith' — clear internal module boundaries along business-domain lines (catalog module, cart module, order module, each with its own package and minimal cross-module coupling, ideally each owning its own database schema/tables even while running as one process). If the company later grows and one module (say, catalog browsing under heavy read traffic) genuinely needs independent scaling, apply the strangler-fig pattern: put a reverse proxy/API gateway in front of the monolith, extract the catalog module into its own service behind a specific route, and redirect just that route's traffic to the new service — leaving the rest of the monolith untouched and repeating the process module by module as needed.",
            explanation: "This answer demonstrates that architecture style isn't a one-time, irreversible decision — a well-structured monolith with clear internal module boundaries (a 'modular monolith') is specifically designed to make a later strangler-fig migration cheap, because the hard part of splitting a system (figuring out where the seams should be) was already done when the modules were kept cleanly separated internally, even while running as one deployable unit."
        },
        interviewQuestions: {
            beginner: ["What is the core difference between a monolith and a microservices architecture?", "What does 'client-server model' mean, and how does it relate to the other architecture styles?", "What is the strangler-fig pattern used for?"],
            intermediate: ["What organizational factors (not just technical ones) tend to push a system toward microservices?", "Why does splitting a monolith along unclear domain boundaries often make things worse rather than better?", "How does event-driven architecture decouple producers and consumers, and what does that decoupling cost in terms of traceability?"],
            advanced: ["Explain Conway's Law and how it predicts the shape a team's architecture will eventually take, regardless of the 'ideal' architecture on paper.", "Design a strangler-fig migration plan for a specific module of a monolith, including how you'd route traffic during the transition and how you'd handle data that both the old and new code paths need during the migration.", "Compare SOA and microservices in terms of where integration logic lives (centralized middleware vs the services themselves), and explain why that difference matters operationally."],
            followUps: ["If you split a monolith into microservices and later find two services are almost always deployed together and constantly call each other synchronously, what does that suggest about your original service boundary, and how would you fix it?", "How would introducing event-driven communication between two existing synchronous microservices change your approach to debugging a production incident?"]
        },
        videos: [{ title: "Monoliths vs Microservices | Explained in 5 Minutes", creator: "TechPrep", url: "https://www.youtube.com/watch?v=3fwRmW8pgWU" }],
        revisionCheatSheet: [
            "Monolith: one deployable unit, simple to build/deploy/debug, but scales and deploys as a whole.",
            "Microservices: independently deployable services, independent scaling/ownership, but pays a distributed-systems complexity tax (network calls, service discovery, partial failure).",
            "SOA: coarser-grained services integrated via centralized middleware (ESB); microservices favor logic living in the services themselves.",
            "Event-driven architecture: producers publish events without knowing consumers — strong decoupling, harder end-to-end traceability.",
            "Layered/N-tier is an internal-structuring concern (presentation/business/data layers) orthogonal to monolith-vs-microservices.",
            "Strangler-fig pattern: migrate a monolith incrementally by routing traffic to new services one route at a time, instead of a risky big-bang rewrite.",
            "Choice driven by team size/structure (Conway's Law) and whether parts of the system genuinely need independent scaling."
        ],
        assessment: {
            questions: [
                { q: "What is the primary trade-off between a monolith and a microservices architecture?", options: ["Monoliths are always slower than microservices", "Monoliths favor simplicity of development and deployment; microservices favor independent scaling and team ownership at the cost of distributed-systems complexity", "Microservices cannot use a database", "There is no meaningful trade-off — microservices are strictly better"], correctIndex: 1, explanation: "A monolith avoids network-call complexity between internal modules but scales/deploys as one unit; microservices allow independent scaling and deployment per service but introduce network failures, service discovery, and distributed tracing overhead." },
                { q: "What does Conway's Law predict about a system's architecture?", options: ["That all systems eventually become monoliths", "That a system's architecture tends to mirror the communication structure of the organization that builds it", "That microservices always outperform monoliths in production", "That architecture has no relationship to team structure"], correctIndex: 1, explanation: "Conway's Law observes that organizations produce designs that copy their own communication structure — many independent teams tend to produce many independent services, and vice versa." },
                { q: "What is the strangler-fig pattern used for?", options: ["Adding more features to a monolith without changing its architecture", "Incrementally migrating a monolith to microservices by routing traffic to new services one piece at a time, instead of a full rewrite", "Choosing between REST and gRPC for an API", "Load balancing traffic across microservice instances"], correctIndex: 1, explanation: "The strangler-fig pattern places a routing layer in front of a monolith and gradually redirects specific routes/features to newly extracted services, avoiding a risky all-at-once rewrite." },
                { q: "In an event-driven architecture, what is the key relationship between a producer and its consumers?", options: ["The producer must know the exact list of all its consumers at compile time", "The producer publishes an event without needing to know which, if any, consumers will react to it", "Consumers must poll the producer directly for updates", "There can only be one consumer per event"], correctIndex: 1, explanation: "Event-driven architecture decouples producers from consumers — the producer publishes to a broker and doesn't need any knowledge of who consumes the event or how many consumers exist." }
            ]
        }
    }),
    buildTopic({
        id: "components-and-services",
        module: "hld-foundations",
        order: 107,
        title: "Components & Services",
        track: "HLD",
        prerequisites: ["architecture-styles"],
        relatedTopics: ["microservices", "service-discovery", "messaging-event-driven", "domain-modeling", "api-design"],
        estimatedMinutes: 35,
        theory: {
            definition: `**Decomposing a system into components and services** is the practice of dividing a system's functionality into cohesive units with clear ownership and boundaries.

It relies on domain-driven design's concept of a **bounded context** — a boundary within which a specific domain model and vocabulary apply consistently — to decide where those boundaries should actually fall, and on choosing between **synchronous** (REST/gRPC, caller waits for a response) and **asynchronous** (queue/event, caller doesn't wait) communication for how those components talk to each other.`,
            whyItExists: `Splitting a system into pieces is easy; splitting it along the RIGHT lines is the actual hard problem. A poorly-drawn boundary — e.g. splitting by technical layer instead of business capability, or two services that must always change together — produces components that are technically separate but practically inseparable, giving you all of the network overhead of decomposition with none of the independent-ownership benefit.

**Bounded contexts exist because the same real-world word often means different things in different parts of a business** — "Product" means something different to the catalog team, the pricing team, and the shipping team. Pretending there's one universal shared model for it creates a bloated, ambiguous data model everyone has to work around.

Choosing sync vs async communication deliberately exists because every cross-component call is a decision about whether the caller needs an immediate answer badly enough to be blocked by (and coupled to) the callee's availability and latency.`,
            coreConcepts: [
                "**Bounded context**: an explicit boundary (usually aligned to a team and a service) within which a particular domain model, its terms, and its rules are consistent and unambiguous. The same term (e.g. 'Order') can and should mean something different in the Fulfillment bounded context than in the Billing bounded context — that's a feature, not inconsistency.",
                "**Ubiquitous language**: within a bounded context, the team and the code use exactly the same vocabulary for domain concepts, so a term in a conversation maps directly to a term in the code — eliminating the translation gap where developers and domain experts silently mean different things by the same word.",
                "**Service boundary and ownership**: a well-drawn service owns its own data (no other service reaches directly into its database) and exposes a stable API as the only way to interact with it. Ownership means one team is fully accountable for that service's correctness, uptime, and evolution.",
                "**Cohesion vs coupling**: a good service boundary maximizes cohesion inside the boundary (things that change together, and depend heavily on each other, live in the same service) and minimizes coupling across boundaries (services should need to know as little as possible about each other's internals to collaborate).",
                "**Synchronous communication (REST/gRPC)**: the caller sends a request and blocks (or holds an in-flight coroutine/thread) waiting for a response before proceeding. Simple to reason about (linear cause-and-effect), but couples the caller's availability and latency to the callee's.",
                "**Asynchronous communication (queue/event)**: the caller publishes a message/event and moves on immediately without waiting for it to be processed. The callee (or callees) consume it whenever they're ready, decoupling the two in time and allowing the caller to remain unaffected if the callee is temporarily slow or down."
            ],
            howItWorks: `Decomposition in practice starts from the business domain, not the technology:

1. **Identify the core domain concepts** and group them by which ones change for the same business reasons and which ones are used by the same group of people. This is "strategic DDD" — mapping subdomains and bounded contexts before writing any code.
2. **Draw service boundaries** along those bounded contexts rather than along arbitrary technical lines.
3. **Make each service the sole owner of its data**, exposing a contract (its API) that hides its internal implementation from everyone else. Other services and teams depend only on that contract, not on the service's internal schema or code — this is what actually lets services evolve independently.

The choice of sync vs async communication is then made per-interaction, not globally:

- An interaction is made **synchronous** when the caller genuinely cannot proceed without an answer right now (checking whether a payment succeeded before showing a confirmation page).
- An interaction is made **asynchronous** when the caller only needs to trigger a side effect elsewhere that doesn't block its own completion (sending an order-confirmation email after checkout).`,
            internalMechanics: `A **bounded context boundary is enforced mechanically by making it the unit of data ownership**. If Team A's service and Team B's service both read and write the same database table directly, there is no real bounded context between them no matter what the org chart or documentation claims. The actual boundary in a distributed system is wherever a network call (not a function call) is required to cross it, and wherever exactly one service holds write access to a given piece of data.

**Synchronous calls** between services typically need timeouts, retries, and circuit breakers, because the caller is now depending on the callee's availability over an unreliable network — in a way a bounded-context-respecting in-process function call never had to.

**Asynchronous communication** is usually implemented via a message broker or event log (e.g. a queue or Kafka topic). The producer's job ends the moment the message is durably accepted by the broker, and delivery/processing to consumers happens independently. This is exactly what lets a temporarily-down consumer catch up later without the producer ever knowing there was an outage.`,
            analogy: "Bounded contexts are like different departments in a hospital all using the word 'patient record' but meaning something different by it: to Billing, a patient record is an account with charges and insurance claims; to a nurse on the ward, it's vitals, medications, and allergies; to Reception, it's contact details and appointment history. Forcing all three departments to share one giant 'patient record' table would produce a bloated, ambiguous mess nobody fully understands — instead, each department owns its own well-defined slice, and they coordinate through clear, minimal handoffs (a discharge summary, a billing statement) rather than reaching into each other's filing cabinets directly. That's exactly the relationship a service boundary should have with its neighbors: a stable, minimal, well-defined handoff (the API/event contract), not shared internal access."
        },
        mentalModel: "A service boundary is correctly drawn when the question 'which team do I talk to, to change this behavior?' has exactly one unambiguous answer, and that team can change their service's internals freely without needing another team's permission or code change. If two 'separate' services can't be deployed independently without coordinating a release, the boundary wasn't actually drawn along a real bounded context — it was drawn somewhere convenient but wrong.",
        examples: {
            realWorld: [
                "An e-commerce platform splits into a Catalog service (owns product listings, descriptions, images — bounded context: 'what can be browsed'), a Pricing service (owns price rules, discounts, currency — bounded context: 'what it costs'), and an Inventory service (owns stock counts — bounded context: 'what's available') — all three might use the word 'Product' but each owns a genuinely different slice of what that word means, and none of them reaches into another's database directly.",
                "A checkout flow calls the Payment service synchronously (via gRPC) because the user is waiting on-screen for a success/failure result before the order can be confirmed — but publishes an 'OrderPlaced' event asynchronously for the Notification service and Analytics pipeline to consume whenever they're ready, since the checkout flow's own success doesn't depend on an email being sent immediately.",
                "Amazon's internal architecture is famously organized around Amazon's 'two-pizza team' rule combined with a strict API-only communication mandate (no team may access another team's data store directly) — a direct, real-world enforcement of bounded-context ownership at massive scale."
            ],
            code: null
        },
        diagram: {
            kind: "flowchart",
            mermaid: "flowchart LR\n    subgraph Catalog Bounded Context\n    CS[Catalog Service] --> CDB[(Catalog DB)]\n    end\n    subgraph Pricing Bounded Context\n    PS[Pricing Service] --> PDB[(Pricing DB)]\n    end\n    subgraph Inventory Bounded Context\n    IS[Inventory Service] --> IDB[(Inventory DB)]\n    end\n    Client[Checkout Flow] -- sync REST/gRPC:\\nneeds price now --> PS\n    Client -- sync REST/gRPC:\\nneeds stock now --> IS\n    Client -- publishes OrderPlaced event\\n(async, doesn't wait) --> EB[[Event Broker]]\n    EB -.consumed whenever ready.-> NS[Notification Service]\n    EB -.consumed whenever ready.-> AN[Analytics Service]",
            caption: "Each service owns its own data within its bounded context; synchronous calls are used when the caller needs an immediate answer, asynchronous events when it doesn't."
        },
        application: {
            whenToUse: [
                "Bounded contexts / DDD decomposition: any system large enough that a single shared data model has started causing ambiguity, naming conflicts, or cross-team coordination bottlenecks.",
                "Synchronous communication: when the caller cannot meaningfully proceed without the callee's answer right now (validating a payment before confirming an order).",
                "Asynchronous communication: when the caller needs to trigger a side effect that doesn't block its own success, or when the interaction naturally has multiple independent consumers (fan-out)."
            ],
            whenNotToUse: [
                "Don't create fine-grained service boundaries before the domain is well understood — premature, overly granular decomposition based on a guess at bounded contexts is harder to undo than starting coarser and splitting later.",
                "Don't default to synchronous calls for every interaction — chains of synchronous calls across many services multiply latency and create fragile availability dependencies (if any link in the chain is down, the whole chain fails).",
                "Don't default to asynchronous/event-driven communication when the caller genuinely needs an immediate, blocking answer — forcing an inherently synchronous need (e.g. 'did the payment succeed') into an async pattern adds needless complexity and a worse user experience."
            ],
            comparisons: [
                { vs: "Architecture styles (monolith vs microservices)", note: "Architecture style is the system-wide decision of how many deployable units exist; components-and-services is the more granular decision of WHERE the boundaries between those units (or between modules inside a single deployable, in a modular monolith) should actually fall." },
                { vs: "Microservices (as a pattern)", note: "A microservice is defined by its operational properties (independently deployable, own data store, own failure domain); a bounded context is defined by its semantic properties (one consistent domain model and vocabulary) — the best microservice boundaries are the ones that align with a real bounded context, but the two concepts are not automatically the same thing." }
            ],
            advantages: [
                "Clear ownership: exactly one team is accountable for a given piece of business logic and its data, eliminating ambiguity about who to ask or who broke what.",
                "Reduced accidental coupling: services aligned to real bounded contexts change independently because they represent genuinely separate concerns, not just an arbitrary code split.",
                "Communication choice per-interaction (sync vs async) lets you optimize each interaction for either immediate consistency (sync) or resilience/decoupling (async), rather than a one-size-fits-all approach."
            ],
            disadvantages: [
                "Correctly identifying bounded contexts requires real domain expertise and time — getting it wrong early is expensive to fix once services and teams have grown around the wrong boundary.",
                "Synchronous chains across services introduce cumulative latency and a fragile shared-availability dependency across every service in the chain.",
                "Asynchronous communication introduces eventual consistency and makes end-to-end tracing/debugging harder, since there's no single call stack to follow."
            ],
            tradeoffs: [
                "Coarse-grained vs fine-grained boundaries: fewer, larger services are simpler to operate but less independently scalable/ownable; many small services maximize independence but multiply operational and communication overhead.",
                "Sync (simple, immediate, but coupled availability/latency) vs async (resilient, decoupled, but eventually consistent and harder to trace) — this must be decided per-interaction, not architecture-wide.",
                "Strict 'API only, no shared database' discipline is safer long-term but slower to build initially than allowing convenient direct database access across services."
            ],
            commonMistakes: [
                "Drawing service boundaries around technical concerns (a 'validation service', a 'database service') instead of business capabilities, producing services that must always change together anyway.",
                "Allowing two services to share direct access to the same database table 'just this once' — this silently erases the bounded context boundary and recreates monolith-style coupling without any of the monolith's simplicity.",
                "Defaulting every cross-service interaction to synchronous calls, creating long chains where one slow or down service degrades or breaks everything upstream of it.",
                "Treating 'bounded context' and 'microservice' as always identical, and splitting a single coherent bounded context into multiple services purely for the sake of having more services."
            ]
        },
        practice: {
            think: "For any two pieces of functionality you're considering separating, ask: do they actually use the same word to mean genuinely different things, and would splitting them let either one change without needing the other team's sign-off? If not, they probably belong in the same bounded context, regardless of how tempting it is to split them into separate services.",
            attempt: "You're decomposing a food-delivery platform into services. Identify at least 3 bounded contexts, state what data each owns, and specify whether the interaction between 'place order' and 'notify restaurant of new order' should be synchronous or asynchronous, with justification.",
            hint: "Think about what 'Order' means differently to a customer-facing checkout flow versus a restaurant's kitchen display system versus a delivery-driver dispatch system — and consider whether the customer's checkout success should be blocked on the restaurant actually acknowledging the order in real time.",
            solution: "Bounded contexts: (1) Ordering — owns the customer's cart, order line items, and order status; 'Order' here means what the customer purchased. (2) Restaurant Operations — owns the restaurant's menu, order queue, and kitchen acceptance/rejection state; 'Order' here means a ticket the kitchen must prepare. (3) Delivery Dispatch — owns driver locations, assignment, and delivery status; 'Order' here means a package to be picked up and delivered. Each owns its own data store; no service reaches into another's database.\nInteraction: 'place order' (Ordering service) publishes an OrderPlaced event asynchronously — the customer's checkout should complete and show a confirmation the moment payment is confirmed, without waiting for the restaurant to actually acknowledge the order (that could take anywhere from seconds to minutes). Restaurant Operations consumes the event whenever it's ready and independently notifies the kitchen; if Restaurant Operations is briefly degraded, the customer's order is still successfully placed and simply waits slightly longer for kitchen acknowledgment.",
            explanation: "This demonstrates the core skill: the checkout/payment step is synchronous because the customer is actively waiting and the outcome (did payment succeed) must be known immediately, but 'restaurant is notified' is a downstream effect that shouldn't block or fail the customer's order just because the restaurant's system happens to be slow at that instant — exactly the kind of interaction asynchronous, event-driven communication is designed for."
        },
        interviewQuestions: {
            beginner: ["What is a bounded context, and why can the same word mean different things in two different bounded contexts?", "What's the difference between synchronous and asynchronous communication between services?", "Why does a well-designed service own its own data instead of sharing a database with other services?"],
            intermediate: ["How would you identify bounded contexts in an unfamiliar business domain before drawing any service boundaries?", "Give an example of two services that would be tempting to merge but should stay separate, and one example of two services that look separate but should probably be merged.", "Why does a long chain of synchronous service-to-service calls become a reliability risk as the chain grows?"],
            advanced: ["How do you decide, for a specific interaction between two services, whether it should be synchronous or asynchronous — walk through the reasoning, not just the rule of thumb.", "Explain how 'ubiquitous language' inside a bounded context helps prevent miscommunication between engineers and domain experts, with a concrete example.", "If two microservices are always deployed together and one can't function without an immediate synchronous call to the other on every request, what does that suggest about how the boundary between them was drawn, and how would you fix it?"],
            followUps: ["How would your bounded-context decomposition change if two currently-separate teams merged into one — would you necessarily merge their services too?", "If a synchronous dependency between two services becomes a growing source of cascading outages, what would you change first: the communication pattern, or the service boundary itself?"]
        },
        videos: [{ title: "DDD Bounded Contexts & Subdomains", creator: "Drawing Boxes", url: "https://www.youtube.com/watch?v=NvBsEnDgA4o" }],
        revisionCheatSheet: [
            "Bounded context: a boundary within which one domain model and vocabulary apply consistently — the same word can mean different things across contexts.",
            "Ubiquitous language: the team and the code use identical vocabulary for domain concepts within a bounded context.",
            "A well-drawn service owns its own data exclusively and exposes only an API — no other service reaches into its database.",
            "Cohesion (group what changes together) inside a boundary; minimize coupling (shared knowledge/dependency) across boundaries.",
            "Synchronous (REST/gRPC): use when the caller needs an immediate answer before it can proceed.",
            "Asynchronous (queue/event): use when the caller doesn't need to block, or when multiple independent consumers need to react to the same event.",
            "A microservice (operational unit) and a bounded context (semantic unit) are related but not automatically identical — the best boundaries align both."
        ],
        assessment: {
            questions: [
                { q: "What is a bounded context in domain-driven design?", options: ["A database sharding strategy", "A boundary within which a specific domain model and vocabulary apply consistently, even if the same word means something different elsewhere", "A synonym for a microservice", "A caching layer between services"], correctIndex: 1, explanation: "A bounded context defines where a particular model and its terminology are consistent and unambiguous — the same term can legitimately mean different things in a different bounded context." },
                { q: "Why is it a problem for two 'separate' services to share direct read/write access to the same database table?", options: ["It's not actually a problem, and is a recommended practice", "It silently erases the bounded-context/ownership boundary, recreating monolith-style coupling without the monolith's simplicity", "It makes the database faster", "It is required for asynchronous communication to work"], correctIndex: 1, explanation: "The real boundary between services is defined by data ownership; shared direct database access means neither service can evolve its data model independently, undoing the point of separating them." },
                { q: "When should a cross-service interaction be made synchronous rather than asynchronous?", options: ["Always, for consistency across the system", "When the caller cannot meaningfully proceed without the callee's answer immediately", "Only when the two services are owned by the same team", "Never — synchronous calls should be avoided entirely in microservices"], correctIndex: 1, explanation: "Synchronous calls are appropriate when the caller is blocked on needing an immediate result (e.g. confirming a payment) before it can continue; otherwise asynchronous communication avoids unnecessary coupling." },
                { q: "What risk grows as a chain of synchronous service-to-service calls gets longer?", options: ["The chain becomes more secure", "Cumulative latency increases and the whole chain's availability becomes dependent on every link in it being up", "Data ownership becomes clearer", "Nothing — synchronous chains have no downside regardless of length"], correctIndex: 1, explanation: "Each synchronous hop adds latency and makes the caller's success depend on the callee's availability — a long chain means any single failing link can break or slow the entire request." }
            ]
        }
    })
];
