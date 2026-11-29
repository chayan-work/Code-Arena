import { buildTopic } from "./schema";

export const topics = [
    buildTopic({
        id: "pattern-adapter",
        module: "patterns-structural",
        order: 1201,
        title: "Adapter",
        track: "Design Pattern",
        category: "Structural",
        prerequisites: ["oop-principles", "interfaces-abstraction-encapsulation-polymorphism"],
        relatedTopics: ["pattern-facade", "pattern-bridge", "pattern-decorator"],
        estimatedMinutes: 25,
        theory: {
            definition: `**Adapter** converts the interface of an existing class into another interface that client code expects, letting classes with incompatible interfaces collaborate without modifying either side's source.`,
            whyItExists: `You almost never get to design every class in a system from scratch. A legacy library, a third-party SDK, or a class you don't own exposes a method signature that doesn't match what the rest of your codebase expects.

Without **Adapter** you'd either rewrite the legacy code — often impossible, since you don't own it or it's used elsewhere and can't change — or scatter \`if\`/\`else\` translation logic wherever the legacy class is called. That second option violates DRY and couples every call site to the legacy shape.

Adapter exists to isolate that translation in exactly one place: a class that implements the interface your code expects and internally delegates to the incompatible one.`,
            coreConcepts: [
                "**Target**: the interface the client code already expects and depends on.",
                "**Adaptee**: the existing class with an incompatible interface that has the behavior you actually want to reuse.",
                "**Adapter**: implements `Target`, holds a reference to (or extends) the `Adaptee`, and translates each `Target` call into the equivalent `Adaptee` call(s).",
                "**Object Adapter vs Class Adapter**: Object Adapter uses composition — the Adapter holds an Adaptee instance — and is the standard approach in Java. Class Adapter uses inheritance and is effectively unavailable in Java, since a class can extend only one superclass but the Adapter also needs to implement the Target interface."
            ],
            howItWorks: `The client calls a method on the Target interface, e.g. \`processor.charge(amount)\`. The concrete Adapter class implements \`PaymentProcessor\` (Target) but internally holds a reference to the legacy \`XmlPaymentGateway\` (Adaptee).

Inside \`charge(amount)\`, the Adapter:

1. Builds whatever XML payload the legacy gateway needs.
2. Calls the legacy method, e.g. \`legacyGateway.submitXmlTransaction(xml)\`.
3. Parses the legacy response.
4. Translates it back into whatever return type or exception the Target interface promises.

The client never sees the XML, the legacy method name, or any legacy-specific error codes.`,
            internalMechanics: `In Java, **Object Adapter** is the default, near-universal choice, because Java doesn't support multiple class inheritance. A **Class Adapter** would need to extend the Adaptee *and* effectively "be" the Target — which only works when Target is an interface being implemented (not extended), and even then you lose the flexibility to swap the Adaptee at runtime or adapt a \`final\` class.

| Approach | Mechanism | Works in Java? | Flexibility |
|---|---|---|---|
| **Object Adapter** | Composition — the Adapter holds an Adaptee instance | Yes — the standard approach | Can wrap a \`final\` Adaptee, swap the wrapped instance at runtime, and inject the Adaptee via the constructor like any other collaborator |
| **Class Adapter** | Inheritance — the Adapter extends the Adaptee | Effectively unavailable — a class can extend only one superclass, and the Adapter also needs to implement Target | Locked to a single Adaptee subclass at compile time; cannot adapt a \`final\` class |

This is exactly the same mechanical shape as \`java.util.Arrays.asList()\` adapting an array into a \`List\` interface, or how JDBC drivers adapt vendor-specific wire protocols into the single \`java.sql.Connection\`/\`java.sql.Statement\` interfaces the rest of the JDK depends on.`,
            analogy: "A physical power plug adapter doesn't rewire your laptop's power supply or the wall socket — it sits between the two, accepting the plug shape your device has and outputting the plug shape the wall expects. Neither your laptop nor the wall socket had to change; the adapter is the only piece of new code."
        },
        mentalModel: "Ask: 'do I have a working class whose behavior I want, but whose method names/signatures don't match what my code calls?' If yes, and you can't or shouldn't change either side, write a thin class that implements the interface you need and translates each call into the existing class's actual API. If you find yourself writing `if (usingLegacy) { ... } else { ... }` translation logic at multiple call sites, that logic belongs inside a single Adapter instead.",
        examples: {
            realWorld: [
                "JDBC drivers adapt each database vendor's proprietary wire protocol into the single, uniform `java.sql.Connection`/`Statement`/`ResultSet` interfaces the JDK and every ORM built on top of it depend on.",
                "`Arrays.asList(T[] array)` adapts a plain Java array into the `List<T>` interface so array data can be passed anywhere a `List` is expected.",
                "A payments team migrating from a legacy SOAP/XML gateway to a modern REST provider writes an Adapter implementing the new `PaymentProcessor` interface around the old `XmlPaymentGateway`, so the rest of the checkout flow never has to change while the migration is staged."
            ],
            code: {
                language: "java",
                snippet: "// Target interface — what the rest of the application expects to call\ninterface PaymentProcessor {\n    PaymentResult charge(BigDecimal amount, String customerId);\n}\n\n// Adaptee — legacy class we don't own and cannot change, with an incompatible interface\nclass XmlPaymentGateway {\n    // Only understands XML payloads and returns a raw XML response string\n    String submitXmlTransaction(String xmlPayload) {\n        // ... talks to the legacy SOAP endpoint ...\n        return \"<response><status>OK</status><txnId>88213</txnId></response>\";\n    }\n}\n\n// Object Adapter: implements Target, composes (holds) the Adaptee\nclass XmlPaymentGatewayAdapter implements PaymentProcessor {\n    private final XmlPaymentGateway legacyGateway;\n\n    XmlPaymentGatewayAdapter(XmlPaymentGateway legacyGateway) {\n        this.legacyGateway = legacyGateway;\n    }\n\n    @Override\n    public PaymentResult charge(BigDecimal amount, String customerId) {\n        String xml = String.format(\n            \"<transaction><amount>%s</amount><customer>%s</customer></transaction>\",\n            amount, customerId);\n        String xmlResponse = legacyGateway.submitXmlTransaction(xml);\n        boolean success = xmlResponse.contains(\"<status>OK</status>\");\n        String txnId = extractTxnId(xmlResponse); // parses the legacy XML\n        return new PaymentResult(success, txnId);\n    }\n\n    private String extractTxnId(String xmlResponse) {\n        return xmlResponse.replaceAll(\".*<txnId>(\\\\d+)</txnId>.*\", \"$1\");\n    }\n}\n\n// Client code depends only on PaymentProcessor, never on XmlPaymentGateway\nclass CheckoutService {\n    private final PaymentProcessor processor;\n    CheckoutService(PaymentProcessor processor) { this.processor = processor; }\n\n    void checkout(BigDecimal amount, String customerId) {\n        PaymentResult result = processor.charge(amount, customerId);\n        System.out.println(\"Charged: \" + result.isSuccess());\n    }\n}",
                explanation: "`CheckoutService` only ever calls `PaymentProcessor.charge(...)`; it has no idea `XmlPaymentGateway` or XML exist. When the company eventually retires the legacy gateway for a modern REST provider, a new `RestPaymentProcessor implements PaymentProcessor` is dropped in and `CheckoutService` needs zero changes — the Adapter absorbed 100% of the incompatibility."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class PaymentProcessor {\n        <<interface>>\n        +charge(amount, customerId) PaymentResult\n    }\n    class XmlPaymentGatewayAdapter {\n        -XmlPaymentGateway legacyGateway\n        +charge(amount, customerId) PaymentResult\n    }\n    class XmlPaymentGateway {\n        +submitXmlTransaction(xml) String\n    }\n    class CheckoutService {\n        -PaymentProcessor processor\n        +checkout(amount, customerId)\n    }\n    PaymentProcessor <|.. XmlPaymentGatewayAdapter\n    XmlPaymentGatewayAdapter --> XmlPaymentGateway : composes\n    CheckoutService --> PaymentProcessor : depends on",
            caption: "CheckoutService depends only on the PaymentProcessor Target interface; XmlPaymentGatewayAdapter implements Target and composes (wraps) the incompatible XmlPaymentGateway Adaptee."
        },
        application: {
            whenToUse: ["You want to reuse an existing class but its interface doesn't match what your code needs.", "You're integrating a third-party library or legacy system you cannot modify.", "You need multiple incompatible classes to be usable interchangeably through one common interface (e.g. multiple payment gateways)."],
            whenNotToUse: ["You own both the client and the class it needs to call — just change one interface directly instead of adding an Adapter layer.", "The 'incompatible' interface is only trivially different (a rename) — sometimes a simple wrapper method is enough and a full Adapter class is over-engineering.", "You're tempted to keep piling unrelated translation logic into one Adapter for multiple unrelated Adaptees — that's a sign you need separate, focused Adapters instead."],
            comparisons: [
                { vs: "Facade", note: "Adapter changes an interface to match what the client already expects (making one existing thing usable where a different one is expected); Facade doesn't change any interface, it adds a new, simpler one on top of a complex subsystem to hide multiple calls behind one." },
                { vs: "Decorator", note: "Adapter changes the interface the client sees; Decorator keeps the exact same interface and only adds behavior around calls that pass through it. If the wrapped object's interface changes, it's Adapter; if it stays the same and behavior is layered on, it's Decorator." },
                { vs: "Bridge", note: "Adapter is typically retrofitted after the fact to reconcile an existing incompatible class with a new interface; Bridge is designed upfront, deliberately splitting an abstraction and its implementation into two hierarchies meant to vary independently from day one." }
            ],
            advantages: ["Lets incompatible classes work together without modifying either one's source.", "Isolates all translation/mapping logic in a single class, satisfying Single Responsibility.", "Makes it possible to swap out the underlying Adaptee (e.g. migrate to a new provider) without touching client code."],
            disadvantages: ["Adds an extra layer of indirection — one more class to read through when debugging a call.", "If the Adaptee's interface is very different from the Target's, the Adapter's translation logic can become large and itself hard to maintain.", "Overusing Adapter to paper over consistently bad interfaces across a codebase can hide a design problem instead of fixing it."],
            tradeoffs: ["Reuse vs cleanliness: Adapter lets you reuse an ugly or legacy class as-is, but every future maintainer now has to understand two interfaces (Target and Adaptee) instead of one.", "Object Adapter (composition) vs Class Adapter (inheritance): composition is more flexible (can wrap `final` classes, can change the wrapped instance at runtime) but requires writing a delegating method for every Target method; inheritance reuses Adaptee methods automatically but Java's single inheritance makes this option largely unavailable."],
            commonMistakes: [
                "Writing a Class Adapter in Java by trying to extend the Adaptee and also implement the Target interface, then finding it doesn't work once you also need to extend something else — Object Adapter (composition) is almost always the right choice in Java.",
                "Letting Adaptee-specific exceptions or error codes leak through the Adapter unchanged, so the client ends up coupled to legacy error semantics anyway — translate errors too, not just successful calls.",
                "Using Adapter when you actually control both sides — if you can edit the Adaptee's interface directly, do that instead of adding an unnecessary layer.",
                "Building one 'god Adapter' that adapts many unrelated Adaptees behind one Target — prefer one Adapter class per Adaptee for clarity."
            ]
        },
        practice: {
            think: "Before coding, write down every method name/signature the Adaptee exposes and every method name/signature the Target interface requires. If any Target method needs more than one Adaptee call, or needs to transform the return value, that transformation belongs entirely inside the Adapter.",
            attempt: "You have a legacy `LegacyLogger` class with a method `void writeLog(String severity, String msg)` where severity is one of \"ERR\", \"WARN\", \"INFO\". Your application's logging code is written against a modern `Logger` interface with `void error(String msg)`, `void warn(String msg)`, `void info(String msg)`. Write a `LegacyLoggerAdapter implements Logger` that wraps a `LegacyLogger` instance.",
            hint: "Each modern method maps to exactly one legacy call with a fixed severity string — `error(msg)` should call `legacyLogger.writeLog(\"ERR\", msg)`, and so on. The Adapter constructor takes the `LegacyLogger` to wrap.",
            solution: "```java\ninterface Logger {\n    void error(String msg);\n    void warn(String msg);\n    void info(String msg);\n}\n\nclass LegacyLoggerAdapter implements Logger {\n    private final LegacyLogger legacyLogger;\n    LegacyLoggerAdapter(LegacyLogger legacyLogger) { this.legacyLogger = legacyLogger; }\n\n    public void error(String msg) { legacyLogger.writeLog(\"ERR\", msg); }\n    public void warn(String msg)  { legacyLogger.writeLog(\"WARN\", msg); }\n    public void info(String msg)  { legacyLogger.writeLog(\"INFO\", msg); }\n}\n```",
            explanation: "Every caller in the application depends only on `Logger`. `LegacyLoggerAdapter` is the single place that knows `LegacyLogger` even exists — if the legacy logger is later replaced with a modern structured-logging library, you write one new `Logger` implementation and delete the adapter, without touching a single call site."
        },
        interviewQuestions: {
            beginner: ["What problem does the Adapter pattern solve?", "What are the Target, Adaptee, and Adapter roles?", "Why is Object Adapter (composition) preferred over Class Adapter (inheritance) in Java?"],
            intermediate: ["How would you adapt a class whose methods throw checked exceptions your Target interface doesn't declare?", "Can one Adapter class wrap multiple different Adaptees interchangeably? How would you design that?", "How does JDBC use the Adapter pattern to let the same application code work with different databases?"],
            advanced: ["How would you adapt an asynchronous, callback-based legacy API into a modern synchronous or `CompletableFuture`-based interface?", "When migrating a system off a legacy dependency gradually, how would you use Adapter to let old and new implementations coexist safely in production?", "What are the risks of an Adapter silently swallowing or mistranslating errors from the Adaptee, and how would you test for that?"],
            followUps: ["What happens if the Adaptee's method is significantly slower or has different transactional guarantees than the Target implies?", "How would you unit test the Adapter in isolation from both the real Adaptee and the real client?"]
        },
        videos: [{ title: "Adapter Pattern – Design Patterns (ep 8)", creator: "Christopher Okhravi", url: "https://www.youtube.com/watch?v=2PKQtcJjYvc" }],
        revisionCheatSheet: [
            "Target = interface the client expects; Adaptee = existing incompatible class; Adapter = implements Target, wraps Adaptee.",
            "Object Adapter (composition) is the Java-standard approach; Class Adapter (inheritance) is largely unavailable due to single inheritance.",
            "Adapter changes the interface only — it adds no new behavior beyond translation (contrast with Decorator, which keeps the interface and adds behavior).",
            "Translate errors/exceptions too, not just successful return values, or legacy semantics leak through.",
            "Classic Java examples: JDBC drivers, `Arrays.asList()`."
        ],
        assessment: {
            questions: [
                { q: "What is the primary intent of the Adapter pattern?", options: ["To add new behavior to an object dynamically", "To convert an incompatible interface into one the client expects, without modifying either side", "To simplify a complex subsystem behind one method", "To control access to an expensive object"], correctIndex: 1, explanation: "Adapter's sole job is interface translation between an existing class (Adaptee) and the interface a client already depends on (Target) — no new behavior or access control is added." },
                { q: "Why is Object Adapter (composition) preferred over Class Adapter (inheritance) in Java?", options: ["Composition is always faster at runtime", "Java's single inheritance means a class often cannot both extend the Adaptee and implement the Target interface flexibly", "Class Adapter is deprecated in Java 17+", "Object Adapter requires no constructor"], correctIndex: 1, explanation: "Because Java classes can extend only one superclass, inheriting from the Adaptee severely limits flexibility (can't wrap final classes, can't swap the wrapped instance); composition avoids this entirely." },
                { q: "A team wraps a legacy XML-based gateway behind a modern PaymentProcessor interface. Six months later they replace the legacy gateway with a REST-based one. What has to change in CheckoutService, which depends only on PaymentProcessor?", options: ["CheckoutService must be rewritten to call the new REST client directly", "Nothing — a new Adapter implementing PaymentProcessor is substituted, CheckoutService is unaffected", "CheckoutService must add conditional logic for both gateways", "The PaymentProcessor interface must be deleted"], correctIndex: 1, explanation: "This is exactly the decoupling Adapter provides: the client depends only on the Target interface, so swapping the Adaptee (and its Adapter) requires zero client changes." },
                { q: "How does Adapter differ from Decorator?", options: ["They are the same pattern with different names", "Adapter changes the interface the client sees; Decorator keeps the same interface and adds behavior", "Decorator is only for legacy code; Adapter is only for new code", "Adapter requires an interface; Decorator never uses interfaces"], correctIndex: 1, explanation: "Adapter's job is interface translation (Target differs from Adaptee); Decorator wraps an object of the exact same interface and layers additional behavior on top, without changing what the client calls." }
            ]
        }
    }),
    buildTopic({
        id: "pattern-bridge",
        module: "patterns-structural",
        order: 1202,
        title: "Bridge",
        track: "Design Pattern",
        category: "Structural",
        prerequisites: ["oop-principles", "composition-vs-inheritance"],
        relatedTopics: ["pattern-adapter", "pattern-strategy", "dependency-inversion"],
        estimatedMinutes: 28,
        theory: {
            definition: `**Bridge** decouples an abstraction from its implementation so the two can vary independently. Instead of one class hierarchy encoding both "what" and "how", you split it into an **Abstraction** hierarchy that holds a reference to a separate **Implementor** hierarchy.`,
            whyItExists: `Without Bridge, when you have two independent dimensions of variation — say, shape type (Circle/Square) and rendering technique (vector/raster) — naive inheritance forces you to create one subclass per *combination*: \`VectorCircle\`, \`RasterCircle\`, \`VectorSquare\`, \`RasterSquare\`. Adding a third shape or a third rendering technique multiplies the number of classes further — this is the classic **combinatorial class explosion** problem.

Bridge exists to split the two dimensions into two separate, independently extensible hierarchies connected by composition, so adding a new shape or a new renderer each requires exactly one new class, not a new class per combination.`,
            coreConcepts: [
                "**Abstraction**: the high-level control layer the client interacts with (e.g. `Shape`); it holds a reference to an Implementor.",
                "**Refined Abstraction**: a subclass of Abstraction that adds more specific behavior (e.g. `Circle extends Shape`).",
                "**Implementor**: an interface defining the low-level operations the Abstraction delegates to (e.g. `Renderer`).",
                "**Concrete Implementor**: a specific implementation of Implementor (e.g. `VectorRenderer`, `RasterRenderer`).",
                "**The bridge**: the object reference the Abstraction holds to an Implementor — a plain composition relationship, deliberately designed in from the start."
            ],
            howItWorks: `\`Shape\` (Abstraction) is constructed with a \`Renderer\` (Implementor) and exposes high-level methods like \`draw()\`. Inside \`draw()\`, \`Shape\` calls low-level primitives on its \`Renderer\`, such as \`renderer.renderCircle(x, y, radius)\`. \`Circle extends Shape\` implements \`draw()\` by calling exactly that.

Because \`Shape\` only depends on the \`Renderer\` interface, you can construct \`new Circle(new VectorRenderer())\` or \`new Circle(new RasterRenderer())\` — same shape class, either renderer, chosen and injected at runtime.`,
            internalMechanics: `The mechanical shape of Bridge is identical to the **Strategy** pattern, and identical to plain dependency injection: an object holds a reference to an interface, injected via the constructor, so behavior can vary at runtime.

What distinguishes Bridge is *intent and structure* — it's used specifically when there are two orthogonal class hierarchies (both \`Shape\` and \`Renderer\` are meant to grow their own subclasses independently), rather than one class delegating a single algorithm to an interchangeable strategy object.

JDBC itself is a real-world Bridge: \`java.sql.Driver\` is the Implementor interface, each vendor's JDBC driver is a Concrete Implementor, and \`DriverManager\`/\`Connection\` form the Abstraction side that your application code programs against. New database vendors and new abstraction-level JDBC features can each evolve without the other changing.`,
            analogy: "A TV remote control (Abstraction) and the TV it operates (Implementor) are separate hierarchies: you can have a `BasicRemote` or `AdvancedRemote`, and either can operate a `SonyTV` or a `SamsungTV`. The remote doesn't need one subclass per TV brand — it just calls `tv.turnOn()`, `tv.setChannel()` through the TV interface, and any remote works with any TV that implements it."
        },
        mentalModel: "Ask: 'do I have two independent things that both need to vary, and would combining them into one inheritance hierarchy force me to create a subclass for every combination?' If yes, split them into two hierarchies connected by an interface reference, decided upfront, before the combinatorial explosion happens — that's Bridge.",
        examples: {
            realWorld: [
                "JDBC: `Connection`/`Statement` (Abstraction side, what your Java code calls) is bridged to `java.sql.Driver` (Implementor side), letting any JDBC-compliant database vendor plug in without your application code changing.",
                "Cross-platform UI toolkits: a `Window` abstraction bridges to a platform-specific `WindowImpl` (Windows/macOS/Linux rendering), so new widget types and new platforms can each be added independently.",
                "Device drivers in an operating system: a generic `Printer` abstraction bridges to vendor-specific driver implementations, so new printer models and new abstraction-level features (e.g. duplex printing) evolve separately."
            ],
            code: {
                language: "java",
                snippet: "// Implementor hierarchy — the \"how\"\ninterface Renderer {\n    void renderCircle(float x, float y, float radius);\n    void renderSquare(float x, float y, float side);\n}\n\nclass VectorRenderer implements Renderer {\n    public void renderCircle(float x, float y, float radius) {\n        System.out.println(\"Drawing circle as vector paths at (\" + x + \",\" + y + \") r=\" + radius);\n    }\n    public void renderSquare(float x, float y, float side) {\n        System.out.println(\"Drawing square as vector paths at (\" + x + \",\" + y + \") side=\" + side);\n    }\n}\n\nclass RasterRenderer implements Renderer {\n    public void renderCircle(float x, float y, float radius) {\n        System.out.println(\"Rasterizing circle to pixels at (\" + x + \",\" + y + \") r=\" + radius);\n    }\n    public void renderSquare(float x, float y, float side) {\n        System.out.println(\"Rasterizing square to pixels at (\" + x + \",\" + y + \") side=\" + side);\n    }\n}\n\n// Abstraction hierarchy — the \"what\"\nabstract class Shape {\n    protected final Renderer renderer; // the bridge\n    Shape(Renderer renderer) { this.renderer = renderer; }\n    abstract void draw();\n}\n\nclass Circle extends Shape {\n    private final float x, y, radius;\n    Circle(Renderer renderer, float x, float y, float radius) {\n        super(renderer);\n        this.x = x; this.y = y; this.radius = radius;\n    }\n    void draw() { renderer.renderCircle(x, y, radius); }\n}\n\nclass Square extends Shape {\n    private final float x, y, side;\n    Square(Renderer renderer, float x, float y, float side) {\n        super(renderer);\n        this.x = x; this.y = y; this.side = side;\n    }\n    void draw() { renderer.renderSquare(x, y, side); }\n}\n\n// Usage: any Shape can be paired with any Renderer at runtime\nShape vectorCircle = new Circle(new VectorRenderer(), 0, 0, 5);\nShape rasterSquare = new Square(new RasterRenderer(), 1, 1, 3);\nvectorCircle.draw();\nrasterSquare.draw();",
                explanation: "Adding a `Triangle` requires one new `Shape` subclass, not one per renderer; adding a `RayTracedRenderer` requires one new `Renderer` implementation, not one per shape. The two hierarchies (shape kinds, rendering techniques) grow independently instead of multiplying together."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class Shape {\n        <<abstract>>\n        #Renderer renderer\n        +draw()\n    }\n    class Circle {\n        +draw()\n    }\n    class Square {\n        +draw()\n    }\n    class Renderer {\n        <<interface>>\n        +renderCircle(x, y, radius)\n        +renderSquare(x, y, side)\n    }\n    class VectorRenderer {\n        +renderCircle(x, y, radius)\n        +renderSquare(x, y, side)\n    }\n    class RasterRenderer {\n        +renderCircle(x, y, radius)\n        +renderSquare(x, y, side)\n    }\n    Shape <|-- Circle\n    Shape <|-- Square\n    Shape o--> Renderer : bridge\n    Renderer <|.. VectorRenderer\n    Renderer <|.. RasterRenderer",
            caption: "Two independent hierarchies — Shape (abstraction) and Renderer (implementor) — connected by a composition reference (the bridge), so each can be extended without touching the other."
        },
        application: {
            whenToUse: ["You have two dimensions of variation that would otherwise require one subclass per combination.", "You want to switch an implementation at runtime, not just at compile time.", "You're building a cross-platform abstraction (UI toolkit, device driver layer) where the platform-specific part must evolve independently from the abstraction's feature set."],
            whenNotToUse: ["There's really only one dimension of variation — plain inheritance or Strategy is simpler and Bridge's extra indirection isn't earning its keep.", "The two 'hierarchies' you're separating are unlikely to ever grow independently — introducing Bridge speculatively adds complexity for a flexibility you won't use (violates YAGNI).", "The system is small enough that a class explosion was never actually going to happen (e.g. only ever 2 shapes and 1 renderer)."],
            comparisons: [
                { vs: "Adapter", note: "Bridge is designed upfront, deliberately splitting two hierarchies meant to vary together from day one; Adapter is retrofitted after the fact to reconcile an already-existing incompatible class with an interface the client expects." },
                { vs: "Strategy", note: "Structurally near-identical to Bridge (an object holds an interface reference, injected at runtime) — but Strategy is about swapping one interchangeable algorithm for a single class, while Bridge is about two whole class hierarchies (Abstraction and Implementor) evolving independently." }
            ],
            advantages: ["Eliminates the combinatorial class explosion of encoding two dimensions in one inheritance tree.", "Abstraction and Implementor can each be extended independently, satisfying Open/Closed on both sides.", "Implementation can be swapped at runtime, not just at compile time, since it's a plain object reference."],
            disadvantages: ["Adds upfront design complexity — you need two hierarchies and an interface connecting them even for cases that might never need the flexibility.", "Can make the code harder to navigate for developers unfamiliar with the split, since behavior is spread across the Abstraction and Implementor rather than in one place.", "Choosing the right split of 'what varies together' vs 'what varies independently' requires design foresight that's easy to get wrong."],
            tradeoffs: ["Upfront flexibility vs YAGNI: Bridge pays a real complexity cost immediately in exchange for avoiding a combinatorial explosion that may or may not materialize — worth it only when you're confident both dimensions will actually grow.", "Bridge vs a single hierarchy with more parameters: sometimes passing a strategy/config object into a single class is simpler than maintaining two full class hierarchies, if the 'implementation' side never really needs its own subclasses."],
            commonMistakes: [
                "Introducing Bridge speculatively when only one dimension will ever vary — this is over-engineering that adds indirection without payoff.",
                "Confusing Bridge with Adapter because both involve one class holding a reference to another — the distinguishing factor is design intent (planned dual hierarchy vs after-the-fact interface reconciliation), not the code shape.",
                "Putting implementation-specific logic (e.g. actual pixel manipulation) into the Abstraction side instead of the Implementor, defeating the separation.",
                "Forgetting that the Implementor interface should expose low-level primitives, not high-level operations — if `Renderer` had a `drawShape(Shape s)` method, you'd be back to coupling the two hierarchies together."
            ]
        },
        practice: {
            think: "Before coding, identify your two independent dimensions explicitly (e.g. 'message type' and 'delivery channel'). Write down what would happen to your class count if you multiplied them together with plain inheritance versus splitting them with Bridge.",
            attempt: "Design a notification system with two independent dimensions: notification type (`UrgentNotification`, `InfoNotification`) and delivery channel (`EmailSender`, `SmsSender`). Use Bridge so adding a new notification type or a new channel each requires exactly one new class.",
            hint: "`Notification` (Abstraction) holds a `MessageSender` (Implementor) reference and calls `sender.send(formattedText)`; `UrgentNotification`/`InfoNotification` format the text differently before delegating.",
            solution: "```java\ninterface MessageSender {\n    void send(String text);\n}\nclass EmailSender implements MessageSender {\n    public void send(String text) { System.out.println(\"EMAIL: \" + text); }\n}\nclass SmsSender implements MessageSender {\n    public void send(String text) { System.out.println(\"SMS: \" + text); }\n}\n\nabstract class Notification {\n    protected final MessageSender sender;\n    Notification(MessageSender sender) { this.sender = sender; }\n    abstract void notifyUser(String message);\n}\nclass UrgentNotification extends Notification {\n    UrgentNotification(MessageSender sender) { super(sender); }\n    void notifyUser(String message) { sender.send(\"[URGENT] \" + message); }\n}\nclass InfoNotification extends Notification {\n    InfoNotification(MessageSender sender) { super(sender); }\n    void notifyUser(String message) { sender.send(\"[info] \" + message); }\n}\n```",
            explanation: "Adding a `PushNotificationSender implements MessageSender` lets every existing notification type use push notifications with zero changes to `UrgentNotification`/`InfoNotification`; adding a `ReminderNotification extends Notification` lets it use every existing channel with zero changes to `EmailSender`/`SmsSender`. Without Bridge you'd need `UrgentEmailNotification`, `UrgentSmsNotification`, `InfoEmailNotification`, `InfoSmsNotification` — 4 classes for 2×2, growing multiplicatively."
        },
        interviewQuestions: {
            beginner: ["What problem does Bridge solve that plain inheritance doesn't?", "What are the Abstraction and Implementor roles in Bridge?", "Give an example of two dimensions of variation that Bridge would help separate."],
            intermediate: ["How is Bridge different from Strategy if both are 'an object holding an interface reference'?", "Walk through how JDBC uses Bridge to let your Java code work unchanged across different database vendors.", "What decides which class should be the Abstraction and which should be the Implementor?"],
            advanced: ["How would you decide, at the start of a project, whether a feature needs Bridge upfront versus refactoring into it later once a class explosion actually appears?", "How would you extend the Shape/Renderer example to support a third dimension of variation (e.g. color themes) without collapsing back into class explosion?", "What are the risks of the Implementor interface leaking abstraction-level concepts, and how would you catch that in a code review?"],
            followUps: ["What would go wrong if `Renderer` exposed a method like `renderShape(Shape s)` instead of low-level primitives like `renderCircle(...)`?", "How would unit tests differ for the Abstraction hierarchy versus the Implementor hierarchy?"]
        },
        videos: [{ title: "Bridge Pattern – Design Patterns (ep 11)", creator: "Christopher Okhravi", url: "https://www.youtube.com/watch?v=F1YQ7YRjttI" }],
        revisionCheatSheet: [
            "Bridge splits Abstraction (what) and Implementor (how) into two independent hierarchies connected by composition — decided upfront.",
            "Prevents combinatorial class explosion: N shapes x M renderers needs N+M classes with Bridge, not N*M.",
            "Structurally identical to Strategy/DI, but Bridge specifically concerns two whole hierarchies varying independently, not one interchangeable algorithm.",
            "Real example: JDBC's Connection/Statement (abstraction) bridged to vendor Driver implementations.",
              "Don't introduce Bridge speculatively — only when both dimensions are genuinely expected to grow (YAGNI applies)."
        ],
        assessment: {
            questions: [
                { q: "What problem does Bridge primarily solve?", options: ["Adding new behavior to a single object at runtime", "The combinatorial class explosion from encoding two independent dimensions of variation in one inheritance hierarchy", "Providing a simplified interface to a complex subsystem", "Making an incompatible interface match what a client expects"], correctIndex: 1, explanation: "Bridge exists specifically to avoid needing one subclass per combination of two independently varying dimensions, by splitting them into two hierarchies connected by composition." },
                { q: "In the Shape/Renderer example, what does the Shape abstraction hold a reference to?", options: ["A concrete Circle or Square instance", "A Renderer interface (the Implementor)", "A static list of all shapes", "Nothing — Shape is stateless"], correctIndex: 1, explanation: "Shape (Abstraction) holds a reference to the Renderer interface (Implementor) — this reference is the 'bridge' connecting the two independently-varying hierarchies." },
                { q: "How does Bridge differ from Strategy, given both involve an object holding an interface reference?", options: ["They are functionally identical with no meaningful difference", "Bridge concerns two whole class hierarchies meant to vary independently; Strategy concerns swapping one interchangeable algorithm within a single class", "Strategy can only be used with abstract classes, Bridge only with interfaces", "Bridge is only applicable to rendering/graphics code"], correctIndex: 1, explanation: "The structural shape is nearly identical, but the design intent differs: Bridge is for two hierarchies (e.g. Shape types and Renderer types) evolving independently; Strategy is for one class delegating a single swappable algorithm." },
                { q: "You need a Triangle shape that works with both existing renderers (Vector, Raster) without modifying either renderer. What do you do?", options: ["Create TriangleVectorRenderer and TriangleRasterRenderer subclasses", "Add a new Triangle class extending Shape; it automatically works with any existing Renderer implementation", "Modify the Renderer interface to add a renderTriangle default method only", "Rewrite VectorRenderer and RasterRenderer to know about Triangle directly"], correctIndex: 1, explanation: "This is exactly the benefit of Bridge: because Shape only depends on the Renderer interface, a new Shape subclass automatically works with every existing and future Renderer without any changes to the Renderer side." }
            ]
        }
    }),
    buildTopic({
        id: "pattern-composite",
        module: "patterns-structural",
        order: 1203,
        title: "Composite",
        track: "Design Pattern",
        category: "Structural",
        prerequisites: ["oop-principles", "interfaces-abstraction-encapsulation-polymorphism"],
        relatedTopics: ["pattern-iterator", "pattern-visitor", "domain-modeling"],
        estimatedMinutes: 26,
        theory: {
            definition: `**Composite** lets you compose objects into tree structures representing part-whole hierarchies, and treat both individual objects (**leaves**) and compositions of objects (**composites**) uniformly through one shared interface.`,
            whyItExists: `Whenever data is naturally hierarchical — files and folders, UI components and containers, org charts, menu items and submenus — client code that has to distinguish "is this a single item or a group of items?" at every call site becomes littered with \`instanceof\` checks and duplicated logic for the two cases.

Composite exists so the client can call the exact same method (e.g. \`getSize()\`, \`render()\`, \`getTotalCost()\`) on a single leaf object or an entire subtree, and get a correct answer either way. Both implement the same interface, and the composite's implementation simply delegates to — and combines — its children's implementations.`,
            coreConcepts: [
                "**Component**: the common interface both leaves and composites implement (e.g. `FileSystemNode` with `getSize()`).",
                "**Leaf**: a node with no children — the base case of the recursion (e.g. `File`).",
                "**Composite**: a node that holds a collection of child Components (which may themselves be Leaves or Composites) and implements Component's operations by recursively delegating to and combining its children's results (e.g. `Directory`).",
                "**Uniformity**: client code holds a `Component` reference and never needs to know or check whether it's actually a Leaf or a Composite."
            ],
            howItWorks: `\`FileSystemNode\` declares \`long getSize()\`. \`File implements FileSystemNode\` simply returns its own stored size — the recursion's base case.

\`Directory implements FileSystemNode\` holds a \`List<FileSystemNode> children\` and implements \`getSize()\` by summing \`child.getSize()\` over every child, calling each child polymorphically without checking whether that child is itself a \`File\` or another \`Directory\`.

Because a \`Directory\`'s children are typed as \`FileSystemNode\`, the recursion naturally terminates at \`File\` leaves and naturally handles arbitrarily deep nesting without any special-casing.`,
            internalMechanics: `This is a direct, deliberate application of recursion driven by polymorphism rather than explicit type-checking: each \`Directory.getSize()\` call trusts that every child, whatever concrete type it is, correctly implements \`getSize()\` for its own subtree, and the JVM's dynamic dispatch resolves to the right implementation at each level.

A key design decision is where to put child-management operations (\`add(Component)\`, \`remove(Component)\`):

| Placement | Uniformity | Type safety |
|---|---|---|
| On the shared \`Component\` interface | Total — client code never needs to distinguish leaf vs composite, even for tree-editing operations | Weaker — forces \`File\` (a leaf) to implement \`add()\`/\`remove()\` in some meaningless way (throw \`UnsupportedOperationException\` or no-op) |
| Only on \`Composite\`/\`Directory\` | Partial — client code must downcast when it needs to build the tree | Stronger — the compiler prevents calling child-management methods on a leaf |

Real-world GUI toolkits use exactly this structure — Swing's \`Container extends Component\`, with arbitrary \`JPanel\`s nesting other \`JPanel\`s and individual \`JButton\`s.`,
            analogy: "An org chart: asking 'how many people report up through this node, directly or indirectly?' works identically whether the node is an individual contributor (0 reports, the base case) or a VP over several directors, each over managers, each over individual contributors — you just ask each node the same question and let it recursively ask its own reports the same question."
        },
        mentalModel: "Ask: 'is my data a tree of part-whole relationships, where an operation on the whole is just a combination of the same operation on the parts?' If a client would otherwise need `if (isLeaf) { ... } else { for (child : children) recurse(); }` scattered everywhere, Composite collapses that into one polymorphic method call, with the branching logic living exactly once, inside the Composite's implementation of that method.",
        examples: {
            realWorld: [
                "File systems: directories and files, where `getSize()`, `search()`, or `delete()` need to work uniformly on either.",
                "GUI toolkits: Swing's `Container` (which itself `extends Component`) can hold other `Component`s, including further `Container`s, so a `JPanel` full of `JButton`s and nested `JPanel`s can all be told to `repaint()` or `setEnabled(false)` uniformly.",
                "Order line items with bundles: an e-commerce `OrderItem` interface implemented by both a single `Product` and a `ProductBundle` (a composite of other `OrderItem`s), so `getPrice()` works the same way for one product or a bundle of bundles."
            ],
            code: {
                language: "java",
                snippet: "interface FileSystemNode {\n    long getSize();\n    String getName();\n}\n\nclass File implements FileSystemNode {\n    private final String name;\n    private final long size;\n    File(String name, long size) { this.name = name; this.size = size; }\n    public long getSize() { return size; }\n    public String getName() { return name; }\n}\n\nclass Directory implements FileSystemNode {\n    private final String name;\n    private final List<FileSystemNode> children = new ArrayList<>();\n    Directory(String name) { this.name = name; }\n\n    void add(FileSystemNode node) { children.add(node); }\n    void remove(FileSystemNode node) { children.remove(node); }\n\n    public long getSize() {\n        long total = 0;\n        for (FileSystemNode child : children) {\n            total += child.getSize(); // recurses whether child is a File or another Directory\n        }\n        return total;\n    }\n    public String getName() { return name; }\n}\n\n// Usage\nDirectory root = new Directory(\"root\");\nDirectory docs = new Directory(\"docs\");\ndocs.add(new File(\"resume.pdf\", 200_000));\ndocs.add(new File(\"notes.txt\", 5_000));\nroot.add(docs);\nroot.add(new File(\"readme.md\", 1_000));\n\nSystem.out.println(root.getSize()); // 206000 — sums recursively through arbitrary depth",
                explanation: "`root.getSize()` doesn't know or care that `docs` is a `Directory` containing further children — it calls `getSize()` polymorphically on each direct child, and `Directory.getSize()`'s own implementation is what handles recursing into `docs`. Adding a third level of nested directories requires zero changes to this code."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class FileSystemNode {\n        <<interface>>\n        +getSize() long\n        +getName() String\n    }\n    class File {\n        -long size\n        +getSize() long\n    }\n    class Directory {\n        -List~FileSystemNode~ children\n        +add(FileSystemNode)\n        +remove(FileSystemNode)\n        +getSize() long\n    }\n    FileSystemNode <|.. File\n    FileSystemNode <|.. Directory\n    Directory o--> FileSystemNode : children",
            caption: "Directory (Composite) holds a list of FileSystemNode children — which may be File leaves or further Directory composites — and implements getSize() by recursively delegating to each child through the shared interface."
        },
        application: {
            whenToUse: ["Your data is naturally a part-whole tree (files/folders, UI widgets/containers, org charts, menu/submenu structures).", "You want client code to treat individual objects and groups of objects identically, without instanceof checks.", "Operations on a composite are naturally expressed as a combination (sum, max, all-must-pass, etc.) of the same operation on its children."],
            whenNotToUse: ["Your data isn't actually hierarchical — forcing a flat collection into a tree shape just to use Composite adds needless structure.", "Leaves and composites need meaningfully different operations that can't be unified behind one interface without leaky abstractions (e.g. `add()`/`remove()` on a leaf being meaningless).", "Type safety matters more than uniformity — if you need the compiler to prevent calling child-management methods on a leaf, a shared interface for everything works against you."],
            comparisons: [
                { vs: "Decorator", note: "Both are recursive tree-like structures of the same interface wrapping/containing more of the same interface, but Decorator is a linear chain adding behavior layer by layer, while Composite is a branching tree representing part-whole structure — a Decorator wraps exactly one component, a Composite can hold many children." },
                { vs: "Visitor", note: "Composite structures often need to have operations performed across the whole tree without polluting each node class with every possible operation — Visitor is frequently paired with Composite to add new operations (e.g. exporting to a format) without modifying File/Directory themselves." }
            ],
            advantages: ["Client code is dramatically simplified — no instanceof checks, no separate code paths for single items vs groups.", "New leaf or composite types can be added without changing client code (Open/Closed).", "Naturally and correctly handles arbitrarily deep nesting through simple recursion."],
            disadvantages: ["Can make the design overly general — it can be hard to restrict what kinds of children a specific composite may contain if the interface is shared broadly.", "Putting child-management methods (add/remove) on the shared Component interface forces leaves to implement operations that don't make sense for them.", "Deeply nested composites can make certain operations (e.g. an operation only valid on leaves) awkward to express without breaking uniformity."],
            tradeoffs: ["Uniformity vs type safety: making everything implement one interface maximizes uniform treatment but weakens the compiler's ability to prevent nonsensical calls (e.g. `file.add(other)`).", "Where to put add/remove: on Component (fully uniform, leaves throw/no-op) versus only on Composite (type-safe, but client code must downcast to build the tree) — there's no universally correct choice, only a tradeoff to make deliberately."],
            commonMistakes: [
                "Putting `add()`/`remove()` on the shared Component interface and then having leaf classes silently no-op them instead of throwing — this hides bugs where code mistakenly tries to add children to a leaf.",
                "Writing `if (node instanceof Directory)` checks in client code anyway, which defeats the entire purpose of the pattern — if you find yourself doing this, the interface is missing an operation that should be added instead.",
                "Forgetting cycle prevention — nothing stops a `Directory` from (accidentally) containing itself or an ancestor, causing infinite recursion in `getSize()`.",
                "Using Composite for data that isn't really hierarchical just because 'it might be extensible later' — that's speculative complexity, not a real part-whole tree."
            ]
        },
        practice: {
            think: "Before coding, write the operation you want to work uniformly (e.g. 'total price') as a recursive definition in plain English: 'the total price of a leaf is its own price; the total price of a composite is the sum of the total prices of its children.' If you can state it that cleanly, Composite fits.",
            attempt: "Model a company org chart where `Employee` (leaf, has a salary) and `Manager` (composite, has a salary plus a list of direct reports who may themselves be Employees or Managers) both implement an `OrgUnit` interface with `getTotalCost()`, returning the sum of salaries in that unit's entire reporting chain including itself.",
            hint: "`Employee.getTotalCost()` returns just its own salary (base case). `Manager.getTotalCost()` returns its own salary plus the sum of `getTotalCost()` over every direct report, whether those reports are `Employee`s or further `Manager`s.",
            solution: "```java\ninterface OrgUnit {\n    double getTotalCost();\n}\nclass Employee implements OrgUnit {\n    private final double salary;\n    Employee(double salary) { this.salary = salary; }\n    public double getTotalCost() { return salary; }\n}\nclass Manager implements OrgUnit {\n    private final double salary;\n    private final List<OrgUnit> reports = new ArrayList<>();\n    Manager(double salary) { this.salary = salary; }\n    void addReport(OrgUnit unit) { reports.add(unit); }\n    public double getTotalCost() {\n        double total = salary;\n        for (OrgUnit report : reports) total += report.getTotalCost();\n        return total;\n    }\n}\n```",
            explanation: "Calling `ceo.getTotalCost()` correctly sums salaries across the entire org chart no matter how many management layers exist, because each `Manager` only needs to correctly handle its own direct reports and trust that each report's `getTotalCost()` already correctly accounts for everyone beneath it — the recursion composes automatically."
        },
        interviewQuestions: {
            beginner: ["What problem does Composite solve for tree-shaped data?", "What are the Component, Leaf, and Composite roles?", "Why does a Leaf's implementation of a Composite operation represent the recursion's base case?"],
            intermediate: ["Where would you put add()/remove() methods — on the shared Component interface or only on the Composite — and what does each choice trade off?", "How does polymorphic dispatch let Directory.getSize() work correctly without any instanceof checks?", "How would Composite and Visitor work together to add a new operation across a whole file-system tree without modifying File or Directory?"],
            advanced: ["How would you prevent a Composite from accidentally containing a cycle (e.g. a Directory containing an ancestor of itself), which would cause infinite recursion?", "How would you make tree traversal in a large Composite structure lazy or parallelizable for performance, without breaking the uniform interface?", "Design a permission system where certain leaf types (e.g. a read-only File) must reject an operation that a Directory happily supports — how do you keep this type-safe within a Composite structure?"],
            followUps: ["What happens to getSize() performance if the tree is extremely deep and unbalanced — is recursion always safe here?", "How would you serialize a Composite tree to JSON while preserving the ability to deserialize it back into the correct Leaf/Composite types?"]
        },
        videos: [{ title: "Composite Pattern – Design Patterns (ep 14)", creator: "Christopher Okhravi", url: "https://www.youtube.com/watch?v=EWDmWbJ4wRA" }],
        revisionCheatSheet: [
            "Component = shared interface; Leaf = no children, base case; Composite = holds children, delegates/combines recursively.",
            "Client code treats a single object and a whole subtree identically — no instanceof checks.",
            "Composite operations are recursive: composite result = combine(own state, map(children, same operation)).",
            "Design decision: add()/remove() on shared Component (fully uniform, leaves no-op/throw) vs only on Composite (type-safe, requires downcasting to build tree).",
            "Watch for accidental cycles causing infinite recursion; pair with Visitor to add new cross-tree operations without modifying node classes."
        ],
        assessment: {
            questions: [
                { q: "What is the core benefit Composite gives to client code?", options: ["Faster performance than a flat list", "Uniform treatment of individual objects and compositions of objects through one interface, without instanceof checks", "Automatic thread-safety for tree structures", "Guaranteed O(1) access to any node"], correctIndex: 1, explanation: "Composite's entire value is letting client code call the same method on a leaf or an entire subtree and get a correct result, eliminating branching logic for the two cases." },
                { q: "In the FileSystemNode example, what makes Directory.getSize() correctly handle arbitrarily deep nesting?", options: ["A hard-coded maximum depth check", "Polymorphic dispatch: each child's getSize() is called without checking if it's a File or Directory, and Directory's own implementation handles further recursion", "A separate NestedDirectory class for each depth level", "Reflection to inspect the tree structure at runtime"], correctIndex: 1, explanation: "Directory.getSize() simply calls child.getSize() on each child polymorphically; because Directory itself implements getSize() by recursing into its own children, arbitrary depth is handled without any special-casing." },
                { q: "What is a real design tradeoff when placing add()/remove() methods in a Composite structure?", options: ["There is no tradeoff, they always belong on the Leaf", "Putting them on the shared Component interface maximizes uniformity but forces Leaf classes to implement meaningless operations; restricting them to Composite is type-safer but requires client code to downcast", "add()/remove() should never exist in a Composite pattern", "They must always return a new immutable tree"], correctIndex: 1, explanation: "This is a genuine, well-known design tension in Composite: full uniformity (Component-level add/remove) vs type safety (Composite-only add/remove, requiring downcasts)." },
                { q: "What bug risk is unique to Composite structures that doesn't apply to simple flat lists?", options: ["Null pointer exceptions on empty lists", "A composite accidentally containing itself or an ancestor, causing infinite recursion", "Array index out of bounds", "Integer overflow in size calculations"], correctIndex: 1, explanation: "Because composites can contain other composites, nothing inherently prevents a cycle (e.g. a Directory containing one of its own ancestors), which would cause unbounded recursion in operations like getSize()." }
            ]
        }
    }),
    buildTopic({
        id: "pattern-decorator",
        module: "patterns-structural",
        order: 1204,
        title: "Decorator",
        track: "Design Pattern",
        category: "Structural",
        prerequisites: ["oop-principles", "composition-vs-inheritance", "solid-kiss-dry-yagni"],
        relatedTopics: ["pattern-adapter", "pattern-composite", "pattern-proxy"],
        estimatedMinutes: 27,
        theory: {
            definition: `**Decorator** attaches additional responsibilities to an individual object dynamically, by wrapping it in one or more decorator objects that implement the same interface — without subclassing, and without affecting other instances of the same class.`,
            whyItExists: `If you need combinations of optional behaviors added to a base object (e.g. a stream that's buffered AND compressed AND encrypted), subclassing forces you to create a class for every combination you might need — \`BufferedGzipInputStream\`, \`BufferedCipherInputStream\`, \`BufferedGzipCipherInputStream\`, and so on. It's the same combinatorial explosion problem **Bridge** solves for two hierarchies, except here it's N optional behaviors piling onto one class.

Decorator exists so each optional behavior is its own small wrapper class implementing the same interface as the object it wraps. You compose exactly the combination you need at runtime by nesting wrappers, with zero new classes required per combination.`,
            coreConcepts: [
                "**Component**: the common interface both the original object and every decorator implement (e.g. `InputStream`).",
                "**Concrete Component**: the base, undecorated object providing the core behavior (e.g. `FileInputStream`).",
                "**Decorator**: an abstract or base class implementing Component, holding a reference to another Component (the one it wraps) and delegating to it.",
                "**Concrete Decorator**: adds its specific behavior before or after delegating to the wrapped Component (e.g. `BufferedInputStream` adds buffering, `GZIPInputStream` adds decompression).",
                "**Same interface in, same interface out**: unlike Adapter, a Decorator never changes the interface — a decorated object can substitute anywhere the original interface is expected."
            ],
            howItWorks: `Every decorator implements the exact same interface as the thing it wraps, and holds a reference to a wrapped instance of that same interface.

Calling a method on the outermost decorator triggers its own logic, then delegates to the wrapped object's same method — which might itself be another decorator, continuing the chain until it reaches the original, undecorated Concrete Component at the center.

Because each layer implements the identical interface, any number of decorators can be stacked in any order, and the client code calling the outermost wrapper doesn't know or care how many layers are underneath.`,
            internalMechanics: `Java's I/O library is the textbook real-world example: \`new BufferedInputStream(new GZIPInputStream(new FileInputStream("file.gz")))\` builds a chain where reading a byte triggers \`BufferedInputStream.read()\`, which delegates to \`GZIPInputStream.read()\` (decompressing), which delegates to \`FileInputStream.read()\` (the actual disk read). All three implement \`InputStream\`, so any of them, alone or combined, can be passed anywhere an \`InputStream\` is expected.

This avoids exactly the subclass explosion that would result from needing \`BufferedGZIPFileInputStream\`, \`BufferedFileInputStream\`, \`GZIPFileInputStream\`, and so on as separate classes for every combination.

The trade-off: debugging requires stepping through N layers of delegation to find where behavior actually originates, and constructing deeply nested decorators can become visually noisy without a builder or factory helper.`,
            analogy: "Layers of clothing: a base t-shirt (Concrete Component) can have a sweater added, then a jacket, then a raincoat — each layer wraps the previous one, adds its own property (warmth, water resistance), and from the outside you're still just wearing 'clothing' that can be put on or taken off in any combination, without needing a single garment manufactured for every combination of t-shirt+sweater+jacket+raincoat."
        },
        mentalModel: "Ask: 'do I need to add optional, combinable behaviors to an object, where subclassing would require one class per combination?' If yes, and the behaviors need to compose (buffering + compression + encryption, any subset, any order), wrap the object in layers that each implement the same interface — that's Decorator. If you're instead trying to make an object's interface match a different one the client expects, that's Adapter, not Decorator.",
        examples: {
            realWorld: [
                "Java's I/O streams: `BufferedInputStream`, `GZIPInputStream`, `CipherInputStream`, and `FileInputStream` (or `ByteArrayInputStream`) all implement `InputStream` and can be layered in any combination — the canonical real-world Decorator example.",
                "Java's `Collections.unmodifiableList(list)`, `synchronizedList(list)`, etc. return decorators implementing the same `List` interface, adding immutability or synchronization without subclassing `ArrayList`.",
                "Web frameworks wrapping an HTTP handler in middleware layers (logging, authentication, rate-limiting, compression) where each middleware implements the same handler interface and delegates to the next — conceptually identical to Decorator even when not called by that name."
            ],
            code: {
                language: "java",
                snippet: "interface Coffee {\n    double getCost();\n    String getDescription();\n}\n\nclass SimpleCoffee implements Coffee {\n    public double getCost() { return 2.00; }\n    public String getDescription() { return \"Coffee\"; }\n}\n\nabstract class CoffeeDecorator implements Coffee {\n    protected final Coffee wrapped;\n    CoffeeDecorator(Coffee wrapped) { this.wrapped = wrapped; }\n}\n\nclass MilkDecorator extends CoffeeDecorator {\n    MilkDecorator(Coffee wrapped) { super(wrapped); }\n    public double getCost() { return wrapped.getCost() + 0.50; }\n    public String getDescription() { return wrapped.getDescription() + \" + Milk\"; }\n}\n\nclass WhipDecorator extends CoffeeDecorator {\n    WhipDecorator(Coffee wrapped) { super(wrapped); }\n    public double getCost() { return wrapped.getCost() + 0.70; }\n    public String getDescription() { return wrapped.getDescription() + \" + Whip\"; }\n}\n\n// Usage: any combination, any order, no new classes needed\nCoffee order = new WhipDecorator(new MilkDecorator(new SimpleCoffee()));\nSystem.out.println(order.getDescription() + \" = $\" + order.getCost());\n// \"Coffee + Milk + Whip = $3.20\"",
                explanation: "Adding a `SoyDecorator` or a `CaramelDecorator` requires exactly one new class each, and every existing decorator automatically composes with it — there's no `SoyMilkWhipCoffee` class to write, because every layer only ever depends on the shared `Coffee` interface."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class Coffee {\n        <<interface>>\n        +getCost() double\n        +getDescription() String\n    }\n    class SimpleCoffee {\n        +getCost() double\n        +getDescription() String\n    }\n    class CoffeeDecorator {\n        <<abstract>>\n        #Coffee wrapped\n    }\n    class MilkDecorator {\n        +getCost() double\n        +getDescription() String\n    }\n    class WhipDecorator {\n        +getCost() double\n        +getDescription() String\n    }\n    Coffee <|.. SimpleCoffee\n    Coffee <|.. CoffeeDecorator\n    CoffeeDecorator <|-- MilkDecorator\n    CoffeeDecorator <|-- WhipDecorator\n    CoffeeDecorator o--> Coffee : wraps",
            caption: "CoffeeDecorator implements the same Coffee interface it wraps; MilkDecorator and WhipDecorator can be layered around SimpleCoffee (or each other) in any combination, all still satisfying the Coffee interface."
        },
        application: {
            whenToUse: ["You need optional, combinable behaviors added to an object at runtime, and the number of combinations makes subclassing impractical.", "You want to add responsibilities to individual objects, not to every instance of a class.", "You're layering cross-cutting concerns (logging, caching, buffering, compression, access-checks) around a core operation."],
            whenNotToUse: ["Only one or two fixed variants ever exist — a couple of subclasses or an if/else branch is simpler than a decorator chain.", "The client needs to know the concrete type or access decorator-specific state — Decorator deliberately hides this behind the shared interface, so extracting decorator-specific data back out is awkward.", "You actually need to change the interface, not just add behavior behind the same one — that's Adapter, not Decorator."],
            comparisons: [
                { vs: "Adapter", note: "Decorator keeps the exact same interface and adds behavior around calls that pass through; Adapter changes the interface, translating calls from one shape to another. If the wrapped object could be substituted anywhere the original interface is expected, it's Decorator; if the client is now calling a different interface entirely, it's Adapter." },
                { vs: "Proxy", note: "Structurally identical (a class implementing an interface, wrapping another instance of it) but the intent differs: Decorator's purpose is adding new behavior/responsibilities; Proxy's purpose is controlling access to the wrapped object (lazy-loading, permission checks, remote calls) without necessarily adding new client-visible behavior." },
                { vs: "Composite", note: "Both are recursive structures of the same interface, but Decorator is a linear chain that wraps exactly one component per layer, while Composite is a branching tree where a node can hold many children — Decorator adds behavior, Composite represents part-whole structure." }
            ],
            advantages: ["Adds behavior without subclassing, avoiding a combinatorial explosion of subclasses for every combination of optional features.", "Behaviors can be composed, added, and removed at runtime, and applied to individual object instances rather than whole classes.", "Each decorator is small and focused, satisfying Single Responsibility better than one class trying to handle every combination."],
            disadvantages: ["Debugging requires tracing through potentially many layers of delegation to find where a behavior actually originates.", "Constructing deeply nested decorator chains can become visually noisy (`new A(new B(new C(new D(x))))`) without a builder/factory to simplify it.", "Because every decorator implements the same interface, it's easy to accidentally wrap the same behavior twice or in a semantically wrong order (e.g. compressing before encrypting vs after, which changes compressibility)."],
            tradeoffs: ["Flexibility vs traceability: the same interface-preserving wrapping that makes decorators composable also makes call chains harder to step through than a single class with an if/else.", "Order sensitivity: decorators often are NOT commutative (encrypt-then-compress behaves very differently from compress-then-encrypt) — the pattern doesn't enforce a correct order, that discipline is on the caller."],
            commonMistakes: [
                "Assuming decorators are always order-independent — many real behaviors (compression, encryption, buffering) genuinely depend on wrapping order and produce wrong or insecure results if reordered.",
                "Confusing Decorator with Adapter because both 'wrap' an object — check whether the interface changed (Adapter) or stayed the same with added behavior (Decorator).",
                "Building a decorator that needs to expose extra methods beyond the shared interface, which breaks substitutability — if client code needs to downcast to a specific decorator type, the abstraction has leaked.",
                "Not handling exceptions/cleanup consistently across layers — e.g. an outer decorator not closing/releasing the wrapped resource if its own added logic throws."
            ]
        },
        practice: {
            think: "Before coding, list the optional behaviors you want to combine and ask whether subclassing would require one class per combination. If the count of combinations grows multiplicatively as you add more optional behaviors, Decorator is the right fit.",
            attempt: "Model a `Notifier` interface with `send(String message)`. Implement a base `EmailNotifier`, then a `SlackDecorator` and an `SmsDecorator` that each add sending through an additional channel while still calling through to whatever `Notifier` they wrap, so any combination can be composed at runtime.",
            hint: "Each decorator implements `Notifier`, wraps another `Notifier`, calls `wrapped.send(message)` first (or last), and then performs its own additional send through its own channel.",
            solution: "```java\ninterface Notifier {\n    void send(String message);\n}\nclass EmailNotifier implements Notifier {\n    public void send(String message) { System.out.println(\"Email: \" + message); }\n}\nabstract class NotifierDecorator implements Notifier {\n    protected final Notifier wrapped;\n    NotifierDecorator(Notifier wrapped) { this.wrapped = wrapped; }\n}\nclass SlackDecorator extends NotifierDecorator {\n    SlackDecorator(Notifier wrapped) { super(wrapped); }\n    public void send(String message) {\n        wrapped.send(message);\n        System.out.println(\"Slack: \" + message);\n    }\n}\nclass SmsDecorator extends NotifierDecorator {\n    SmsDecorator(Notifier wrapped) { super(wrapped); }\n    public void send(String message) {\n        wrapped.send(message);\n        System.out.println(\"SMS: \" + message);\n    }\n}\n\nNotifier notifier = new SlackDecorator(new SmsDecorator(new EmailNotifier()));\nnotifier.send(\"Deployment finished\");\n// sends via Email, then SMS, then Slack — any subset/order composable at runtime\n```",
            explanation: "Every combination of channels (email only, email+SMS, email+SMS+Slack, SMS+Slack without email, etc.) is achievable by nesting decorators differently, with zero new classes — compare this to writing `EmailSmsSlackNotifier`, `EmailSlackNotifier`, `SmsSlackNotifier` etc. by hand as subclasses."
        },
        interviewQuestions: {
            beginner: ["What problem does Decorator solve that plain subclassing doesn't?", "How does a Decorator relate to the interface of the object it wraps?", "Name a real Java class that's a canonical Decorator example."],
            intermediate: ["Why does the order in which you stack decorators sometimes matter (e.g. compression vs encryption)?", "How is Decorator different from Adapter if both involve one class wrapping another?", "How would you avoid deeply nested, hard-to-read decorator construction code in a real codebase?"],
            advanced: ["How would you make a chain of decorators fail safely — e.g. ensure a resource is properly closed even if a decorator in the middle of the chain throws?", "Design a decorator-based request-processing pipeline (logging, auth, rate-limiting, caching) for a web server — what interface would each middleware layer implement, and what ordering constraints exist?", "When would you prefer Decorator over Strategy for adding optional behavior to an object?"],
            followUps: ["What happens if two decorators in the same chain both need to modify the same piece of shared mutable state?", "How would you test an individual decorator in isolation from the specific object it happens to wrap?"]
        },
        videos: [{ title: "Decorator Pattern – Design Patterns (ep 3)", creator: "Christopher Okhravi", url: "https://www.youtube.com/watch?v=GCraGHx6gso" }],
        revisionCheatSheet: [
            "Decorator wraps an object behind the SAME interface and adds behavior — contrast with Adapter, which changes the interface.",
            "Avoids subclass explosion: N optional, combinable behaviors need N decorator classes, not 2^N subclasses.",
            "Canonical Java example: InputStream/BufferedInputStream/GZIPInputStream/CipherInputStream layering.",
            "Decorators are often order-sensitive (encrypt-then-compress != compress-then-encrypt) — the pattern doesn't enforce correct ordering.",
            "Same structural shape as Proxy, but different intent: Decorator adds behavior, Proxy controls access."
        ],
        assessment: {
            questions: [
                { q: "What is the key structural rule of Decorator that distinguishes it from Adapter?", options: ["Decorator always uses inheritance, Adapter always uses composition", "Decorator implements the SAME interface it wraps and adds behavior; Adapter changes the interface to match what the client expects", "Adapter can only wrap final classes", "Decorator requires a factory method, Adapter does not"], correctIndex: 1, explanation: "Decorator preserves the interface (so a decorated object can substitute for the original anywhere); Adapter's whole purpose is translating between two different interfaces." },
                { q: "Why does java.io use Decorator instead of one subclass per stream-feature combination?", options: ["Because Java doesn't support multiple subclassing of streams", "To avoid needing classes like BufferedGZIPCipherInputStream for every combination of buffering/compression/encryption", "Because InputStream is a final class", "Because decorators are faster than subclasses at runtime"], correctIndex: 1, explanation: "Decorator lets each optional stream feature be its own small wrapper class implementing InputStream, composable in any combination, avoiding the combinatorial explosion of subclassing every combination." },
                { q: "Why might stacking decorators in a different order produce different (even incorrect) results?", options: ["Decorators are always commutative, so order never matters", "Some behaviors are order-sensitive — e.g. compressing before encrypting behaves very differently from encrypting before compressing", "Java processes decorators in alphabetical order regardless of nesting", "Decorators cannot be nested more than two levels deep"], correctIndex: 1, explanation: "Decorator doesn't enforce any ordering discipline — it's on the developer to nest layers in the semantically correct order, since many real transformations (compression, encryption) are not commutative." },
                { q: "How does Decorator differ from Proxy given both share the same wrap-an-interface structure?", options: ["They are the same pattern with different names", "Decorator's intent is adding new behavior/responsibilities; Proxy's intent is controlling access (lazy loading, permission checks, remote calls) to the wrapped object", "Proxy can only be used with remote objects", "Decorator cannot implement interfaces, only Proxy can"], correctIndex: 1, explanation: "Structurally these two patterns look nearly identical, but they differ in intent: Decorator layers on new behavior, while Proxy controls or mediates access to the underlying object." }
            ]
        }
    }),
    buildTopic({
        id: "pattern-facade",
        module: "patterns-structural",
        order: 1205,
        title: "Facade",
        track: "Design Pattern",
        category: "Structural",
        prerequisites: ["oop-principles", "components-and-services"],
        relatedTopics: ["pattern-adapter", "pattern-decorator", "clean-architecture-layering"],
        estimatedMinutes: 22,
        theory: {
            definition: `**Facade** provides a single, simplified, unified interface to a set of interfaces in a complex subsystem. It makes that subsystem easier to use without hiding its full power from clients who still need direct access to it.`,
            whyItExists: `A complex subsystem — say, order placement: inventory checks, payment processing, shipment scheduling, notification dispatch — often requires callers to know the correct sequence of several fine-grained calls across several classes just to accomplish one coherent task.

Without Facade, every caller re-implements (and can get wrong) that orchestration, and every caller becomes tightly coupled to the subsystem's internal classes.

Facade exists to give most callers one method that does the right sequence of calls correctly, while the subsystem's individual classes remain available underneath for callers who genuinely need finer control.`,
            coreConcepts: [
                "**Subsystem classes**: the existing, more complex, lower-level classes that do the real work (e.g. `InventoryService`, `PaymentService`, `ShippingService`).",
                "**Facade**: a new class that depends on some or all of the subsystem classes and exposes a small number of high-level methods that internally call the subsystem in the correct sequence.",
                "**No new functionality**: the Facade adds none of its own — every operation it exposes is just a coordinated sequence of calls that were already possible directly against the subsystem.",
                "**Subsystem stays public**: subsystem classes remain directly usable — Facade is an added convenience layer, not a replacement or a restriction."
            ],
            howItWorks: `\`OrderFacade.placeOrder(orderDetails)\` internally calls, in order:

1. \`inventoryService.reserve(items)\`
2. \`paymentService.charge(amount)\`
3. \`shippingService.schedule(address)\`
4. \`notificationService.sendConfirmation(customerId)\`

with correct error handling between steps — for example, releasing the inventory reservation if payment fails.

The calling code (a controller, a UI action handler) calls exactly one method and doesn't need to know these four services exist, what order they must be called in, or how to compensate if step two fails after step one succeeded.`,
            internalMechanics: `The important nuance is what a Facade does *not* do:

- It doesn't restrict access to the subsystem — client code can still call \`paymentService.charge()\` directly for a case the Facade doesn't cover.
- It doesn't add new business logic beyond orchestration (contrast with **Decorator**, which adds genuinely new behavior).
- It doesn't change any subsystem interface (contrast with **Adapter**, which translates between incompatible interfaces).

In layered architectures, a Facade is often exactly what sits at a service-layer boundary: an \`OrderService\` class in a typical Spring application often *is* a Facade over several repositories and lower-level services, giving controllers one coherent entry point per use case instead of requiring controllers to orchestrate multiple repositories themselves.`,
            analogy: "A restaurant's front counter is a Facade over the kitchen: you say 'one cheeseburger meal' and the counter person coordinates the grill station, the fry station, and the drink station behind the scenes in the right order — you don't personally instruct the grill cook, the fry cook, and the register separately, though in principle you could walk into the kitchen and do exactly that."
        },
        mentalModel: "Ask: 'does calling this subsystem correctly require callers to know a specific multi-step sequence across several classes?' If most callers only ever need that one common sequence, wrap it in a Facade method — a single entry point that internally does the orchestration, while leaving the subsystem classes available for the rare caller that needs finer-grained control.",
        examples: {
            realWorld: [
                "A typical Spring `@Service` class (e.g. `OrderService.placeOrder()`) sitting in front of several repositories and lower-level services is a Facade in practice, even when nobody calls it that explicitly.",
                "`javax.faces.context.FacesContext` in JSF is literally named Facade — it provides one simplified access point to numerous underlying request/response/session subsystems.",
                "Compiler front-ends: calling `compile(sourceFile)` hides the internal orchestration of lexing, parsing, semantic analysis, optimization, and code generation stages behind one method."
            ],
            code: {
                language: "java",
                snippet: "// Subsystem classes — each already fully usable on its own\nclass InventoryService {\n    boolean reserve(List<String> items) { System.out.println(\"Reserved: \" + items); return true; }\n    void release(List<String> items) { System.out.println(\"Released: \" + items); }\n}\nclass PaymentService {\n    boolean charge(String customerId, BigDecimal amount) {\n        System.out.println(\"Charged \" + customerId + \": \" + amount);\n        return true;\n    }\n}\nclass ShippingService {\n    void schedule(String address) { System.out.println(\"Shipping scheduled to: \" + address); }\n}\nclass NotificationService {\n    void sendConfirmation(String customerId) { System.out.println(\"Confirmation sent to: \" + customerId); }\n}\n\n// Facade — one entry point that orchestrates the subsystem in the correct order\nclass OrderFacade {\n    private final InventoryService inventory = new InventoryService();\n    private final PaymentService payment = new PaymentService();\n    private final ShippingService shipping = new ShippingService();\n    private final NotificationService notifications = new NotificationService();\n\n    boolean placeOrder(String customerId, List<String> items, BigDecimal amount, String address) {\n        if (!inventory.reserve(items)) return false;\n        if (!payment.charge(customerId, amount)) {\n            inventory.release(items); // compensate on failure\n            return false;\n        }\n        shipping.schedule(address);\n        notifications.sendConfirmation(customerId);\n        return true;\n    }\n}\n\n// Client code: one call, no knowledge of the four subsystems or their required order\nnew OrderFacade().placeOrder(\"cust-1\", List.of(\"sku-42\"), new BigDecimal(\"49.99\"), \"221B Baker St\");",
                explanation: "`OrderFacade` adds no new business capability beyond what `InventoryService`, `PaymentService`, `ShippingService`, and `NotificationService` already offered individually — it only encodes the correct call sequence and failure-compensation logic (releasing inventory if payment fails) in one place instead of every caller having to reimplement it."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class OrderFacade {\n        -InventoryService inventory\n        -PaymentService payment\n        -ShippingService shipping\n        -NotificationService notifications\n        +placeOrder(customerId, items, amount, address) boolean\n    }\n    class InventoryService {\n        +reserve(items) boolean\n        +release(items)\n    }\n    class PaymentService {\n        +charge(customerId, amount) boolean\n    }\n    class ShippingService {\n        +schedule(address)\n    }\n    class NotificationService {\n        +sendConfirmation(customerId)\n    }\n    OrderFacade --> InventoryService\n    OrderFacade --> PaymentService\n    OrderFacade --> ShippingService\n    OrderFacade --> NotificationService",
            caption: "OrderFacade exposes one placeOrder() method to clients and internally coordinates four subsystem services in the correct order — the subsystem classes remain independently callable."
        },
        application: {
            whenToUse: ["Callers need a common, multi-step operation across several subsystem classes, and reimplementing that orchestration at every call site risks inconsistency or bugs.", "You want to reduce coupling between client code (e.g. controllers) and the internals of a complex subsystem.", "You're introducing a cleaner entry point in front of legacy code that's too risky to refactor directly."],
            whenNotToUse: ["The subsystem is already simple enough that a Facade would just be a pass-through with no real orchestration value.", "Different callers need meaningfully different sequences/combinations of subsystem calls — a single Facade method can't serve them all without becoming an overloaded mess of flags and branches.", "You need to actually change the interface of an incompatible class (that's Adapter) or add new behavior to an existing object (that's Decorator) — Facade does neither of those."],
            comparisons: [
                { vs: "Adapter", note: "Facade doesn't change any interface — it just adds a new, simpler one in front of several existing ones. Adapter changes an interface to match what a client already expects, usually for exactly one class, not a whole subsystem." },
                { vs: "Decorator", note: "Facade adds no new functionality — every operation it exposes was already possible by calling the subsystem directly, just simplified into fewer calls. Decorator does add new, genuinely new client-visible behavior around the object it wraps." }
            ],
            advantages: ["Reduces coupling between client code and subsystem internals — clients depend on one simple interface instead of many classes.", "Centralizes correct multi-step orchestration (including compensation/rollback logic) in one place instead of duplicating it at every call site.", "Makes a legacy or complex subsystem easier to adopt without requiring a full refactor of its internals."],
            disadvantages: ["Can become a 'god object' if too much orchestration logic accumulates in one Facade class over time.", "Risks hiding the subsystem's full flexibility if callers only ever interact through the Facade and never learn the subsystem's actual capabilities.", "If the Facade's single method doesn't fit every caller's actual need, teams sometimes bypass it entirely, causing inconsistent usage patterns across the codebase."],
            tradeoffs: ["Simplicity vs flexibility: a Facade method that handles the 90% common case perfectly can become awkward (many optional parameters, boolean flags) if pushed to handle every edge case too — sometimes it's better to leave edge cases to direct subsystem access.", "Convenience vs hidden coupling: a Facade reduces coupling for its callers, but the Facade itself is now coupled to every subsystem class it orchestrates, and changes to subsystem method signatures ripple into the Facade."],
            commonMistakes: [
                "Turning the Facade into a place where actual new business logic accumulates, rather than pure orchestration — that logic usually belongs in the subsystem or in a proper domain service, not the Facade.",
                "Confusing Facade with Adapter — a Facade doesn't need to make anything match an expected interface, it exists purely to reduce the number of calls needed for a common use case.",
                "Building only one giant Facade for an entire application ('SystemFacade') instead of focused facades per use case (`OrderFacade`, `RefundFacade`) — this reintroduces the god-object problem the pattern was meant to avoid.",
                "Forgetting to expose subsystem classes for callers with legitimately different needs, forcing awkward workarounds through a Facade method that wasn't designed for their case."
            ]
        },
        practice: {
            think: "Before coding, write down the exact sequence of subsystem calls (and their failure/rollback handling) that a caller currently has to get right by hand. If that sequence is genuinely common and easy to state as one action ('place an order'), that's your Facade method.",
            attempt: "You have `AuthenticationService.verify(credentials)`, `SessionService.createSession(userId)`, and `AuditLogService.logLogin(userId)` as three separate subsystem classes. Write a `LoginFacade.login(credentials)` that calls them in the correct order and returns a session token, or null on failed authentication (without creating a session or logging a successful login).",
            hint: "Only proceed to `createSession` and `logLogin` if `verify` succeeds; the Facade method should be the single place that knows this ordering.",
            solution: "```java\nclass LoginFacade {\n    private final AuthenticationService auth = new AuthenticationService();\n    private final SessionService sessions = new SessionService();\n    private final AuditLogService audit = new AuditLogService();\n\n    String login(Credentials credentials) {\n        String userId = auth.verify(credentials);\n        if (userId == null) return null; // failed auth — no session, no log\n        String token = sessions.createSession(userId);\n        audit.logLogin(userId);\n        return token;\n    }\n}\n```",
            explanation: "Every login-triggering controller or endpoint calls `loginFacade.login(credentials)` and gets correct behavior automatically — none of them need to know that a session must not be created, nor a login logged, unless authentication actually succeeds. That ordering logic lives in exactly one place."
        },
        interviewQuestions: {
            beginner: ["What is the primary purpose of the Facade pattern?", "Does a Facade add new functionality, or just simplify access to existing functionality?", "Can client code still access the subsystem classes directly when a Facade exists?"],
            intermediate: ["How does Facade reduce coupling between client code and a complex subsystem?", "What's the difference between Facade and Adapter if both involve one class in front of others?", "When would introducing a Facade actually make a codebase harder to maintain?"],
            advanced: ["How would you prevent a Facade from becoming a god-object as a system grows more use cases?", "How would you design multiple, focused Facades for different use cases (e.g. OrderFacade, RefundFacade) sharing the same underlying subsystem, without duplicating orchestration logic across them?", "In a microservices architecture, what's the relationship between an API Gateway and the Facade pattern?"],
            followUps: ["What should happen inside a Facade method if one of several subsystem calls fails partway through — who's responsible for compensation logic?", "How would you unit test a Facade without instantiating all of its real subsystem dependencies?"]
        },
        videos: [{ title: "Facade Pattern – Design Patterns (ep 9)", creator: "Christopher Okhravi", url: "https://www.youtube.com/watch?v=K4FkHVO5iac" }],
        revisionCheatSheet: [
            "Facade provides one simplified interface to a complex subsystem — it adds NO new functionality, only orchestration.",
            "Subsystem classes remain directly accessible; Facade is a convenience layer, not a restriction.",
            "Contrast with Adapter (changes an interface to match expectations) and Decorator (adds genuinely new behavior).",
            "Common real form: a service-layer class (e.g. Spring @Service) orchestrating several repositories/services for one use case.",
            "Watch for: Facade becoming a god-object; new business logic accumulating in the Facade instead of the subsystem."
        ],
        assessment: {
            questions: [
                { q: "Does the Facade pattern add new functionality to a subsystem?", options: ["Yes, it must add at least one new business rule", "No — it only simplifies access by orchestrating existing subsystem calls in the correct order", "Yes, but only for legacy subsystems", "No, and it also prevents direct access to the subsystem"], correctIndex: 1, explanation: "A Facade's defining characteristic is that every operation it exposes was already achievable by calling the subsystem directly — it purely simplifies and orchestrates, adding no new capability." },
                { q: "After introducing OrderFacade, can a caller still call PaymentService.charge() directly?", options: ["No, Facade forbids direct subsystem access by design", "Yes — Facade is a convenience layer; subsystem classes remain independently usable", "Only if PaymentService is marked public", "Only through a separate Adapter"], correctIndex: 1, explanation: "Facade does not restrict or hide the subsystem — it adds a simpler alternative path for common cases while leaving direct access available for callers who need it." },
                { q: "How does Facade differ from Adapter?", options: ["They are identical patterns", "Facade simplifies access to multiple existing interfaces without changing any of them; Adapter changes a single interface to match what a client expects", "Adapter always wraps more than one class; Facade only ever wraps one", "Facade requires subclassing; Adapter never does"], correctIndex: 1, explanation: "Facade's job is orchestration and simplification across a subsystem's existing interfaces, unchanged. Adapter's job is interface translation — making one incompatible interface match another." },
                { q: "A single OrderFacade class has grown to contain pricing rules, tax calculation logic, and fraud-detection heuristics in addition to its original orchestration code. What has likely gone wrong?", options: ["Nothing — this is exactly how Facade is supposed to grow", "The Facade has accumulated genuine business logic that belongs in dedicated services, turning it into a god-object", "The Facade pattern requires exactly this much logic to function correctly", "This means the subsystem classes should be deleted"], correctIndex: 1, explanation: "A Facade should stay limited to orchestration; when substantial business logic (pricing, tax, fraud rules) accumulates inside it, it has drifted from Facade's job into being an overloaded god-object." }
            ]
        }
    }),
    buildTopic({
        id: "pattern-flyweight",
        module: "patterns-structural",
        order: 1206,
        title: "Flyweight",
        track: "Design Pattern",
        category: "Structural",
        prerequisites: ["oop-principles", "immutability"],
        relatedTopics: ["pattern-composite", "pattern-singleton", "scalability-and-performance"],
        estimatedMinutes: 26,
        theory: {
            definition: `**Flyweight** reduces the memory footprint of a large number of fine-grained objects by sharing common, immutable state (**intrinsic state**) across them, while state that varies per use (**extrinsic state**) is kept outside the shared object and passed in whenever it's needed.`,
            whyItExists: `Some systems need to represent huge numbers of similar objects — every character glyph in a text document, every tree in a forest-rendering engine, every tile on a game map. Naively creating one full object per instance, with all its data duplicated, can exhaust memory once the count reaches into the millions.

Flyweight exists because much of that per-instance data is actually identical across many instances — the shape of the letter 'a' is the same everywhere it appears; a tree species's mesh and texture is the same for every tree of that species. Separating that shared, immutable part from the per-instance part (position, color, size) lets you create millions of logical instances while allocating the expensive shared data only once per distinct variant.`,
            coreConcepts: [
                "**Intrinsic state**: data that is shared and identical across many instances, stored once inside the Flyweight object itself, and must be immutable so sharing it is safe.",
                "**Extrinsic state**: data that varies per use or context (e.g. position, color) and is NOT stored in the Flyweight — it's supplied by the client each time an operation is invoked.",
                "**Flyweight Factory**: a component that manages a pool of already-created Flyweights, returning an existing shared instance for a given intrinsic-state key instead of creating a new one, typically backed by a `Map`.",
                "**Client responsibility**: the client tracks and supplies extrinsic state — Flyweight moves complexity from 'store everything on the object' to 'the client passes in what varies, at call time.'"
            ],
            howItWorks: `A \`CharacterGlyph\` Flyweight stores only the intrinsic state: font family, font size, and the glyph's shape data for one particular character (e.g. 'a' in Arial 12pt).

A \`GlyphFactory\` maintains a \`Map<GlyphKey, CharacterGlyph>\` and returns the same shared \`CharacterGlyph\` instance for every occurrence of the character 'a' in Arial 12pt, anywhere in a document — creating a new one only the first time that exact combination is requested.

When rendering the document, the client (the text layout engine) calls \`glyph.render(x, y, color)\` for each occurrence, passing in the extrinsic state (position, color) that's different for every occurrence, even though they all share the exact same \`CharacterGlyph\` object underneath.`,
            internalMechanics: `Java's own \`Integer.valueOf(int)\` — and by extension autoboxing of small \`int\` literals, and the compile-time behavior behind \`Integer i = 100;\` — is a built-in Flyweight. The JVM caches \`Integer\` instances for values -128 to 127 in a static array (\`IntegerCache\`), so \`Integer.valueOf(100) == Integer.valueOf(100)\` is \`true\` (same shared object) while \`Integer.valueOf(200) == Integer.valueOf(200)\` is typically \`false\` (each call allocates a new object outside the cached range). This is a direct, observable consequence of Flyweight sharing being scoped only to a specific, bounded range of intrinsic values.

The correctness requirement that makes sharing safe is **immutability**: because many logically different "uses" share the literal same object reference, that object must never be mutated after creation, or a change made on behalf of one use would corrupt every other use sharing it.`,
            analogy: "A print shop keeps one master stencil per letter of the alphabet (intrinsic state — the shape is identical no matter how many times you use it) rather than carving a brand-new stencil every time you need to stamp another 'a' onto a page. Each stamp impression can be placed at a different position, in different ink color (extrinsic state, supplied at the moment of stamping) — but the stencil itself, the expensive shared part, is made once and reused indefinitely."
        },
        mentalModel: "Ask: 'am I creating a huge number of objects where a lot of the data inside each one is actually identical across many of them?' If so, split each object's data into the part that's truly shared and immutable (intrinsic — store once, share) and the part that varies per instance (extrinsic — pass in at call time, don't store in the shared object). If nothing is actually shareable/immutable across instances, Flyweight doesn't apply — you'd just be adding complexity for no memory savings.",
        examples: {
            realWorld: [
                "Text editors and typesetting engines: one shared glyph object per (character, font, size) combination, reused across every occurrence in a document, with position/color passed in as extrinsic state at render time.",
                "Java's `Integer.valueOf(int)` caching values from -128 to 127 in a static array — the classic built-in Flyweight in the JDK, directly affecting `==` comparison behavior for boxed integers in that range.",
                "Game engines rendering forests or crowds: one shared 3D mesh/texture per tree species or character model (intrinsic), with each individual tree's or NPC's position, rotation, and animation state passed in separately (extrinsic) for each draw call."
            ],
            code: {
                language: "java",
                snippet: "// Intrinsic state lives inside the Flyweight — shared, immutable\nfinal class CharacterGlyph {\n    private final char symbol;   // intrinsic\n    private final String font;   // intrinsic\n    private final int size;      // intrinsic\n    // In a real system this would also hold expensive shape/outline data\n\n    CharacterGlyph(char symbol, String font, int size) {\n        this.symbol = symbol; this.font = font; this.size = size;\n    }\n\n    // Extrinsic state (x, y, color) is passed in per call, never stored here\n    void render(int x, int y, String color) {\n        System.out.println(\"Render '\" + symbol + \"' (\" + font + \" \" + size + \") at (\"\n            + x + \",\" + y + \") in \" + color);\n    }\n}\n\n// Flyweight Factory — pools and reuses shared instances\nclass GlyphFactory {\n    private final Map<String, CharacterGlyph> pool = new HashMap<>();\n\n    CharacterGlyph getGlyph(char symbol, String font, int size) {\n        String key = symbol + \"_\" + font + \"_\" + size;\n        return pool.computeIfAbsent(key, k -> new CharacterGlyph(symbol, font, size));\n    }\n}\n\n// Usage: rendering \"aaa\" reuses ONE CharacterGlyph instance for all three occurrences\nGlyphFactory factory = new GlyphFactory();\nCharacterGlyph a1 = factory.getGlyph('a', \"Arial\", 12);\nCharacterGlyph a2 = factory.getGlyph('a', \"Arial\", 12);\nSystem.out.println(a1 == a2); // true — same shared flyweight instance\na1.render(10, 20, \"black\");\na2.render(30, 20, \"red\");     // same glyph object, different extrinsic state per call",
                explanation: "`a1 == a2` is `true` because `GlyphFactory` returned the identical pooled instance for the same intrinsic key ('a', Arial, 12) — a document with 100,000 occurrences of the letter 'a' in that font/size allocates exactly one `CharacterGlyph`, not 100,000, while position and color still differ correctly per occurrence via the extrinsic parameters to `render()`."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class CharacterGlyph {\n        -char symbol\n        -String font\n        -int size\n        +render(x, y, color)\n    }\n    class GlyphFactory {\n        -Map~String,CharacterGlyph~ pool\n        +getGlyph(symbol, font, size) CharacterGlyph\n    }\n    class Client {\n        +renderDocument()\n    }\n    GlyphFactory --> CharacterGlyph : creates and pools\n    Client --> GlyphFactory : requests glyphs\n    Client ..> CharacterGlyph : passes extrinsic state (x, y, color) per call",
            caption: "GlyphFactory pools CharacterGlyph instances keyed by intrinsic state (symbol, font, size); the Client supplies extrinsic state (position, color) at each render() call rather than it being stored on the shared Flyweight."
        },
        application: {
            whenToUse: ["You need to create a very large number of objects, and profiling/estimation shows memory is a real constraint.", "A significant portion of each object's state is identical across many instances and can be made immutable.", "The per-instance varying state (extrinsic) can cleanly be separated out and supplied by the client at the point of use."],
            whenNotToUse: ["Object counts are modest, or the objects don't actually share meaningful state — introducing Flyweight then adds complexity for no memory benefit.", "The 'shared' state you'd want to cache actually needs to be mutable per instance — Flyweight's safety depends on intrinsic state being immutable.", "The added complexity of threading extrinsic state through every method call outweighs the memory saved, especially if memory was never actually a bottleneck (premature optimization)."],
            comparisons: [
                { vs: "Singleton", note: "Singleton ensures exactly one instance of a class exists application-wide; Flyweight pools potentially many distinct shared instances (one per distinct intrinsic-state combination), not necessarily just one — Flyweight is about sharing per-variant, not enforcing global uniqueness." },
                { vs: "Object pooling (in general)", note: "Generic object pools reuse mutable objects to avoid allocation/GC cost and typically hand out an exclusive, temporarily-owned instance; Flyweight instances are immutable and safely shared concurrently by many logical 'uses' at once, never exclusively owned." }
            ],
            advantages: ["Can produce dramatic memory savings when object counts are huge and much of their state is genuinely shared.", "Centralizes creation of shared instances in a Factory, making it easy to guarantee correct caching/reuse.", "Because intrinsic state is immutable, shared Flyweight instances are inherently thread-safe to read concurrently."],
            disadvantages: ["Adds real complexity: code must be restructured to separate intrinsic from extrinsic state and thread extrinsic state through every relevant method call.", "If applied where sharing wasn't actually needed, it's pure overhead with no benefit — a form of premature optimization.", "Debugging can be confusing when many logical 'objects' turn out to be the same shared instance under the hood, especially around identity comparisons (==) or accidental mutation attempts."],
            tradeoffs: ["Memory savings vs code complexity: Flyweight trades a simpler 'one full object per instance' model for a more complex 'shared immutable core + externally supplied per-use state' model — only worth it when the memory savings are actually significant.", "CPU vs memory: computing/looking up the correct shared Flyweight from a factory (hashing, map lookup) costs some CPU time in exchange for avoiding much larger memory allocation — usually a good trade at scale, but adds overhead at small scale."],
            commonMistakes: [
                "Accidentally storing extrinsic (per-use) state inside the Flyweight object, which corrupts every other use sharing that instance the moment one caller's context changes.",
                "Mutating a Flyweight instance after creation, breaking every other logical 'user' of that shared object silently.",
                "Applying Flyweight where the object count or shared-data ratio doesn't actually justify it, adding factory/lookup complexity for negligible memory benefit.",
                "Confusing Flyweight with plain caching — Flyweight specifically separates shared intrinsic state from per-use extrinsic state passed at call time, not just 'reuse an object instead of recreating it.'"
            ]
        },
        practice: {
            think: "Before coding, list every field your object currently has, and mark each one as either 'identical across many instances' (intrinsic — a candidate to share) or 'different per use' (extrinsic — must be passed in, not stored). If almost every field is extrinsic, Flyweight won't help much here.",
            attempt: "Model a game map where thousands of `Tree` objects need to be rendered, but there are only 5 distinct tree species (each with an expensive, identical mesh + texture per species). Design a `TreeType` Flyweight (species-level, intrinsic) and a `Tree` (per-instance, holding just x/y/species reference) so the mesh/texture data is allocated only 5 times no matter how many trees exist.",
            hint: "`TreeType` holds mesh + texture (intrinsic, immutable) and a `render(x, y)` method; a `TreeTypeFactory` pools `TreeType` instances by species name; `Tree` holds only x, y, and a reference to its shared `TreeType`, delegating rendering to it.",
            solution: "```java\nfinal class TreeType { // Flyweight — one per species\n    private final String species;\n    private final String meshData;   // expensive, shared, immutable\n    private final String textureData; // expensive, shared, immutable\n    TreeType(String species, String meshData, String textureData) {\n        this.species = species; this.meshData = meshData; this.textureData = textureData;\n    }\n    void render(int x, int y) {\n        System.out.println(\"Render \" + species + \" at (\" + x + \",\" + y + \")\");\n    }\n}\nclass TreeTypeFactory {\n    private final Map<String, TreeType> pool = new HashMap<>();\n    TreeType get(String species, String mesh, String texture) {\n        return pool.computeIfAbsent(species, s -> new TreeType(s, mesh, texture));\n    }\n}\nclass Tree { // holds only extrinsic state + a reference to the shared Flyweight\n    private final int x, y;\n    private final TreeType type;\n    Tree(int x, int y, TreeType type) { this.x = x; this.y = y; this.type = type; }\n    void render() { type.render(x, y); }\n}\n```",
            explanation: "A forest of 500,000 `Tree` objects allocates only 5 `TreeType` instances total (one per species) no matter how many trees exist, because every `Tree` holds a reference to a shared, pooled `TreeType` rather than its own copy of the mesh/texture data — the per-tree memory cost drops to just an (x, y) pair and a reference."
        },
        interviewQuestions: {
            beginner: ["What is intrinsic state versus extrinsic state in the Flyweight pattern?", "Why must intrinsic (shared) state be immutable in a Flyweight?", "What role does the Flyweight Factory play?"],
            intermediate: ["Why does Integer.valueOf(100) == Integer.valueOf(100) return true, but Integer.valueOf(200) == Integer.valueOf(200) often return false?", "How would you decide whether a piece of state belongs in a Flyweight (intrinsic) or should be passed by the client (extrinsic)?", "What happens if a Flyweight instance is accidentally mutated after being shared across many uses?"],
            advanced: ["How would you make a Flyweight factory thread-safe under highly concurrent creation requests without serializing all lookups behind one lock?", "At what point does the CPU/lookup overhead of a Flyweight factory outweigh the memory it saves — how would you measure this in a real system?", "How does Flyweight's sharing model interact with garbage collection — could a Flyweight pool itself become a memory leak if entries are never evicted?"],
            followUps: ["What would go wrong if you stored a Tree's (x, y) position inside the shared TreeType instead of inside Tree?", "How is Flyweight different from a generic object pool used to avoid GC pressure on mutable objects?"]
        },
        videos: [{ title: "The Flyweight Pattern Explained and Implemented in Java | Structural Design Patterns | Geekific", creator: "Geekific", url: "https://www.youtube.com/watch?v=qscOsQV-K14" }],
        revisionCheatSheet: [
            "Intrinsic state = shared, immutable, stored once inside the Flyweight. Extrinsic state = varies per use, supplied by the client at call time, never stored in the Flyweight.",
            "Flyweight Factory pools instances keyed by intrinsic state, returning existing shared instances instead of creating duplicates.",
            "Built-in Java example: Integer.valueOf() caches -128..127, making == true for cached values but not outside that range.",
            "Correctness depends entirely on immutability of intrinsic state — mutating a shared Flyweight corrupts every other use of it.",
            "Only worth the complexity when object counts are large AND a real portion of state is genuinely shareable — otherwise it's premature optimization."
        ],
        assessment: {
            questions: [
                { q: "What is the key difference between intrinsic and extrinsic state in the Flyweight pattern?", options: ["Intrinsic state is stored on the client; extrinsic state is stored on the Flyweight", "Intrinsic state is shared, immutable, and stored once inside the Flyweight; extrinsic state varies per use and is supplied by the client at call time", "There is no meaningful difference, both terms mean the same thing", "Intrinsic state is always numeric, extrinsic state is always a string"], correctIndex: 1, explanation: "Flyweight's entire mechanism depends on this separation: shared immutable data lives once inside the Flyweight (intrinsic), while per-use varying data is passed in by the caller each time (extrinsic), never stored on the shared object." },
                { q: "Why must a Flyweight's intrinsic state be immutable?", options: ["Java requires all cached objects to be immutable by law", "Because many logically different uses share the exact same object reference — mutating it would corrupt every other use sharing it", "Immutability makes the factory's HashMap lookups faster", "It isn't actually required, just a stylistic convention"], correctIndex: 1, explanation: "Since a single Flyweight instance is shared across many logical uses simultaneously, any mutation would silently affect all of them — immutability is what makes safe sharing possible." },
                { q: "In Java, why does `Integer.valueOf(100) == Integer.valueOf(100)` return true while `Integer.valueOf(200) == Integer.valueOf(200)` typically returns false?", options: ["200 is not a valid int value in Java", "The JVM's IntegerCache only pools/shares Integer instances for values -128 to 127; values outside that range allocate new objects each time", "== always returns false for any Integer comparison", "valueOf() is deprecated and behaves inconsistently"], correctIndex: 1, explanation: "This is Java's built-in Flyweight: IntegerCache shares Integer instances only within a bounded range (-128 to 127), so equality by reference (==) holds only inside that cached range." },
                { q: "A team applies Flyweight to a system that only ever creates a few hundred objects, most of which have entirely unique data. What is the likely outcome?", options: ["Significant memory savings as expected", "Added code complexity (factory, intrinsic/extrinsic separation) with little to no real memory benefit — a case of premature optimization", "Automatic thread-safety improvements regardless of data volume", "The pattern will fail to compile because Flyweight requires millions of objects"], correctIndex: 1, explanation: "Flyweight's benefit comes from significant, genuine sharing across large object counts; applying it where objects are few and mostly unique adds complexity without a meaningful memory payoff." }
            ]
        }
    }),
    buildTopic({
        id: "pattern-proxy",
        module: "patterns-structural",
        order: 1207,
        title: "Proxy",
        track: "Design Pattern",
        category: "Structural",
        prerequisites: ["oop-principles", "interfaces-abstraction-encapsulation-polymorphism"],
        relatedTopics: ["pattern-decorator", "pattern-facade", "caching-strategies", "security-fundamentals"],
        estimatedMinutes: 27,
        theory: {
            definition: `**Proxy** provides a surrogate — a placeholder object that implements the same interface as a real subject. It controls access to that real object, deciding whether, when, and how calls actually reach it.`,
            whyItExists: `Sometimes you need to interpose logic between a client and the real object it calls — deferring expensive creation until it's actually needed, checking permissions before letting a call through, forwarding a call across a network boundary, or serving a cached result instead of recomputing one. Ideally this happens without changing a single line of the client's code or the real object's own implementation.

**Proxy exists so that interposed logic lives in one separate class**, implementing the exact same interface as the real object. The client stays completely unaware whether it's talking to the real thing or to a stand-in that controls access to it.`,
            coreConcepts: [
                "**Subject**: the common interface both the `RealSubject` and the `Proxy` implement — this is what the client actually depends on.",
                "**RealSubject**: the real, often expensive-to-create or access-restricted object that does the actual work.",
                "**Proxy**: implements `Subject`, holds a reference to (or knows how to create) a `RealSubject`, and adds a control step — lazy creation, access check, network hop, or cache lookup — before or instead of delegating to it.",
                "**Four classic variants**: Virtual Proxy (defers expensive creation), Protection Proxy (checks permissions), Remote Proxy (stands in for an object on another process/machine), and Caching Proxy (returns a cached result instead of recomputing)."
            ],
            howItWorks: `The client holds a reference typed as the \`Subject\` interface, e.g. \`Image image = new VirtualImageProxy("large_photo.jpg")\`. What happens next depends on which classic variant the Proxy is playing:

| Variant | What it controls | Example |
|---|---|---|
| **Virtual Proxy** | Defers expensive object creation until the first real use | Loads a full-resolution image from disk only when \`display()\` is actually called, not at construction |
| **Protection Proxy** | Checks permissions before letting a call through | Verifies \`currentUser.hasPermission(...)\` before delegating a \`delete()\` call |
| **Remote Proxy** | Stands in locally for an object that actually lives elsewhere | An RMI or gRPC client stub that marshals a call across the network |
| **Caching Proxy** | Returns a cached result instead of recomputing or refetching | Serves a previously computed answer for the same query parameters |

For a Virtual Proxy, calling \`image.display()\` checks whether the real, expensive \`RealImage\` has been loaded yet. If not, it loads it now — paying the cost only on first actual use — then delegates \`display()\` to it. Subsequent calls delegate directly, since the \`RealImage\` is already loaded.

A Protection Proxy instead checks \`currentUser.hasPermission(...)\` before delegating, throwing or rejecting the call if the check fails — without the \`RealSubject\` needing any awareness of permissions at all.`,
            internalMechanics: `Java has direct, built-in support for a general-purpose proxy mechanism: **\`java.lang.reflect.Proxy\`** (paired with an \`InvocationHandler\`) can generate a proxy class implementing a given set of interfaces at runtime, routing every method call through \`invocationHandler.invoke(proxy, method, args)\`.

This is exactly how Spring's declarative \`@Transactional\` support and many mocking frameworks work. The framework generates a dynamic proxy implementing your interface and inserts transaction-boundary logic (or a mock's recorded behavior) around calls to the real implementation — without you writing a proxy class by hand for every interface.

This is a real, load-bearing production use of the Proxy pattern, distinct from writing one proxy class manually per Subject as in the classic GoF examples.`,
            analogy: "A company receptionist is a Protection/Virtual Proxy for the CEO: visitors interact with the receptionist using the same 'request a meeting' interface they'd use with the CEO directly, but the receptionist decides whether the request is legitimate enough to actually reach the CEO (protection), and doesn't wake the CEO up before it's actually necessary (virtual/lazy) — the visitor experiences the same interface either way, unaware of exactly how much gatekeeping happened."
        },
        mentalModel: "Ask: 'do I need to interpose control over how/when/whether a call reaches a real object, without changing the client's code or the real object's implementation?' If it's about deferring expensive creation, checking permissions, crossing a process boundary, or serving cached data — that's Proxy. If instead you're adding genuinely new client-visible behavior on top of an object (not controlling access to it), that's Decorator, even though the code shape looks nearly identical.",
        examples: {
            realWorld: [
                "Virtual Proxy: an image gallery UI that shows a placeholder immediately and only loads the actual full-resolution image bytes from disk the first time it's actually scrolled into view.",
                "Protection Proxy: a repository wrapper that checks `currentUser.hasRole(\"ADMIN\")` before allowing a `delete()` call to reach the real repository implementation.",
                "Remote Proxy: RMI (Remote Method Invocation) and gRPC-generated client stubs act as local proxies standing in for an object that actually executes in a different process or machine, marshalling the call across the network transparently.",
                "Java's `java.lang.reflect.Proxy` and libraries built on it (Spring's `@Transactional` AOP proxies, Mockito's mocks) generate dynamic proxies at runtime that intercept every interface method call through an `InvocationHandler`."
            ],
            code: {
                language: "java",
                snippet: "interface Image {\n    void display();\n}\n\nclass RealImage implements Image {\n    private final String filename;\n    RealImage(String filename) {\n        this.filename = filename;\n        loadFromDisk(); // expensive — happens at construction\n    }\n    private void loadFromDisk() {\n        System.out.println(\"Loading \" + filename + \" from disk (expensive)\");\n    }\n    public void display() {\n        System.out.println(\"Displaying \" + filename);\n    }\n}\n\n// Virtual Proxy: defers creating the expensive RealImage until display() is actually called\nclass VirtualImageProxy implements Image {\n    private final String filename;\n    private RealImage realImage; // null until first real use\n\n    VirtualImageProxy(String filename) { this.filename = filename; }\n\n    public void display() {\n        if (realImage == null) {\n            realImage = new RealImage(filename); // lazy load, only when needed\n        }\n        realImage.display();\n    }\n}\n\n// Client code — identical whether it holds a RealImage or a VirtualImageProxy\nImage image = new VirtualImageProxy(\"large_photo.jpg\");\nSystem.out.println(\"Proxy created — no disk load has happened yet\");\nimage.display(); // only now does the expensive load actually occur",
                explanation: "The client never sees `RealImage` directly and doesn't know whether it triggered an immediate load or a deferred one — `VirtualImageProxy` implements the exact same `Image` interface, so it's a drop-in substitute that adds lazy-loading control without the client or `RealImage` changing at all."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class Image {\n        <<interface>>\n        +display()\n    }\n    class RealImage {\n        -String filename\n        +display()\n    }\n    class VirtualImageProxy {\n        -String filename\n        -RealImage realImage\n        +display()\n    }\n    Image <|.. RealImage\n    Image <|.. VirtualImageProxy\n    VirtualImageProxy --> RealImage : creates lazily",
            caption: "VirtualImageProxy implements the same Image interface as RealImage and controls exactly when the expensive RealImage is created — the client is unaware which one it's holding."
        },
        application: {
            whenToUse: ["Object creation is expensive and should be deferred until actually needed (Virtual Proxy).", "Access to an object must be checked/restricted based on caller identity or permissions (Protection Proxy).", "The real object lives across a process or network boundary and calls need to be transparently marshalled to it (Remote Proxy).", "Repeated calls with the same parameters can safely return a cached result instead of recomputing (Caching Proxy)."],
            whenNotToUse: ["The object is cheap to create and always accessible — adding a Proxy layer is unnecessary indirection with no payoff.", "You actually want to add new, genuinely different client-visible behavior rather than control access — that's Decorator's job, not Proxy's.", "The access-control logic is simple enough to belong directly in the RealSubject or an existing security layer (e.g. framework-level authorization) rather than a bespoke Proxy class."],
            comparisons: [
                { vs: "Decorator", note: "Identical structure (a class implementing the same interface it wraps), but different intent: Proxy controls access to the wrapped object (lazy loading, permission checks, remote calls, caching); Decorator adds new behavior/responsibilities on top of the wrapped object. A useful test: does this wrapper ever refuse or defer the call outright? If so, it's leaning Proxy." },
                { vs: "Facade", note: "Proxy implements the exact same single interface as the one real object it controls access to; Facade introduces a new, different, simplified interface in front of multiple different subsystem classes — Proxy is 1-to-1 with the same interface, Facade is many-to-one with a new interface." }
            ],
            advantages: ["Adds access control, laziness, caching, or remoting without the client or RealSubject needing any awareness of it.", "Client code is fully substitutable — a Proxy can be swapped in for the real object anywhere the interface is expected.", "Concerns like permission-checking or lazy-loading are isolated into a focused class instead of scattered through the RealSubject's own logic."],
            disadvantages: ["Adds a layer of indirection that can obscure what's really happening on a given call (is this hitting the real object, a cache, or being denied?).", "A poorly implemented Proxy can silently change behavior the client didn't expect (e.g. returning stale cached data) if its control logic has bugs.", "Writing one hand-crafted Proxy class per interface can be repetitive — this is exactly the gap `java.lang.reflect.Proxy` dynamic proxies fill for many interfaces at once."],
            tradeoffs: ["Transparency vs control: Proxy's entire value is being an invisible stand-in, but that same invisibility means bugs in the Proxy's control logic (a caching bug, a lazy-load race condition) are harder to spot because the client has no reason to suspect it isn't talking to the real object.", "Hand-written Proxy classes vs `java.lang.reflect.Proxy` dynamic proxies: hand-written proxies are simple to read and debug but require one class per Subject interface; dynamic proxies scale to many interfaces via one `InvocationHandler` but add a layer of reflection-based indirection that's harder to step through in a debugger."],
            commonMistakes: [
                "Implementing a caching Proxy without considering cache invalidation, so callers silently receive stale data indefinitely.",
                "Building a Virtual Proxy that isn't thread-safe around its lazy-initialization check, causing the expensive RealSubject to be constructed more than once under concurrent access.",
                "Confusing Proxy with Decorator — if the wrapper's purpose is adding new behavior rather than controlling/gatekeeping access, Decorator is the more accurate pattern name.",
                "Putting business logic (not just access-control/laziness/caching/remoting concerns) inside a Proxy, blurring its single responsibility and making it harder to reason about."
            ]
        },
        practice: {
            think: "Before coding, name which classic Proxy variant you actually need (Virtual, Protection, Remote, or Caching) — this tells you exactly what control logic belongs in the Proxy versus what stays purely in the RealSubject.",
            attempt: "Implement a Protection Proxy for a `DocumentRepository` interface with a `delete(String docId)` method, so that only a `Proxy` constructed with an \"ADMIN\" role can actually reach the real repository's delete; any other role should throw a `SecurityException` without the RealSubject ever being called.",
            hint: "`ProtectedDocumentRepository implements DocumentRepository`, holds a `DocumentRepository real` and a `String userRole`; `delete()` checks the role first and only then delegates.",
            solution: "```java\ninterface DocumentRepository {\n    void delete(String docId);\n}\nclass RealDocumentRepository implements DocumentRepository {\n    public void delete(String docId) { System.out.println(\"Deleted: \" + docId); }\n}\nclass ProtectedDocumentRepository implements DocumentRepository {\n    private final DocumentRepository real;\n    private final String userRole;\n    ProtectedDocumentRepository(DocumentRepository real, String userRole) {\n        this.real = real; this.userRole = userRole;\n    }\n    public void delete(String docId) {\n        if (!\"ADMIN\".equals(userRole)) {\n            throw new SecurityException(\"Only ADMIN can delete documents\");\n        }\n        real.delete(docId);\n    }\n}\n```",
            explanation: "`RealDocumentRepository` never needs to know anything about roles or permissions — that concern lives entirely inside `ProtectedDocumentRepository`, which implements the identical `DocumentRepository` interface so client code that only ever calls `repository.delete(docId)` works correctly whether it's given the real repository directly (in a trusted internal context) or the protection proxy (in a context where the caller's role must be checked)."
        },
        interviewQuestions: {
            beginner: ["What is the core purpose of the Proxy pattern?", "Name the four classic Proxy variants and what each one controls.", "How does a client tell the difference between talking to a RealSubject and a Proxy?"],
            intermediate: ["How is Proxy different from Decorator if both wrap an object behind the same interface?", "How does java.lang.reflect.Proxy let frameworks like Spring implement @Transactional without hand-written proxy classes per interface?", "What thread-safety issue can arise in a Virtual Proxy's lazy-initialization logic, and how would you fix it?"],
            advanced: ["How would you design a Caching Proxy that correctly handles cache invalidation when the underlying data changes?", "Design a Remote Proxy for a microservice client — what belongs in the proxy (retries, timeouts, serialization) versus in the real service call?", "What are the risks of stacking multiple proxies (e.g. a caching proxy wrapping a protection proxy wrapping the real subject), and how would you reason about their combined behavior?"],
            followUps: ["What would go wrong if two threads called display() on the same VirtualImageProxy concurrently before the RealImage was loaded?", "How would you unit test a Protection Proxy's access-denial path without needing a real, expensive RealSubject?"]
        },
        videos: [{ title: "Proxy Pattern – Design Patterns (ep 10)", creator: "Christopher Okhravi", url: "https://www.youtube.com/watch?v=NwaabHqPHeM" }],
        revisionCheatSheet: [
            "Proxy implements the same interface as a RealSubject and controls access to it (create, permit, forward, or cache).",
            "Four classic variants: Virtual (lazy creation), Protection (permission checks), Remote (cross-process/network stand-in), Caching (serve cached results).",
            "Same structural shape as Decorator, different intent: Proxy controls access, Decorator adds new behavior.",
            "java.lang.reflect.Proxy + InvocationHandler generate dynamic proxies at runtime — powers Spring @Transactional, Mockito mocks, etc.",
            "Watch for: unsynchronized lazy-init races in Virtual Proxy, stale data in Caching Proxy without invalidation."
        ],
        assessment: {
            questions: [
                { q: "What is the defining intent of the Proxy pattern?", options: ["Adding new, genuinely different behavior to an object", "Providing a surrogate that controls access to a real object — creation timing, permissions, remote location, or caching", "Simplifying a complex subsystem into one interface", "Converting one interface into another the client expects"], correctIndex: 1, explanation: "Proxy's defining purpose is controlling access to a real object — whether that's deferring expensive creation, checking permissions, crossing a network boundary, or serving cached results — while implementing the same interface as that real object." },
                { q: "Which classic Proxy variant defers creation of an expensive object until it's actually needed?", options: ["Protection Proxy", "Remote Proxy", "Virtual Proxy", "Caching Proxy"], correctIndex: 2, explanation: "Virtual Proxy specifically defers the expensive construction of the RealSubject until the first call that actually requires it, avoiding the cost when the object might never be used." },
                { q: "How does Proxy differ from Decorator given both implement the same interface as what they wrap?", options: ["They are the same pattern with different names", "Proxy's intent is controlling access (permission, laziness, remoting, caching); Decorator's intent is adding new client-visible behavior/responsibilities", "Decorator can only wrap remote objects; Proxy cannot", "Proxy always requires reflection; Decorator never does"], correctIndex: 1, explanation: "The structures are nearly identical, but the design intent differs: a Proxy exists to gatekeep or mediate access to the real object, while a Decorator exists to layer additional behavior on top of it." },
                { q: "What powers Spring's @Transactional support and many mocking frameworks under the hood, letting them intercept interface method calls without a hand-written proxy class per interface?", options: ["The Adapter pattern applied to bytecode", "java.lang.reflect.Proxy combined with an InvocationHandler, generating dynamic proxy classes at runtime", "Java's garbage collector", "The Singleton pattern"], correctIndex: 1, explanation: "java.lang.reflect.Proxy generates a proxy class implementing given interfaces at runtime, routing every method call through an InvocationHandler.invoke() — exactly how frameworks like Spring implement declarative behavior (like transactions) around plain interfaces." }
            ]
        }
    })
];
