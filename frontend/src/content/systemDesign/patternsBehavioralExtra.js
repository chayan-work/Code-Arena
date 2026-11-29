import { buildTopic } from "./schema";

export const topics = [
    buildTopic({
        id: "pattern-chain-of-responsibility",
        module: "patterns-behavioral",
        order: 1301,
        title: "Chain of Responsibility",
        track: "Design Pattern",
        category: "Behavioral",
        prerequisites: ["solid-kiss-dry-yagni", "interfaces-abstraction-encapsulation-polymorphism"],
        relatedTopics: ["pattern-decorator", "pattern-command", "pattern-observer"],
        estimatedMinutes: 28,
        theory: {
            definition: `**Chain of Responsibility** passes a request along a chain of handler objects until one of them handles it. Each handler decides independently whether to process the request, pass it to the next handler, or do both — the sender only ever talks to the first handler and has no idea which one, if any, actually deals with it.`,
            whyItExists: `Without this pattern, code that needs to run a request through several independent checks ends up as one giant method with a wall of \`if/else if\` branches:

\`if (!authenticated) reject(); else if (!rateLimitOk) reject(); else if (!validated) reject(); else process();\`

Every new check means editing that method, and the method has to know about every check's implementation.

**Chain of Responsibility breaks this into separate handler objects**, each responsible for exactly one check, linked together into a chain the sender never has to understand.`,
            coreConcepts: [
                "**Handler**: an abstract type with a `handle(request)` method and a reference to the next handler in the chain.",
                "Each concrete handler decides, independently, to: fully handle the request and stop, partially act and still pass it on, or just pass it through unchanged.",
                "The client only ever holds a reference to the first handler — it is completely decoupled from how many handlers exist or which one ultimately processes the request.",
                "The chain's order and composition can be built or rearranged at runtime, since it's just a linked structure of objects."
            ],
            howItWorks: `Every handler implements a common interface with a \`handle(Request)\` method and holds a \`next\` reference to another handler of the same type:

1. \`setNext(handler)\` builds the chain by linking handlers together.
2. When \`handle()\` is called, a handler runs its own logic.
3. If it decides the request is fully its responsibility, it stops — it never calls \`next.handle()\`.
4. Otherwise, it calls \`next.handle(request)\` to forward the request along.

The chain terminates either when a handler stops it, or when it falls off the end because no handler claimed it.`,
            internalMechanics: `This is exactly the mechanism behind Java Servlet \`FilterChain\` (\`filter.doFilter(request, response, chain)\` explicitly forwards to \`chain.doFilter(...)\` to continue), Netty's \`ChannelPipeline\`, and most HTTP middleware stacks (Express.js \`next()\`, Spring \`HandlerInterceptor\`).

A subtle but important implementation detail: if a handler forgets to call \`next.handle()\` and also doesn't process the request itself, the request is silently dropped. This "swallowed request" bug is the most common real-world failure mode of this pattern, so production chains often log at the end of the chain if nothing claimed the request.`,
            analogy: "A tiered technical-support line: your call first reaches Tier 1 support. If they can solve it, the call ends there. If not, they escalate to Tier 2, who either solves it or escalates further to Tier 3. You never call Tier 2 or Tier 3 directly — you just call 'support', and the chain decides internally who actually handles you."
        },
        mentalModel: "Chain of Responsibility answers: 'I have several independent checks or handlers that might apply to this request, and I don't want the sender to know which one, or how many, exist.' If you see a long if/else-if ladder where each branch is an independent, unrelated check that could theoretically be reordered or made optional, that's a chain waiting to be extracted.",
        examples: {
            realWorld: [
                "HTTP middleware/filter pipelines: an incoming request passes through `AuthFilter -> LoggingFilter -> RateLimitFilter` before reaching the actual controller, each filter free to short-circuit the request (e.g. reject unauthenticated calls) or let it continue.",
                "Java Servlet `FilterChain` and Spring Security's `FilterChainProxy`, where each `Filter` decides to call `chain.doFilter()` to continue or to stop and write a response directly.",
                "GUI event bubbling: a click event is offered first to the innermost widget, and if unhandled, bubbles up to its parent container, and then to that container's parent, and so on."
            ],
            code: {
                language: "java",
                snippet: "abstract class Filter {\n    protected Filter next;\n    Filter setNext(Filter next) { this.next = next; return next; }\n    abstract void handle(Request req, Response res);\n    protected void passToNext(Request req, Response res) {\n        if (next != null) next.handle(req, res);\n    }\n}\n\nclass AuthFilter extends Filter {\n    void handle(Request req, Response res) {\n        if (req.token() == null) {\n            res.reject(401, \"Unauthenticated\");\n            return; // chain stops here, next is never called\n        }\n        passToNext(req, res);\n    }\n}\n\nclass RateLimitFilter extends Filter {\n    private final RateLimiter limiter;\n    RateLimitFilter(RateLimiter limiter) { this.limiter = limiter; }\n    void handle(Request req, Response res) {\n        if (!limiter.tryAcquire(req.clientId())) {\n            res.reject(429, \"Too Many Requests\");\n            return;\n        }\n        passToNext(req, res);\n    }\n}\n\nclass LoggingFilter extends Filter {\n    void handle(Request req, Response res) {\n        System.out.println(\"Request: \" + req.path());\n        passToNext(req, res); // always forwards, never terminates the chain\n    }\n}\n\n// Wiring the chain:\nFilter chain = new AuthFilter();\nchain.setNext(new LoggingFilter()).setNext(new RateLimitFilter());\nchain.handle(incomingRequest, response);",
                explanation: "`AuthFilter` and `RateLimitFilter` can each stop the chain by simply not calling `passToNext()`; `LoggingFilter` always forwards. The wiring code assembles the order at runtime — moving `LoggingFilter` before `AuthFilter` requires no change to any handler class, only to the one line that links them."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class Filter {\n        <<abstract>>\n        -Filter next\n        +setNext(Filter) Filter\n        +handle(Request, Response)\n    }\n    class AuthFilter {\n        +handle(Request, Response)\n    }\n    class LoggingFilter {\n        +handle(Request, Response)\n    }\n    class RateLimitFilter {\n        +handle(Request, Response)\n    }\n    Filter <|-- AuthFilter\n    Filter <|-- LoggingFilter\n    Filter <|-- RateLimitFilter\n    Filter --> Filter : next",
            caption: "Every concrete handler extends the same abstract Filter and holds a reference to the next Filter in the chain; the client only ever calls the first one."
        },
        application: {
            whenToUse: ["More than one object might handle a request, and which one should handle it isn't known until runtime.", "You want to issue a request without specifying the receiver explicitly, decoupling sender from receiver.", "The set of handlers, and their order, needs to be configurable or composable at runtime (middleware, filters, validation pipelines)."],
            whenNotToUse: ["Exactly one fixed handler will ever process the request — a direct method call is simpler and easier to trace.", "Every step in the pipeline must always run and none may short-circuit — a plain sequential list of steps (or the Decorator pattern) is more predictable than a chain that might silently stop early.", "You need a guarantee that the request is always handled by someone — Chain of Responsibility has no built-in mechanism to detect an unhandled request falling off the end of the chain."],
            comparisons: [
                { vs: "Decorator", note: "Both are a linked sequence of objects implementing the same interface, but their intent differs completely: every Decorator in a chain always calls through to the object it wraps (it only adds behavior before/after), while a Chain of Responsibility handler can legitimately stop the chain early and never call the next one — Decorator composes behavior, Chain of Responsibility routes a request to whichever handler claims it." },
                { vs: "Command", note: "Chain of Responsibility is about finding which handler processes a request among a sequence of candidates; Command is about encapsulating a single already-known action as an object so it can be queued, logged, or undone — they can be combined (e.g. an Invoker sending Commands through a chain of interceptors) but solve different problems." }
            ],
            advantages: ["Decouples the sender of a request from the object(s) that ultimately handle it.", "Adheres to Single Responsibility — each handler encapsulates exactly one check or action.", "Chain composition (order, which handlers are included) can change at runtime without touching handler code, satisfying Open/Closed."],
            disadvantages: ["No guarantee a request is actually handled — it can silently fall off the end of the chain if every handler passes it along.", "Debugging is harder: to understand why a request was rejected or transformed, you may need to step through every handler in the chain.", "Long chains add per-request overhead, since every handler runs its check logic even for requests it ultimately won't touch."],
            tradeoffs: ["Flexibility vs guaranteed handling: the same freedom that lets a handler ignore a request also means nothing forces a request to be claimed by anyone.", "Decoupling vs traceability: the sender's ignorance of which handler will act is exactly what makes call chains harder to step through in a debugger."],
            commonMistakes: [
                "Forgetting to call the next handler, silently swallowing requests that should have been forwarded.",
                "Forgetting to stop the chain (calling next anyway) after already fully handling the request, causing double-processing.",
                "Building a chain with a cycle (handler A's next eventually points back to A), causing an infinite loop.",
                "Relying on chain order for correctness without documenting or enforcing it, so a future reordering silently breaks behavior."
            ]
        },
        practice: {
            think: "Before coding, write down every independent check your request needs to pass (auth, validation, rate limiting). If each check can be represented as 'accept, reject, or pass along' without knowing about the others, you have a chain, not an if/else ladder.",
            attempt: "Build a small request-processing pipeline with an `AuthHandler` (rejects if no token), a `ValidationHandler` (rejects if the request body is malformed), and a `BusinessLogicHandler` (does the actual work) — wired as a chain, with the client only calling the first handler.",
            hint: "All three implement the same abstract `Handler` with `handle(Request)` and a `next` reference; `AuthHandler` and `ValidationHandler` can short-circuit by not calling `next.handle()`, while `BusinessLogicHandler` is the terminal handler that always fully processes the request.",
            solution: "Define `abstract class Handler { Handler next; Handler setNext(Handler h) { next = h; return h; } abstract void handle(Request r); }`. `AuthHandler.handle()` checks the token; if missing, it rejects and returns without calling `next.handle(r)`. `ValidationHandler.handle()` checks the body; if malformed, it rejects and stops. `BusinessLogicHandler.handle()` performs the actual work and never forwards further (it's the end of the chain). Wire it as `Handler chain = new AuthHandler(); chain.setNext(new ValidationHandler()).setNext(new BusinessLogicHandler()); chain.handle(request);`.",
            explanation: "The client (`chain.handle(request)`) never needs to know that three handlers exist, what they check, or in what order — new checks (e.g. a `RateLimitHandler`) can be inserted anywhere in the chain by changing only the wiring code, never the `Handler` subclasses themselves."
        },
        interviewQuestions: {
            beginner: ["What problem does Chain of Responsibility solve?", "What are the three things a handler can do when it receives a request?", "Give a real-world example of this pattern you've used or seen (e.g. middleware)."],
            intermediate: ["What happens if every handler in the chain passes the request along and none of them handle it?", "How would you build the chain itself — who is responsible for wiring handlers together?", "Compare Chain of Responsibility to a plain sequential list of validation steps — what does the pattern add?"],
            advanced: ["How would you detect and log an unhandled request falling off the end of a long chain in production?", "How does this pattern relate to how Servlet filters or Express.js middleware work internally?", "Would you use Chain of Responsibility for a pipeline where multiple handlers must ALL run unconditionally? Why or why not, and what would you use instead?"],
            followUps: ["What's the risk of building a chain with a cycle, and how would you prevent it?", "How does this pattern differ from Decorator when both are implemented as a linked list of same-interface objects?"]
        },
        videos: [{ title: "Chain of Responsibility Pattern - C# Design Patterns (ep 11)", creator: "DoableDanny", url: "https://www.youtube.com/watch?v=XY3bI43MSlw" }],
        revisionCheatSheet: [
            "Handler has handle(request) + a next reference; each handler decides to handle, pass on, or both.",
            "Client only ever talks to the first handler — completely decoupled from the rest of the chain.",
            "Chain order/composition is built at runtime via setNext(), not hard-coded.",
            "Biggest real bug: forgetting to call next() — the request is silently swallowed.",
            "vs Decorator: Decorator always calls through; Chain of Responsibility can legitimately stop early."
        ],
        assessment: {
            questions: [
                { q: "What can a handler in a Chain of Responsibility legally do upon receiving a request?", options: ["Only fully handle it and never forward", "Only forward it and never handle it", "Handle it fully and stop, partially act and still forward, or just pass it through unchanged", "Broadcast it to every other handler simultaneously"], correctIndex: 2, explanation: "Each handler independently decides whether to fully process, partially process and forward, or simply forward the request — that flexibility is the core of the pattern." },
                { q: "What is the most common real-world bug in a Chain of Responsibility implementation?", options: ["Handlers running too fast", "A handler forgetting to call the next handler, silently swallowing the request", "Too many handlers being instantiated", "The client calling the wrong interface"], correctIndex: 1, explanation: "If a handler neither fully processes the request nor forwards it to the next handler, the request is silently dropped with no error — a classic and hard-to-detect bug." },
                { q: "How does Chain of Responsibility differ from Decorator, given both are often implemented as a linked list of same-interface objects?", options: ["They are the same pattern with different names", "A Decorator always calls through to the wrapped object; a Chain of Responsibility handler can legitimately stop the chain early", "Decorator is only for GUI code", "Chain of Responsibility requires a message broker"], correctIndex: 1, explanation: "Decorator's intent is to layer additional behavior while always delegating to the wrapped object; Chain of Responsibility's intent is to route a request to whichever handler claims it, and any handler may stop the chain." },
                { q: "Why is Chain of Responsibility a poor fit for a pipeline where every step must always run and none may be skipped?", options: ["It's actually the ideal fit for that scenario", "Because handlers can choose to stop the chain early, so there is no guarantee every step executes", "Because it's always slower than a for loop", "Because Java doesn't support abstract classes"], correctIndex: 1, explanation: "The pattern's core feature — a handler's freedom to stop the chain — is exactly what makes it unsuitable when every step is mandatory; a plain sequential list of steps guarantees all of them run." }
            ]
        }
    }),
    buildTopic({
        id: "pattern-command",
        module: "patterns-behavioral",
        order: 1302,
        title: "Command",
        track: "Design Pattern",
        category: "Behavioral",
        prerequisites: ["solid-kiss-dry-yagni", "interfaces-abstraction-encapsulation-polymorphism"],
        relatedTopics: ["pattern-strategy", "pattern-memento", "pattern-chain-of-responsibility"],
        estimatedMinutes: 28,
        theory: {
            definition: `**Command** encapsulates a request — an action plus all the data it needs — as a standalone object. This lets the action be passed around, stored, queued, logged, and reversed (undone) independently of whoever triggered it or whoever ultimately performs it.`,
            whyItExists: `Without Command, "do this action" is just a direct method call baked into whatever triggered it — a button's click handler calls \`light.turnOn()\` directly.

That's fine until you need to queue actions for later, log every action for an audit trail, support undo/redo, or let the same trigger (a button) be rebound to different actions at runtime.

**Command exists to turn "call this method now" into "here is an object representing that call"** — which can then be stored in a list, sent across a queue, or reversed.`,
            coreConcepts: [
                "**Command**: an interface (usually just `execute()`, often also `undo()`) representing a single, self-contained action.",
                "**ConcreteCommand**: implements `execute()` by calling the appropriate method(s) on a Receiver, holding whatever parameters it needs.",
                "**Receiver**: the object that actually knows how to perform the work (e.g. a `Light`, a `Document`).",
                "**Invoker**: holds and triggers Command objects without knowing what they do — a remote-control button, a menu item, a job queue worker."
            ],
            howItWorks: `A \`ConcreteCommand\` is constructed with a reference to its **Receiver** and any parameters it needs — for example \`new LightOnCommand(livingRoomLight)\` — and stores everything \`execute()\` needs.

The **Invoker** is handed this Command object and calls \`command.execute()\` whenever it's triggered, without any knowledge of \`Light\` or what "on" means.

Because the Command object itself holds the receiver reference and prior state, it can also implement \`undo()\` by reversing exactly what \`execute()\` did — a stack of executed Commands becomes an undo/redo history for free.`,
            internalMechanics: `This is the mechanism behind \`java.lang.Runnable\` and \`java.util.concurrent.Callable\` passed to an \`ExecutorService\` — the executor is the Invoker, the \`Runnable\`/\`Callable\` is the Command, and the executor has no idea what work it's running.

It's also how GUI toolkits implement undo stacks: every user action is wrapped in a Command pushed onto a \`Deque<Command>\`. Undo pops and calls \`.undo()\`; redo pushes it back and calls \`.execute()\` again. Queuing commands — for example serializing them to a message queue for a worker to execute later — is a direct extension of the same idea.`,
            analogy: "A restaurant order slip is a Command: the waiter (Invoker) doesn't cook, they just take your order, write it on a slip (the Command object encapsulating what you want), and hand it to the kitchen (Receiver). The same slip can be queued behind other orders, handed to any available chef, or even voided (undone) before it's cooked — the waiter never needed to know how to cook anything."
        },
        mentalModel: "Command answers: 'I need to treat \"do this specific action, with these specific parameters\" as a first-class object I can store, queue, log, or reverse — not just an immediate method call.' If you find yourself wanting an undo stack, a job queue, or a way to parameterize a button/menu item with an arbitrary action, that's Command.",
        examples: {
            realWorld: [
                "A text editor's undo/redo stack: every edit (insert, delete, format) is wrapped as a Command with its own `undo()`, pushed onto a history stack.",
                "A universal remote control: each button is bound to a Command object (`LightOnCommand`, `TvOffCommand`) — rebinding a button to a different appliance just means assigning a different Command, with zero change to the remote's own code.",
                "`Runnable`/`Callable` submitted to a Java `ExecutorService`: the executor (Invoker) runs arbitrary units of work without knowing what they do — this is Command applied to task scheduling."
            ],
            code: {
                language: "java",
                snippet: "interface Command {\n    void execute();\n    void undo();\n}\n\nclass Light {\n    private boolean on = false;\n    void turnOn() { on = true; System.out.println(\"Light ON\"); }\n    void turnOff() { on = false; System.out.println(\"Light OFF\"); }\n}\n\nclass LightOnCommand implements Command {\n    private final Light light; // Receiver\n    LightOnCommand(Light light) { this.light = light; }\n    public void execute() { light.turnOn(); }\n    public void undo() { light.turnOff(); }\n}\n\nclass RemoteControl { // Invoker\n    private final Deque<Command> history = new ArrayDeque<>();\n    void pressButton(Command command) {\n        command.execute();\n        history.push(command); // enables undo without knowing what command did\n    }\n    void pressUndo() {\n        if (!history.isEmpty()) history.pop().undo();\n    }\n}\n\n// Usage:\nLight livingRoom = new Light();\nRemoteControl remote = new RemoteControl();\nremote.pressButton(new LightOnCommand(livingRoom)); // Light ON\nremote.pressUndo();                                  // Light OFF",
                explanation: "`RemoteControl` never references `Light` — it only knows the `Command` interface, so binding a button to a `TvOffCommand` or a `ThermostatSetCommand` later requires zero changes to `RemoteControl`. The `history` stack gives undo for free because each Command object already knows how to reverse itself."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class Command {\n        <<interface>>\n        +execute()\n        +undo()\n    }\n    class LightOnCommand {\n        -Light light\n        +execute()\n        +undo()\n    }\n    class Light {\n        +turnOn()\n        +turnOff()\n    }\n    class RemoteControl {\n        -Deque~Command~ history\n        +pressButton(Command)\n        +pressUndo()\n    }\n    Command <|.. LightOnCommand\n    LightOnCommand --> Light : receiver\n    RemoteControl --> Command : invoker holds",
            caption: "RemoteControl (Invoker) only depends on the Command interface; LightOnCommand (ConcreteCommand) holds the Receiver (Light) and knows how to both execute and undo the action."
        },
        application: {
            whenToUse: ["You need to parameterize objects with an action to perform — buttons, menu items, job queue entries.", "You need undo/redo, since a Command object can reverse exactly what it did.", "You need to queue, log, or serialize requests for later or asynchronous execution — a Command is a self-contained unit of work that can outlive the caller."],
            whenNotToUse: ["The action is simple, always the same, and never needs to be queued, logged, or undone — a direct method call is simpler and has less ceremony.", "You don't need to decouple the invoker from the receiver at all — introducing a Command class per action can be needless indirection for a one-off script."],
            comparisons: [
                { vs: "Strategy", note: "Command and Strategy are structurally almost identical — both wrap a piece of behavior in an object passed around as a parameter — but their intent differs: Strategy is about choosing which interchangeable algorithm to run for an ongoing task (e.g. which sort or discount algorithm), while Command is about capturing 'do this specific action, right now or later, possibly reversibly' so it can be queued, logged, or undone." },
                { vs: "Chain of Responsibility", note: "Command encapsulates a single, already-known action as an object; Chain of Responsibility is about finding which of several candidate handlers should process a request. They compose well (an Invoker can send Commands through a chain of interceptors) but solve different problems." }
            ],
            advantages: ["Decouples the object that triggers an action (Invoker) from the object that performs it (Receiver).", "Makes undo/redo straightforward, since each Command can encapsulate its own reversal logic.", "Commands are first-class objects — they can be queued, logged, serialized, retried, or composed into macro-commands."],
            disadvantages: ["Introduces an extra class per distinct action, which can feel like boilerplate for very simple operations.", "Supporting undo correctly can be nontrivial if the action has side effects that are hard to reverse (e.g. sending an email).", "A large command history held in memory for undo can grow unbounded if not pruned."],
            tradeoffs: ["Flexibility (queueable, undoable, loggable actions) vs the overhead of a class-per-action and the complexity of implementing correct undo logic.", "Storing full command objects for undo is simple but memory-heavy; storing only diffs (closer to Memento) is leaner but more complex to implement correctly."],
            commonMistakes: [
                "Implementing `execute()` without also implementing a correct, symmetric `undo()`, so the undo stack silently does the wrong thing.",
                "Letting the Invoker reach into the Receiver directly 'just this once,' reintroducing the coupling Command was meant to remove.",
                "Forgetting to bound the undo history, causing unbounded memory growth in long-running sessions.",
                "Confusing Command with Strategy and using a Command where a simple interchangeable-algorithm parameter (Strategy) would have been simpler."
            ]
        },
        practice: {
            think: "Before coding, ask: does this action need to be queued, logged, delayed, or undone? If the answer to any of those is yes, a direct method call isn't enough — you need the action itself to be an object.",
            attempt: "Model a simple text editor's `insertText` and `deleteText` operations as Commands, each with `execute()` and `undo()`, and maintain an undo stack in a `TextEditor` Invoker class.",
            hint: "Each Command needs enough state to undo itself — an `InsertCommand` must remember the text and position it inserted so `undo()` can remove exactly that; a `DeleteCommand` must remember what was deleted so `undo()` can reinsert it.",
            solution: "Define `interface Command { void execute(); void undo(); }`. `InsertCommand` holds the `Document` receiver, the text to insert, and the position; `execute()` calls `document.insert(position, text)`, `undo()` calls `document.delete(position, text.length())`. `DeleteCommand` holds the position and the text it's about to remove (captured before deleting); `execute()` removes it, `undo()` reinserts the captured text at the captured position. `TextEditor` holds `Deque<Command> undoStack`; every `runCommand(Command c)` calls `c.execute()` then pushes `c`; `undo()` pops and calls `.undo()`.",
            explanation: "Because each Command captures exactly the state it needs to reverse its own action, `TextEditor` never needs type-specific undo logic — `undo()` is always just 'pop the stack and call undo() on whatever's there,' regardless of whether it was an insert, a delete, or a future `FormatCommand`."
        },
        interviewQuestions: {
            beginner: ["What does the Command pattern encapsulate, and why?", "Name the four typical roles in this pattern.", "Give an example of Command you've likely used without naming it (e.g. Runnable)."],
            intermediate: ["How does a Command object make undo/redo possible without the Invoker knowing anything about the action?", "What state does a ConcreteCommand typically need to hold, beyond just the Receiver reference?", "How is Command different from Strategy, given both wrap behavior as an object?"],
            advanced: ["How would you implement a 'macro command' that groups several Commands into one undoable unit?", "How would you make Commands serializable so they can be persisted to a queue and executed by a different process later?", "What are the risks of implementing undo for a Command whose action has an external side effect, like sending an email or charging a card?"],
            followUps: ["What happens to your undo stack if a Command's execute() throws partway through? How would you make it more robust?", "Would you bound the size of an undo history in a long-running application, and how?"]
        },
        videos: [{ title: "Command Pattern – Design Patterns (ep 7)", creator: "Christopher Okhravi", url: "https://www.youtube.com/watch?v=9qA5kw8dcSU" }],
        revisionCheatSheet: [
            "Command wraps a request (action + data) as an object with execute() (and often undo()).",
            "Roles: Command interface, ConcreteCommand (holds Receiver + params), Receiver (does the work), Invoker (triggers Commands, doesn't know what they do).",
            "Undo/redo is 'free' once each Command knows how to reverse itself — maintain a stack of executed Commands.",
            "Runnable/Callable passed to an ExecutorService is Command applied to task scheduling.",
            "vs Strategy: structurally similar, but Strategy picks an algorithm for an ongoing task; Command captures a specific, possibly-undoable, possibly-queued action."
        ],
        assessment: {
            questions: [
                { q: "What is the primary purpose of the Invoker in the Command pattern?", options: ["To perform the actual business logic of the action", "To hold and trigger Command objects without knowing what they do", "To undo every command automatically", "To validate command parameters"], correctIndex: 1, explanation: "The Invoker (e.g. a remote control button, a job queue worker) only calls execute() on whatever Command it's holding — it has no knowledge of the Receiver or the action's implementation." },
                { q: "What must a ConcreteCommand typically store to support undo() correctly?", options: ["Nothing — undo is automatic in Java", "Only a reference to the Invoker", "Enough state (receiver reference, parameters, and any prior state needed) to reverse exactly what execute() did", "The entire application's memory state"], correctIndex: 2, explanation: "Correct undo requires the Command to remember whatever it needs to reverse its specific action — e.g. what was deleted, so it can be reinserted." },
                { q: "How does Command differ from Strategy, given both wrap a piece of behavior as an object?", options: ["They are the exact same pattern", "Strategy is about choosing an interchangeable algorithm for an ongoing task; Command is about capturing a specific action so it can be queued, logged, or undone", "Command can only be used in GUI applications", "Strategy always requires an undo() method"], correctIndex: 1, explanation: "The structures are nearly identical, but the intents differ: Strategy swaps out 'how' an ongoing task is done; Command represents 'do this one thing,' optionally reversibly or asynchronously." },
                { q: "Why is Java's Runnable passed to an ExecutorService considered an example of the Command pattern?", options: ["Because Runnable has an undo() method", "Because the ExecutorService (Invoker) executes arbitrary Runnable (Command) objects without knowing what work they perform", "Because Runnable is abstract", "Because ExecutorService is a Receiver"], correctIndex: 1, explanation: "The executor's role is purely to invoke run() on whatever Runnable it's given — exactly the Invoker/Command relationship, decoupled from any specific unit of work." }
            ]
        }
    }),
    buildTopic({
        id: "pattern-iterator",
        module: "patterns-behavioral",
        order: 1303,
        title: "Iterator",
        track: "Design Pattern",
        category: "Behavioral",
        prerequisites: ["interfaces-abstraction-encapsulation-polymorphism"],
        relatedTopics: ["pattern-composite", "pattern-visitor"],
        estimatedMinutes: 25,
        theory: {
            definition: `**Iterator** provides a way to access the elements of an aggregate object — a list, tree, or graph — sequentially, without exposing the aggregate's internal structure. The caller gets a uniform "give me the next element" interface regardless of whether the underlying data is an array, a linked list, or a tree.`,
            whyItExists: `Without Iterator, code that wants to traverse a collection needs to know its internal layout: indexing into an array, following \`next\` pointers in a linked list, or doing a recursive walk of a tree.

That traversal logic gets duplicated everywhere the collection is used, and it breaks the moment the internal representation changes — for example, switching a \`List\` implementation from an array-backed one to a linked one.

**Iterator exists to encapsulate "how do I get the next element" inside a single object**, so callers only ever say \`hasNext()\` / \`next()\` and never touch the aggregate's internals.`,
            coreConcepts: [
                "**Iterator**: an interface with `hasNext()` and `next()` (Java's exact `Iterator<T>`), tracking traversal position internally.",
                "**Iterable/Aggregate**: the collection type that exposes `iterator()`, returning a fresh Iterator over its elements.",
                "**External iteration**: the caller drives the loop, explicitly calling `hasNext()`/`next()` — full control over pacing, can pause mid-traversal.",
                "**Internal iteration**: the aggregate drives the loop itself and the caller only supplies what to do per element (e.g. Java Streams' `.forEach(...)`, `.map(...)`) — less control, but more concise and often more composable."
            ],
            howItWorks: `A collection implements \`Iterable<T>\` by returning a new \`Iterator<T>\` instance from \`iterator()\`, with that Iterator holding whatever position/cursor state is needed for its specific traversal — an index, a stack of unvisited tree nodes, a queue for breadth-first order.

The caller loops \`while (it.hasNext()) { T item = it.next(); ... }\`, or uses Java's for-each sugar, which compiles down to exactly that.

Multiple Iterators over the same aggregate can exist independently and in parallel, each with its own private traversal state, without interfering with each other.`,
            internalMechanics: `Java's \`for (T item : collection)\` is literally syntactic sugar for calling \`collection.iterator()\` and looping \`hasNext()\`/\`next()\` — this is the pattern built directly into the language.

Streams (\`collection.stream().map(...).filter(...)\`) are the internal-iteration counterpart: instead of the caller pulling elements one at a time, the Stream pipeline pulls (or in parallel streams, distributes) elements internally and pushes them through the pipeline stages.

A key correctness detail: Java's default collection iterators are fail-fast. Mutating the underlying collection (e.g. calling \`list.add()\`) while an Iterator is mid-traversal throws \`ConcurrentModificationException\`, because the Iterator detects the aggregate's modification count changed underneath it.`,
            analogy: "A guided museum tour: as a visitor, you just say 'next exhibit' and the tour guide (Iterator) tells you what's next, without you ever needing to know the museum's floor plan (the aggregate's internal layout) — whether the guide is walking a strict hallway order or hopping between wings, your interface to them is identical."
        },
        mentalModel: "Iterator answers: 'how do I let callers walk through my elements one at a time, without forcing them to understand or depend on how I actually store those elements internally?' If a class exposes its internal array/tree/map directly just so callers can loop over it, that's a missing Iterator.",
        examples: {
            realWorld: [
                "Every Java `Collection` (`ArrayList`, `HashSet`, `TreeMap.entrySet()`) implements `Iterable<T>`, so `for (T t : collection)` works uniformly regardless of the underlying storage.",
                "Database result sets (`ResultSet.next()`) are an Iterator over rows fetched from a query, without exposing how those rows are actually stored or paged on the server.",
                "Java Streams (`list.stream().filter(...).map(...).collect(...)`) are internal iteration — the caller describes what to do per element and the pipeline drives the traversal, not the caller."
            ],
            code: {
                language: "java",
                snippet: "class TreeNode<T> {\n    T value;\n    TreeNode<T> left, right;\n    TreeNode(T value) { this.value = value; }\n}\n\nclass BinaryTree<T> implements Iterable<T> {\n    private TreeNode<T> root;\n    void setRoot(TreeNode<T> root) { this.root = root; }\n\n    public Iterator<T> iterator() {\n        return new InOrderIterator();\n    }\n\n    private class InOrderIterator implements Iterator<T> {\n        private final Deque<TreeNode<T>> stack = new ArrayDeque<>();\n        InOrderIterator() { pushLeftSpine(root); }\n\n        private void pushLeftSpine(TreeNode<T> node) {\n            while (node != null) { stack.push(node); node = node.left; }\n        }\n\n        public boolean hasNext() { return !stack.isEmpty(); }\n\n        public T next() {\n            TreeNode<T> node = stack.pop();\n            pushLeftSpine(node.right); // resume in-order descent from the right subtree\n            return node.value;\n        }\n    }\n}\n\n// Usage — caller never touches TreeNode or the stack directly:\nfor (Integer value : binaryTree) {\n    System.out.println(value); // prints values in sorted (in-order) order\n}",
                explanation: "`InOrderIterator` hides the entire stack-based traversal algorithm; the caller's `for` loop is identical to iterating over an `ArrayList`, even though the underlying structure is a binary tree and the traversal is a non-trivial in-order walk."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class Iterable~T~ {\n        <<interface>>\n        +iterator() Iterator~T~\n    }\n    class Iterator~T~ {\n        <<interface>>\n        +hasNext() boolean\n        +next() T\n    }\n    class BinaryTree~T~ {\n        -TreeNode~T~ root\n        +iterator() Iterator~T~\n    }\n    class InOrderIterator~T~ {\n        -Deque~TreeNode~ stack\n        +hasNext() boolean\n        +next() T\n    }\n    Iterable~T~ <|.. BinaryTree~T~\n    Iterator~T~ <|.. InOrderIterator~T~\n    BinaryTree~T~ --> InOrderIterator~T~ : creates",
            caption: "BinaryTree implements Iterable and returns a private InOrderIterator that hides the traversal's stack-based mechanics behind the standard hasNext()/next() interface."
        },
        application: {
            whenToUse: ["Callers need to traverse a collection without knowing (or depending on) its internal representation.", "You want to support multiple simultaneous, independent traversals over the same aggregate.", "You want to support multiple traversal orders (in-order, pre-order, breadth-first) over the same structure via different Iterator implementations."],
            whenNotToUse: ["The aggregate is trivial and always traversed the same simple way (e.g. a fixed-size array accessed by index) — the standard library's own Iterator is already enough; you rarely hand-roll this pattern except for custom data structures.", "You need to transform, filter, or aggregate data rather than just walk it — internal iteration (Streams) is usually a better fit than manual external iteration."],
            comparisons: [
                { vs: "Visitor", note: "Iterator is about accessing elements sequentially without exposing structure, treating each element uniformly and independently; Visitor is about applying an operation across a structure with different logic per element type, and knows about the structure's shape (composite/element hierarchy) at each visit — they can be combined (iterate the structure, applying a Visitor at each step)." },
                { vs: "Streams (internal iteration)", note: "External iteration (classic Iterator) gives the caller full control over pacing and lets them pause mid-traversal; internal iteration (Streams) hands control to the pipeline itself, enabling composability (map/filter/reduce chains) and potential parallelism, at the cost of the caller no longer being able to manually interleave iteration steps with other logic." }
            ],
            advantages: ["Decouples traversal logic from the aggregate's internal representation — the representation can change without breaking callers.", "Supports multiple simultaneous, independent traversals over the same collection.", "A single aggregate can support multiple traversal strategies (in-order, level-order) via different Iterator implementations, without changing the aggregate's public API shape."],
            disadvantages: ["For very simple, fixed structures, a custom Iterator can be unnecessary ceremony over just exposing a plain array or list.", "External iteration exposes an extra piece of mutable state (the Iterator's cursor) that must be used correctly (e.g. not shared across threads without synchronization).", "Fail-fast iterators throwing ConcurrentModificationException can surprise developers unfamiliar with the underlying collection's mutation-during-iteration semantics."],
            tradeoffs: ["External iteration (explicit control, can pause/interleave) vs internal iteration (less caller control, but more composable and potentially parallelizable).", "A simple index-based Iterator is cheap to implement but only works for random-access, ordered structures; a stack/queue-based Iterator (like the tree example) supports more complex structures at the cost of extra per-Iterator state."],
            commonMistakes: [
                "Mutating a collection while iterating over it with a fail-fast Iterator, causing ConcurrentModificationException.",
                "Sharing a single Iterator instance across multiple independent traversal needs instead of creating a fresh one per traversal.",
                "Implementing hasNext() with a side effect (e.g. advancing state) instead of keeping it a pure check, which breaks callers who call hasNext() multiple times before next().",
                "Reaching into the aggregate's internal fields directly 'just this once' instead of going through the Iterator, defeating the whole point of the pattern."
            ]
        },
        practice: {
            think: "Before coding, ask: if I later swap this collection's internal storage (array to linked list, or list to tree), does any calling code break? If yes, that calling code is coupled to internals that an Iterator should be hiding.",
            attempt: "Implement a custom `Iterator<T>` for a singly linked list class that supports external iteration via `hasNext()`/`next()`, without exposing the list's internal `Node` class to callers.",
            hint: "The Iterator only needs to hold a reference to the 'current' node (initially the list's head); `hasNext()` checks if current is non-null, `next()` returns current's value and advances current to current.next.",
            solution: "Define `class Node<T> { T value; Node<T> next; }` as a private inner class of `LinkedListBox<T> implements Iterable<T>`. `iterator()` returns `new NodeIterator(head)`. `NodeIterator` holds `private Node<T> current`; `hasNext()` returns `current != null`; `next()` does `T value = current.value; current = current.next; return value;` (throwing `NoSuchElementException` if called when `hasNext()` is false).",
            explanation: "Callers write `for (T item : linkedListBox)` exactly as they would for an `ArrayList`, with zero knowledge that `Node` exists — if you later re-implement `LinkedListBox` backed by an array instead of nodes, only the `Iterator` implementation changes, and every caller keeps working unmodified."
        },
        interviewQuestions: {
            beginner: ["What problem does the Iterator pattern solve?", "What two methods does Java's Iterator interface define?", "What Java language feature is a direct built-in application of this pattern?"],
            intermediate: ["What is the difference between external and internal iteration? Give an example of each in Java.", "Why does mutating a List while iterating over it with a for-each loop throw an exception?", "How can the same aggregate support multiple different traversal orders using this pattern?"],
            advanced: ["How would you implement an Iterator that supports removal of the current element during iteration, safely?", "How do Java Streams achieve internal iteration and what does that enable that external iteration doesn't (e.g. easy parallelism)?", "How would you design an Iterator over a structure being concurrently modified by another thread, without throwing ConcurrentModificationException?"],
            followUps: ["What's the tradeoff of internal iteration (Streams) versus external iteration in terms of caller control?", "Why is it usually wrong for hasNext() to have a side effect?"]
        },
        videos: [{ title: "Iterator Design Pattern in Java | Full Design Patterns Tutorial", creator: "Lavakumar Techie", url: "https://www.youtube.com/watch?v=WIBlhs4pqd0" }],
        revisionCheatSheet: [
            "Iterator = hasNext() + next(), tracks traversal position without exposing the aggregate's internal representation.",
            "Java's for-each is sugar for calling iterator() and looping hasNext()/next() — it's the pattern built into the language.",
            "External iteration = caller drives the loop; internal iteration (Streams) = the pipeline drives it, caller supplies what to do per element.",
            "Fail-fast collections throw ConcurrentModificationException if mutated mid-iteration.",
            "One aggregate can offer multiple Iterator implementations for different traversal orders (in-order, level-order, etc.)."
        ],
        assessment: {
            questions: [
                { q: "What is the main goal of the Iterator pattern?", options: ["To sort a collection's elements", "To provide sequential access to an aggregate's elements without exposing its internal representation", "To make a collection thread-safe", "To convert a list into a map"], correctIndex: 1, explanation: "Iterator's entire purpose is decoupling traversal from the aggregate's internal storage, so callers use a uniform hasNext()/next() interface regardless of how elements are actually stored." },
                { q: "What is the key difference between external and internal iteration?", options: ["External iteration is always faster", "In external iteration the caller drives hasNext()/next(); in internal iteration the aggregate/pipeline drives the traversal and the caller just supplies per-element logic", "Internal iteration only works with arrays", "There is no meaningful difference"], correctIndex: 1, explanation: "External iteration (classic Iterator) puts the caller in control of pacing; internal iteration (e.g. Java Streams' forEach/map) hands control to the pipeline itself." },
                { q: "Why does modifying a Java ArrayList while iterating over it with a for-each loop typically throw ConcurrentModificationException?", options: ["Because ArrayList doesn't support iteration", "Because the fail-fast iterator detects the collection's modification count changed underneath it mid-traversal", "Because Java forbids all mutation of collections", "Because the JVM runs out of memory"], correctIndex: 1, explanation: "Java's default iterators are fail-fast: they track a modification counter, and detect (and throw) when the underlying collection changes during traversal outside the Iterator's own remove() method." },
                { q: "How does Iterator differ from Visitor?", options: ["They are identical patterns", "Iterator accesses elements sequentially and uniformly without exposing structure; Visitor applies type-specific operations across a structure and is aware of each element's concrete type", "Visitor can only be used with arrays", "Iterator requires double dispatch"], correctIndex: 1, explanation: "Iterator treats every element the same way during traversal; Visitor's whole point is dispatching different logic per concrete element type, often while walking a structure." }
            ]
        }
    }),
    buildTopic({
        id: "pattern-mediator",
        module: "patterns-behavioral",
        order: 1304,
        title: "Mediator",
        track: "Design Pattern",
        category: "Behavioral",
        prerequisites: ["solid-kiss-dry-yagni", "oop-principles"],
        relatedTopics: ["pattern-observer", "pattern-facade"],
        estimatedMinutes: 27,
        theory: {
            definition: `**Mediator** centralizes complex communication between a set of objects into a single mediator object, so those objects (**Colleagues**) never reference each other directly. They only talk to the mediator, which coordinates the interactions between them.`,
            whyItExists: `Without Mediator, a set of interacting objects ends up with each one holding direct references to every other object it might need to talk to — N objects can end up with roughly N² potential direct relationships.

Adding a new object means updating every existing object that might need to interact with it, and no single object's code shows the full picture of how the system behaves as a whole.

**Mediator exists to collapse that many-to-many web of references into a hub-and-spoke shape**: every colleague only knows the mediator, and the mediator alone contains the coordination logic.`,
            coreConcepts: [
                "**Mediator**: defines an interface for communication, coordinating interactions between colleague objects.",
                "**ConcreteMediator**: implements the actual coordination logic — who gets notified when, in what order, under what conditions.",
                "**Colleague**: an object that only holds a reference to the Mediator, never to other Colleagues directly.",
                "**Many-to-many becomes many-to-one**: instead of every colleague potentially referencing every other colleague, all of them reference only the mediator."
            ],
            howItWorks: `Each **Colleague** is constructed with (or injected with) a reference to a shared **Mediator**. When a Colleague needs to interact with the rest of the system, it doesn't call another Colleague directly — it calls a method on the Mediator (e.g. \`tower.requestLanding(this)\`), passing itself as an argument.

The Mediator's concrete implementation contains the actual coordination logic: checking other colleagues' state, deciding what to allow, and calling back into other Colleagues as needed.

Colleagues become simpler and more reusable because they no longer need to know about each other's existence or interface at all — only about the Mediator's interface.`,
            internalMechanics: `This shape shows up in real systems as an orchestrator: a chat room server is a Mediator between client connections (colleagues) — no client socket ever talks directly to another client socket, all messages flow through the room object which decides delivery.

GUI dialog frameworks often use a Mediator (a "dialog controller") so that a checkbox, a text field, and a submit button don't reference each other directly to decide when the button should be enabled — the dialog controller listens to all of them and updates the button's state.

It differs subtly from **Facade**: a Facade offers a simplified one-way entry point into a subsystem, while a Mediator actively coordinates ongoing two-way interactions between peer objects that are aware they're going through it.`,
            analogy: "An air traffic control tower: pilots (Colleagues) never talk to each other's cockpits directly to negotiate who lands first. Every pilot radios the tower (Mediator); the tower alone tracks every aircraft's position and decides the landing order, then radios instructions back — no aircraft needs to know how many other aircraft exist or where they are."
        },
        mentalModel: "Mediator answers: 'I have a group of objects that need to coordinate with each other, and I don't want each one to hold references to all the others.' If you see a class holding direct references to five sibling objects just to keep their combined state consistent, that coordination logic likely belongs in a Mediator instead.",
        examples: {
            realWorld: [
                "Chat room / group messaging servers: a `ChatRoom` mediates between `User` connections — a user sends a message to the room, and the room decides how to fan it out, without users ever holding references to each other's sockets.",
                "GUI dialog controllers: a checkbox, dropdown, and submit button don't reference each other; a `DialogMediator` listens to all of them and enables/disables the submit button based on their combined state.",
                "Air traffic control: a control tower coordinates aircraft landing/takeoff order so pilots don't need to negotiate directly with every other aircraft in the airspace."
            ],
            code: {
                language: "java",
                snippet: "interface ControlTower {\n    void requestLanding(Aircraft aircraft);\n    void notifyLanded(Aircraft aircraft);\n}\n\nabstract class Aircraft {\n    protected final ControlTower tower;\n    protected final String callSign;\n    Aircraft(ControlTower tower, String callSign) { this.tower = tower; this.callSign = callSign; }\n    void requestLanding() { tower.requestLanding(this); } // never talks to other Aircraft directly\n    String callSign() { return callSign; }\n}\n\nclass PassengerJet extends Aircraft {\n    PassengerJet(ControlTower tower, String callSign) { super(tower, callSign); }\n}\n\nclass CargoPlane extends Aircraft {\n    CargoPlane(ControlTower tower, String callSign) { super(tower, callSign); }\n}\n\nclass AirTrafficControlTower implements ControlTower {\n    private final Queue<Aircraft> holdingPattern = new LinkedList<>();\n    private boolean runwayBusy = false;\n\n    public void requestLanding(Aircraft aircraft) {\n        if (runwayBusy) {\n            holdingPattern.add(aircraft);\n            System.out.println(aircraft.callSign() + \" holding, runway busy\");\n        } else {\n            clearForLanding(aircraft);\n        }\n    }\n\n    public void notifyLanded(Aircraft aircraft) {\n        System.out.println(aircraft.callSign() + \" has landed\");\n        runwayBusy = false;\n        if (!holdingPattern.isEmpty()) clearForLanding(holdingPattern.poll());\n    }\n\n    private void clearForLanding(Aircraft aircraft) {\n        runwayBusy = true;\n        System.out.println(aircraft.callSign() + \" cleared to land\");\n    }\n}",
                explanation: "`PassengerJet` and `CargoPlane` never hold a reference to each other — every coordination decision (who lands next, who waits) lives entirely inside `AirTrafficControlTower`, so adding a new Aircraft subtype or changing the landing-order policy never requires touching any Aircraft class."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class ControlTower {\n        <<interface>>\n        +requestLanding(Aircraft)\n        +notifyLanded(Aircraft)\n    }\n    class AirTrafficControlTower {\n        -Queue~Aircraft~ holdingPattern\n        +requestLanding(Aircraft)\n        +notifyLanded(Aircraft)\n    }\n    class Aircraft {\n        <<abstract>>\n        #ControlTower tower\n        +requestLanding()\n    }\n    class PassengerJet\n    class CargoPlane\n    ControlTower <|.. AirTrafficControlTower\n    Aircraft <|-- PassengerJet\n    Aircraft <|-- CargoPlane\n    Aircraft --> ControlTower : talks only to",
            caption: "Every Aircraft references only the ControlTower mediator, never another Aircraft — AirTrafficControlTower alone holds the coordination logic between them."
        },
        application: {
            whenToUse: ["A set of objects communicate in complex, well-defined ways, and that web of direct references is becoming hard to change or reason about.", "You want to reuse a colleague object in a different context without dragging along its dependencies on other specific colleagues.", "The coordination logic itself (who gets notified, in what order, under what conditions) is complex enough to deserve its own dedicated class."],
            whenNotToUse: ["The interactions are simple and few — introducing a Mediator for two objects that only ever call one one method on each other is unnecessary indirection.", "The 'mediator' risks becoming a God Object that knows and controls everything, since all coordination logic concentrates into one class — watch its growth carefully.", "A simple one-way delegation to a simplified interface is all that's needed — that's a Facade, not a Mediator."],
            comparisons: [
                { vs: "Observer", note: "Mediator handles two-way, many-to-many coordination between peer objects that all know they're going through a central coordinator (e.g. the tower actively decides and instructs back); Observer is strictly one-way, one-to-many broadcast from a single Subject to Observers that the Subject doesn't coordinate with each other at all." },
                { vs: "Facade", note: "A Facade provides a simplified one-way entry point into a subsystem for outside callers, without the subsystem's internal objects being aware of it; a Mediator actively coordinates ongoing interactions between peer objects that are explicitly designed to go through it instead of talking directly to each other." }
            ],
            advantages: ["Reduces a many-to-many web of direct object references down to many-to-one, easing understanding and change.", "Colleagues become simpler, more reusable, and more independently testable, since they no longer depend on each other's interfaces.", "Coordination logic is centralized in one place instead of smeared across every colleague."],
            disadvantages: ["The mediator itself can become a large, complex God Object if too much logic accumulates in it.", "Centralizing coordination can make the mediator a single point of failure or a bottleneck for understanding overall system behavior.", "Testing the mediator in isolation may require mocking many colleague interactions."],
            tradeoffs: ["Decoupled colleagues vs a potentially bloated central mediator — the complexity doesn't disappear, it moves and concentrates.", "Centralized coordination logic is easier to reason about as a whole but harder to parallelize or split across teams than logic distributed across colleagues."],
            commonMistakes: [
                "Letting the mediator accumulate unrelated responsibilities over time until it becomes an unmaintainable God Object.",
                "Allowing colleagues to bypass the mediator and talk directly to each other 'just this once,' quietly reintroducing the many-to-many coupling the pattern was meant to remove.",
                "Confusing Mediator with Facade and using it for a simple one-way subsystem wrapper instead of genuine peer-to-peer coordination.",
                "Failing to break a growing mediator into smaller, focused mediators as the number of coordinated colleagues and rules increases."
            ]
        },
        practice: {
            think: "Before coding, list every direct reference each object currently holds to its siblings just to keep them coordinated. If that count grows roughly with the square of the number of objects, that coordination logic belongs in a Mediator instead.",
            attempt: "Model a simplified GUI form with a `Checkbox`, a `TextField`, and a `SubmitButton`, where the button should only be enabled when the checkbox is checked AND the text field is non-empty — without the checkbox, text field, or button referencing each other directly.",
            hint: "All three components hold a reference only to a shared `FormMediator`; whenever any of them changes state, it calls `mediator.componentChanged(this)`, and the mediator alone contains the logic that checks combined state and enables/disables the button.",
            solution: "Define `interface FormMediator { void componentChanged(Object source); }`. `Checkbox`, `TextField`, and `SubmitButton` each hold a `FormMediator` reference and call `mediator.componentChanged(this)` on every state change, but never reference each other. `ConcreteFormMediator implements FormMediator` holds references to all three components; its `componentChanged()` reads `checkbox.isChecked()` and `textField.getText()`, then calls `submitButton.setEnabled(...)` accordingly.",
            explanation: "Neither `Checkbox` nor `TextField` needs to know `SubmitButton` exists at all — the enable/disable rule lives entirely in `ConcreteFormMediator`, so changing that rule (e.g. adding a third required field) only touches the mediator, never the individual form components."
        },
        interviewQuestions: {
            beginner: ["What problem does the Mediator pattern solve?", "What do Colleague objects know about each other in this pattern?", "Give a real-world example of a mediator coordinating several objects."],
            intermediate: ["How does Mediator turn a many-to-many relationship into a many-to-one relationship?", "What's the risk of the mediator itself becoming a God Object, and how would you mitigate it?", "How does Mediator differ from Observer, given both involve centralized notification?"],
            advanced: ["How would you split a mediator that has grown to coordinate too many unrelated concerns into smaller, focused mediators?", "How does Mediator differ from Facade, and when might a design need both?", "How would you test a Mediator's coordination logic in isolation from its concrete Colleague implementations?"],
            followUps: ["What happens to the design if two Colleagues start bypassing the Mediator and talking directly to each other?", "How would you handle a Mediator that needs to coordinate colleagues running on separate threads or processes?"]
        },
        videos: [{ title: "Mediator Design Pattern: A Comprehensive Introduction", creator: "Ram N Java", url: "https://www.youtube.com/watch?v=ZnbGf-8Q06E" }],
        revisionCheatSheet: [
            "Mediator centralizes coordination between Colleagues so they never reference each other directly.",
            "Colleagues only know the Mediator interface; all coordination logic lives in the ConcreteMediator.",
            "Turns many-to-many object references into many-to-one (hub and spoke).",
            "Biggest risk: the mediator itself becoming a God Object as coordination logic accumulates.",
            "vs Observer: Mediator is two-way, many-to-many peer coordination; Observer is one-way, one-to-many broadcast."
        ],
        assessment: {
            questions: [
                { q: "What do Colleague objects reference in the Mediator pattern?", options: ["Every other Colleague directly", "Only the Mediator, never other Colleagues directly", "A shared global variable", "Nothing at all"], correctIndex: 1, explanation: "The entire point of Mediator is that Colleagues only know the Mediator's interface, never each other — the Mediator alone coordinates their interactions." },
                { q: "What relationship shape does Mediator turn a many-to-many web of object references into?", options: ["One-to-one", "Many-to-many, unchanged", "Many-to-one (hub and spoke)", "Zero-to-many"], correctIndex: 2, explanation: "Instead of N objects each potentially referencing every other object, all of them reference only the central mediator, which holds the coordination logic." },
                { q: "What is the most common risk of overusing the Mediator pattern?", options: ["Colleagues become tightly coupled to each other", "The mediator itself grows into an unmaintainable God Object as more coordination logic accumulates in it", "It makes the code run slower than direct references", "It requires a message broker"], correctIndex: 1, explanation: "Because all coordination logic concentrates into one class, that mediator can become bloated and hard to maintain if its responsibilities aren't kept in check." },
                { q: "How does Mediator differ from Observer?", options: ["They are identical patterns", "Mediator is two-way, many-to-many coordination between peer objects; Observer is one-way, one-to-many broadcast from a single Subject", "Observer requires a central coordinator object", "Mediator can only notify one object at a time"], correctIndex: 1, explanation: "Mediator actively coordinates interactions between multiple peers that call into it and get instructed back; Observer is a simpler one-way notification from a Subject to any number of passive Observers." }
            ]
        }
    }),
    buildTopic({
        id: "pattern-memento",
        module: "patterns-behavioral",
        order: 1305,
        title: "Memento",
        track: "Design Pattern",
        category: "Behavioral",
        prerequisites: ["interfaces-abstraction-encapsulation-polymorphism", "immutability"],
        relatedTopics: ["pattern-command"],
        estimatedMinutes: 25,
        theory: {
            definition: `**Memento** captures and externalizes an object's internal state as a snapshot, so that state can be restored later, without violating the object's encapsulation. The snapshot's contents are opaque to everyone except the object that created it.`,
            whyItExists: `Without Memento, supporting undo or a save-point requires either exposing an object's private fields directly to whatever needs to save/restore them (breaking encapsulation), or duplicating the object's internal structure in some external representation that must be kept in sync by hand.

**Memento exists to let an object snapshot its own state through its own logic**, hand that snapshot to an external caretaker as an opaque token, and later accept that same token back to restore itself — without any other class ever needing to know what's inside the snapshot.`,
            coreConcepts: [
                "**Originator**: the object whose state needs to be saved and restored; it alone knows how to create a Memento of itself and how to restore from one.",
                "**Memento**: an immutable snapshot of the Originator's internal state at a point in time, exposing little to nothing to outside callers.",
                "**Caretaker**: stores Mementos (often in a stack or list for undo history) but never inspects or modifies their contents — it only knows 'store this' and 'give me back the one from three steps ago.'",
                "**Encapsulation preservation**: the Memento's internals are accessible only to the Originator that created it, typically via a narrow public interface and a wider private/package-private one."
            ],
            howItWorks: `The **Originator** exposes \`save()\`, which constructs and returns a new **Memento** object containing a copy of its current internal state. The **Caretaker** receives this Memento and stores it — for example by pushing it onto a history stack — without ever reading its contents.

To restore, the Caretaker hands a previously stored Memento back to the Originator via \`restore(memento)\`, and only the Originator's own code knows how to unpack that Memento and apply it back to its own fields.

In Java, this narrow-access boundary is often implemented by making the Memento class an inner/nested class of the Originator, or by giving it a full public accessor interface (for the Caretaker to store/pass around) but a package-private or Originator-only constructor and state accessor.`,
            internalMechanics: `This is the mechanism behind undo/redo systems in text editors and IDEs — each keystroke or edit action can trigger a snapshot, or more efficiently a diff, pushed onto an undo stack — and game save-state systems, where a \`GameState\` Originator can serialize itself into a save-file Memento and later deserialize back.

A key practical tradeoff shows up immediately: storing a full deep copy of the Originator's state per Memento is simple and safe but can be memory-expensive for large objects or long histories. Production undo systems often store incremental diffs or command objects (closer to the Command pattern) instead of full snapshots, and cap history length to bound memory use.`,
            analogy: "A video game's save-file system: when you save (Originator.save()), the game writes out a snapshot the save-file manager (Caretaker) merely stores and lists by name/timestamp — it never needs to understand the file's internal binary format. When you load a save, the game engine alone knows how to read that file back into the exact internal state it represents."
        },
        mentalModel: "Memento answers: 'I need to snapshot an object's state now so I can restore it later, without exposing that object's private fields to whoever's holding onto the snapshot.' If you catch yourself exposing getters/setters for every private field purely so an external undo manager can save and restore them, Memento is the pattern that removes that leak.",
        examples: {
            realWorld: [
                "Undo/redo in a text editor or IDE: each edit pushes a Memento of the document's prior state (or a diff) onto an undo stack managed by a Caretaker that never reads the document's internal buffer format.",
                "Game save-state systems: a `GameState.save()` produces a serialized snapshot (Memento) that a save-file manager stores by name, with only the game engine itself knowing how to interpret and restore it.",
                "Database/transaction savepoints: a transaction can snapshot state at a savepoint and roll back to it later, conceptually mirroring Originator/Memento/Caretaker roles at the database engine level."
            ],
            code: {
                language: "java",
                snippet: "class EditorMemento { // narrow interface to the outside world\n    private final String content; // package-private: only Editor can read this\n    EditorMemento(String content) { this.content = content; }\n    String getContent() { return content; } // package-private, not public\n}\n\nclass Editor { // Originator\n    private String content = \"\";\n    void type(String text) { content += text; }\n    String getContent() { return content; }\n\n    EditorMemento save() { return new EditorMemento(content); }\n    void restore(EditorMemento memento) { this.content = memento.getContent(); }\n}\n\nclass History { // Caretaker\n    private final Deque<EditorMemento> undoStack = new ArrayDeque<>();\n    void push(EditorMemento memento) { undoStack.push(memento); } // never inspects memento's content\n    EditorMemento pop() { return undoStack.isEmpty() ? null : undoStack.pop(); }\n}\n\n// Usage:\nEditor editor = new Editor();\nHistory history = new History();\nhistory.push(editor.save());       // snapshot before change\neditor.type(\"Hello\");\nhistory.push(editor.save());\neditor.type(\", world\");\nEditorMemento previous = history.pop();\neditor.restore(previous);           // back to \"Hello\"",
                explanation: "`History` (Caretaker) only ever calls `push`/`pop` on opaque `EditorMemento` objects — it never calls `getContent()` itself, which is package-private precisely so only `Editor` (Originator) can unpack a Memento's contents, keeping the document's internal representation fully encapsulated."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class Editor {\n        -String content\n        +save() EditorMemento\n        +restore(EditorMemento)\n    }\n    class EditorMemento {\n        -String content\n        ~getContent() String\n    }\n    class History {\n        -Deque~EditorMemento~ undoStack\n        +push(EditorMemento)\n        +pop() EditorMemento\n    }\n    Editor --> EditorMemento : creates\n    History --> EditorMemento : stores opaquely",
            caption: "Editor (Originator) alone can read an EditorMemento's contents; History (Caretaker) only stores and retrieves Mementos without ever inspecting what's inside them."
        },
        application: {
            whenToUse: ["You need undo/redo or save-point/rollback functionality for an object's state.", "You want to snapshot state for later restoration without exposing that object's internal structure to whatever manages the history.", "A copy of the object's state needs to be captured at a point in time and potentially compared against or restored much later."],
            whenNotToUse: ["The object's state is trivial (a couple of primitive fields) — a plain copy or a simple getter/setter pair may be simpler than a formal Memento/Caretaker split.", "The object's state is very large and snapshotted extremely frequently — full-state Mementos can become a serious memory cost; a diff-based or Command-based undo approach is usually better.", "State restoration needs to be partial or merged rather than a full point-in-time replace — Memento models full snapshots, not incremental patches."],
            comparisons: [
                { vs: "Command", note: "Both often support undo, but they capture different things: a Command encapsulates an action (and how to reverse it) — often cheaper, since it can undo by inverting the operation rather than storing full state; a Memento captures a full snapshot of state itself, which is simpler to reason about but can be more memory-expensive, especially for large objects or long histories." }
            ],
            advantages: ["Preserves encapsulation — only the Originator ever understands or manipulates its own snapshot's contents.", "Cleanly separates the concerns of state capture (Originator), state storage/history management (Caretaker), and the snapshot itself (Memento).", "Makes undo/redo and rollback straightforward to add without leaking an object's internals across the codebase."],
            disadvantages: ["Storing many full-state snapshots can be memory-expensive, especially for large or frequently-changing Originators.", "If the Originator's internal state is large and only small parts change between snapshots, naive full-copy Mementos waste significant memory compared to a diff-based approach.", "Care is needed to keep the Memento's accessor methods restricted to the Originator, or encapsulation is silently broken."],
            tradeoffs: ["Full-state snapshots (simple, safe, but memory-heavy) vs incremental diffs (memory-efficient, but more complex to implement correctly and to compose across multiple undo steps).", "Strict encapsulation (Memento only readable by its Originator) vs convenience (exposing a public getter, which is easier to write but weakens the pattern's core guarantee)."],
            commonMistakes: [
                "Exposing a public getter on the Memento class, letting the Caretaker (or anyone else) read and depend on its internal contents, which defeats the encapsulation the pattern is meant to preserve.",
                "Storing unbounded history, causing memory to grow without limit in long-running applications.",
                "Taking a shallow copy of mutable internal state into the Memento, so later mutations to the Originator's live objects corrupt the 'snapshot' retroactively.",
                "Confusing Memento with Command and trying to force full-state snapshots onto a problem better solved by capturing just the reversible action."
            ]
        },
        practice: {
            think: "Before coding, decide who is allowed to read a snapshot's contents. If your answer is 'only the object that created it, ever,' you need a Memento with a restricted accessor — if your answer is 'lots of code needs to read this,' you may not actually need this pattern at all.",
            attempt: "Add save-point/rollback support to a simple `GameCharacter` class holding `health` and `position`, so a `GameSaveManager` (Caretaker) can store save points and later roll the character back to any of them, without ever reading health or position directly.",
            hint: "`GameCharacter.save()` returns a `CharacterMemento` holding a copy of health and position with package-private accessors; `GameSaveManager` only ever calls `save()` to obtain a Memento and `character.restore(memento)` to apply one back — it never calls any getter on the Memento itself.",
            solution: "Define `class CharacterMemento { private final int health; private final Point position; CharacterMemento(int health, Point position) {...} int getHealth() {...} Point getPosition() {...} }` with package-private (not public) accessors. `GameCharacter.save()` returns `new CharacterMemento(this.health, this.position.copy())` (a defensive copy of the mutable Point). `GameCharacter.restore(CharacterMemento m)` sets `this.health = m.getHealth(); this.position = m.getPosition();`. `GameSaveManager` holds a `Map<String, CharacterMemento> savePoints` and only calls `save()`/`restore()`, never the Memento's own accessors.",
            explanation: "Because `CharacterMemento`'s accessors are package-private, `GameSaveManager` (in a different package, or simply by convention/discipline in the same package) cannot read or corrupt the snapshot's contents directly — only `GameCharacter` can create and unpack its own Mementos, so the character's internal representation stays fully encapsulated even while supporting full rollback."
        },
        interviewQuestions: {
            beginner: ["What does the Memento pattern let you do to an object's state?", "What are the three roles in this pattern, and what does each one know?", "Why shouldn't the Caretaker be able to read a Memento's contents?"],
            intermediate: ["How does a Memento preserve encapsulation compared to just exposing all of an object's fields via getters/setters?", "What is the memory cost tradeoff of storing many full-state Mementos for a long undo history?", "How would you implement a Memento class in Java so only its Originator can read its contents?"],
            advanced: ["How would you switch from full-state Mementos to diff-based snapshots to reduce memory usage, and what complexity does that add?", "How would you bound an undo history's memory footprint in a long-running application (e.g. capping history length or evicting old snapshots)?", "How does Memento compare to serialization-based state persistence, and when would you prefer one over the other?"],
            followUps: ["What happens if a Memento takes a shallow copy of a mutable field instead of a defensive deep copy?", "How would you support 'branching' undo history (multiple redo paths) rather than a single linear stack?"]
        },
        videos: [{ title: "Memento Design Pattern in Java | Full Design Patterns Tutorial", creator: "Lavakumar Techie", url: "https://www.youtube.com/watch?v=t7gl1Hktwdc" }],
        revisionCheatSheet: [
            "Originator creates/restores Mementos of its own state; Memento is an opaque snapshot; Caretaker stores Mementos without reading them.",
            "Encapsulation is preserved because only the Originator can unpack a Memento's contents (narrow/package-private accessors).",
            "Classic use cases: undo/redo, game save-states, transaction savepoints.",
            "Memory cost tradeoff: full-state snapshots are simple but expensive; diffs/Command-based undo are leaner but more complex.",
            "vs Command: Command captures a reversible action; Memento captures the full state itself."
        ],
        assessment: {
            questions: [
                { q: "What is the Caretaker's relationship to a Memento's contents?", options: ["It reads and modifies them freely", "It stores and retrieves Mementos without ever inspecting their contents", "It converts them to JSON", "It deletes them immediately after creation"], correctIndex: 1, explanation: "The Caretaker's role is purely to hold onto Mementos (e.g. in a history stack) — it never needs to, and should not be able to, read what's inside them." },
                { q: "Why does the Memento pattern typically restrict a Memento's state-accessor methods to package-private rather than public?", options: ["Because public methods are slower in Java", "To ensure only the Originator that created the Memento can read/unpack its contents, preserving encapsulation", "Because Java forbids public methods on inner classes", "It's an arbitrary convention with no real purpose"], correctIndex: 1, explanation: "If the accessor were public, any class (including the Caretaker) could read and depend on the snapshot's internal contents, defeating the pattern's core guarantee of preserved encapsulation." },
                { q: "What is a major memory-related tradeoff to consider when using Memento for a long undo history?", options: ["Mementos cannot be stored in a collection", "Storing many full-state snapshots can consume significant memory, especially for large Originators — diffs or bounded history are common mitigations", "Java automatically limits Memento count to 10", "Memento objects cannot be garbage collected"], correctIndex: 1, explanation: "Full-state snapshots are simple to implement but can be memory-expensive at scale; production systems often use diff-based storage or cap history length." },
                { q: "How does Memento differ from Command when both are used to support undo?", options: ["They are the same pattern", "Command captures an action (often undoing by inverting the operation); Memento captures a full snapshot of state to restore directly", "Memento requires a message queue", "Command cannot support undo at all"], correctIndex: 1, explanation: "Command-based undo reverses the operation itself, which can be cheaper than storing full state; Memento-based undo restores a complete previous snapshot, which is conceptually simpler but can cost more memory." }
            ]
        }
    }),
    buildTopic({
        id: "pattern-state",
        module: "patterns-behavioral",
        order: 1307,
        title: "State",
        track: "Design Pattern",
        category: "Behavioral",
        prerequisites: ["solid-kiss-dry-yagni", "oop-principles"],
        relatedTopics: ["pattern-strategy", "pattern-observer"],
        estimatedMinutes: 27,
        theory: {
            definition: `**State** lets an object alter its behavior when its internal state changes, so that the object appears to change its class. Instead of one method branching on a status field with a switch statement, each state is its own class implementing the same interface, and the object delegates behavior to whichever state it currently holds.`,
            whyItExists: `Without this pattern, an object with multiple states — e.g. an \`Order\` that can be pending, paid, or shipped — ends up with every method riddled with \`switch(status) { case PENDING: ...; case PAID: ...; case SHIPPED: ...; }\`.

Every new state means editing every method, and the valid-transition rules (which states can move to which) get scattered across those switches instead of living in one place.

**State exists to turn each status into its own class** that knows both its own behavior and which state comes next, so Context methods become one line of delegation instead of a multi-way branch.`,
            coreConcepts: [
                "**Context**: the object whose behavior varies by state (e.g. `Order`); holds a reference to its current State and delegates behavior-dependent calls to it.",
                "**State**: an interface declaring the behavior that varies (e.g. `pay()`, `ship()`), implemented once per concrete state.",
                "**ConcreteState**: implements the State interface for one specific state, and typically knows how to transition the Context to the next state.",
                "The Context's public API stays constant across all states; only the internal delegation target — which State object it currently holds — changes."
            ],
            howItWorks: `The **Context** holds a \`State currentState\` field and exposes methods like \`pay()\`, \`ship()\` that simply forward to \`currentState.pay(this)\` / \`currentState.ship(this)\`.

Each **ConcreteState** implements those methods according to what's valid in that state. A \`PendingState.pay(Order order)\` might process payment and then call \`order.setState(new PaidState())\` to transition, while \`PendingState.ship(Order order)\` might throw because shipping before payment is invalid.

The Context itself never contains transition logic or state-specific conditionals — all of that lives inside the ConcreteState classes.`,
            internalMechanics: `This is the mechanism behind TCP connection state machines (LISTEN, SYN_RECEIVED, ESTABLISHED, ...), workflow/order-processing engines, and UI components with mode-dependent behavior, such as a media player's Playing/Paused/Stopped states.

A subtlety worth noting: ConcreteStates are usually stateless and can be shared as singletons/flyweights, since all the actual data lives in the Context — though implementations that need per-transition state sometimes construct a fresh State instance per transition instead.`,
            analogy: "A vending machine: in the 'no coin' state, pressing select does nothing; insert a coin and it transitions to the 'has coin' state, where pressing select now dispenses an item and transitions back to 'no coin'. The buttons (the Context's public interface) never change, but what pressing them actually does depends entirely on which internal state the machine currently occupies."
        },
        mentalModel: "State answers: 'this object's behavior depends heavily on which of a fixed, known set of internal states it's in, and I'm tired of switch/if-else ladders on a status field scattered across every method.' If you see the same switch(status) repeated in multiple methods of the same class, each state's behavior belongs in its own State class instead.",
        examples: {
            realWorld: [
                "Order processing systems: an Order's pay(), ship(), cancel() behave completely differently depending on whether it's Pending, Paid, Shipped, or Cancelled — and only certain transitions are valid from each state.",
                "TCP connection state machines: a socket's behavior when data arrives, or when close() is called, depends entirely on its current state (LISTEN, ESTABLISHED, CLOSE_WAIT, ...).",
                "Media players: a Play button behaves differently depending on whether the player is currently Playing, Paused, or Stopped, without the button's own code needing to know which."
            ],
            code: {
                language: "java",
                snippet: "interface OrderState {\n    void pay(Order order);\n    void ship(Order order);\n}\n\nclass PendingState implements OrderState {\n    public void pay(Order order) {\n        System.out.println(\"Payment received.\");\n        order.setState(new PaidState());\n    }\n    public void ship(Order order) {\n        throw new IllegalStateException(\"Cannot ship an unpaid order.\");\n    }\n}\n\nclass PaidState implements OrderState {\n    public void pay(Order order) {\n        throw new IllegalStateException(\"Order is already paid.\");\n    }\n    public void ship(Order order) {\n        System.out.println(\"Order shipped.\");\n        order.setState(new ShippedState());\n    }\n}\n\nclass ShippedState implements OrderState {\n    public void pay(Order order) {\n        throw new IllegalStateException(\"Cannot pay a shipped order.\");\n    }\n    public void ship(Order order) {\n        throw new IllegalStateException(\"Order is already shipped.\");\n    }\n}\n\nclass Order { // Context\n    private OrderState state = new PendingState();\n    void setState(OrderState state) { this.state = state; }\n    void pay() { state.pay(this); }\n    void ship() { state.ship(this); }\n}\n\n// Usage:\nOrder order = new Order();\norder.pay();  // Payment received. -> transitions to PaidState\norder.ship(); // Order shipped. -> transitions to ShippedState",
                explanation: "Order never contains a single switch(status) — pay() and ship() always just delegate to whatever OrderState it currently holds, and each ConcreteState both implements its own valid behavior and decides the next state, so adding a new state (e.g. CancelledState) never requires touching the other state classes."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class OrderState {\n        <<interface>>\n        +pay(Order)\n        +ship(Order)\n    }\n    class PendingState {\n        +pay(Order)\n        +ship(Order)\n    }\n    class PaidState {\n        +pay(Order)\n        +ship(Order)\n    }\n    class ShippedState {\n        +pay(Order)\n        +ship(Order)\n    }\n    class Order {\n        -OrderState state\n        +setState(OrderState)\n        +pay()\n        +ship()\n    }\n    OrderState <|.. PendingState\n    OrderState <|.. PaidState\n    OrderState <|.. ShippedState\n    Order --> OrderState : delegates to\n    PendingState --> PaidState : transitions to\n    PaidState --> ShippedState : transitions to",
            caption: "Order (Context) delegates pay()/ship() to whichever OrderState it currently holds; each ConcreteState both implements behavior and drives the transition to the next state."
        },
        application: {
            whenToUse: ["An object's behavior depends on a fixed set of internal states, and that behavior must change at runtime as the state changes.", "The same status field is checked with switch/if-else ladders in multiple methods across a class.", "State-transition rules (which states can move to which) are numerous enough to deserve being made explicit and centralized per-state rather than scattered."],
            whenNotToUse: ["The object has only two trivial states (e.g. a boolean flag) with simple behavior differences — a plain if/else is simpler than introducing a class per state.", "States rarely or never change once set, and there's no real 'behavior swap' happening — a constant or enum without behavior is enough.", "The number of state-dependent methods is very small and unlikely to grow — the ceremony of separate State classes may not be worth it yet."],
            comparisons: [
                { vs: "Strategy", note: "State and Strategy are structurally almost identical — both let a Context delegate to a swappable implementation of a common interface — but their intent differs: a Strategy's concrete implementations are independent and unaware of each other, chosen once (or externally) for a task; a State's concrete implementations know about and explicitly transition to each other, and the current state changes as a natural consequence of the Context's own operations." }
            ],
            advantages: ["Eliminates repeated switch/if-else ladders over a status field, replacing them with polymorphic dispatch.", "Each state's behavior and its valid transitions live in one focused class, satisfying Single Responsibility.", "Adding a new state means adding a new class, not editing every existing method — supports Open/Closed."],
            disadvantages: ["Introduces one class per state, which can feel like overkill for objects with only a couple of simple states.", "The transition logic is spread across ConcreteState classes rather than visible in one place, which can make the overall state machine harder to see at a glance.", "If ConcreteStates are shared singletons but a bug causes one to hold instance-specific data, that data can leak across Contexts."],
            tradeoffs: ["Centralizing state-specific behavior in classes vs. having the full state machine visible in one switch statement — the pattern trades a bird's-eye view for eliminated duplication.", "Stateless, shared ConcreteState instances are memory-efficient but require discipline to keep them free of per-Context data."],
            commonMistakes: [
                "Letting the Context itself still contain state-specific conditionals 'just for this one case,' defeating the purpose of extracting States.",
                "Forgetting to update the Context's current state after a valid transition, leaving it stuck in the old state.",
                "Allowing invalid transitions silently instead of throwing/rejecting them explicitly in the ConcreteState that doesn't support them.",
                "Confusing State with Strategy and using State where the implementations don't actually need to know about or transition to each other."
            ]
        },
        practice: {
            think: "Before coding, list every method whose behavior depends on the same status field. If you find the same set of case labels repeated in multiple methods, that's the signal to extract one class per case.",
            attempt: "Model a simple traffic light with states Red, Green, Yellow, where calling next() transitions Red -> Green -> Yellow -> Red, and each state also has a distinct describe() behavior.",
            hint: "Define a TrafficLightState interface with next(TrafficLight light) and describe(); each ConcreteState implements both, calling light.setState(...) inside next() to move to the following state in the cycle.",
            solution: "Define `interface TrafficLightState { void next(TrafficLight light); String describe(); }`. RedState.next() calls light.setState(new GreenState()); GreenState.next() calls light.setState(new YellowState()); YellowState.next() calls light.setState(new RedState()). Each describe() returns its own color name. TrafficLight (Context) holds `TrafficLightState state = new RedState()`, exposes next() which calls state.next(this), and describe() which delegates to state.describe().",
            explanation: "TrafficLight never contains an if/else chain deciding what comes after red — each state class alone knows its own successor, so reordering the cycle (or inserting a new color) only touches the ConcreteState classes involved in that specific transition."
        },
        interviewQuestions: {
            beginner: ["What problem does the State pattern solve?", "What are the three main roles in the State pattern?", "How is behavior invoked differently in State compared to a switch statement on a status field?"],
            intermediate: ["How does a Context transition from one State to another, and who decides the next state?", "Why can ConcreteState instances often be shared as stateless singletons?", "Compare State and Strategy — they look structurally identical, so what's the actual difference in intent?"],
            advanced: ["How would you visualize or document the full state machine when the transition logic is spread across many ConcreteState classes?", "How would you prevent an invalid state transition from happening silently?", "Would you use State for an object with only two possible states? Why or why not?"],
            followUps: ["What happens if a ConcreteState singleton accidentally holds Context-specific data?", "How would you unit test each ConcreteState's transitions in isolation from the full Context?"]
        },
        videos: [{ title: "State Pattern – Design Patterns (ep 17)", creator: "Christopher Okhravi", url: "https://www.youtube.com/watch?v=N12L5D78MAA" }],
        revisionCheatSheet: [
            "Context delegates behavior to a State interface; ConcreteStates implement both behavior and transitions.",
            "Object appears to change its class as its internal State object changes.",
            "Eliminates repeated switch/if-else ladders on a status field across multiple methods.",
            "ConcreteStates are typically stateless and shareable, since Context holds all actual data.",
            "vs Strategy: structurally identical, but State's concrete classes know about and transition to each other; Strategy's don't."
        ],
        assessment: {
            questions: [
                { q: "What does it mean for a Context to 'appear to change its class' in the State pattern?", options: ["It literally changes its Java class at runtime", "Its delegated behavior changes because it now holds a different ConcreteState object implementing the same interface differently", "It becomes an interface", "It stops implementing any interface"], correctIndex: 1, explanation: "The Context's actual class never changes — only which State object it delegates to — but from the outside, its behavior appears to change as if it were a different class." },
                { q: "In the State pattern, which component typically decides the next state to transition to?", options: ["The Context itself, via a switch statement", "The client code calling the Context", "The current ConcreteState, as part of handling a call", "A separate TransitionManager class always required by the pattern"], correctIndex: 2, explanation: "Each ConcreteState knows its own valid transitions and calls back into the Context (e.g. order.setState(new PaidState())) to move to the next state." },
                { q: "How does State differ from Strategy, given they are structurally almost identical?", options: ["They are the same pattern", "State's concrete implementations know about and transition to each other; Strategy's concrete implementations are independent and unaware of each other", "Strategy requires an interface while State does not", "State can only have two concrete implementations"], correctIndex: 1, explanation: "The structures are nearly identical, but State's ConcreteStates actively drive transitions between each other, while Strategy's ConcreteStrategies are self-contained and don't reference one another." },
                { q: "Why is State preferable to a switch(status) ladder repeated across multiple methods of the same class?", options: ["It's always faster at runtime", "It replaces scattered case-based branching with focused, single-responsibility classes that centralize each state's behavior and transitions", "switch statements are deprecated in Java", "It removes the need for interfaces entirely"], correctIndex: 1, explanation: "Extracting each case into its own ConcreteState class centralizes that state's logic in one place instead of scattering it across every method that branches on the status field." }
            ]
        }
    }),
    buildTopic({
        id: "pattern-strategy",
        module: "patterns-behavioral",
        order: 1308,
        title: "Strategy",
        track: "Design Pattern",
        category: "Behavioral",
        prerequisites: ["solid-kiss-dry-yagni", "composition-vs-inheritance"],
        relatedTopics: ["pattern-state", "pattern-command", "pattern-template-method"],
        estimatedMinutes: 26,
        theory: {
            definition: `**Strategy** defines a family of interchangeable algorithms, encapsulates each one behind a common interface, and makes them swappable at runtime. The object using the algorithm (the **Context**) is configured with whichever Strategy implementation it needs, without ever hard-coding which specific algorithm it runs.`,
            whyItExists: `Without Strategy, code that needs to pick among several algorithms — different discount calculations, or different sorting comparators — typically hard-codes an if/else or switch on some type flag directly inside the method that uses it.

Every new algorithm variant means editing that method, and testing one algorithm in isolation means dragging in all the others.

**Strategy exists to pull each algorithm out into its own class** implementing a shared interface, so the Context using it just calls \`strategy.execute(...)\` and the concrete algorithm is supplied from outside — chosen at construction time, via a setter, or per-call.`,
            coreConcepts: [
                "**Strategy**: an interface declaring the algorithm's contract (e.g. `applyDiscount(order)`), implemented once per concrete algorithm.",
                "**ConcreteStrategy**: one specific algorithm implementation, completely independent of and unaware of the other ConcreteStrategies.",
                "**Context**: holds a reference to a Strategy and delegates the algorithmic work to it, without knowing which concrete algorithm it's running.",
                "Strategies are typically stateless and interchangeable at any time — swapping one in for another doesn't require Context to change at all."
            ],
            howItWorks: `The **Context** is constructed with (or later given, via a setter) a concrete **Strategy** implementation. Whenever the Context needs to perform the variable behavior, it calls the Strategy interface method — e.g. \`discountStrategy.apply(order)\` — rather than implementing the algorithm itself.

Because the Context only depends on the Strategy interface, swapping \`RegularDiscount\` for \`VipDiscount\` requires zero changes to the Context's code — only to which concrete object it's handed.`,
            internalMechanics: `This is the exact mechanism behind Java's \`Comparator<T>\` passed to \`Collections.sort(list, comparator)\` or \`list.sort(...)\` — the sorting algorithm (Context) is fixed, but the ordering rule (Strategy) is supplied externally and swappable per call.

It's also how dependency-injected validation, pricing, or compression algorithms typically work in real systems: the Context class stays untouched while a different Strategy bean is wired in via configuration.

Since Java 8, simple Strategies are often implemented as lambdas/method references implementing a functional interface, rather than full named classes, when the algorithm has no state of its own beyond its logic.`,
            analogy: "Choosing a mode of transportation to get somewhere: walking, driving, and taking the train are all interchangeable 'get from A to B' strategies. You (the Context) don't change how you decide to travel — you just plug in a different strategy depending on distance, cost, or traffic, and each strategy handles the actual mechanics of getting there independently of the others."
        },
        mentalModel: "Strategy answers: 'I have several interchangeable ways to perform the same conceptual task, and I want to swap between them — including choosing one at runtime — without an if/else ladder baked into the class that uses it.' If you see a method branching on a type or config flag to decide which nearly-identical algorithm to run, that's Strategy waiting to be extracted.",
        examples: {
            realWorld: [
                "E-commerce discount calculation: RegularDiscount, PremiumDiscount, and VipDiscount all implement a common DiscountStrategy interface, and the checkout Context applies whichever one matches the customer's tier.",
                "Java's Comparator<T> interface passed into Collections.sort() or list.sort() — the same sort algorithm accepts any ordering rule as an interchangeable Strategy.",
                "Payment processing: a checkout flow can be configured with a CreditCardStrategy, PayPalStrategy, or CryptoStrategy, all implementing the same PaymentStrategy interface, chosen based on what the customer selects."
            ],
            code: {
                language: "java",
                snippet: "interface DiscountStrategy {\n    BigDecimal apply(BigDecimal price);\n}\n\nclass RegularDiscount implements DiscountStrategy {\n    public BigDecimal apply(BigDecimal price) { return price; } // no discount\n}\n\nclass PremiumDiscount implements DiscountStrategy {\n    public BigDecimal apply(BigDecimal price) { return price.multiply(BigDecimal.valueOf(0.90)); } // 10% off\n}\n\nclass VipDiscount implements DiscountStrategy {\n    public BigDecimal apply(BigDecimal price) { return price.multiply(BigDecimal.valueOf(0.75)); } // 25% off\n}\n\nclass Checkout { // Context\n    private DiscountStrategy discountStrategy;\n    Checkout(DiscountStrategy discountStrategy) { this.discountStrategy = discountStrategy; }\n    void setDiscountStrategy(DiscountStrategy discountStrategy) { this.discountStrategy = discountStrategy; }\n    BigDecimal total(BigDecimal price) { return discountStrategy.apply(price); }\n}\n\n// Usage:\nCheckout checkout = new Checkout(new RegularDiscount());\ncheckout.total(BigDecimal.valueOf(100)); // 100\ncheckout.setDiscountStrategy(new VipDiscount());\ncheckout.total(BigDecimal.valueOf(100)); // 75\n\n// Java's built-in Strategy: Comparator\nList<String> names = new ArrayList<>(List.of(\"Charlie\", \"alice\", \"Bob\"));\nnames.sort(String.CASE_INSENSITIVE_ORDER); // Comparator supplied as an interchangeable strategy",
                explanation: "Checkout never branches on customer tier itself — it only calls discountStrategy.apply(price), so adding a SeasonalDiscount later requires writing one new class, never touching Checkout. Comparator.CASE_INSENSITIVE_ORDER shows the same idea already built into the JDK: List.sort() is the Context, and any Comparator you pass is an interchangeable Strategy."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class DiscountStrategy {\n        <<interface>>\n        +apply(BigDecimal) BigDecimal\n    }\n    class RegularDiscount {\n        +apply(BigDecimal) BigDecimal\n    }\n    class PremiumDiscount {\n        +apply(BigDecimal) BigDecimal\n    }\n    class VipDiscount {\n        +apply(BigDecimal) BigDecimal\n    }\n    class Checkout {\n        -DiscountStrategy discountStrategy\n        +setDiscountStrategy(DiscountStrategy)\n        +total(BigDecimal) BigDecimal\n    }\n    DiscountStrategy <|.. RegularDiscount\n    DiscountStrategy <|.. PremiumDiscount\n    DiscountStrategy <|.. VipDiscount\n    Checkout --> DiscountStrategy : delegates to",
            caption: "Checkout (Context) depends only on the DiscountStrategy interface; RegularDiscount, PremiumDiscount, and VipDiscount are fully independent, interchangeable implementations."
        },
        application: {
            whenToUse: ["Multiple interchangeable algorithms exist for the same task, and the choice of which one to use can vary by configuration, user input, or runtime condition.", "You want to eliminate a large if/else or switch ladder that selects between near-identical algorithm variants.", "An algorithm needs to be swapped independently of the code that uses it, without subclassing the Context itself."],
            whenNotToUse: ["There is genuinely only one algorithm and no realistic need for another — introducing an interface and class for a single implementation is unnecessary indirection.", "The 'variation' is really about which specific steps of one overall algorithm to override, not swapping the entire algorithm — that's Template Method, not Strategy.", "The algorithms need to share significant state or intermediate steps with each other — Strategy assumes independent, self-contained implementations."],
            comparisons: [
                { vs: "State", note: "Strategy and State are structurally almost identical, but Strategy's ConcreteStrategies are independent and unaware of each other, typically chosen once for a task and left in place; State's ConcreteStates know about and explicitly transition to each other as the Context's own behavior evolves." },
                { vs: "Template Method", note: "Strategy uses composition to swap an entire algorithm as one interchangeable unit; Template Method uses inheritance to vary specific steps of an otherwise-fixed algorithm defined once in a base class — Strategy is more flexible (swap at runtime, no subclassing) but each strategy must reimplement the whole algorithm rather than reusing shared skeleton logic." }
            ],
            advantages: ["Eliminates conditional logic for selecting between algorithm variants, replacing it with polymorphic delegation.", "Algorithms can be swapped at runtime, and new ones added without touching the Context.", "Each algorithm is isolated and independently testable, without coupling to the Context or to other algorithms."],
            disadvantages: ["Introduces an interface and a class per algorithm variant, which can be overkill for a handful of very simple options.", "The client/caller must be aware of the different Strategies to choose the right one, adding a small amount of configuration complexity.", "If most Strategies actually need to share a lot of common logic, duplicating that shared logic across each ConcreteStrategy can be wasteful compared to Template Method."],
            tradeoffs: ["Runtime flexibility and full algorithm independence vs. having to reimplement any shared steps in every ConcreteStrategy.", "Composition-based swapping (Strategy) is more flexible than inheritance-based variation (Template Method), but loses the 'shared skeleton, override just the differences' reuse that Template Method gives for free."],
            commonMistakes: [
                "Using Strategy when only one step of an otherwise-identical algorithm actually varies — Template Method would avoid duplicating the rest of the algorithm.",
                "Letting ConcreteStrategies quietly depend on Context-internal details instead of only on their method parameters, coupling them back to a specific Context.",
                "Hard-coding the selection of a Strategy inside the Context with an if/else, which reintroduces the exact conditional the pattern is meant to remove.",
                "Confusing Strategy with Command — a Command represents a single action to be executed/undone/queued, while a Strategy represents a chosen algorithm for an ongoing computation."
            ]
        },
        practice: {
            think: "Before coding, ask: if a new variant of this algorithm shows up next month, does adding it require editing the class that uses the algorithm, or just writing a new implementation? If the former, that's the sign you need a Strategy interface.",
            attempt: "Model three different shipping cost calculation strategies — StandardShipping, ExpressShipping, OvernightShipping — all sharing a ShippingStrategy interface, plugged into an Order Context that computes total cost.",
            hint: "Define `interface ShippingStrategy { BigDecimal calculate(BigDecimal weight); }`; each ConcreteStrategy implements its own pricing formula; Order holds a ShippingStrategy reference set at construction or via a setter, and calls it to get shipping cost without knowing which formula is in use.",
            solution: "Define `interface ShippingStrategy { BigDecimal calculate(BigDecimal weightKg); }`. StandardShipping.calculate() returns a flat low rate; ExpressShipping.calculate() returns a higher per-kg rate; OvernightShipping.calculate() returns the highest flat-plus-per-kg rate. Order holds `ShippingStrategy shippingStrategy`, set via constructor or setShippingStrategy(...), and its getShippingCost() calls shippingStrategy.calculate(this.weightKg).",
            explanation: "Order never contains pricing formulas itself — it only ever calls shippingStrategy.calculate(...), so a future InternationalShipping strategy can be added by writing one new class implementing ShippingStrategy, without touching Order at all."
        },
        interviewQuestions: {
            beginner: ["What does the Strategy pattern let you do with a family of related algorithms?", "What are the two main roles in the Strategy pattern?", "Give a real-world example of Strategy already built into Java's standard library."],
            intermediate: ["Why are ConcreteStrategies typically independent of and unaware of each other?", "How would you let a client choose a Strategy at runtime rather than at construction time?", "Compare Strategy to State, given both look structurally identical."],
            advanced: ["When would you prefer Template Method over Strategy, given both let you vary an algorithm?", "How would you implement Strategies as lambdas/method references in Java instead of named classes, and what's the tradeoff?", "How would you test a Context class without needing every ConcreteStrategy implementation to exist yet?"],
            followUps: ["What happens if two 'different' Strategies actually share 90% of their logic — is Strategy still the right pattern?", "How does dependency injection commonly wire a chosen Strategy into a Context in real applications?"]
        },
        videos: [{ title: "Strategy Pattern – Design Patterns (ep 1)", creator: "Christopher Okhravi", url: "https://www.youtube.com/watch?v=v9ejT8FO-7I" }],
        revisionCheatSheet: [
            "Context delegates an entire algorithm to a Strategy interface; ConcreteStrategies are independent and interchangeable.",
            "Swappable at runtime via constructor or setter — no conditional logic needed inside the Context.",
            "Java's Comparator passed to List.sort()/Collections.sort() is Strategy built into the JDK.",
            "vs State: structurally identical, but Strategy's implementations don't know about each other; State's do and transition between each other.",
            "vs Template Method: Strategy swaps the whole algorithm via composition; Template Method varies one step via inheritance."
        ],
        assessment: {
            questions: [
                { q: "What is the core intent of the Strategy pattern?", options: ["To restrict a class to a single instance", "To define a family of interchangeable algorithms, encapsulate each, and make them swappable at runtime", "To notify multiple objects of a state change", "To provide sequential access to a collection's elements"], correctIndex: 1, explanation: "Strategy's entire purpose is letting a Context use any of several interchangeable algorithm implementations, chosen and swappable independently of the Context's own code." },
                { q: "In the Strategy pattern, what do ConcreteStrategy implementations typically know about each other?", options: ["Each one holds a reference to every other ConcreteStrategy", "Nothing — they are independent and unaware of each other", "They all extend the same concrete base class with shared state", "They must be defined in the same file"], correctIndex: 1, explanation: "Each ConcreteStrategy is a self-contained, independent implementation of the same interface, with no awareness of or reference to sibling strategies." },
                { q: "Which JDK interface is a well-known real-world example of the Strategy pattern?", options: ["Runnable", "Iterator", "Comparator, passed into Collections.sort() or List.sort()", "Serializable"], correctIndex: 2, explanation: "Comparator is exactly a Strategy: the sort algorithm (Context) is fixed, but the ordering logic is supplied externally and can be swapped per call." },
                { q: "How does Strategy differ from Template Method, given both let you vary part of an algorithm?", options: ["They are identical patterns", "Strategy uses composition to swap an entire algorithm at runtime; Template Method uses inheritance to vary specific steps of a fixed algorithm skeleton", "Template Method requires no interfaces at all", "Strategy can only be used with sorting algorithms"], correctIndex: 1, explanation: "Strategy replaces the whole algorithm via an interchangeable object; Template Method keeps one fixed algorithm skeleton in a base class and lets subclasses override only specific steps." }
            ]
        }
    }),
    buildTopic({
        id: "pattern-template-method",
        module: "patterns-behavioral",
        order: 1309,
        title: "Template Method",
        track: "Design Pattern",
        category: "Behavioral",
        prerequisites: ["solid-kiss-dry-yagni", "composition-vs-inheritance"],
        relatedTopics: ["pattern-strategy", "pattern-factory-method"],
        estimatedMinutes: 26,
        theory: {
            definition: `**Template Method** defines the skeleton of an algorithm in a base-class method, deferring some of its steps to subclasses. Subclasses can override specific steps without changing the algorithm's overall structure, which stays fixed and defined exactly once in the base class.`,
            whyItExists: `Without Template Method, multiple classes that perform "the same overall process with a few different steps" — e.g. read data, transform it, save it, but from different sources and formats — end up duplicating the entire process in every class, with only a fraction of it actually differing.

**Template Method exists to write that shared skeleton exactly once**, as a method that calls a fixed sequence of steps. Some of those steps are abstract (subclasses must implement them) and some are optional hooks (subclasses may override them, with a sensible default) — so the invariant parts live in one place and only the genuinely-varying parts are duplicated per subclass.`,
            coreConcepts: [
                "**Template method**: a (often `final`) method in the base class defining the fixed sequence of steps of the algorithm — this sequence itself is never overridden.",
                "**Abstract (primitive) steps**: methods with no implementation in the base class; every subclass MUST override them for the algorithm to do anything meaningful.",
                "**Hook methods**: methods with a default (often empty or no-op) implementation in the base class; subclasses MAY override them to customize optional behavior, but aren't required to.",
                "Subclasses control only individual steps, never the overall order or structure — that's fixed once, in the base class."
            ],
            howItWorks: `The base class defines a method, e.g. \`process()\`, that calls a fixed sequence of other methods: \`readData(); transformData(); saveData();\`. \`process()\` itself is typically marked \`final\` so subclasses can't change the order.

\`readData()\` and \`saveData()\` are declared abstract, forcing each subclass to supply its own version; \`transformData()\` might have a default no-op body (a hook) that only some subclasses need to override.

A subclass like \`CsvProcessor\` implements \`readData()\`/\`saveData()\` for CSV files, while \`JsonProcessor\` implements them for JSON — but both inherit the exact same \`process()\` sequence from the base class unchanged.`,
            internalMechanics: `This is the mechanism behind \`HttpServlet.service()\` in Java EE, which calls \`doGet()\`/\`doPost()\` — abstract-ish steps subclasses override — in a fixed dispatch sequence the servlet container controls. It's also how JUnit's test lifecycle works (\`@BeforeEach\`/test method/\`@AfterEach\`, where the runner's fixed sequence calls your overridden steps), and how \`AbstractList\` implements \`equals()\`/\`hashCode()\` built on abstract \`get()\`/\`size()\`.

Because the variation point is a subclass override rather than an object reference, Template Method is inherently compile-time (inheritance-based) rather than runtime-swappable the way Strategy is — you can't change which subclass an object is at runtime.`,
            analogy: "A recipe for making a sandwich: the overall steps (get bread, add filling, add condiments, close sandwich) are fixed and always happen in that order — that's the template method. But 'add filling' is different for a ham sandwich versus a veggie sandwich; each variant overrides just that one step while the surrounding recipe structure never changes."
        },
        mentalModel: "Template Method answers: 'multiple subclasses all follow the exact same overall sequence of steps, but a few of those steps genuinely differ per subclass, and I don't want to duplicate the whole sequence just to change one or two steps.' If you find several classes with near-identical method bodies except for one or two calls in the middle, that shared body belongs in a base class's template method.",
        examples: {
            realWorld: [
                "Data import/export pipelines: readData(), transformData(), saveData() always run in the same order, but the concrete read/save logic differs completely between a CsvProcessor and a JsonProcessor.",
                "Java's HttpServlet.service(): the servlet container always calls the same fixed sequence, dispatching to doGet()/doPost()/etc., which individual servlets override.",
                "Test frameworks like JUnit: the runner always executes @BeforeEach, then the test method, then @AfterEach, in that fixed order — your test class only supplies the content of each step."
            ],
            code: {
                language: "java",
                snippet: "abstract class DataProcessor {\n    // Template method — fixed algorithm skeleton, not overridden by subclasses\n    final void process() {\n        readData();\n        transformData();\n        saveData();\n    }\n\n    abstract void readData();   // required step\n    abstract void saveData();   // required step\n\n    void transformData() {      // hook — optional, default no-op\n        // subclasses may override to add transformation logic\n    }\n}\n\nclass CsvProcessor extends DataProcessor {\n    void readData() { System.out.println(\"Reading CSV file...\"); }\n    void saveData() { System.out.println(\"Saving as CSV...\"); }\n    @Override\n    void transformData() { System.out.println(\"Trimming whitespace from CSV fields...\"); }\n}\n\nclass JsonProcessor extends DataProcessor {\n    void readData() { System.out.println(\"Reading JSON file...\"); }\n    void saveData() { System.out.println(\"Saving as JSON...\"); }\n    // transformData() not overridden — uses the base class's no-op default\n}\n\n// Usage:\nDataProcessor csv = new CsvProcessor();\ncsv.process(); // Reading CSV... -> Trimming whitespace... -> Saving as CSV...\n\nDataProcessor json = new JsonProcessor();\njson.process(); // Reading JSON... -> (no-op) -> Saving as JSON...",
                explanation: "process() is final in DataProcessor, so no subclass can reorder or skip steps — CsvProcessor and JsonProcessor only ever override the individual required steps (readData/saveData), and transformData() shows a hook: CsvProcessor opts into extra behavior by overriding it, while JsonProcessor simply accepts the base class's no-op default."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class DataProcessor {\n        <<abstract>>\n        +process() final\n        #readData()\n        #transformData()\n        #saveData()\n    }\n    class CsvProcessor {\n        #readData()\n        #transformData()\n        #saveData()\n    }\n    class JsonProcessor {\n        #readData()\n        #saveData()\n    }\n    DataProcessor <|-- CsvProcessor\n    DataProcessor <|-- JsonProcessor",
            caption: "DataProcessor's final process() method calls readData()/transformData()/saveData() in a fixed order; CsvProcessor and JsonProcessor override only the required abstract steps (and optionally the transformData() hook)."
        },
        application: {
            whenToUse: ["Multiple classes share the exact same overall algorithm structure, differing only in a small number of specific steps.", "You want to enforce a fixed sequence of steps that subclasses cannot reorder, skip, or omit.", "Some steps are truly optional customizations (hooks) that most subclasses can safely leave at their default behavior."],
            whenNotToUse: ["The variation is which entire algorithm to run, not which steps of one fixed algorithm — that's Strategy, which uses composition instead of inheritance.", "You need to swap the algorithm's behavior at runtime rather than at compile time via subclassing — inheritance-based variation can't do that.", "There's no real shared skeleton — each 'variant' actually differs so much that forcing them into a common base class template creates an awkward, overly rigid hierarchy."],
            comparisons: [
                { vs: "Strategy", note: "Template Method uses inheritance to vary specific steps of a single, fixed algorithm defined once in a base class; Strategy uses composition to swap out an entire algorithm as one interchangeable object, chosen and changeable at runtime rather than fixed by subclassing." }
            ],
            advantages: ["Eliminates duplication of the shared algorithm structure across multiple classes — it's written and enforced exactly once.", "Guarantees the overall step order can't be broken by a subclass, since the template method is typically final.", "Hooks let subclasses opt into extra behavior only where they actually need it, without forcing every subclass to implement every step."],
            disadvantages: ["Relies on inheritance, so it inherits inheritance's downsides — a deep or wide hierarchy of subclasses can become rigid and harder to change.", "Can't swap the algorithm variant at runtime the way Strategy can, since the variation is baked in via subclassing at compile time.", "It can be unclear from reading a subclass alone which methods are required abstract steps versus optional hooks, without checking the base class."],
            tradeoffs: ["Enforced structure and reduced duplication (Template Method) vs. runtime flexibility and looser coupling (Strategy) — favoring inheritance over composition here is a deliberate, narrower tradeoff.", "A fixed, final template method is safer against misuse but less flexible than allowing subclasses to override the sequence itself."],
            commonMistakes: [
                "Forgetting to mark the template method itself final, allowing a subclass to override and break the intended fixed sequence.",
                "Turning a required abstract step into a hook with a default implementation that silently does nothing useful, hiding a bug where a subclass simply forgot to override it.",
                "Using Template Method when the real need is swapping the whole algorithm at runtime — Strategy would fit better.",
                "Building overly deep template method hierarchies (templates calling templates calling templates) that become hard to trace."
            ]
        },
        practice: {
            think: "Before coding, write out the full step sequence for each variant you have in mind. If the sequence and its order are identical across variants and only a couple of individual steps differ, that shared sequence belongs in one base class's template method.",
            attempt: "Model a ReportGenerator template method generate() that always calls fetchData(), formatData(), renderOutput() in that order, with PdfReportGenerator and HtmlReportGenerator subclasses supplying their own formatData()/renderOutput(), while fetchData() has a shared default implementation most subclasses reuse.",
            hint: "Make generate() final in the abstract ReportGenerator base class; give fetchData() a real default implementation (a hook, since most subclasses reuse it as-is) and make formatData()/renderOutput() abstract required steps that every subclass must implement.",
            solution: "Define `abstract class ReportGenerator { final void generate() { fetchData(); formatData(); renderOutput(); } void fetchData() { /* default: load from standard database */ } abstract void formatData(); abstract void renderOutput(); }`. PdfReportGenerator overrides formatData()/renderOutput() for PDF output but doesn't override fetchData(), reusing the shared default. HtmlReportGenerator does the same for HTML, and could optionally override fetchData() too if it needed a different data source.",
            explanation: "Both subclasses inherit the exact same three-step sequence unchanged from generate(); only the individually-varying steps (formatData/renderOutput) are duplicated per subclass, while the shared, reusable step (fetchData) is written once and inherited as-is unless a subclass genuinely needs to override it."
        },
        interviewQuestions: {
            beginner: ["What does the Template Method pattern let a base class define?", "What is the difference between a required abstract step and a hook method in this pattern?", "Why is the template method itself usually marked final?"],
            intermediate: ["Give a real-world Java example of Template Method built into the standard library or a common framework.", "How would you decide whether a given step should be an abstract method or a hook with a default implementation?", "Compare Template Method to Strategy — both vary an algorithm, so what's actually different?"],
            advanced: ["Why can't Template Method swap its algorithm variant at runtime the way Strategy can, and when does that limitation matter?", "How would you refactor a Template Method hierarchy that has grown too deep (templates calling templates) to be understandable?", "How does JUnit's test lifecycle (@BeforeEach/test/@AfterEach) illustrate this pattern?"],
            followUps: ["What's the risk of turning a step that should be a required abstract method into an optional hook with a silent no-op default?", "How would you test the base class's fixed algorithm sequence independent of any specific subclass's step implementations?"]
        },
        videos: [{ title: "Template Method Pattern – Design Patterns (ep 13)", creator: "Christopher Okhravi", url: "https://www.youtube.com/watch?v=7ocpwK9uesw" }],
        revisionCheatSheet: [
            "Base class defines a (usually final) template method with a fixed step sequence; subclasses override individual steps.",
            "Abstract/required steps must be overridden; hook methods have a sensible default and are optional to override.",
            "Guarantees step order can't be changed by subclasses — variation is per-step, not per-sequence.",
            "Built into HttpServlet.service(), JUnit's test lifecycle, and AbstractList.",
            "vs Strategy: Template Method varies one step via inheritance (compile-time); Strategy swaps the whole algorithm via composition (runtime)."
        ],
        assessment: {
            questions: [
                { q: "What does the template method itself define, and why is it usually marked final?", options: ["The concrete data used by the algorithm, and final is required by Java", "The fixed sequence of steps in the algorithm, marked final so subclasses cannot reorder or skip that sequence", "A list of all subclasses, and final prevents new subclasses", "Nothing — it's just a naming convention"], correctIndex: 1, explanation: "The template method defines the invariant sequence of steps; marking it final prevents subclasses from breaking that guaranteed order." },
                { q: "What is the difference between a required abstract step and a hook method in Template Method?", options: ["There is no difference", "An abstract step has no implementation and every subclass must override it; a hook has a default implementation subclasses may optionally override", "Hooks are always private", "Abstract steps can be called in any order"], correctIndex: 1, explanation: "Abstract steps force every subclass to supply behavior; hooks provide a sensible default that subclasses can leave alone or customize as needed." },
                { q: "How does Template Method differ from Strategy?", options: ["They are identical patterns", "Template Method uses inheritance to vary specific steps of one fixed algorithm; Strategy uses composition to swap the entire algorithm at runtime", "Strategy requires marking methods final", "Template Method can change algorithm variant at runtime, Strategy cannot"], correctIndex: 1, explanation: "Template Method fixes the algorithm skeleton in a base class and varies individual steps via subclassing; Strategy swaps out the whole algorithm as an interchangeable object, which can happen at runtime." },
                { q: "Which of these is a real-world example of Template Method?", options: ["Java's Comparator interface", "HttpServlet.service() calling a fixed sequence that dispatches to doGet()/doPost(), which subclasses override", "The Singleton getInstance() method", "A generic ArrayList.add() method"], correctIndex: 1, explanation: "service() defines the fixed dispatch sequence (the template method) while individual servlets override doGet()/doPost() as the varying steps." }
            ]
        }
    }),
    buildTopic({
        id: "pattern-visitor",
        module: "patterns-behavioral",
        order: 1310,
        title: "Visitor",
        track: "Design Pattern",
        category: "Behavioral",
        prerequisites: ["oop-principles", "pattern-composite"],
        relatedTopics: ["pattern-iterator", "pattern-composite"],
        estimatedMinutes: 30,
        theory: {
            definition: `**Visitor** separates an algorithm from the object structure it operates on, letting you add new operations over a fixed set of element types without modifying those element classes. Each element merely accepts a Visitor, and the Visitor implements the actual operation logic, dispatched per concrete element type.`,
            whyItExists: `Without Visitor, adding a new operation over a hierarchy of element types — print, evaluate, optimize an expression tree — means adding a new method to every one of those element classes: \`NumberNode.print()\`, \`NumberNode.evaluate()\`, \`AddNode.print()\`, \`AddNode.evaluate()\`, and so on.

Every new operation touches every element class, even though the element classes themselves rarely change.

**Visitor exists to invert this**: define the varying operations as separate Visitor classes, and let each element merely "accept" a visitor and hand itself over — so adding a new operation means writing one new Visitor class, touching no existing element classes at all.`,
            coreConcepts: [
                "**Element**: an interface with a single `accept(Visitor v)` method, implemented by every concrete node type in the structure.",
                "**Visitor**: an interface with one overloaded `visit(ConcreteElementX)` method per concrete element type — not just one generic `visit(Element)`.",
                "**Double dispatch**: `element.accept(visitor)` calls `visitor.visit(this)`, where `this` has its concrete compile-time type inside `accept()` — so the right overload of `visit()` is chosen based on both the element's AND the visitor's actual types, achieving type-specific behavior without `instanceof` checks.",
                "**ConcreteVisitor**: implements the actual operation (e.g. printing, evaluating) once per element type it needs to handle."
            ],
            howItWorks: `Every element class implements \`accept(Visitor v) { v.visit(this); }\` — critically, this line is written once per element class and never changes even as new operations (new Visitors) are added.

The Visitor interface declares one \`visit()\` overload per concrete element type: \`visit(NumberNode)\`, \`visit(AddNode)\`, etc.

When \`element.accept(visitor)\` is called, Java's static dispatch inside \`accept()\` already knows the concrete element type, since \`accept()\` lives inside that specific class, so \`v.visit(this)\` calls the correctly-typed overload. This is **double dispatch**: the first dispatch picks the right \`accept()\` by the element's runtime type, and the second dispatch picks the right \`visit()\` overload by the element's compile-time type as seen from inside \`accept()\`.`,
            internalMechanics: `This is the mechanism behind AST-processing compilers and interpreters — a \`PrintVisitor\`, \`TypeCheckVisitor\`, and \`CodeGenVisitor\` can all walk the same fixed set of AST node types without those node classes ever changing — and Java's own \`javax.lang.model.util.ElementVisitor\` used by annotation processors to walk compiler-internal element trees.

The core tradeoff Visitor makes explicit: adding a new operation is trivial (one new Visitor class), but adding a new Element type is expensive (every existing Visitor implementation must be updated with a new \`visit()\` overload). Visitor inverts the usual extensibility axis of an object hierarchy.`,
            analogy: "A group of specialized inspectors visiting different rooms in a house (rooms = Elements, inspectors = Visitors): a fire inspector, an electrical inspector, and a plumbing inspector can each walk through the exact same set of rooms, and adding a new type of inspector (say, a pest inspector) requires no changes to the rooms themselves. But if the house grows a genuinely new type of room (say, a rooftop solar array) that didn't exist before, every existing inspector needs to be updated to know how to inspect it."
        },
        mentalModel: "Visitor answers: 'I have a fixed, rarely-changing set of element types, but I keep needing to add brand-new operations that touch all of them, and I don't want every new operation to force edits across every element class.' If new operations arrive far more often than new element types, Visitor inverts the extensibility axis in your favor; if the reverse is true, it works against you.",
        examples: {
            realWorld: [
                "Compilers and interpreters: an AST's fixed node types (NumberNode, AddNode, IfNode, ...) can be walked by many independent Visitors — a pretty-printer, a type checker, an optimizer, a code generator — without ever modifying the AST node classes.",
                "Document object models: an XML/HTML DOM's fixed set of node types can be visited by a validator, a serializer, or a search indexer, each as a separate Visitor.",
                "Static analysis tools (linters): a fixed grammar of syntax node types is visited by many independent rule-checking Visitors, each implementing one lint rule."
            ],
            code: {
                language: "java",
                snippet: "interface ExpressionVisitor {\n    int visit(NumberNode node);\n    int visit(AddNode node);\n}\n\ninterface Expression {\n    int accept(ExpressionVisitor visitor);\n}\n\nclass NumberNode implements Expression {\n    final int value;\n    NumberNode(int value) { this.value = value; }\n    public int accept(ExpressionVisitor visitor) { return visitor.visit(this); }\n}\n\nclass AddNode implements Expression {\n    final Expression left, right;\n    AddNode(Expression left, Expression right) { this.left = left; this.right = right; }\n    public int accept(ExpressionVisitor visitor) { return visitor.visit(this); }\n}\n\nclass EvaluateVisitor implements ExpressionVisitor {\n    public int visit(NumberNode node) { return node.value; }\n    public int visit(AddNode node) { return node.left.accept(this) + node.right.accept(this); }\n}\n\nclass PrintVisitor implements ExpressionVisitor {\n    public int visit(NumberNode node) { System.out.print(node.value); return 0; }\n    public int visit(AddNode node) {\n        System.out.print(\"(\");\n        node.left.accept(this);\n        System.out.print(\" + \");\n        node.right.accept(this);\n        System.out.print(\")\");\n        return 0;\n    }\n}\n\n// Usage: represents (2 + 3)\nExpression tree = new AddNode(new NumberNode(2), new NumberNode(3));\nint result = tree.accept(new EvaluateVisitor()); // 5\ntree.accept(new PrintVisitor());                  // prints \"(2 + 3)\"",
                explanation: "NumberNode and AddNode never contain evaluation or printing logic themselves — they just implement accept(visitor) { return visitor.visit(this); }, so adding a new operation (say, a NodeCountVisitor) requires writing exactly one new class, touching neither NumberNode nor AddNode. Conversely, adding a new node type like MultiplyNode would require adding a visit(MultiplyNode) overload to both EvaluateVisitor and PrintVisitor — the trade-off the pattern makes explicit."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class Expression {\n        <<interface>>\n        +accept(ExpressionVisitor) int\n    }\n    class NumberNode {\n        +int value\n        +accept(ExpressionVisitor) int\n    }\n    class AddNode {\n        +Expression left\n        +Expression right\n        +accept(ExpressionVisitor) int\n    }\n    class ExpressionVisitor {\n        <<interface>>\n        +visit(NumberNode) int\n        +visit(AddNode) int\n    }\n    class EvaluateVisitor {\n        +visit(NumberNode) int\n        +visit(AddNode) int\n    }\n    class PrintVisitor {\n        +visit(NumberNode) int\n        +visit(AddNode) int\n    }\n    Expression <|.. NumberNode\n    Expression <|.. AddNode\n    ExpressionVisitor <|.. EvaluateVisitor\n    ExpressionVisitor <|.. PrintVisitor\n    NumberNode --> ExpressionVisitor : accept() calls visit()\n    AddNode --> ExpressionVisitor : accept() calls visit()",
            caption: "Each Element (NumberNode, AddNode) implements accept() by calling back into the Visitor's matching visit() overload — double dispatch lets EvaluateVisitor and PrintVisitor add new operations without changing the Element classes."
        },
        application: {
            whenToUse: ["A fixed, rarely-changing set of element types needs to support many different, frequently-added operations.", "You want to keep loosely-related operation logic (printing, validating, evaluating) out of the element classes themselves, avoiding bloated 'do everything' node classes.", "The operations need to distinguish behavior per concrete element type, which would otherwise require instanceof checks or type switches scattered through calling code."],
            whenNotToUse: ["The set of element types changes frequently — every new Element type forces updating every existing Visitor implementation, which can be far more churn than the alternative.", "There's only one or two operations and they're unlikely to grow — plain polymorphic methods directly on the element classes are simpler.", "The element hierarchy is not genuinely fixed/closed — Visitor works best against a stable, well-known set of concrete types."],
            comparisons: [
                { vs: "Iterator", note: "Iterator is about accessing elements sequentially and uniformly without exposing structure, treating every element the same way as it's traversed; Visitor is about applying type-specific operations across a structure via double dispatch, deliberately distinguishing behavior by each element's concrete type — the two are often combined: iterate a structure while applying a Visitor at each stop." }
            ],
            advantages: ["Adding a new operation over the whole element hierarchy requires writing exactly one new Visitor class, touching no existing Element classes.", "Keeps unrelated operation logic out of the element classes, avoiding bloated 'god node' classes that accumulate every possible operation.", "Achieves type-specific dispatch without instanceof checks or type switches, via double dispatch."],
            disadvantages: ["Adding a new Element type requires updating every existing Visitor implementation with a new visit() overload — the opposite of easy.", "Breaks encapsulation somewhat, since Visitors often need enough access to an Element's internals to do their job, which can mean exposing more than the Element would otherwise need to.", "The double-dispatch mechanism (accept() calling visit(this)) can be confusing to developers unfamiliar with the pattern at first glance."],
            tradeoffs: ["Easy to add new operations, hard to add new Element types — Visitor deliberately inverts the usual extensibility axis of an object hierarchy, so choosing it is a bet that operations will grow far more than element types.", "Centralizing operation logic in Visitors improves cohesion per operation but can require Elements to expose more internal state than a 'tell, don't ask' design would otherwise prefer."],
            commonMistakes: [
                "Adopting Visitor when the element hierarchy is still actively growing, causing constant, expensive updates across every ConcreteVisitor.",
                "Declaring a single generic visit(Element e) method instead of one overload per concrete element type, losing the double-dispatch type-specific behavior the pattern relies on.",
                "Letting Visitors reach so deep into Element internals that encapsulation is effectively gone.",
                "Confusing Visitor with Iterator and expecting it to handle traversal itself, rather than type-specific operations at each stop of a traversal."
            ]
        },
        practice: {
            think: "Before coding, count how often you expect to add a brand-new operation over this structure versus a brand-new element type. If operations will grow far more often than element types, Visitor's tradeoff works in your favor; if it's the reverse, reconsider.",
            attempt: "Extend the expression tree example with a NodeCountVisitor that counts the total number of nodes in the tree, without modifying NumberNode or AddNode.",
            hint: "Implement ExpressionVisitor's visit(NumberNode) to return 1, and visit(AddNode) to return 1 + node.left.accept(this) + node.right.accept(this) — recursing through accept() just like EvaluateVisitor does.",
            solution: "Define `class NodeCountVisitor implements ExpressionVisitor { public int visit(NumberNode node) { return 1; } public int visit(AddNode node) { return 1 + node.left.accept(this) + node.right.accept(this); } }`. Calling tree.accept(new NodeCountVisitor()) on the (2 + 3) tree returns 3 (the AddNode plus its two NumberNode children).",
            explanation: "Adding this entirely new operation required writing exactly one new class and touching neither NumberNode nor AddNode — that's the payoff Visitor is designed to deliver, as long as the set of node types itself stays stable."
        },
        interviewQuestions: {
            beginner: ["What problem does the Visitor pattern solve?", "What method does every Element implement, and what does it do?", "What is double dispatch, in plain terms?"],
            intermediate: ["Why does the Visitor interface need one visit() overload per concrete element type instead of one generic visit(Element)?", "What has to happen if you add a new Element type to a Visitor-based hierarchy?", "Give a real-world example of Visitor used in compilers or interpreters."],
            advanced: ["Why is Visitor described as inverting the usual extensibility axis of an object hierarchy, compared to simply adding methods to each Element class?", "How does Visitor interact with encapsulation, and how would you limit how much of an Element's internals a Visitor can access?", "How would you combine Visitor with Iterator to apply an operation while traversing a complex structure?"],
            followUps: ["What would you do if you needed to add a new Element type to a mature Visitor-based hierarchy with many existing Visitors?", "How does double dispatch differ from the single dispatch used by ordinary polymorphic method calls?"]
        },
        videos: [{ title: "Visitor - Design Patterns in 5 minutes", creator: "levonog", url: "https://www.youtube.com/watch?v=kyquNfJ-rME" }],
        revisionCheatSheet: [
            "Element.accept(Visitor) calls visitor.visit(this) — double dispatch picks the right visit() overload by the element's concrete type.",
            "Visitor interface has one visit() overload per concrete Element type, not one generic visit(Element).",
            "New operation = one new Visitor class, no Element changes; new Element type = every existing Visitor must be updated.",
            "Classic use case: walking a fixed AST/DOM node hierarchy with many independent operations (print, evaluate, type-check).",
            "vs Iterator: Iterator treats every element uniformly while traversing; Visitor dispatches type-specific behavior per element."
        ],
        assessment: {
            questions: [
                { q: "What is the purpose of the accept(Visitor) method on every Element in the Visitor pattern?", options: ["To modify the element's internal state directly", "To call back into the Visitor's matching visit() overload, enabling double dispatch based on the element's concrete type", "To remove the element from the structure", "To serialize the element to JSON"], correctIndex: 1, explanation: "accept() is the first half of double dispatch — it hands the element (as 'this') to the Visitor, whose overloaded visit() is resolved based on the element's concrete compile-time type." },
                { q: "Why must the Visitor interface declare a separate visit() overload for each concrete Element type, instead of one generic visit(Element)?", options: ["Java requires overloads for interfaces", "A single generic overload would prevent double dispatch from selecting type-specific behavior per concrete element", "It has no real effect either way", "Overloads are required for performance reasons only"], correctIndex: 1, explanation: "A single generic visit(Element) would lose the type-specific dispatch that per-type overloads provide, forcing instanceof checks back into the Visitor." },
                { q: "What is the key trade-off the Visitor pattern makes explicit?", options: ["It makes both adding operations and adding element types equally easy", "It makes adding new operations easy (one new Visitor) but adding new Element types expensive (every Visitor must be updated)", "It makes adding Element types easy but operations impossible to add", "There is no trade-off involved"], correctIndex: 1, explanation: "Visitor inverts the usual extensibility axis: new operations cost one class, but new element types require touching every existing Visitor." },
                { q: "How does Visitor differ from Iterator?", options: ["They are the same pattern", "Iterator provides uniform sequential access to elements; Visitor dispatches type-specific operations per concrete element via double dispatch", "Visitor cannot be combined with traversal at all", "Iterator requires an accept() method on every element"], correctIndex: 1, explanation: "Iterator treats every element identically while walking a structure; Visitor's whole purpose is to distinguish behavior per concrete element type, and the two patterns are often combined." }
            ]
        }
    }),
    buildTopic({
        id: "pattern-interpreter",
        module: "patterns-behavioral",
        order: 1311,
        title: "Interpreter",
        track: "Design Pattern",
        category: "Behavioral",
        prerequisites: ["pattern-composite", "oop-principles"],
        relatedTopics: ["pattern-composite", "pattern-visitor"],
        estimatedMinutes: 24,
        theory: {
            definition: `**Interpreter** defines a representation for a simple language's grammar, along with an interpreter that evaluates sentences (expressions) in that language. Each grammar rule becomes a class, and interpreting a sentence means composing and evaluating a tree of these grammar-rule objects.`,
            whyItExists: `Without a structured approach, a small, evolving domain-specific mini-language — search filters, arithmetic expressions, rule engines — tends to be evaluated with a single hand-rolled parser-and-evaluator function that grows into a tangled, hard-to-extend mess of string parsing and conditional logic.

**Interpreter exists to model the grammar directly as classes**: each production rule — a terminal like a number, or a non-terminal like addition — becomes its own class implementing a common \`interpret()\` method, and a sentence in the language is just a tree of these objects. Extending the grammar with a new rule means adding one new class, not touching a giant parser function.`,
            coreConcepts: [
                "**AbstractExpression**: an interface declaring `interpret(Context context)`, implemented by every grammar rule.",
                "**TerminalExpression**: implements `interpret()` directly for a grammar rule with no sub-expressions (e.g. a literal number).",
                "**NonTerminalExpression**: implements `interpret()` by combining the results of interpreting one or more child AbstractExpressions (e.g. addition combines two sub-expressions) — this composes a tree, connecting directly to the Composite pattern.",
                "**Context**: holds any global information the interpretation needs (e.g. variable bindings), passed through the tree during interpretation."
            ],
            howItWorks: `A sentence in the mini-language is represented as a tree of **AbstractExpression** objects, built (typically by a separate, simple parser) from the language's grammar rules.

Calling \`interpret(context)\` on the root of this tree recursively calls \`interpret(context)\` on each child expression and combines their results according to that node's own rule — e.g. a \`PlusExpression.interpret(context)\` returns \`left.interpret(context) + right.interpret(context)\`.

Because each grammar rule is its own class, the tree structure itself mirrors the grammar's structure directly, and adding a new grammar rule, say multiplication, means adding one new AbstractExpression subclass.`,
            internalMechanics: `This is structurally identical to **Composite** — \`interpret()\` is exactly the operation being applied uniformly across a tree of Composite/Leaf nodes — with each node additionally understanding its own specific evaluation rule. Small internal DSLs, such as a simple boolean rule engine for feature flags or a basic query-filter language, sometimes use this pattern directly.

However, this pattern is explicitly rare in production code: any grammar beyond the truly trivial (a handful of operators, no operator precedence subtleties, no need for good error messages) quickly becomes unwieldy to hand-build and hand-maintain as a class-per-rule tree. Real parsing needs — precedence, associativity, error recovery, performance — are almost always better served by an actual parser generator (ANTLR, JavaCC) or a well-tested expression-parsing library, rather than growing a bespoke Interpreter class hierarchy by hand.`,
            analogy: "Learning to read sheet music: each musical symbol (a note, a rest, a repeat sign) is a small, well-defined 'grammar rule' with its own meaning, and a full piece of music is just a sequence/tree of these symbols. Interpreting the piece means walking through these symbols and applying each one's specific meaning in context — exactly like an AbstractExpression tree, but for music instead of arithmetic."
        },
        mentalModel: "Interpreter answers: 'I have a genuinely tiny, stable grammar, and I want each rule to be its own class so the grammar's structure is directly visible in the code.' The moment your 'tiny language' needs operator precedence, robust error messages, or is expected to grow non-trivially, that's the signal to stop and reach for a real parser library instead of extending this pattern by hand.",
        examples: {
            realWorld: [
                "Simple rule/filter engines: a basic boolean expression language (AND, OR, equals) for feature flags or access rules can be modeled as a small AbstractExpression tree.",
                "Toy arithmetic expression evaluators used in teaching or small embedded config languages, exactly like the NumberExpression/PlusExpression/MinusExpression example below.",
                "Regular expression engines conceptually build an AST of pattern-matching rules (literal, concatenation, alternation, repetition) and interpret it against input text — though production regex engines compile this rather than interpreting it directly."
            ],
            code: {
                language: "java",
                snippet: "interface Expression {\n    int interpret();\n}\n\nclass NumberExpression implements Expression {\n    private final int value;\n    NumberExpression(int value) { this.value = value; }\n    public int interpret() { return value; }\n}\n\nclass PlusExpression implements Expression {\n    private final Expression left, right;\n    PlusExpression(Expression left, Expression right) { this.left = left; this.right = right; }\n    public int interpret() { return left.interpret() + right.interpret(); }\n}\n\nclass MinusExpression implements Expression {\n    private final Expression left, right;\n    MinusExpression(Expression left, Expression right) { this.left = left; this.right = right; }\n    public int interpret() { return left.interpret() - right.interpret(); }\n}\n\n// Represents (5 + 3) - 2\nExpression expression = new MinusExpression(\n    new PlusExpression(new NumberExpression(5), new NumberExpression(3)),\n    new NumberExpression(2)\n);\nint result = expression.interpret(); // 6",
                explanation: "Each grammar rule — a literal number, addition, subtraction — is its own class implementing the same interpret() method; the expression tree's shape directly mirrors (5 + 3) - 2's structure. Adding multiplication means adding one MultiplyExpression class; nothing about NumberExpression, PlusExpression, or MinusExpression needs to change. Note how quickly this would get unwieldy with operator precedence, parentheses parsing, or dozens of operators — which is exactly why real language work moves to a proper parser."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class Expression {\n        <<interface>>\n        +interpret() int\n    }\n    class NumberExpression {\n        -int value\n        +interpret() int\n    }\n    class PlusExpression {\n        -Expression left\n        -Expression right\n        +interpret() int\n    }\n    class MinusExpression {\n        -Expression left\n        -Expression right\n        +interpret() int\n    }\n    Expression <|.. NumberExpression\n    Expression <|.. PlusExpression\n    Expression <|.. MinusExpression\n    PlusExpression --> Expression : left, right\n    MinusExpression --> Expression : left, right",
            caption: "NumberExpression is a terminal expression; PlusExpression and MinusExpression are non-terminal expressions composing child Expressions into a tree, mirroring Composite's structure."
        },
        application: {
            whenToUse: ["You have a genuinely small, stable grammar to represent and evaluate, and modeling each rule as a class keeps the grammar directly visible in code.", "The language is simple enough that a hand-built class-per-rule tree remains easy to understand and extend.", "You're building a small embedded rule/filter/config language where each rule is independent and unlikely to need serious parsing infrastructure."],
            whenNotToUse: ["The grammar has any real complexity — operator precedence, associativity rules, need for helpful syntax error messages, or dozens of productions — a parser generator (ANTLR, JavaCC) or a proven expression-parsing library is virtually always a better investment than hand-rolling and maintaining this pattern.", "Performance matters and the expression tree is evaluated extremely frequently — a compiled or pre-optimized representation usually outperforms tree-walking interpretation.", "The language is expected to grow substantially over time — every new grammar rule is a new class, and a rich grammar can produce an unwieldy proliferation of tiny Expression classes."],
            comparisons: [
                { vs: "Composite", note: "Interpreter's AbstractExpression tree is structurally a Composite (NonTerminalExpressions compose child Expressions just like a Composite composes children), but Interpreter adds the specific intent of each node representing a grammar rule and interpret() representing 'evaluate this rule' — Composite alone doesn't imply any particular grammar or evaluation semantics." }
            ],
            advantages: ["Each grammar rule maps directly and visibly to one class, making the grammar's structure easy to read straight from the code.", "Adding a new grammar rule (for a genuinely small, stable grammar) means adding one new class, without modifying existing rule classes.", "Naturally composes with Composite, reusing the same tree-composition and uniform-traversal ideas."],
            disadvantages: ["Scales very poorly as grammar complexity grows — precedence, associativity, and good error messages are hard to retrofit onto a class-per-rule tree.", "Produces a proliferation of tiny classes for even moderately-sized grammars, which becomes its own maintenance burden.", "Tree-walking interpretation is typically slower than a compiled or well-optimized evaluation strategy for anything performance-sensitive."],
            tradeoffs: ["Directly visible, class-per-rule grammar structure vs. the real-world engineering cost of hand-maintaining anything beyond a toy grammar — this is why the pattern is rarely reached for in production.", "Simplicity for a truly tiny, fixed grammar vs. the vastly better tooling (precedence handling, error recovery, performance) available from an actual parser generator or library the moment the grammar grows."],
            commonMistakes: [
                "Reaching for Interpreter to build anything resembling a real programming language or query language, instead of using an established parser generator or library from the start.",
                "Underestimating how quickly operator precedence and parentheses handling complicate a hand-built Expression tree once the grammar grows past trivial arithmetic.",
                "Conflating the Expression tree itself (data) with the separate concern of parsing text into that tree (a parser), and trying to cram both into the same classes.",
                "Not noticing when a 'small internal rule language' has quietly grown large enough that migrating to a real parsing library is overdue."
            ]
        },
        practice: {
            think: "Before coding, honestly estimate how complex this grammar will ever realistically get. If the honest answer is 'a handful of operators, no precedence subtleties, never expected to grow much,' Interpreter is a reasonable fit; if there's any doubt, a small parser library will save you more time than it costs.",
            attempt: "Extend the arithmetic expression example with a MultiplyExpression class, and build the tree for 2 + (3 * 4).",
            hint: "MultiplyExpression should look structurally identical to PlusExpression/MinusExpression — hold left/right child Expressions and implement interpret() as left.interpret() * right.interpret(); nest it as the right-hand child of a PlusExpression.",
            solution: "Define `class MultiplyExpression implements Expression { private final Expression left, right; MultiplyExpression(Expression left, Expression right) { this.left = left; this.right = right; } public int interpret() { return left.interpret() * right.interpret(); } }`. Build `Expression tree = new PlusExpression(new NumberExpression(2), new MultiplyExpression(new NumberExpression(3), new NumberExpression(4)));` and call tree.interpret() to get 14.",
            explanation: "Adding multiplication required exactly one new class with the same shape as the existing operator classes, and neither NumberExpression nor PlusExpression needed any changes — but notice this example already sidesteps precedence entirely by building the tree directly rather than parsing '2 + 3 * 4' from text, which is exactly the kind of complexity that pushes real grammars toward a proper parser."
        },
        interviewQuestions: {
            beginner: ["What does the Interpreter pattern represent, and what does interpret() do?", "What is the difference between a TerminalExpression and a NonTerminalExpression?", "Why is Interpreter's Expression tree structurally similar to Composite?"],
            intermediate: ["What role does the Context typically play in this pattern?", "Why does adding a new grammar rule in Interpreter typically mean adding one new class?", "Give an example of a small, real-world domain-specific language this pattern could reasonably model."],
            advanced: ["Why is Interpreter explicitly considered a rarely-used pattern in production systems, and what would you reach for instead?", "What happens to a hand-built Interpreter-based grammar once you need operator precedence or good syntax error messages?", "How does Interpreter relate to, and differ in intent from, Composite?"],
            followUps: ["At what point would you decide to migrate a growing internal rule language from a hand-built Interpreter tree to a parser generator like ANTLR?", "How would you separate the concern of parsing text into an Expression tree from the concern of interpreting that tree?"]
        },
        videos: [{ title: "Interpreter - Design Patterns in 5 minutes", creator: "levonog", url: "https://www.youtube.com/watch?v=Ia83UqTNApY" }],
        revisionCheatSheet: [
            "AbstractExpression declares interpret(context); TerminalExpression implements it directly, NonTerminalExpression composes child Expressions.",
            "Expression tree structure directly mirrors the grammar's structure — one class per grammar rule.",
            "Structurally identical to Composite, with each node additionally representing a specific grammar rule.",
            "Rarely used in production — grammars beyond trivial complexity belong in a real parser generator/library (ANTLR, JavaCC), not a hand-built class-per-rule tree.",
            "Adding a new grammar rule = one new class; but precedence, error messages, and performance quickly outgrow this pattern."
        ],
        assessment: {
            questions: [
                { q: "What does an AbstractExpression's interpret() method represent?", options: ["A database query", "The evaluation logic for one specific grammar rule within a sentence's expression tree", "A network request", "A UI rendering call"], correctIndex: 1, explanation: "Each AbstractExpression's interpret() implements exactly one grammar rule's evaluation logic, combined recursively across the tree to interpret a full sentence." },
                { q: "How does a NonTerminalExpression differ from a TerminalExpression?", options: ["There is no difference", "A NonTerminalExpression composes and interprets one or more child Expressions; a TerminalExpression interprets a grammar rule directly with no sub-expressions", "TerminalExpressions can only represent strings", "NonTerminalExpressions cannot call interpret() on children"], correctIndex: 1, explanation: "TerminalExpressions are the leaves of the grammar (like a literal number); NonTerminalExpressions combine child expressions, mirroring Composite's structure." },
                { q: "Why is the Interpreter pattern considered rarely appropriate for production use?", options: ["It cannot be implemented in Java", "Grammars beyond trivial complexity (precedence, error messages, performance) are handled far better by a real parser generator or library than a hand-built class-per-rule tree", "It is slower than every other design pattern", "It requires a database"], correctIndex: 1, explanation: "Once a grammar needs precedence rules, good error messages, or performance, a parser generator (ANTLR, JavaCC) or expression library is almost always the better engineering choice." },
                { q: "How is Interpreter's Expression tree structurally related to Composite?", options: ["They are unrelated patterns", "A NonTerminalExpression composing child Expressions is structurally a Composite, with Interpreter adding the specific intent of representing and evaluating a grammar rule", "Composite requires an interpret() method by definition", "Interpreter cannot use tree structures"], correctIndex: 1, explanation: "Interpreter's tree of AbstractExpressions is structurally identical to Composite's tree of Component/Leaf nodes, specialized with the specific intent of grammar-rule evaluation." }
            ]
        }
    })
];
