import { buildTopic } from "./schema";

export const topics = [
    buildTopic({
        id: "pattern-observer",
        module: "patterns-behavioral",
        order: 1306,
        title: "Observer Pattern",
        track: "Design Pattern",
        category: "Behavioral",
        prerequisites: ["solid-kiss-dry-yagni"],
        relatedTopics: ["pattern-mediator", "pattern-strategy"],
        estimatedMinutes: 30,
        theory: {
            definition: `**Observer** defines a one-to-many dependency between objects: when one object (the **Subject**) changes state, all of its registered dependents (**Observers**) are notified and updated automatically. The Subject never needs to know any concrete detail about who its observers are.`,
            whyItExists: `Without this pattern, a Subject that needs to notify multiple interested parties ends up with hard-coded calls to each one — something like \`emailService.notify(); smsService.notify(); analyticsService.log();\`.

Every time a new interested party appears, you have to edit the Subject, and the Subject becomes coupled to concrete classes it shouldn't need to know about.

**Observer exists to decouple "something happened" from "here's everyone who cares"** — letting you add or remove listeners at runtime without touching the Subject's code.`,
            coreConcepts: [
                "**Subject** (Observable): holds state, maintains a list of observers, exposes subscribe/unsubscribe, and notifies observers on state change.",
                "**Observer**: defines an `update()` interface that the Subject calls; concrete observers implement it however they like.",
                "**Push vs pull model**: the Subject can push the changed data directly into `update(data)`, or just push a notification and let the Observer pull whatever state it needs from the Subject.",
                "**Loose coupling**: the Subject only knows the `Observer` interface, never the concrete observer classes."
            ],
            howItWorks: `The Subject keeps a collection, usually a \`List<Observer>\`:

1. \`subscribe(Observer o)\` adds an observer to the list.
2. \`unsubscribe(Observer o)\` removes it.
3. Whenever the Subject's state changes, it iterates the list and calls \`observer.update(...)\` on each one.

Each concrete **Observer** reacts however it wants — send an email, update a UI widget, write a log — and the Subject never knows or cares what that reaction is.`,
            internalMechanics: `This is exactly the mechanism behind GUI event listeners (\`button.addEventListener('click', handler)\`), reactive streams (RxJava's \`Observable.subscribe()\`), and the pub/sub messaging pattern at a distributed-systems scale (Kafka topics, Redis Pub/Sub). The core idea — decoupled notification of interested subscribers — is the same whether it's in-process objects or services across a network.

A key implementation detail: notifying observers while one of them mutates the observer list (e.g. unsubscribing itself inside \`update()\`) can cause a \`ConcurrentModificationException\` in Java. Production implementations avoid this by iterating over a copy of the list, or by using a thread-safe collection.`,
            analogy: "A YouTube channel is the Subject; subscribers are Observers. You don't have to tell the channel owner your email address for them to individually message you — you subscribe once, and the channel simply notifies 'all current subscribers' whenever it uploads, without knowing anything about who you are."
        },
        mentalModel: "Observer answers: 'how do I let unknown, changing numbers of interested parties react to an event, without the thing raising the event knowing who they are?' If you find a class importing many unrelated services just to call `.notify()` on each after some state change, that's the Observer pattern waiting to be extracted.",
        examples: {
            realWorld: [
                "Stock ticker apps: a `PriceFeed` (Subject) notifies every subscribed `PriceDisplay`, `AlertService`, and `TradingBot` (Observers) whenever a price changes.",
                "Java's own `java.beans.PropertyChangeListener` and Swing's event listeners are direct Observer implementations.",
                "A Kafka producer publishing an `OrderPlaced` event that multiple independent consumers (inventory, billing, notifications) subscribe to is the Observer pattern applied at the distributed-systems level."
            ],
            code: {
                language: "java",
                snippet: "interface Observer {\n    void update(BigDecimal newPrice);\n}\n\nclass StockSubject {\n    private final List<Observer> observers = new CopyOnWriteArrayList<>();\n    private BigDecimal price;\n\n    void subscribe(Observer o) { observers.add(o); }\n    void unsubscribe(Observer o) { observers.remove(o); }\n\n    void setPrice(BigDecimal newPrice) {\n        this.price = newPrice;\n        for (Observer o : observers) {\n            o.update(newPrice); // Subject knows nothing about what update() does\n        }\n    }\n}\n\nclass AlertObserver implements Observer {\n    public void update(BigDecimal newPrice) {\n        if (newPrice.compareTo(BigDecimal.valueOf(100)) > 0) {\n            System.out.println(\"Alert: price crossed 100 -> \" + newPrice);\n        }\n    }\n}",
                explanation: "`StockSubject` depends only on the `Observer` interface, so `AlertObserver`, a future `TradingBotObserver`, or a `LoggingObserver` can all subscribe without `StockSubject` ever changing — new reactions are added by writing a new `Observer` implementation, not by editing `setPrice`."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class Subject {\n        -List~Observer~ observers\n        +subscribe(Observer)\n        +unsubscribe(Observer)\n        +notifyAll()\n    }\n    class Observer {\n        <<interface>>\n        +update(data)\n    }\n    class AlertObserver {\n        +update(data)\n    }\n    class DisplayObserver {\n        +update(data)\n    }\n    Subject --> Observer : notifies\n    Observer <|.. AlertObserver\n    Observer <|.. DisplayObserver",
            caption: "Subject holds a list of Observer interfaces and notifies all of them; it never references a concrete observer class."
        },
        application: {
            whenToUse: ["An object's state change must trigger reactions in an unknown or variable number of other objects.", "You want to add or remove reactions to an event at runtime without modifying the class that raises it.", "Event-driven UI, real-time dashboards, or in-process pub/sub between modules."],
            whenNotToUse: ["Only one fixed observer will ever exist — a direct method call is simpler and easier to trace.", "The order of notification and completion matters strictly and synchronously in a complex way — chained/ordered workflows are often better modeled with Chain of Responsibility or an explicit pipeline.", "Notifications must never be missed or must be durable across a crash — that requires a real message queue/broker, not an in-memory Observer list."],
            comparisons: [
                { vs: "Mediator", note: "Observer is a one-to-many broadcast from a single subject; Mediator centralizes many-to-many communication between multiple objects that would otherwise reference each other directly." },
                { vs: "Pub/Sub messaging (Kafka, SNS)", note: "Same core idea as Observer, scaled across process/network boundaries, with durability, retries, and multiple independent consumer groups — Observer is the in-process ancestor of distributed pub/sub." }
            ],
            advantages: ["Subject and Observer are decoupled — neither needs to know the other's concrete type.", "Observers can be added/removed at runtime, satisfying Open/Closed.", "Naturally models one-to-many event broadcasting."],
            disadvantages: ["Notification order is often unspecified, which can hide subtle bugs if observers have implicit dependencies on each other.", "Debugging is harder — a state change can trigger a cascade of side effects that's hard to trace by reading the Subject alone.", "Memory leaks are common if observers forget to unsubscribe (the classic 'lapsed listener' problem)."],
            tradeoffs: ["Decoupling vs traceability: the same loose coupling that makes this flexible also makes call chains harder to follow in a debugger.", "Synchronous in-process notification is simple but blocks the Subject until every observer finishes; asynchronous notification (via a queue) is more scalable but adds delivery-order and failure-handling complexity."],
            commonMistakes: [
                "Forgetting to unsubscribe an observer when it's no longer needed, causing a memory leak (the Subject keeps a reference to a supposedly-dead object forever).",
                "Mutating the observer list while iterating over it during notification, causing a `ConcurrentModificationException`.",
                "Letting an observer throw an exception that stops the Subject from notifying the remaining observers — notification loops should isolate failures per observer.",
                "Using Observer for a strictly ordered, must-not-fail workflow where a real task queue with retries would be safer."
            ]
        },
        practice: {
            think: "Before coding, list every place your Subject would need to change if a new kind of reaction (email, SMS, audit log) were added. If the answer is 'zero, I just add a new Observer class,' you've correctly applied the pattern.",
            attempt: "Implement a `TemperatureSensor` (Subject) that notifies a `Display` observer (prints the value) and a `FireAlarmObserver` (triggers an alarm above 50°C) whenever the temperature changes — without either observer knowing about the other.",
            hint: "Both observers implement the same `update(double temperature)` method; `TemperatureSensor` only stores `List<Observer>` and calls `update()` on each when `setTemperature()` is invoked.",
            solution: "Define `interface Observer { void update(double temperature); }`. `TemperatureSensor` holds `List<Observer> observers` with `subscribe`/`unsubscribe`, and `setTemperature(double t)` stores `t` then loops calling `o.update(t)`. `Display implements Observer` prints the value; `FireAlarmObserver implements Observer` checks `if (t > 50) triggerAlarm()`. Both are subscribed independently: `sensor.subscribe(display); sensor.subscribe(alarm);` — adding a third `LoggingObserver` later requires zero changes to `TemperatureSensor`.",
            explanation: "This satisfies Open/Closed directly: `TemperatureSensor` is closed for modification (you never edit it to add a new reaction) but open for extension (any new `Observer` implementation plugs in), because it depends only on the `Observer` interface, never on `Display` or `FireAlarmObserver` concretely."
        },
        interviewQuestions: {
            beginner: ["What problem does the Observer pattern solve?", "What two roles does the pattern define, and what does each know about the other?", "Name a built-in Observer-pattern mechanism you've used (e.g. a UI event listener)."],
            intermediate: ["What's the difference between the push and pull variants of Observer?", "Why might mutating the observer list during notification cause a bug in Java, and how do you avoid it?", "How is Observer related to the pub/sub pattern used in message brokers?"],
            advanced: ["How would you make Observer notification asynchronous and failure-isolated, so one broken observer can't block the others or crash the Subject?", "Design a large-scale notification fanout (millions of subscribers) — would you still use in-process Observer, and if not, what replaces it?", "How does Observer relate to reactive programming (RxJava/Reactor) — what does a reactive stream add on top of the classic pattern?"],
            followUps: ["What happens to your design if an observer's `update()` call itself throws an exception?", "How would you prevent the 'lapsed listener' memory leak in a long-running application?"]
        },
        videos: [{ title: "Observer Pattern – Design Patterns (ep 2)", creator: "Christopher Okhravi", url: "https://www.youtube.com/watch?v=_BpmfnqjgzQ" }],
        revisionCheatSheet: [
            "Subject holds observers, exposes subscribe/unsubscribe, notifies on state change.",
            "Observer defines update(); Subject depends only on this interface, never concrete classes.",
            "Push = Subject sends data directly; Pull = Subject just signals, Observer fetches state itself.",
            "Watch for: lapsed listeners (forgot to unsubscribe), ConcurrentModificationException while notifying, one failing observer blocking the rest.",
            "Distributed-systems cousin: pub/sub messaging (Kafka topics, SNS/SQS)."
        ],
        assessment: {
            questions: [
                { q: "What does the Subject in the Observer pattern know about its Observers?", options: ["Their concrete class and internal fields", "Only that they implement the Observer interface", "Nothing at all, not even that they exist", "Their exact memory address"], correctIndex: 1, explanation: "The Subject depends only on the Observer interface/abstraction — this is what keeps it decoupled from concrete observer implementations." },
                { q: "In the 'push' model of Observer, what does the Subject send to each observer?", options: ["Nothing, just a signal to go fetch data", "The changed data directly, as an argument to update()", "A reference to itself only", "A network request"], correctIndex: 1, explanation: "Push means the Subject passes the changed value directly into update(data); pull means it only signals, and the Observer queries the Subject for whatever it needs." },
                { q: "What is the 'lapsed listener' problem?", options: ["An observer throws an exception during notification", "An observer forgets to unsubscribe and is kept alive by the Subject's reference, causing a memory leak", "Two observers receive notifications in the wrong order", "The Subject forgets its own state"], correctIndex: 1, explanation: "If an observer is never unsubscribed, the Subject holds a reference to it forever, preventing garbage collection even after the observer is logically no longer needed." },
                { q: "How does Observer differ from Mediator?", options: ["They are identical patterns with different names", "Observer is one-to-many broadcast from a single subject; Mediator centralizes many-to-many communication between peer objects", "Mediator is only used in distributed systems", "Observer requires a message broker"], correctIndex: 1, explanation: "Observer models a single subject broadcasting to many observers; Mediator sits between many objects that would otherwise talk to each other directly, centralizing that communication." }
            ]
        }
    })
];
