import { buildTopic } from "./schema";

export const topics = [
    buildTopic({
        id: "solid-kiss-dry-yagni",
        module: "lld-oop-principles",
        order: 802,
        title: "SOLID Principles + KISS, DRY, YAGNI",
        track: "LLD",
        prerequisites: ["oop-principles"],
        relatedTopics: ["dependency-inversion", "clean-architecture-layering"],
        estimatedMinutes: 45,
        theory: {
            definition: `**SOLID** is an acronym for five object-oriented design principles that guide how responsibilities should be split across classes so a codebase stays easy to change:

| Letter | Principle | One-line meaning |
|---|---|---|
| **S** | Single Responsibility | A class should have one reason to change. |
| **O** | Open/Closed | Open for extension, closed for modification. |
| **L** | Liskov Substitution | A subtype must be usable anywhere its base type is expected. |
| **I** | Interface Segregation | Clients shouldn't depend on methods they don't use. |
| **D** | Dependency Inversion | High-level code should depend on abstractions, not concrete details. |

**KISS** (Keep It Simple), **DRY** (Don't Repeat Yourself), and **YAGNI** (You Aren't Gonna Need It) are three companion heuristics about complexity, duplication, and premature generalization that work alongside SOLID.`,
            whyItExists: `Software's dominant cost isn't writing it — it's **changing it later** without breaking something else. Uncle Bob Martin distilled SOLID from years of observing why some codebases rot (every change ripples through unrelated code, tests break mysteriously, adding a feature means editing ten files) while others stay flexible.

Each SOLID principle targets one specific way a design creates unwanted coupling. KISS, DRY, and YAGNI exist because the opposite failure mode — **over-engineering** flexibility nobody needs — is just as real a cost.`,
            coreConcepts: [
                "**SRP (Single Responsibility)**: a class should have one reason to change — one actor/stakeholder whose requirements it serves.",
                "**OCP (Open/Closed)**: a module should be open for extension (new behavior) but closed for modification (don't edit working code to add behavior) — achieved via abstraction (interfaces) instead of `if/else` chains on type.",
                "**LSP (Liskov Substitution)**: a subtype must be usable anywhere its base type is expected, without the caller needing to know it's a subtype or check special cases.",
                "**ISP (Interface Segregation)**: clients shouldn't be forced to depend on methods they don't use — many small, focused interfaces beat one fat interface.",
                "**DIP (Dependency Inversion)**: high-level policy code should depend on abstractions, not on low-level concrete implementations; concrete details depend on the abstraction, not the other way around.",
                "**KISS**: prefer the straightforward solution over the clever one — complexity is a cost that must be justified by a real requirement.",
                "**DRY**: every piece of knowledge should have a single, unambiguous representation in the system — not 'never repeat code' literally, but never let one business rule live in two places that can drift apart.",
                "**YAGNI**: don't build a configuration, abstraction, or plugin system for a requirement you're guessing might come later — build it when it actually arrives."
            ],
            howItWorks: `In practice these principles interact rather than operate in isolation.

**DIP is what makes OCP achievable.** You extend behavior by adding a new class behind an existing interface (satisfying OCP) precisely because high-level code already depends on that interface rather than a concrete class (DIP).

**LSP is a correctness constraint on inheritance.** If a \`Square extends Rectangle\` but breaks the independence of \`setWidth\`/\`setHeight\`, any code written against \`Rectangle\` can silently misbehave when handed a \`Square\` — the fix is usually to stop modeling it as inheritance at all.

**ISP prevents "fat interface" pressure.** If \`Worker\` has both \`work()\` and \`eat()\`, a \`RobotWorker\` is forced to implement a meaningless \`eat()\` — the fix is to split it into \`Workable\`/\`Eatable\`.`,
            internalMechanics: `SOLID isn't enforced by the compiler — it's a design discipline you verify by asking one question per class:

- **SRP**: what would force me to edit this file?
- **OCP**: can I add a new case without touching existing code?
- **LSP / DIP**: if I swap this implementation for another one behind the same interface, does calling code still behave correctly?
- **ISP**: does every class actually use every method on the interface it implements?

Violations show up as concrete symptoms:

- A class with many unrelated import statements — an **SRP** violation.
- A giant \`switch\`/\`instanceof\` chain that needs a new branch for every new type — an **OCP** violation.
- Overridden methods that throw \`UnsupportedOperationException\` — an **LSP** violation.`,
            analogy: "SRP is like a restaurant kitchen where the grill cook only grills and the pastry chef only bakes — if one person did everything, a change to the dessert menu risks burning the steaks. DIP is like a wall socket: your lamp depends on the standard socket interface, not on a specific power plant; you can swap the power source behind the wall without touching the lamp."
        },
        mentalModel: "SOLID is not five separate rules to memorize — it's one underlying question asked five ways: 'if a requirement changes, how much of my code has to change with it, and can I add new behavior without touching what already works?' KISS/DRY/YAGNI are the counterweight that stops you from applying SOLID so aggressively that you build abstractions for changes that will never come.",
        examples: {
            realWorld: [
                "A payment processor class that both validates card details AND writes to a database AND sends a confirmation email violates SRP — three separate reasons to change, three separate stakeholders (fraud team, DBA, marketing).",
                "A `NotificationSender` interface with `send(Notification)` implemented by `EmailSender`, `SmsSender`, `PushSender` lets you add `SlackSender` later (OCP) without touching the code that calls `send()`.",
                "Java's `List` interface vs a single giant `Collection` god-interface is ISP in the standard library — `Iterator`, `Collection`, `List`, `Queue` are deliberately small and composable."
            ],
            code: {
                language: "java",
                snippet: "// Violates OCP + DIP: adding a new discount type means editing this method\nclass PriceCalculator {\n    double calculate(String customerType, double base) {\n        if (customerType.equals(\"REGULAR\")) return base;\n        if (customerType.equals(\"PREMIUM\")) return base * 0.9;\n        // adding VIP means editing this class again\n        return base;\n    }\n}\n\n// Follows OCP + DIP: extend by adding a new class, never touch PriceCalculator\ninterface DiscountPolicy {\n    double apply(double base);\n}\nclass RegularDiscount implements DiscountPolicy {\n    public double apply(double base) { return base; }\n}\nclass PremiumDiscount implements DiscountPolicy {\n    public double apply(double base) { return base * 0.9; }\n}\nclass PriceCalculator {\n    private final DiscountPolicy policy; // depends on abstraction\n    PriceCalculator(DiscountPolicy policy) { this.policy = policy; }\n    double calculate(double base) { return policy.apply(base); }\n}",
                explanation: "The first version must be edited every time a new customer type appears (violates OCP); it also hard-codes concrete logic instead of depending on an abstraction (violates DIP). The second version adds a `VipDiscount implements DiscountPolicy` class for new behavior — `PriceCalculator` never changes again, and it's a small, direct consequence of depending on the `DiscountPolicy` interface instead of a string switch."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class PriceCalculator {\n        -DiscountPolicy policy\n        +calculate(base) double\n    }\n    class DiscountPolicy {\n        <<interface>>\n        +apply(base) double\n    }\n    class RegularDiscount {\n        +apply(base) double\n    }\n    class PremiumDiscount {\n        +apply(base) double\n    }\n    class VipDiscount {\n        +apply(base) double\n    }\n    PriceCalculator --> DiscountPolicy : depends on\n    DiscountPolicy <|.. RegularDiscount\n    DiscountPolicy <|.. PremiumDiscount\n    DiscountPolicy <|.. VipDiscount",
            caption: "PriceCalculator depends on the DiscountPolicy abstraction (DIP); new discount types are added, not edited into, the calculator (OCP)."
        },
        application: {
            whenToUse: ["Any codebase expected to survive multiple feature additions and multiple developers — the whole point of SOLID is reducing the cost of future change.", "When you notice a class growing a new `if/else` branch every time a related feature ships.", "Public library/framework code, where callers depend on your interfaces and you can't predict every future implementation."],
            whenNotToUse: ["A one-off script or throwaway prototype — applying full SOLID rigor there is itself a YAGNI violation.", "Introducing an interface with exactly one implementation and no evidence a second will ever exist — that's premature abstraction, not DIP.", "Splitting a genuinely cohesive class into many tiny classes just to look 'SOLID' — SRP is about reasons to change, not about minimizing line count."],
            comparisons: [
                { vs: "Design patterns", note: "SOLID principles are the 'why'; GoF design patterns (Strategy, Factory, Decorator) are common 'how' implementations that satisfy SOLID in recurring situations." },
                { vs: "Clean Architecture", note: "Clean/hexagonal architecture is DIP applied at the whole-application level — business logic depends on abstractions (ports), and databases/frameworks are plugged in as details, not the center." }
            ],
            advantages: ["Localizes the blast radius of a change to one class instead of many.", "Makes unit testing far easier — depending on an interface lets you substitute a test double.", "New features are added by writing new code, not editing and re-testing old code."],
            disadvantages: ["Over-applied, it produces an interface-per-class explosion that's harder to navigate than the problem it solved.", "More indirection can make a first-time reader trace further to understand a call path.", "Premature abstraction (violating YAGNI in the name of OCP/DIP) adds real cost for a flexibility that's never used."],
            tradeoffs: ["Flexibility now vs. simplicity now — every abstraction you add is a bet that the variation point will actually be needed.", "SRP taken to an extreme fragments related logic across many tiny classes, trading cohesion for changeability."],
            commonMistakes: [
                "Confusing SRP with 'a class should have only one method' — it's about one reason to change (one stakeholder), not one method.",
                "Violating LSP by overriding a method to throw an exception or do nothing, instead of rethinking the type hierarchy (the classic Square-extends-Rectangle trap).",
                "Adding a `Strategy` interface and dependency injection for a decision that will only ever have one implementation — YAGNI violation dressed up as good design.",
                "Copy-pasting a validation rule into three classes 'to keep them independent' — this is a DRY violation waiting to cause a bug when the rule changes in only two of the three places."
            ]
        },
        practice: {
            think: "For the class you're about to write, ask: if a new stakeholder's requirement arrives next month, how many existing classes would I have to open and edit? If the answer is 'several, in ways unrelated to what changed,' that's the smell SOLID is meant to catch.",
            attempt: "Refactor this class to fix its SOLID violations: `class OrderProcessor { void process(Order o) { validate(o); chargeCard(o); saveToDatabase(o); sendConfirmationEmail(o); if (o.getType().equals(\"EXPRESS\")) { expediteShipping(o); } else { standardShipping(o); } } }`",
            hint: "Count the distinct reasons this class would need to change: validation rules, payment provider changes, database schema changes, email template changes, and new shipping types. Each is a different actor. Start by extracting an abstraction for the one that will clearly grow over time — shipping type.",
            solution: "Split into single-purpose collaborators: `OrderValidator`, `PaymentProcessor`, `OrderRepository`, `NotificationService`, and a `ShippingStrategy` interface implemented by `ExpressShipping`/`StandardShipping` (and later `InternationalShipping` without touching existing code). `OrderProcessor` becomes an orchestrator that depends on these abstractions via its constructor and calls each in turn — it no longer knows *how* validation, payment, or shipping work, only that they happen.",
            explanation: "Each extracted class now has exactly one reason to change (SRP). New shipping types are added as new `ShippingStrategy` implementations without editing `OrderProcessor` (OCP), and `OrderProcessor` depends on interfaces, not concrete classes (DIP), so any of these collaborators can be swapped or mocked in a unit test independently."
        },
        interviewQuestions: {
            beginner: ["What does each letter in SOLID stand for?", "What's the difference between DRY and 'never write similar-looking code twice'?", "Give an example of a class that violates Single Responsibility."],
            intermediate: ["How does Dependency Inversion make Open/Closed possible in practice?", "What's a real-world Liskov Substitution violation, and how would you fix the design instead of the symptom?", "Why is a fat interface with 10 methods a problem even if every implementer eventually needs some of them?"],
            advanced: ["How would you detect an SRP violation in a 2000-line class during code review, beyond just 'it's long'?", "When does applying DIP add net negative value to a codebase — describe a concrete YAGNI-violating example.", "How do SOLID principles change (if at all) in a functional-first codebase without classes?"],
            followUps: ["If your fix required adding three new interfaces for a feature no one has asked to extend yet, how do you justify that against YAGNI?", "How would you unit test the refactored `OrderProcessor` without hitting a real database or payment gateway?"]
        },
        videos: [{ title: "Software Design - Introduction to SOLID Principles in 8 Minutes", creator: "in28minutes", url: "https://www.youtube.com/watch?v=yxf2spbpTSw" }],
        revisionCheatSheet: [
            "SRP: one reason to change, one stakeholder per class.",
            "OCP: extend via new classes behind an abstraction, don't edit working code.",
            "LSP: a subtype must be safely substitutable wherever the base type is expected.",
            "ISP: many small interfaces beat one fat interface nobody fully uses.",
            "DIP: high-level code depends on abstractions; concrete details depend on those abstractions too.",
            "KISS/DRY/YAGNI: don't add complexity, duplication, or flexibility the requirements haven't asked for yet."
        ],
        assessment: {
            questions: [
                { q: "A `Bird` base class has a `fly()` method, but `Penguin extends Bird` overrides it to throw an exception. Which principle is violated?", options: ["Single Responsibility", "Open/Closed", "Liskov Substitution", "Interface Segregation"], correctIndex: 2, explanation: "Code written against `Bird` that calls `fly()` breaks when handed a `Penguin` — the subtype isn't safely substitutable, which is exactly what LSP forbids." },
                { q: "Which principle does adding a new `DiscountPolicy` implementation (instead of editing an if/else chain) satisfy?", options: ["Open/Closed", "Interface Segregation", "Liskov Substitution", "DRY"], correctIndex: 0, explanation: "OCP: the system is extended with new behavior (a new class) without modifying existing, already-tested code." },
                { q: "What does Dependency Inversion actually invert?", options: ["The order methods are called in", "The direction of source-code dependency — details depend on abstractions, not the reverse", "The inheritance hierarchy", "The order of unit test execution"], correctIndex: 1, explanation: "Traditionally high-level code depends directly on low-level details; DIP inverts this so both depend on an abstraction, and the low-level detail implements that abstraction." },
                { q: "Adding a plugin architecture with configurable strategies for a feature that will only ever have one implementation is an example of violating:", options: ["DRY", "YAGNI", "LSP", "ISP"], correctIndex: 1, explanation: "YAGNI warns against building flexibility for a variation that hasn't actually been requested — it's premature generalization." },
                { q: "Why does Interface Segregation recommend several small interfaces instead of one large one?", options: ["Small interfaces compile faster", "It avoids forcing a class to implement methods it doesn't need or can't meaningfully support", "It reduces the number of files in a project", "It is required by the Java language"], correctIndex: 1, explanation: "A fat interface forces every implementer to provide (or stub out) methods irrelevant to it; segregated interfaces let a class depend only on what it actually uses." }
            ]
        }
    })
];
