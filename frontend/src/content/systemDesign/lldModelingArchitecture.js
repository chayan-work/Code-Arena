import { buildTopic } from "./schema";

export const topics = [
    buildTopic({
        id: "uml-diagrams",
        module: "lld-modeling-architecture",
        order: 901,
        title: "UML Diagrams",
        track: "LLD",
        prerequisites: ["oop-principles"],
        relatedTopics: ["domain-modeling", "relationships-and-cardinality", "interfaces-abstraction-encapsulation-polymorphism"],
        estimatedMinutes: 35,
        theory: {
            definition: `**UML (Unified Modeling Language)** is a standardized set of diagram notations for visualizing the static structure and dynamic behavior of an object-oriented system.

It gives engineers a shared vocabulary of boxes, arrows, and symbols, so a design can be communicated precisely without every reviewer having to read the code line by line.`,
            whyItExists: `Before a single class gets written, a design has to survive a conversation — with a reviewer, an interviewer, or a teammate six months from now. Prose descriptions of "who calls whom" and "what owns what" are ambiguous and drift out of sync with intent over time.

UML exists because a small set of agreed-upon symbols — a diamond means ownership, a triangle means inheritance, an open arrowhead means an async call — lets two engineers who have never spoken agree on exactly what a design means. In interviews, it's the fastest way to prove a design is coherent before writing any code.`,
            coreConcepts: [
                "**Visibility symbols** in a class diagram: `+` public, `-` private, `#` protected, `~` package-private — placed before each attribute/method name inside the class box's second (attributes) and third (methods) compartments.",
                "**Association** (plain solid line): two classes know about and use each other, with no ownership implied — e.g. `Student -- Course`.",
                "**Aggregation** (hollow/open diamond at the owner end): a whole-part relationship where the part can exist independently and outlive the whole — e.g. `Department o-- Employee`.",
                "**Composition** (filled/solid diamond at the owner end): a whole-part relationship where the part's lifecycle is bound to the whole — e.g. `House *-- Room`.",
                "**Inheritance / generalization** (solid line, hollow unfilled triangle pointing at the parent): `Dog --|> Animal` reads 'Dog is-a Animal'.",
                "**Realization** / interface implementation (dashed line, hollow triangle pointing at the interface): `PaymentService ..|> Payable` reads 'PaymentService implements Payable'.",
                "**Sequence diagram**: vertical lifelines represent objects over time; a rectangle on a lifeline is an `activation bar` (the object is doing work); a solid line with a filled arrowhead is a synchronous call; a dashed line with an open arrowhead is a return value; a solid line with an open arrowhead is an async call/fire-and-forget message.",
                "**Activity diagrams** model workflow/business logic with swimlanes (who performs each step) and diamond decision nodes (branching logic) — closer to a flowchart than to code structure.",
                "**State diagrams** model an object's lifecycle as a set of named states with labeled transitions, often annotated with guard conditions in square brackets, e.g. `[amount > 0]`."
            ],
            howItWorks: `A class diagram box is split into three compartments: the class name on top, attributes in the middle (each prefixed with a visibility symbol and typically a type), and methods on the bottom (same visibility convention, plus a return type).

Relationship lines connect boxes, and the arrowhead/line-style/diamond combination is what encodes the relationship's *meaning* — the same two boxes connected by a plain line, a hollow-diamond line, or a filled-diamond line describe three structurally different designs, even though the class members look identical.

| Relationship | Notation | Meaning |
|---|---|---|
| **Association** | plain solid line | Two classes know about and use each other; no ownership implied. |
| **Aggregation** | hollow/open diamond at the owner end | Whole-part relationship; the part can exist independently and outlive the whole. |
| **Composition** | filled/solid diamond at the owner end | Whole-part relationship; the part's lifecycle is bound to the whole. |
| **Inheritance / generalization** | solid line, hollow triangle at the parent | \`Dog --|> Animal\` reads "Dog is-a Animal". |
| **Realization** | dashed line, hollow triangle at the interface | \`PaymentService ..|> Payable\` reads "PaymentService implements Payable". |

**Cardinality labels** (\`1\`, \`0..1\`, \`1..*\`, \`0..*\`, \`*\`) sit at each end of a relationship line and describe how many instances of one class relate to how many of the other.`,
            internalMechanics: `**Sequence diagrams** add a time axis that class diagrams don't have: reading top-to-bottom is reading execution order.

An **activation bar** starts when a call arrives and ends when that method returns control — nested activation bars (one starting inside another, further right) show a call stack. A **self-call** (a message from a lifeline back to itself) is drawn as a small loop.

**Guard conditions** in state diagrams (\`[balance >= amount]\` on a transition from \`Active\` to \`Overdrawn\`) express the same precondition idea used in code as an \`if\` before a state-changing method runs — the diagram makes the precondition visible without reading the method body.`,
            analogy: "A class diagram is a building's blueprint — walls (classes), which rooms are load-bearing to which (composition), which fixtures were bought separately and could be swapped without demolishing anything (aggregation). A sequence diagram is closer to a building's security-camera footage — not what exists, but who walked through which door, in what order, and when they came back."
        },
        mentalModel: "Pick the diagram for the question you're actually answering: 'what exists and how is it structured' is a class diagram; 'what happens, in what order, across which objects' is a sequence diagram; 'what workflow/decision path does a process follow' is an activity diagram; 'what states can this one object be in, and how does it move between them' is a state diagram. Reaching for the wrong one (e.g. a class diagram to explain a multi-step checkout flow) is why some UML ends up more confusing than the code itself.",
        examples: {
            realWorld: [
                "An interviewer solving Parking Lot LLD typically wants a class diagram first — ParkingLot, Level, Slot, Vehicle, Ticket — to confirm the object structure before any method bodies are discussed.",
                "A checkout flow across Cart, PaymentGateway, and InventoryService is naturally a sequence diagram: it shows the synchronous call to reserve inventory, the async call to notify the shipping service, and the dashed return of a confirmation.",
                "An Order's lifecycle (Created → Paid → Shipped → Delivered / Cancelled) is a state diagram — the same information buried in a class diagram would just be an ambiguous `String status` field."
            ],
            code: {
                language: "java",
                snippet: "interface Payable { // realized by Order — dashed line + hollow triangle in the diagram\n    void pay(double amount);\n}\n\nclass OrderLine {\n    private int quantity;        // '-' private, matches the '-' in the class diagram\n    private double price;\n}\n\nclass Order implements Payable {\n    private String orderId;               // '-' private\n    protected double total;               // '#' protected\n    // composition: Order creates and owns its OrderLines — filled diamond in UML\n    private final List<OrderLine> lines = new ArrayList<>();\n\n    public void addLine(OrderLine line) { // '+' public\n        lines.add(line);\n    }\n\n    @Override\n    public void pay(double amount) { /* charge logic */ }\n}\n\nclass Customer {\n    private String name;\n    private String email;\n    // association: Customer \"1\" --> \"*\" Order, plain line, no ownership\n    public Order placeOrder() { return new Order(); }\n}\n\nclass PremiumCustomer extends Customer { // inheritance: solid line + hollow triangle\n    private double discountRate;\n}",
                explanation: "Every UML visibility symbol maps directly onto a Java access modifier (`-` to `private`, `#` to `protected`, `+` to `public`). The composition diamond on `Order *-- OrderLine` is visible in code as `lines` being instantiated with `new ArrayList<>()` inside `Order` itself — no external code ever hands `Order` its lines. The association arrow `Customer --> Order` shows up only as a method that *produces* an `Order`, not as a stored field — `Customer` doesn't own or keep a reference to every order it ever placed."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class Payable {\n        <<interface>>\n        +pay(amount) void\n    }\n    class Customer {\n        -String name\n        -String email\n        +placeOrder() Order\n    }\n    class PremiumCustomer {\n        -double discountRate\n    }\n    class Order {\n        -String orderId\n        #double total\n        +addLine(line) void\n        +pay(amount) void\n    }\n    class OrderLine {\n        -int quantity\n        -double price\n    }\n    class ShoppingCart {\n        +addProduct(p) void\n    }\n    class Product {\n        -String sku\n        -double price\n    }\n    Customer <|-- PremiumCustomer\n    Order ..|> Payable\n    Customer \"1\" --> \"*\" Order : places\n    Order \"1\" *-- \"1..*\" OrderLine : contains\n    ShoppingCart \"1\" o-- \"*\" Product : holds",
            caption: "One class diagram showing all five core relationship types: realization (Order..|>Payable), inheritance (PremiumCustomer<|--Customer), association (Customer-->Order), composition (Order*--OrderLine), and aggregation (ShoppingCart o--Product)."
        },
        application: {
            whenToUse: ["Design reviews and interviews, where a class diagram settles object structure before anyone argues about method bodies.", "Onboarding a new engineer onto a complex subsystem — a sequence diagram of the three most common call flows beats reading five files.", "Documenting a genuinely stateful object's lifecycle (order status, connection state, workflow approval) where a state diagram removes ambiguity a `String status` field can't."],
            whenNotToUse: ["A trivial CRUD entity with two fields and no relationships — a diagram adds ceremony with no clarifying power.", "As a replacement for code review — a class diagram shows structure, not whether the logic inside a method is correct.", "Keeping it permanently in sync with a fast-changing codebase by hand — an outdated diagram is worse than no diagram because it actively misleads."],
            comparisons: [
                { vs: "ER (Entity-Relationship) diagrams", note: "ER diagrams model database tables and foreign keys; UML class diagrams model in-memory objects and behavior — a UML composition relationship might be a single foreign-key column in the ER diagram, or might not exist in the schema at all." },
                { vs: "Flowcharts", note: "A flowchart shows a single process's steps; a UML sequence diagram shows the same thing but attributes each step to a specific object/lifeline, which is what makes it useful for multi-class collaboration." }
            ],
            advantages: ["Removes ambiguity — a diamond either is or isn't filled, unlike prose which can be read multiple ways.", "Diagram-first design surfaces missing relationships (a class with no incoming or outgoing arrows is probably disconnected from the rest of the design) before code is written.", "Sequence diagrams make concurrency and call-order bugs visible — two synchronous calls that should have been async are obvious on the page."],
            disadvantages: ["Diagrams rot: unless actively maintained, they silently diverge from the actual code.", "Full UML has dozens of notation details that are rarely needed — over-formalizing a diagram wastes time nobody spends reading later.", "A diagram cannot express *why* a design choice was made — only *what* the structure is."],
            tradeoffs: ["Precision vs. speed — a fully-annotated class diagram with every cardinality and visibility symbol takes longer to draw than a quick box-and-arrow sketch that gets the idea across just as well for a whiteboard interview.", "Keeping diagrams in a repo (e.g. as Mermaid/PlantUML text) vs. a drawing tool — text-based diagrams diff and review like code but are slower to draw freehand."],
            commonMistakes: [
                "Confusing aggregation and composition by picking the diamond direction/fill at random instead of asking 'does the part's lifecycle depend on the whole?'",
                "Drawing an association arrow but forgetting cardinality labels, leaving 'how many' completely unspecified.",
                "Using a solid arrowhead on a sequence diagram return message — returns are dashed with an open arrowhead, not solid.",
                "Treating a class diagram as a database schema diagram and adding foreign-key-style relationships that don't correspond to any real object reference in code."
            ]
        },
        practice: {
            think: "Before drawing anything, decide which question the diagram needs to answer for a Library Management System: is it 'what exists' (class diagram), 'what happens when a member borrows a book' (sequence diagram), or 'what states can a Loan be in' (state diagram)? Different diagrams for different questions — don't force one diagram to answer all three.",
            attempt: "Draw a class diagram for a Library system with `Book`, `Member`, and `Loan`. A `Library` owns its `Book` catalog entries (they don't exist without the library). A `Member` can have many `Loan`s, and a `Loan` references exactly one `Book` and one `Member`, but a `Book` can exist in the catalog with zero loans. Decide which relationships are association vs. aggregation vs. composition, and add cardinalities.",
            hint: "Ask of each relationship: if the `Library` were deleted, would the `Book` catalog entries make sense as standalone objects anywhere else? If not, that's composition. Then ask: does `Loan` *own* a `Member` and a `Book`, or does it just *reference* them (they exist independently, before and after the loan)? That's the association case.",
            solution: "`Library \"1\" *-- \"*\" Book` (composition — a catalog entry has no independent existence outside its library). `Member \"1\" --> \"0..*\" Loan` (association — a member's loan history references Loan objects but doesn't own their lifecycle the way a container owns its contents). `Loan \"*\" --> \"1\" Book` and `Loan \"*\" --> \"1\" Member` (plain associations — a `Loan` needs a reference to exactly one `Book` and one `Member`, both of which exist independently of any particular loan).",
            explanation: "The distinguishing test throughout is lifecycle dependency, not just 'is one inside the other conceptually.' `Book` catalog entries genuinely can't exist without a `Library` to belong to (composition), whereas a `Loan` referencing a `Member` doesn't control that member's lifecycle at all — deleting a `Loan` record obviously shouldn't delete the `Member` (association)."
        },
        interviewQuestions: {
            beginner: ["What do the four basic UML relationship arrows look like, and what does each one mean?", "What's the difference between a hollow diamond and a filled diamond in a class diagram?", "What does a dashed arrow with an open arrowhead mean in a sequence diagram?"],
            intermediate: ["When would you draw a state diagram instead of a class diagram for the same object?", "How does an activation bar in a sequence diagram show a nested/recursive call?", "Why does UML distinguish realization (dashed, hollow triangle) from inheritance (solid, hollow triangle)?"],
            advanced: ["How would you represent a many-to-many self-referential relationship (e.g. `Employee` managing other `Employee`s) in a class diagram, including cardinality?", "A class diagram shows a composition relationship, but the actual Java code stores the 'owned' objects in a static shared cache — is the diagram wrong, or is the code violating the diagram's intent?", "How would you decide, for a large system, which subset of classes deserves its own diagram versus being left out for clarity?"],
            followUps: ["If two engineers draw the same design with different diamond choices (one says aggregation, one says composition), what question resolves the disagreement?", "How would you keep a sequence diagram from becoming outdated the next time someone adds a new branch of logic to the flow it documents?"]
        },
        videos: [{ title: "UML Class Diagrams Full Course (Unified Modeling Language) | Object Oriented Design Coding Interview", creator: "ThinkX Academy", url: "https://www.youtube.com/watch?v=eOwrDKRGaYI" }],
        revisionCheatSheet: [
            "Visibility: + public, - private, # protected, ~ package-private.",
            "Association = plain line (no ownership). Aggregation = hollow diamond (part outlives whole). Composition = filled diamond (part dies with whole).",
            "Inheritance = solid line + hollow triangle. Realization (interface) = dashed line + hollow triangle.",
            "Sequence diagram: solid+filled arrow = sync call, dashed+open arrow = return, solid+open arrow = async call.",
            "Activity diagrams: swimlanes = who does the step, diamonds = decision branches.",
            "State diagrams: states + transitions, guard conditions in [brackets].",
            "Pick the diagram that answers the question you actually have: structure -> class, flow-over-time -> sequence, workflow -> activity, lifecycle -> state."
        ],
        assessment: {
            questions: [
                { q: "In a class diagram, which relationship uses a filled (solid) diamond?", options: ["Association", "Aggregation", "Composition", "Realization"], correctIndex: 2, explanation: "Composition uses a filled diamond at the whole/owner end, indicating the part's lifecycle is bound to the whole." },
                { q: "In a sequence diagram, how is a return value distinguished from a synchronous call?", options: ["Both use identical solid arrows", "A return is a dashed line with an open arrowhead; a sync call is a solid line with a filled arrowhead", "A return is drawn in red", "Returns are not shown in sequence diagrams"], correctIndex: 1, explanation: "The dashed-line-with-open-arrowhead convention specifically marks a return message, distinguishing it visually from the solid, filled-arrowhead synchronous call that triggered it." },
                { q: "Which diagram type is most appropriate for showing that an `Order` moves through Created, Paid, Shipped, and Cancelled, with specific guard conditions on each transition?", options: ["Class diagram", "Sequence diagram", "State diagram", "Component diagram"], correctIndex: 2, explanation: "A state diagram exists specifically to model an object's lifecycle as named states connected by guarded transitions — a `String status` field in a class diagram can't express this." },
                { q: "What does a dashed line with a hollow triangle pointing at an interface represent?", options: ["Aggregation", "Composition", "Realization (a class implements an interface)", "Association with multiplicity 1"], correctIndex: 2, explanation: "Realization is drawn as a dashed line with a hollow (unfilled) triangle pointing at the interface being implemented — distinct from the solid-line triangle used for class inheritance." },
                { q: "A `Department` holds a list of `Employee` objects that were constructed elsewhere and continue to exist even if the `Department` object is deleted. Which relationship and diamond should the class diagram use?", options: ["Composition, filled diamond", "Aggregation, hollow diamond", "Realization, hollow triangle", "Inheritance, hollow triangle"], correctIndex: 1, explanation: "Because the `Employee` objects can outlive the `Department` and were not created/owned by it, this is aggregation, drawn with a hollow (unfilled) diamond at the `Department` end." }
            ]
        }
    }),

    buildTopic({
        id: "domain-modeling",
        module: "lld-modeling-architecture",
        order: 902,
        title: "Domain Modeling",
        track: "LLD",
        prerequisites: ["oop-principles", "uml-diagrams"],
        relatedTopics: ["entities-value-objects-services", "relationships-and-cardinality", "clean-architecture-layering"],
        estimatedMinutes: 40,
        theory: {
            definition: `**Domain modeling** is the practice of translating a problem statement written in a business's own vocabulary into a structured object model.

It means identifying **entities**, **value objects**, their behaviors, and the rules that must always hold — so the resulting code mirrors how domain experts actually think about the problem, rather than mirroring how a database happens to store it.`,
            whyItExists: `When code doesn't match how the business talks about its own domain, every conversation with a domain expert requires mental translation. Every bug fix then risks guessing at a business rule's true intent instead of reading it directly off a class.

Domain modeling (formalized as **Domain-Driven Design** by Eric Evans) exists because systems built database-first tend to leak business rules into scattered service methods with no single source of truth. Systems built domain-first keep the rules where anyone — including a non-programmer with domain expertise — can find and validate them.`,
            coreConcepts: [
                "**Noun/verb extraction**: candidate nouns in a problem statement become entities or value objects; candidate verbs become methods on those objects, or a domain service when an operation doesn't naturally belong to just one of them.",
                "**Aggregate root** (DDD): an entity that acts as the single controlled entry point into a cluster of related objects — external code holds a reference only to the aggregate root, never reaches directly into its internals, and all invariants for the cluster are enforced through the root's methods.",
                "**Bounded context**: the same word can mean different things in different parts of a system (a 'Product' in the Catalog context has descriptions and images; a 'Product' in the Shipping context has weight and dimensions) — a domain model is only valid within its bounded context.",
                "**Ubiquitous language**: the vocabulary domain experts, code, and diagrams all share verbatim — if the business says 'settle an invoice,' the code should have a `settle()` method, not a generically-named `updateStatus()`.",
                "**Domain model vs. database schema**: a domain model expresses behavior and invariants (what operations are valid, and what must remain true); a schema expresses storage shape (columns, foreign keys) — the two often look similar but answer different questions and can legitimately diverge."
            ],
            howItWorks: `Turning a problem statement into a domain model follows a repeatable sequence:

1. Underline the nouns and verbs in the problem statement.
2. Classify each noun: does it have an identity that must be tracked as it changes over time (an **entity**), or is it fully described by its current attributes with no identity to track (a **value object**)?
3. Classify each verb: does it change only one object's own state (a method on that entity), or does it span multiple aggregates, or need external context no single entity owns (a **domain service**)?
4. Group entities and value objects into **aggregates** by asking which objects must stay consistent together as a single transactional unit — that cluster's single entry point becomes the **aggregate root**.`,
            internalMechanics: `The aggregate root enforces its invariants by never exposing its internal collections for direct mutation. An \`Order\` aggregate root exposes \`order.addLine(sku, qty)\` — which can validate a business rule like "no more than 50 distinct line items" — rather than exposing a raw \`getLines()\` that returns a mutable \`List<OrderLine>\` callers could freely add to, bypassing the rule entirely.

Aggregates typically reference *other* aggregates only by ID (e.g. \`Order\` stores a \`CustomerId\`, not a live \`Customer\` object reference). This keeps each aggregate's consistency boundary independent, so loading and saving an \`Order\` never accidentally cascades into loading or locking an entire \`Customer\` graph.`,
            analogy: "A domain model is like an anatomy chart that shows which organs are enclosed within which membrane and what each organ actually does; a database schema is like an autopsy table — it lists all the parts and their spatial layout, but tells you nothing about what any of them are for or which ones must move in sync with each other."
        },
        mentalModel: "Model behavior first, storage second. If you can describe every business rule as a method on some object in your model, the schema can be derived from that model later — but if you start from a schema, you'll keep discovering business rules that don't fit any table and end up bolting them onto a service layer with no natural home.",
        examples: {
            realWorld: [
                "An e-commerce `Order` aggregate controls its own `OrderLine`s and enforces 'total must never be negative' and 'cannot add lines to an already-shipped order' — rules that a raw `orders` + `order_lines` database schema says nothing about.",
                "A hotel `Booking` aggregate enforces 'no double-booking of a Room for overlapping date ranges' at the point a booking is created, rather than relying on every caller to remember to check this themselves.",
                "A ride-sharing `Trip` aggregate is the consistency boundary for its own state machine (Requested → Accepted → InProgress → Completed/Cancelled); `Rider` and `Driver` are separate aggregates referenced only by ID."
            ],
            code: {
                language: "java",
                snippet: "class Order { // aggregate root\n    private final String orderId;\n    private final String customerId; // reference by ID only — Customer is a separate aggregate\n    private final List<OrderLine> lines = new ArrayList<>();\n    private OrderStatus status = OrderStatus.CREATED;\n\n    Order(String orderId, String customerId) {\n        this.orderId = orderId;\n        this.customerId = customerId;\n    }\n\n    // The ONLY way to add a line — enforces invariants the schema can't\n    public void addLine(String sku, int quantity) {\n        if (status != OrderStatus.CREATED) {\n            throw new IllegalStateException(\"Cannot modify an order that has already shipped\");\n        }\n        if (lines.size() >= 50) {\n            throw new IllegalStateException(\"An order cannot exceed 50 distinct line items\");\n        }\n        lines.add(new OrderLine(sku, quantity));\n    }\n\n    public void ship() {\n        if (lines.isEmpty()) throw new IllegalStateException(\"Cannot ship an order with no lines\");\n        this.status = OrderStatus.SHIPPED;\n    }\n\n    // No getLines() returning a mutable list — callers can't bypass addLine()'s rules\n    public List<OrderLine> viewLines() { return List.copyOf(lines); }\n}\n\nenum OrderStatus { CREATED, SHIPPED, CANCELLED }\nclass OrderLine {\n    final String sku; final int quantity;\n    OrderLine(String sku, int quantity) { this.sku = sku; this.quantity = quantity; }\n}",
                explanation: "`Order` is the aggregate root: all mutation of its `OrderLine`s goes through `addLine()`, which enforces business invariants (no modifying a shipped order, max 50 lines) that a database schema has no way to express or guarantee. `customerId` is a plain `String` reference, not a live `Customer` object — this keeps `Order`'s consistency boundary independent of `Customer`'s, so saving an order never requires touching customer data."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class Order {\n        <<AggregateRoot>>\n        -String orderId\n        -String customerId\n        -List~OrderLine~ lines\n        -OrderStatus status\n        +addLine(sku, qty) void\n        +ship() void\n    }\n    class OrderLine {\n        <<ValueObject>>\n        -String sku\n        -int quantity\n        -Money unitPrice\n    }\n    class Money {\n        <<ValueObject>>\n        -BigDecimal amount\n        -Currency currency\n    }\n    Order \"1\" *-- \"0..50\" OrderLine : contains\n    OrderLine \"1\" --> \"1\" Money : priced at\n    Order \"1\" ..> \"1\" Customer : references by id only",
            caption: "Order is the aggregate root and consistency boundary; it owns its OrderLines by composition but only references the separate Customer aggregate by id, never by direct object reference."
        },
        application: {
            whenToUse: ["A domain with real business rules that must hold regardless of which code path touches the data (payments, bookings, inventory).", "A system that will be maintained by multiple developers over years, where a shared vocabulary between code and domain experts pays off repeatedly.", "Any workflow with a meaningful lifecycle/state machine — the aggregate root is the natural place to enforce valid state transitions."],
            whenNotToUse: ["A simple internal admin CRUD tool where the 'business rule' really is just 'store what was typed in' — the schema and the domain model would be identical, so building both is pure overhead.", "A short-lived script or one-off data migration with no ongoing behavior to protect.", "Read-heavy reporting/analytics code, which usually wants a flat, denormalized shape rather than a behavior-rich object graph."],
            comparisons: [
                { vs: "Anemic domain model", note: "An anemic model has entities that are just getters/setters with no behavior, and all business logic lives in separate 'service' classes — it looks object-oriented but functions like procedural code operating on structs; a rich domain model puts the behavior on the object whose data it protects." },
                { vs: "Database-first design", note: "Database-first design starts from tables and foreign keys and derives objects from columns; domain-first design starts from behavior and invariants and derives storage afterward — the two can diverge substantially for the same feature." }
            ],
            advantages: ["Business rules live in one place (the aggregate root) instead of being re-implemented in every service method that touches the data.", "Shared vocabulary between code and domain experts makes requirements conversations directly translate into class/method names.", "Aggregate boundaries make it clear what must be transactionally consistent, which clarifies where distributed-systems tradeoffs (eventual consistency across aggregates) are acceptable."],
            disadvantages: ["Extracting a good domain model takes real domain conversations — it's slower up front than writing CRUD directly against a table.", "Over-applying DDD tactical patterns to a genuinely simple domain adds ceremony (aggregates, repositories, factories) with no corresponding benefit.", "Aggregates that are drawn too large become a concurrency bottleneck — every update to any part of a large aggregate contends for the same lock/version."],
            tradeoffs: ["Aggregate size: small aggregates maximize concurrency but require eventual consistency across them; large aggregates guarantee strong consistency but serialize all writes to anything inside.", "Modeling speed now vs. correctness later — skipping the noun/verb extraction and coding straight from the schema is faster today and riskier the first time a rule changes."],
            commonMistakes: [
                "Building an anemic domain model — entities with public getters/setters and zero behavior, with all the actual logic living in 'OrderService', 'CustomerService' classes instead.",
                "Letting external code hold a direct reference into an aggregate's internals (e.g. exposing a mutable `List<OrderLine>`), which silently defeats every invariant the aggregate root was supposed to enforce.",
                "Modeling a foreign-key relationship in the database as an in-memory object reference across aggregate boundaries, creating tight coupling and giant object graphs that don't match any real transaction boundary.",
                "Treating the domain model and the database schema as if they must always be identical, then distorting the domain model to fit normalization rules that have nothing to do with the business."
            ]
        },
        practice: {
            think: "Read this problem statement once for nouns, once for verbs, before writing any code: 'A rider requests a trip from a pickup location to a drop-off location. A driver accepts the trip. The fare is calculated based on distance and a surge multiplier. A trip can be cancelled by either party before it starts.'",
            attempt: "Extract the entities, value objects, and any domain service from that statement, and identify the aggregate root.",
            hint: "Ask of each noun: does it need to be tracked as 'the same one' across state changes (entity), or is it fully described by its current values with nothing to track (value object)? Ask of 'calculate the fare': does it belong entirely to one object, or does it need inputs (distance, surge data) that don't belong to any single entity?",
            solution: "`Trip` is the aggregate root — it has identity, moves through a lifecycle (Requested → Accepted → InProgress → Completed/Cancelled), and is the natural place to enforce 'cannot cancel a trip that has already started.' `Rider` and `Driver` are separate entities referenced by `Trip` only by ID (they're separate aggregates with their own lifecycles). `Location` (pickup/drop-off) and `Fare` (amount, currency, surge multiplier) are value objects — two identical `Location(lat, lng)` instances are completely interchangeable, and a `Fare` is just a set of numbers, not something with an ongoing identity. `calculateFare(distance, surgeMultiplier)` is a domain service, not a method on `Trip` or `Location`, because it needs external distance data (from a separate mapping capability) and doesn't naturally 'belong' to either the trip or the locations alone.",
            explanation: "The classification isn't arbitrary — it follows directly from asking the identity question (entity vs. value object) and the ownership question (method vs. domain service) about each noun and verb in the original sentence, which is exactly the discipline that keeps a domain model traceable back to the problem statement it came from."
        },
        interviewQuestions: {
            beginner: ["What's the difference between a domain model and a database schema?", "How do you decide whether a noun in a problem statement becomes an entity or a value object?", "What is an aggregate root, in one sentence?"],
            intermediate: ["Why should code outside an aggregate reference other aggregates only by ID rather than holding a direct object reference?", "Give an example of an anemic domain model and explain what's actually wrong with it.", "When would an operation become a domain service instead of a method on an entity?"],
            advanced: ["How would you decide where to draw an aggregate boundary for a large domain like a multi-warehouse inventory system?", "What's the tradeoff between one large aggregate with strong consistency and several small aggregates with eventual consistency between them?", "How does a bounded context change the answer to 'is this the same entity' when two teams both have a class called `Product`?"],
            followUps: ["If two aggregates need to stay consistent with each other in real time, what does that suggest about your aggregate boundaries?", "How would you test that an aggregate root's invariants can't be bypassed, without inspecting its private fields directly?"]
        },
        videos: [{ title: "Aggregates, Entities & Value Objects | Modeling Rules of Thumb + Modeling Steps", creator: "Amichai Mantinband", url: "https://www.youtube.com/watch?v=UEtmOW8uZZY" }],
        revisionCheatSheet: [
            "Extract nouns -> entities/value objects; extract verbs -> methods or domain services.",
            "Entity = has identity tracked over time. Value object = fully described by its current attributes, no identity.",
            "Aggregate root = single controlled entry point + consistency boundary for a cluster of objects.",
            "Reference other aggregates by ID only, never by direct object reference.",
            "Domain model = behavior + invariants. Database schema = storage shape. They can legitimately differ.",
            "Ubiquitous language: code vocabulary should match the domain expert's vocabulary word-for-word.",
            "Anemic domain model (getters/setters + separate 'Service' classes holding all logic) is the anti-pattern to avoid."
        ],
        assessment: {
            questions: [
                { q: "What is the primary purpose of an aggregate root in domain modeling?", options: ["To store data in the database more efficiently", "To act as the single controlled entry point and consistency boundary for a cluster of related objects", "To generate UML diagrams automatically", "To replace the need for a repository class"], correctIndex: 1, explanation: "The aggregate root enforces invariants for its whole cluster by being the only object external code is allowed to reference and mutate through." },
                { q: "Why do aggregates typically reference other aggregates by ID rather than by direct object reference?", options: ["IDs use less memory than object references", "It keeps each aggregate's consistency/transaction boundary independent of the others", "Java does not allow storing object references in a field", "It is required for the class to compile"], correctIndex: 1, explanation: "Holding a live reference to another aggregate would blur transaction boundaries and force loading/locking unrelated object graphs together; ID references keep aggregates independently loadable and saveable." },
                { q: "A class has only public getters and setters, with all business logic implemented in a separate 'OrderService' class that manipulates its fields directly. This is an example of:", options: ["A rich domain model", "An anemic domain model", "An aggregate root", "A value object"], correctIndex: 1, explanation: "This is the anemic domain model anti-pattern — the object looks like a domain entity but carries no behavior, so the actual business rules live disconnected from the data they govern." },
                { q: "Which question correctly distinguishes an entity from a value object when extracting a domain model?", options: ["Does the object have more than one field?", "Does the object need to be tracked as 'the same one' across changes over time, or is it fully described by its current attribute values?", "Is the object stored in a database table?", "Does the object have a public constructor?"], correctIndex: 1, explanation: "Identity that must persist across state changes marks an entity; being fully and interchangeably described by current attribute values marks a value object." },
                { q: "Why can a domain model and a database schema legitimately look different for the same feature?", options: ["A domain model expresses behavior and invariants while a schema expresses storage shape, and these can diverge without either being wrong", "Database schemas are always outdated", "Domain models are not allowed to reference database tables", "This never happens in a correct design"], correctIndex: 0, explanation: "The two answer different questions — one is about valid operations and rules, the other about how data is physically stored — so a normalized schema and a behavior-rich domain model can differ while both being correct for their purpose." }
            ]
        }
    }),

    buildTopic({
        id: "entities-value-objects-services",
        module: "lld-modeling-architecture",
        order: 903,
        title: "Entities, Value Objects & Services",
        track: "LLD",
        prerequisites: ["domain-modeling"],
        relatedTopics: ["immutability", "relationships-and-cardinality", "clean-architecture-layering"],
        estimatedMinutes: 35,
        theory: {
            definition: `**Entities**, **value objects**, and **domain services** are the three fundamental building blocks a domain model is assembled from.

An **Entity** has an identity (typically an ID field) that persists across state changes. A **Value Object** is defined entirely by its attributes, is immutable, and has no identity of its own. A **Domain Service** is a stateless operation that doesn't naturally belong to any single entity.`,
            whyItExists: `Getting this three-way classification wrong causes real bugs, not just stylistic complaints.

Treating \`Money\` as an entity means two \`$10\` objects are considered "different," which breaks equality checks and caching. Making a value object mutable means one shared \`Address\` instance can be silently changed underneath two different \`Customer\`s that both hold a reference to it.

And stuffing an operation that spans two entities (like transferring funds between two accounts) onto one of those entities as a method creates arbitrary, confusing ownership — why does \`Account.transferTo(other)\` live on the source account and not the destination?`,
            coreConcepts: [
                "**Entity**: has an identity field (e.g. an `id`) that is compared for equality instead of the object's other fields; two `Order` objects with the same ID are 'the same order' even if their line items differ because one is stale.",
                "**Value Object**: no identity field at all; equality is structural — two `Money(10, USD)` instances are equal and fully interchangeable, and it would never make sense to ask 'is this the *same* $10 bill as that one?'",
                "**Value objects should be immutable**: once constructed, none of their fields can change; any 'modification' (like adding to a `Money` amount) returns a brand-new instance instead of mutating the existing one.",
                "**Domain Service**: a stateless operation (no fields besides injected dependencies) whose logic spans two or more entities and doesn't belong more to one than the other — e.g. `TransferService` moving money between two `Account` entities.",
                "**The identity test**: 'if I swap this object for a different instance with identical field values, does anything in the system break?' Yes → Entity. No → Value Object."
            ],
            howItWorks: `In Java, this classification shows up directly in how \`equals()\`/\`hashCode()\` are implemented, and in whether a class holds any mutable state of its own at all.

| Building block | Identity & equality | State |
|---|---|---|
| **Entity** | \`equals()\` compares only the identity field, ignoring everything else — an \`Account\` with a stale cached balance is still "equal to" the same account with an updated balance, because they're the same account. | Mutable — its fields can change over time while identity stays fixed. |
| **Value Object** | \`equals()\`/\`hashCode()\` are generated from every field (or the class is a Java \`record\`, which does this automatically) — no identity field exists to compare. | Immutable — once constructed, it never changes. |
| **Domain Service** | No identity or equality semantics of its own — it's stateless. | Holds no mutable state; its methods simply take entities as parameters and orchestrate operations across them. |`,
            internalMechanics: `Immutability for value objects is enforced by making all fields \`final\`, providing no setters, and having any "mutating" method (\`add\`, \`withDiscount\`, etc.) construct and return a new instance rather than changing \`this\`.

This isn't just a style preference — it's what makes value objects safe to freely share and cache. Because a \`Money\` instance can never change after construction, two \`Order\`s can safely hold a reference to the exact same \`Money\` instance for a shared discount amount, with zero risk of one order's change leaking into the other's total.`,
            analogy: "A driver's license is an Entity — the same physical person keeps 'being' the license holder even after renewing it with a new photo and address, because the license number (identity) persists. A ten-dollar bill is a Value Object — any $10 bill is completely interchangeable with any other; nobody tracks 'which specific bill' they're holding. A bank teller processing a wire transfer is a Domain Service — the transfer operation doesn't belong to either account, it's a third-party action performed on both."
        },
        mentalModel: "Ask two questions per noun/verb: (1) 'if I swap this for an identical-looking instance, does it matter?' — yes means Entity, no means Value Object. (2) for a verb, 'is there one entity this operation clearly belongs to, or does it need two entities and belongs to neither?' — the latter is a Domain Service.",
        examples: {
            realWorld: [
                "`Order`, `Customer`, and `Account` are almost always entities — the system cares about tracking the specific one over time, even as its fields change.",
                "`Money`, `Address`, and `DateRange` are almost always value objects — two `Address` objects with identical street/city/zip fields are completely interchangeable.",
                "`TransferService` (moving money between two `Account`s) and `PricingEngine` (computing a price from a `Product` and a `Customer`'s tier) are domain services — neither operation belongs more to one entity than the other."
            ],
            code: {
                language: "java",
                snippet: "// Value Object — immutable, equality by ALL fields, no identity\nfinal class Money {\n    private final BigDecimal amount;\n    private final String currency;\n\n    Money(BigDecimal amount, String currency) {\n        this.amount = amount;\n        this.currency = currency;\n    }\n\n    Money add(Money other) {\n        if (!this.currency.equals(other.currency)) {\n            throw new IllegalArgumentException(\"Currency mismatch\");\n        }\n        return new Money(this.amount.add(other.amount), this.currency); // returns a NEW instance\n    }\n\n    @Override\n    public boolean equals(Object o) {\n        if (!(o instanceof Money m)) return false;\n        return amount.equals(m.amount) && currency.equals(m.currency); // ALL fields\n    }\n\n    @Override\n    public int hashCode() { return java.util.Objects.hash(amount, currency); }\n}\n\n// Entity — has identity that persists across state changes\nclass Account {\n    private final String accountId; // identity — never changes\n    private Money balance;          // state — changes over time\n\n    Account(String accountId, Money openingBalance) {\n        this.accountId = accountId;\n        this.balance = openingBalance;\n    }\n\n    void debit(Money amount) { this.balance = new Money(balance.amount().subtract(amount.amount()), balance.currency()); }\n    void credit(Money amount) { this.balance = this.balance.add(amount); }\n    Money getBalance() { return balance; }\n\n    @Override\n    public boolean equals(Object o) {\n        if (!(o instanceof Account a)) return false;\n        return accountId.equals(a.accountId); // identity ONLY, balance is irrelevant to equality\n    }\n    @Override\n    public int hashCode() { return accountId.hashCode(); }\n}\n\n// Domain Service — stateless, spans two entities, belongs to neither\nclass TransferService {\n    void transfer(Account from, Account to, Money amount) {\n        from.debit(amount);\n        to.credit(amount);\n    }\n}",
                explanation: "`Money.equals()` compares every field because a value object has no identity to fall back on. `Account.equals()` compares only `accountId`, deliberately ignoring `balance` — two `Account` objects representing the same account are 'equal' even mid-transfer, while their balances briefly differ. `TransferService` holds no fields of its own and takes both entities as parameters, which is exactly what marks it as a domain service rather than a method awkwardly attached to just one `Account`."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class Account {\n        <<Entity>>\n        -String accountId\n        -Money balance\n        +debit(amount) void\n        +credit(amount) void\n    }\n    class Money {\n        <<ValueObject>>\n        -BigDecimal amount\n        -String currency\n        +add(other) Money\n    }\n    class TransferService {\n        <<DomainService>>\n        +transfer(from, to, amount) void\n    }\n    Account \"1\" --> \"1\" Money : holds\n    TransferService \"1\" ..> \"2\" Account : operates on\n    TransferService \"1\" ..> \"1\" Money : uses",
            caption: "Account is an Entity identified by accountId; Money is an immutable Value Object with no identity; TransferService is a stateless Domain Service that orchestrates two Account entities without belonging to either."
        },
        application: {
            whenToUse: ["Modeling any domain concept whose equality/identity semantics matter for correctness — get this wrong and equals()/hashCode() bugs follow.", "Replacing primitive obsession (raw `double`, `String` fields for money, email, phone number) with small immutable value objects that validate themselves at construction.", "An operation that genuinely needs two or more entities as equal participants, where forcing it onto one entity would create an arbitrary, confusing API."],
            whenNotToUse: ["Trivial DTOs with no business rules or equality semantics that matter — not everything needs to be classified this rigorously.", "An operation that clearly belongs to one entity — don't extract a `Service` just for the sake of it when `order.cancel()` is a perfectly natural method on `Order`.", "Performance-critical hot paths allocating a new value object per operation, if profiling shows the allocation itself is the bottleneck — a rare exception, not a default assumption."],
            comparisons: [
                { vs: "Primitive obsession", note: "Using raw `String`/`double` for money, email, or phone number instead of a `Money`/`EmailAddress` value object means validation and formatting logic gets duplicated everywhere those primitives are used, instead of living once in the value object's constructor." },
                { vs: "Anemic 'god service' classes", note: "A domain service should be small and focused on one cross-entity operation; a service class that accumulates dozens of unrelated methods because 'it doesn't obviously belong to one entity' is really an SRP violation wearing a domain-service label." }
            ],
            advantages: ["Immutable value objects are inherently thread-safe and safe to share/cache without defensive copying.", "Entity identity-based equality avoids the classic bug where updating one field makes an object 'stop being equal to itself' in a Set or Map.", "Domain services keep cross-entity operations from being arbitrarily bolted onto one side, making the API's intent clearer."],
            disadvantages: ["Over-classifying trivial data as value objects with validation logic adds boilerplate disproportionate to the risk being guarded against.", "Immutable value objects mean every 'change' allocates a new object — negligible for `Money`, potentially real for a value object wrapping a large collection.", "Domain services can become dumping grounds for logic that actually does belong on an entity if the identity/ownership question isn't asked carefully first."],
            tradeoffs: ["Allocation cost of immutability vs. the concurrency bugs mutable shared value objects would otherwise cause — almost always worth it for anything smaller than a large collection.", "How many domain services to introduce — one per genuinely cross-entity operation is healthy; a service per entity that just proxies to that entity's own methods is not."],
            commonMistakes: [
                "Giving a value object an ID field 'just in case' — the moment it has an ID, it's an entity, and two instances with the same field values are no longer freely interchangeable.",
                "Writing an Entity's `equals()`/`hashCode()` from all fields instead of the identity field alone, causing an object to become 'unequal to itself' after a normal state change.",
                "Making a value object mutable (adding a setter) 'for convenience' and then sharing a single instance across multiple entities, so a change to one leaks into all of them.",
                "Dumping unrelated cross-cutting logic into a single 'Service' or 'Utils' class instead of asking, per operation, whether it truly needs two entities or actually belongs on one."
            ]
        },
        practice: {
            think: "For a hotel booking system with `Guest`, `RoomType`, `Reservation`, a check-in/check-out `DateRange`, and a `calculatePrice(roomType, dateRange, guestTier)` operation — apply the identity test and the ownership test to each.",
            attempt: "Classify each of `Guest`, `RoomType`, `Reservation`, `DateRange`, and `calculatePrice` as Entity, Value Object, or Domain Service, and justify each choice in one sentence.",
            hint: "For `DateRange`, ask: does swapping one `DateRange(checkIn, checkOut)` for another instance with identical dates change anything? For `calculatePrice`, ask: does the pricing logic belong more to `RoomType` than to `Guest`, or does it need both plus the date range and belong to neither alone?",
            solution: "`Guest` is an Entity — the hotel needs to track the same guest across many stays even as their contact info changes. `RoomType` is likely an Entity if room categories are managed/updated over time (e.g. price changes for 'Deluxe'), though a case could be made for it being a Value Object if it's just a static label with no lifecycle. `Reservation` is an Entity — it has a lifecycle (Booked → CheckedIn → CheckedOut → Cancelled) and must be tracked as 'the same' booking throughout. `DateRange(checkIn, checkOut)` is a Value Object — two identical date ranges are fully interchangeable and it has no independent identity. `calculatePrice(roomType, dateRange, guestTier)` is a Domain Service — it needs three separate inputs, none of which alone owns the pricing rule, especially once seasonal or promotional pricing rules are added that don't belong conceptually to `RoomType` alone.",
            explanation: "Each classification traces back to one of the two tests: identity-swap for entity vs. value object, and single-owner vs. multi-input for method vs. domain service — the same two questions used throughout this topic, applied consistently rather than guessed at case by case."
        },
        interviewQuestions: {
            beginner: ["What is the key difference between an Entity and a Value Object?", "Why should Value Objects be immutable?", "Give an example of something that is clearly a Value Object and explain why."],
            intermediate: ["How should equals() and hashCode() differ between an Entity implementation and a Value Object implementation?", "What decides whether an operation should be a method on an entity or extracted into a Domain Service?", "What bug can occur if a Value Object is made mutable and shared across two entities?"],
            advanced: ["Is `RoomType` in a hotel booking system an Entity or a Value Object — what additional information would you need to decide?", "How would you refactor a 'God Service' class with 20 unrelated methods using the Entity/Value Object/Domain Service classification?", "What's the performance tradeoff of making a Value Object wrapping a large collection fully immutable, and how would you mitigate it?"],
            followUps: ["If a Value Object needs to support partial updates (e.g. changing just the street of an Address), how do you do that without breaking immutability?", "How would you unit test that TransferService's two-entity operation is atomic if one of the two debit/credit calls throws partway through?"]
        },
        videos: [{ title: "DDD in .NET Apps: Entities and Value Objects - A Comprehensive Guide", creator: "Codewrinkles", url: "https://www.youtube.com/watch?v=yFPuLp8QX1g" }],
        revisionCheatSheet: [
            "Entity: has an identity field, compared by that ID alone in equals()/hashCode().",
            "Value Object: no identity, immutable, equality by ALL fields (two Money(10,USD) are the same).",
            "Domain Service: stateless, spans 2+ entities, belongs to neither alone (e.g. TransferService).",
            "Identity test: swap for an identical instance — does anything break? Yes = Entity, No = Value Object.",
            "Value objects should never expose setters; 'modifications' return a new instance.",
            "Giving a value object an ID field turns it into an entity by definition — avoid this by accident.",
            "Watch for anemic entities (getters/setters only) and God Services (everything cross-cutting dumped in one class)."
        ],
        assessment: {
            questions: [
                { q: "Two Money objects, Money(10, \"USD\") and another Money(10, \"USD\"), are considered equal. Why?", options: ["Because Money has an identity field that matches", "Because Value Objects are compared by all of their attribute values, not by identity", "Because Java automatically treats all objects with the same class as equal", "Because Money overrides toString()"], correctIndex: 1, explanation: "Value Objects have no identity field; equals() is implemented over every attribute, so two instances with identical field values are indistinguishable and interchangeable." },
                { q: "Why should a Value Object's equals()/hashCode() never be based on a stored identity field?", options: ["Identity fields are slower to compare", "Having an identity field at all is what defines something as an Entity, not a Value Object", "Java forbids identity fields on final classes", "It would make the object mutable"], correctIndex: 1, explanation: "The presence of an identity field is the defining trait of an Entity — the moment a class tracks identity, it has stopped being a pure Value Object by definition." },
                { q: "An Account entity's equals() compares only its accountId field, ignoring its current balance. Why is this correct?", options: ["Balance is not serializable", "Two Account objects represent 'the same account' based on identity, regardless of what its mutable state currently is", "Comparing balance would cause a NullPointerException", "Entities are not allowed to have mutable fields at all"], correctIndex: 1, explanation: "Entity equality is identity-based: the same account is still 'the same' even as its balance changes over time, so only the identity field should participate in equality." },
                { q: "TransferService.transfer(from, to, amount) takes two Account entities as parameters and holds no fields of its own. This makes it:", options: ["An anemic entity", "A Value Object", "A Domain Service", "An aggregate root"], correctIndex: 2, explanation: "A stateless operation spanning two entities, belonging to neither one specifically, is the definition of a Domain Service." },
                { q: "What is the main risk of making a Value Object mutable (e.g., adding a setAmount() method to Money)?", options: ["It would use more memory", "A shared reference to that instance could be silently mutated in one place, unexpectedly affecting every other object holding the same reference", "It would no longer compile", "Mutability has no real downside for Value Objects"], correctIndex: 1, explanation: "Because Value Objects are meant to be freely shared (two Orders can safely reference the same Money instance), making one mutable reintroduces the classic shared-mutable-state bug that immutability was specifically meant to eliminate." }
            ]
        }
    }),

    buildTopic({
        id: "relationships-and-cardinality",
        module: "lld-modeling-architecture",
        order: 904,
        title: "Relationships & Cardinality",
        track: "LLD",
        prerequisites: ["uml-diagrams", "oop-principles"],
        relatedTopics: ["composition-vs-inheritance", "domain-modeling", "entities-value-objects-services"],
        estimatedMinutes: 30,
        theory: {
            definition: `**Association**, **aggregation**, and **composition** are the three ways one class can relate to another in an object model, distinguished by ownership and lifecycle dependency.

**Cardinality notation** (\`1\`, \`0..1\`, \`1..*\`, \`0..*\`, \`*\`) specifies how many instances of one class participate in the relationship with how many instances of the other — which directly decides whether a field is a single reference or a collection.`,
            whyItExists: `The difference between "these two objects know about each other," "this object contains that one but the contained one can survive on its own," and "this object owns that one completely, and it has no meaning without its owner" has real consequences for lifecycle management and memory ownership.

Conflating them leads to objects being destroyed when they shouldn't be, or to leaked references keeping objects alive when they should have been cleaned up.`,
            coreConcepts: [
                "**Association**: two classes know about and use each other with no ownership implied — both can be created, exist, and be destroyed completely independently (e.g. `Student` and `Course`).",
                "**Aggregation** ('has-a', whole-part, weak ownership): the whole holds a reference to the part, but the part can outlive the whole and can be shared across multiple wholes (e.g. `Department` and `Employee` — deleting a `Department` doesn't delete its `Employee`s, who may transfer to another department).",
                "**Composition** ('owns-a', whole-part, strong ownership): the whole creates and exclusively owns the part; the part's lifecycle is bound to the whole and it has no meaning existing independently (e.g. `House` and `Room` — a `Room` object created for one `House` is never shared with or transferred to another).",
                "**Cardinality notation**: `1` (exactly one), `0..1` (zero or one, optional), `1..*` (one or more), `0..*` (zero or more), `*` (many, unbounded) — placed at each end of a relationship line to specify how many of that class participate.",
                "**Cardinality dictates the Java field shape** directly: a `1` or `0..1` cardinality on the far end means a single object reference field (`Optional<T>` for `0..1`); a `1..*` or `0..*`/`*` cardinality means a `List`/`Set`/`Collection` field."
            ],
            howItWorks: `The structural difference in code is about who calls \`new\`.

In **aggregation**, the part is constructed independently of the whole and handed to it afterward — typically through a constructor parameter or a setter. Some other code owns the part's creation and destruction, and the same part instance could conceivably be handed to a different whole later.

In **composition**, the part is instantiated directly inside the whole's own constructor (or an equivalent factory method internal to the whole) and never exposed as something an outside caller constructed — no code outside the whole ever gets a reference to construct or destroy the part independently.

Cardinality notation, placed at each end of a relationship line, further specifies how many instances participate and what Java field shape that implies:

| Notation | Meaning | Java field shape |
|---|---|---|
| \`1\` | Exactly one | Single object reference |
| \`0..1\` | Zero or one (optional) | \`Optional<T>\` |
| \`1..*\` | One or more | \`List\`/\`Set\`/\`Collection\` (non-empty) |
| \`0..*\` / \`*\` | Zero or more (unbounded) | \`List\`/\`Set\`/\`Collection\` |`,
            internalMechanics: `In garbage-collected languages like Java there's no explicit "destroy," so composition's and aggregation's lifecycle binding show up differently in what stays reachable.

**Composition**: no external reference to the part exists outside the whole, so once the whole becomes unreachable, its parts become unreachable too and are collected together.

**Aggregation**: the part was reachable through some other path (the code that constructed it and handed it to the whole) before the association existed, and remains reachable through that other path after the whole is discarded — nothing about deleting the whole affects the part's reachability at all.`,
            analogy: "Association is like two coworkers who know each other's phone numbers — neither owns the other, both existed before they met and continue existing if they change jobs. Aggregation is like a company's list of employees — the company references them, but employees exist as people (and can be hired by other companies) independent of any specific employer. Composition is like a human body and its heart — the heart has no independent existence or purpose outside that one body; you cannot detach it and hand it to another body without it stopping being 'a heart of a living person' entirely."
        },
        mentalModel: "Ask two questions in order: (1) 'Does one side own the other, or do they just know about each other?' — no ownership means association. (2) If there's ownership, 'if I delete the whole, should the part still exist, possibly reused elsewhere?' — yes means aggregation, no means composition. Then separately ask 'how many on each side?' to pick between a single reference and a collection field.",
        examples: {
            realWorld: [
                "`Student` and `Course` — an association: many students enroll in many courses (`*` to `*`), and both exist entirely independently of the relationship.",
                "`Department` and `Employee` — aggregation: a department holds a list of employees, but an employee laid off from one department can be hired into another; the `Employee` object's meaning doesn't depend on which (if any) `Department` currently references it.",
                "`House` and `Room` — composition: a `Room` object is meaningless detached from its `House`; deleting the house's model conceptually deletes its rooms with it."
            ],
            code: {
                language: "java",
                snippet: "// Aggregation: Department does NOT create or own its Employees.\n// Employees are constructed independently and merely referenced.\nclass Employee {\n    private final String name;\n    Employee(String name) { this.name = name; }\n}\n\nclass Department {\n    private final String name;\n    private final List<Employee> employees; // shared reference, injected from outside\n\n    Department(String name, List<Employee> employees) {\n        this.name = name;\n        this.employees = employees; // NOT `new`'d here -- passed in, could outlive this Department\n    }\n}\n\n// Composition: House creates and owns its Rooms.\n// A Room has no meaning or existence outside its House.\nclass Room {\n    private final String type;\n    Room(String type) { this.type = type; }\n}\n\nclass House {\n    private final List<Room> rooms = new ArrayList<>(); // created and owned internally\n\n    House(String... roomTypes) {\n        for (String type : roomTypes) {\n            rooms.add(new Room(type)); // House alone is responsible for a Room's lifecycle\n        }\n    }\n}",
                explanation: "`Department`'s constructor *receives* a `List<Employee>` it did not create — the calling code owns the `Employee` objects' lifecycle, and the same list (or individual employees) could be handed to a second `Department` or kept alive after this one is discarded, which is exactly aggregation. `House`'s constructor *creates* every `Room` internally with `new Room(type)` — no code outside `House` ever holds a constructor reference to a `Room`, so a `Room` cannot outlive or be shared outside the `House` that made it, which is exactly composition."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class Student {\n        -String name\n    }\n    class Course {\n        -String title\n    }\n    class Department {\n        -String name\n    }\n    class Employee {\n        -String name\n    }\n    class House {\n        -String address\n    }\n    class Room {\n        -String type\n    }\n    Student \"*\" -- \"*\" Course : enrolls in (association)\n    Department \"1\" o-- \"*\" Employee : has (aggregation)\n    House \"1\" *-- \"1..*\" Room : has (composition)",
            caption: "Three relationship types side by side with cardinality: Student-Course is a plain many-to-many association, Department-Employee is aggregation (hollow diamond), House-Room is composition (filled diamond)."
        },
        application: {
            whenToUse: ["Use association when two objects need to reference each other but neither should control the other's lifecycle (e.g. Student-Course enrollment).", "Use aggregation when a collection is a 'view' or 'grouping' over objects that are independently meaningful and potentially shared or reassigned (e.g. Department-Employee, ShoppingCart-Product).", "Use composition when the parts have zero meaning or reuse outside their specific owner and should be created/destroyed atomically with it (e.g. House-Room, Order-OrderLine, Car-Engine built specifically for that car)."],
            whenNotToUse: ["Don't model a genuinely independent relationship (association) as composition just because one object 'contains' a reference to the other in code — containment in a field is not the same as ownership.", "Don't use composition for objects that need to be shared across multiple owners or persist independently in storage — that forces awkward duplication or premature copying.", "Don't leave cardinality unspecified 'because it's obvious' — 0..1 vs 1 changes whether null/Optional handling is required everywhere the field is read."],
            comparisons: [
                { vs: "Foreign keys in a database schema", note: "A database foreign key alone doesn't tell you whether the relationship is aggregation or composition — ON DELETE CASCADE typically implies composition-like semantics, while ON DELETE SET NULL/RESTRICT typically implies aggregation-like semantics, but the object model's true ownership rule should drive this choice, not the reverse." },
                { vs: "Dependency (UML's weakest relationship, a dashed arrow)", note: "A dependency is even weaker than association — one class merely uses another temporarily (e.g. as a method parameter or local variable) without holding a field reference to it at all." }
            ],
            advantages: ["Correctly identifying composition prevents subtle bugs where a 'part' object is accidentally shared across two owners and mutated by one in a way that corrupts the other.", "Correctly identifying aggregation avoids destroying shared/reusable objects that other parts of the system still depend on.", "Explicit cardinality removes an entire class of null-pointer and off-by-one bugs by making 'how many' a design decision instead of an assumption."],
            disadvantages: ["Overusing composition where aggregation was appropriate makes objects impossible to share or reuse, forcing duplicate construction of conceptually identical data.", "Overusing aggregation where composition was appropriate can leak references to 'private' parts, letting external code mutate internals the owner assumed it fully controlled.", "Precisely capturing cardinality for every relationship in a large model takes real analysis time that's easy to skip under time pressure."],
            tradeoffs: ["Sharing (aggregation) buys reuse and independent lifecycle at the cost of the owner no longer fully controlling its parts' consistency.", "Owning (composition) buys strict lifecycle guarantees and encapsulation at the cost of being unable to reuse or share the part elsewhere without duplicating it."],
            commonMistakes: [
                "Assuming any 'has a list of' field is automatically composition — the real test is who constructs and controls the lifecycle of the list's elements, not whether a list field exists.",
                "Modeling a many-to-many relationship as if it were one-to-many by only putting a collection field on one side, silently losing the other direction's cardinality.",
                "Using composition for something that legitimately needs to be shared (e.g. a `Product` referenced by many `ShoppingCart`s) — this forces duplicate `Product` objects instead of one shared, aggregated reference.",
                "Forgetting that `0..1` cardinality requires nullable/Optional handling everywhere that field is read, and coding as if it were always `1`."
            ]
        },
        practice: {
            think: "For a music app: a `Playlist` holds `Song`s, but a `Song` exists independently in the music library and can appear in many different `Playlist`s at once, or in none. Separately, a `Car` has an `Engine` built and installed specifically for that car — no other `Car` will ever use that exact `Engine` instance.",
            attempt: "Model both relationships: pick association, aggregation, or composition for each, and sketch the Java constructor signatures that reflect your choice.",
            hint: "For `Playlist`-`Song`, ask whether the `Song` objects are constructed inside `Playlist`'s own constructor, or handed in from a shared music library that owns them independently. For `Car`-`Engine`, ask whether any code outside `Car` ever holds a reference to construct that specific `Engine`.",
            solution: "`Playlist`-`Song` is aggregation: `class Playlist { Playlist(String name, List<Song> songs) { ... } }` — `Song` objects are constructed and owned by the music library elsewhere and merely referenced by however many playlists include them (cardinality `Playlist \"*\" o-- \"*\" Song`, since a song can be in many playlists and a playlist has many songs). `Car`-`Engine` is composition: `class Car { private final Engine engine; Car(String model) { this.engine = new Engine(model); } }` — the `Engine` is instantiated inside `Car`'s own constructor and never exposed for external construction, with cardinality `Car \"1\" *-- \"1\" Engine` since each car has exactly one specifically-built engine.",
            explanation: "The Java constructor signature is the tell: `Playlist(..., List<Song> songs)` receives already-existing `Song` objects from outside, which is the structural signature of aggregation, while `Car(String model)` calling `new Engine(model)` internally with no external `Engine` parameter is the structural signature of composition — the pattern from the topic's core code example applied to a new domain."
        },
        interviewQuestions: {
            beginner: ["What's the difference between aggregation and composition in one sentence?", "What does a `1..*` cardinality mean, and what Java field type would you use for it?", "Give an example each of association, aggregation, and composition."],
            intermediate: ["How would you tell, just by reading a Java constructor's parameter list, whether a relationship is aggregation or composition?", "Why does a `0..1` cardinality usually mean the field should be `Optional<T>` rather than a possibly-null `T`?", "What breaks if you model a genuinely many-to-many relationship as one-to-many by mistake?"],
            advanced: ["A `Room` object is currently created inside `House`'s constructor (composition), but a new requirement says rooms need to be 'moved' between houses during a renovation feature — how does this change the relationship's classification, and what code changes follow?", "How would you represent a self-referential aggregation (e.g. `Employee` has a `manager` who is also an `Employee`) including its cardinality?", "In a database-backed system, how does an ON DELETE CASCADE foreign key constraint map to (or fail to map to) the object model's aggregation/composition distinction?"],
            followUps: ["If a `Song` is deleted from the music library while still referenced by three playlists, what does that imply about how aggregation should be implemented defensively?", "How would unit tests differ for a composition relationship (Car-Engine) versus an aggregation relationship (Department-Employee) when testing object construction?"]
        },
        videos: [{ title: "UML- Association - Composition - Aggregation and Dependency Relationship with Code Samples #20", creator: "Satish C J", url: "https://www.youtube.com/watch?v=DyIuuvzIoPs" }],
        revisionCheatSheet: [
            "Association: plain line, no ownership, both sides independent (Student-Course).",
            "Aggregation: hollow diamond, whole references part, part can outlive/be shared (Department-Employee).",
            "Composition: filled diamond, whole owns part, part's lifecycle bound to whole (House-Room).",
            "Code tell: aggregation = part passed into constructor from outside; composition = part `new`'d inside the owner's own constructor.",
            "Cardinality: 1 (exactly one), 0..1 (optional single -> Optional<T>), 1..* / 0..* / * (collection field).",
            "0..1 cardinality requires null/Optional handling wherever the field is read — don't assume it's always present.",
            "A field being a List does not automatically mean composition — check who constructs the list's elements."
        ],
        assessment: {
            questions: [
                { q: "A Department class receives a `List<Employee>` through its constructor rather than constructing Employee objects itself. Which relationship does this reflect?", options: ["Composition", "Aggregation", "Inheritance", "Realization"], correctIndex: 1, explanation: "Receiving already-constructed objects from outside, rather than instantiating them internally, is the structural signature of aggregation — the part's lifecycle is independent of the whole." },
                { q: "In a class diagram, House \"1\" *-- \"1..*\" Room means:", options: ["A House optionally has zero or more Rooms, aggregated", "A House has one or more Rooms, and each Room's lifecycle is bound to that House (composition)", "A House has exactly one Room, associated", "A Room has one or more Houses"], correctIndex: 1, explanation: "The filled diamond denotes composition and the 1..* cardinality on the Room end means each House has one or more Rooms whose lifecycle is owned by that House." },
                { q: "What Java field type is most appropriate for a 0..1 cardinality relationship?", options: ["A raw primitive type", "A possibly-null reference with no other handling", "Optional<T> (or an explicitly nullable, well-documented reference)", "Always a List<T> of size 0 or 1"], correctIndex: 2, explanation: "0..1 cardinality means the relationship may or may not be present for a given instance — Optional<T> (or an explicit, documented nullable reference) is the correct way to represent 'zero or one' rather than defaulting to an unguarded nullable field." },
                { q: "Which of these is a correct example of aggregation rather than composition?", options: ["Order and its OrderLines, where OrderLine objects are created only inside Order's own methods", "House and its Rooms, where Room objects are instantiated inside House's constructor", "ShoppingCart and Product, where Product objects are created and managed by a separate catalog and merely referenced by the cart", "Car and its Engine, built specifically for that one car and never reused"], correctIndex: 2, explanation: "ShoppingCart-Product is aggregation: Product objects exist independently in a catalog, are constructed elsewhere, and can be referenced by many different carts — the cart doesn't own the product's lifecycle." },
                { q: "Why is 'this class has a field that is a List of another class' not sufficient by itself to conclude the relationship is composition?", options: ["Lists are always associations, never composition", "Composition/aggregation depends on who constructs and owns the lifecycle of the list's elements, not merely on the field being a collection", "Composition can only apply to single-object fields, never collections", "Java does not allow composition with List fields"], correctIndex: 1, explanation: "A List field can represent either aggregation or composition — the deciding factor is always whether the contained objects are constructed and owned internally (composition) or received from and shareable with outside code (aggregation), not the mere presence of a collection." }
            ]
        }
    }),

    buildTopic({
        id: "clean-architecture-layering",
        module: "lld-modeling-architecture",
        order: 905,
        title: "Clean Architecture & Layering",
        track: "LLD",
        prerequisites: ["dependency-inversion"],
        relatedTopics: ["solid-kiss-dry-yagni", "testability-and-unit-testing", "api-contracts", "domain-modeling"],
        estimatedMinutes: 40,
        difficulty: "Hard",
        theory: {
            definition: `**Clean Architecture** (Robert C. Martin), **Hexagonal / Ports-and-Adapters Architecture** (Alistair Cockburn), and **Onion Architecture** (Jeffrey Palermo) are variations of the same idea.

Each isolates business logic in a framework-independent core, and enforces a strict **Dependency Rule**: source-code dependencies may only point inward, toward more abstract, higher-level policy. Databases, web frameworks, and UI become pluggable details rather than the center of the design.`,
            whyItExists: `Frameworks, database technology, and delivery mechanisms (REST vs. gRPC vs. CLI) change for reasons that have nothing to do with the business rules they carry. A framework version bump or a database migration shouldn't require touching pricing logic.

Entangling business rules with \`@RestController\` annotations, JPA entity mappings, or SQL calls means every unrelated infrastructure change risks breaking or re-testing logic that never changed. It also makes the business rules untestable without spinning up a real server and database.`,
            coreConcepts: [
                "**Dependency Rule**: nothing in an inner layer may import or know about anything in an outer layer; outer layers depend on interfaces defined by inner layers, never the reverse.",
                "**Clean Architecture's four rings** (inner to outer): Entities, Use Cases, Interface Adapters, and Frameworks & Drivers — each ring may only depend on rings inside it, never outside.",
                "**Ports and Adapters** (Hexagonal) terminology: a **port** is an interface defined by the core expressing what it needs (e.g. `OrderRepository`); an **adapter** is a concrete implementation living outside the core that satisfies a port (e.g. `JpaOrderRepository`, or an `InMemoryOrderRepository` used only in tests).",
                "This entire pattern is the **Dependency Inversion Principle** applied at the scale of a whole application rather than a single class pair — high-level policy (use cases) depends on abstractions (ports), and low-level detail (adapters) depends on those same abstractions.",
                "**Composition root**: the single place (typically `main()` or a DI container's configuration) where concrete adapters are actually instantiated and wired to the ports the core declared — everywhere else in the core, only interfaces are visible."
            ],
            howItWorks: `Clean Architecture organizes the codebase into four concentric rings. Dependencies only point inward — outer rings may reference inner rings, never the reverse.

| Ring (inner → outer) | Contains | Volatility |
|---|---|---|
| **Entities** | Enterprise-wide business rules and domain objects | Most stable |
| **Use Cases** | Application-specific business rules and orchestration logic | Stable |
| **Interface Adapters** | Controllers, presenters, gateways translating between use cases and external formats | Changes with delivery mechanism |
| **Frameworks & Drivers** | Web framework, DB driver, UI | Most volatile |

Trace one request end to end to see the rule in action:

1. An HTTP **controller** (outermost layer) receives a request and maps it into a plain input object.
2. It calls a **use-case interactor** through its interface. The interactor (an inner layer) executes business rules using entities.
3. When it needs persistence, it calls a repository **port** — an interface the interactor's own layer defined.
4. At runtime, that port is satisfied by whichever concrete adapter was wired in at the **composition root** (a real JPA repository in production, an in-memory fake in a unit test).
5. The interactor returns a plain output object; the controller/presenter (outer layer again) maps it into an HTTP response.

Critically, the interactor's source code never imports anything about HTTP or SQL.`,
            internalMechanics: `Violating the Dependency Rule shows up concretely as an inner-layer class importing an outer-layer type:

- A domain entity annotated with \`@Entity\`/\`@Table\` — a JPA/persistence-framework detail leaking inward.
- A use-case interactor importing \`HttpServletRequest\` — a web-framework detail leaking inward.

The fix is always the same shape: define an interface in the inner layer expressing only what the inner layer needs, and push the concrete, framework-aware implementation to an adapter class in the outer layer that implements it.`,
            analogy: "A hotel kitchen (the domain core) works from recipes (use cases) and never touches a specific vegetable supplier's delivery truck (an adapter) directly — it just knows it needs 'two onions, diced' (a port). Waitstaff (controllers) carry orders in and plates out, but swapping which supplier delivers the onions — or swapping Postgres for DynamoDB — never requires reprinting a single recipe."
        },
        mentalModel: "If you could delete the web framework and the database driver from the project entirely and your business-rule classes still compile without a single import error, the Dependency Rule is intact. The moment a `.java` file in your domain/use-case package needs a framework import to compile, the rule has already been violated.",
        examples: {
            realWorld: [
                "A team migrating from MongoDB to Postgres rewrote only the repository adapter classes; the use-case and entity classes, having never imported Mongo or JPA types, needed zero changes.",
                "A checkout use case is unit-tested against an in-memory fake `PaymentGatewayPort` in every CI run instead of calling a real payment provider — the business logic (discounts, tax, inventory checks) is verified in milliseconds with no network calls.",
                "A CLI tool and a REST API for the same business logic share the identical use-case layer — only the outermost controller/CLI-argument-parsing adapter differs between the two delivery mechanisms."
            ],
            code: {
                language: "java",
                snippet: "// ---- Domain / Use-Case layer (innermost -- zero framework imports) ----\ninterface OrderRepository { // a \"port\" -- defined by the core, for the core's own needs\n    void save(Order order);\n    Optional<Order> findById(String id);\n}\n\nclass PlaceOrderUseCase {\n    private final OrderRepository orders; // depends on the abstraction only\n\n    PlaceOrderUseCase(OrderRepository orders) { this.orders = orders; }\n\n    String execute(String customerId, List<String> skus) {\n        Order order = Order.create(customerId, skus); // pure business rule, no I/O\n        orders.save(order);\n        return order.getId();\n    }\n}\n\n// ---- Interface Adapters / Frameworks layer (outermost -- knows about Spring & JPA) ----\n@Repository\nclass JpaOrderRepository implements OrderRepository {\n    private final SpringDataOrderJpaRepo jpaRepo;\n    JpaOrderRepository(SpringDataOrderJpaRepo jpaRepo) { this.jpaRepo = jpaRepo; }\n    public void save(Order order) { jpaRepo.save(OrderEntity.fromDomain(order)); }\n    public Optional<Order> findById(String id) { return jpaRepo.findById(id).map(OrderEntity::toDomain); }\n}\n\n// ---- Test double used in unit tests -- no database, no Spring context ----\nclass InMemoryOrderRepository implements OrderRepository {\n    private final Map<String, Order> store = new HashMap<>();\n    public void save(Order order) { store.put(order.getId(), order); }\n    public Optional<Order> findById(String id) { return Optional.ofNullable(store.get(id)); }\n}",
                explanation: "`PlaceOrderUseCase` never imports Spring or JPA — it depends only on the `OrderRepository` port it (the core) defined. `JpaOrderRepository` and `InMemoryOrderRepository` are interchangeable adapters satisfying that same port; swapping one for the other in a unit test exercises the exact same business logic with zero infrastructure, which is the direct testability payoff of following the Dependency Rule."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class PlaceOrderUseCase {\n        -OrderRepository orders\n        +execute(customerId, skus) String\n    }\n    class OrderRepository {\n        <<interface>>\n        +save(order) void\n        +findById(id) Order\n    }\n    class JpaOrderRepository {\n        +save(order) void\n        +findById(id) Order\n    }\n    class InMemoryOrderRepository {\n        +save(order) void\n        +findById(id) Order\n    }\n    class Order {\n        <<Entity>>\n        -String id\n    }\n    PlaceOrderUseCase --> OrderRepository : depends on (port)\n    PlaceOrderUseCase --> Order : uses\n    OrderRepository <|.. JpaOrderRepository : adapter\n    OrderRepository <|.. InMemoryOrderRepository : adapter",
            caption: "PlaceOrderUseCase (inner layer) depends only on the OrderRepository port; JpaOrderRepository and InMemoryOrderRepository are outer-layer adapters satisfying that same port, one for production and one for tests."
        },
        application: {
            whenToUse: ["A long-lived application with real business logic that will outlive at least one framework or database migration.", "A codebase where fast, infrastructure-free unit tests of business rules are a priority.", "Systems that need to expose the same business logic through multiple delivery mechanisms (REST API, CLI, message consumer) without duplicating the rules."],
            whenNotToUse: ["A small CRUD app or prototype where the business logic is genuinely 'store what was submitted' — the layering ceremony (ports, adapters, mappers) outweighs any benefit.", "A short-lived script or one-off tool with no plan for a second implementation of anything.", "Extremely tight coupling to a single framework's idioms is an explicit, permanent, accepted decision (rare, but valid for some highly framework-centric tools)."],
            comparisons: [
                { vs: "Traditional layered (N-tier) architecture", note: "N-tier architecture (UI -> Business -> Data Access) often allows the business layer to depend directly on data-access-layer *types* (e.g. an ORM entity), letting persistence concerns leak upward; Clean/Hexagonal architecture forbids this by requiring the dependency to point inward through an interface the business layer itself defines." },
                { vs: "Hexagonal vs. Onion vs. Clean Architecture", note: "All three enforce the identical Dependency Rule and differ mainly in how many named rings/layers they draw and their terminology (ports/adapters vs. entities/use-cases/adapters/frameworks) — picking one is a naming/organizational choice, not a difference in the underlying principle." }
            ],
            advantages: ["Business logic can be unit tested with in-memory fakes, with no server, database, or network required.", "Swapping infrastructure (a new database, a new message broker, a new web framework version) touches only adapter code, never business rules.", "The same use-case layer can be reused behind multiple delivery mechanisms without duplicating logic."],
            disadvantages: ["Significantly more files and indirection (interfaces, mapper classes, DTOs at each boundary) than writing directly against a framework.", "Onboarding engineers unfamiliar with the pattern can initially find tracing a single request across five files harder than reading one framework-heavy class.", "Over-applying it to a genuinely simple CRUD feature multiplies a one-field change into edits across several layers for no real benefit."],
            tradeoffs: ["Indirection and file count now vs. framework/database migration cost and testability later — the payoff compounds the longer the codebase lives and the more it changes underneath.", "Strict adherence (zero framework imports anywhere in the core) vs. pragmatic partial adoption (some frameworks, like dependency-injection annotations on the core's own constructors, are tolerated in practice) — teams vary in how strictly they enforce this."],
            commonMistakes: [
                "Annotating a domain entity directly with JPA annotations (`@Entity`, `@Column`) — this makes the domain layer depend on a persistence-framework detail, violating the Dependency Rule even if it 'feels' convenient.",
                "Writing all business logic inside a Spring `@Service` class that also directly handles HTTP request/response mapping — collapsing what should be two separate layers into one.",
                "Defining the repository port in the outer (adapter) layer instead of the inner (core) layer — a port must be owned and defined by the layer that needs it, not by the layer that implements it.",
                "Applying full four-ring ceremony to a one-screen CRUD feature where the schema, the domain model, and the DTO would all be structurally identical anyway."
            ]
        },
        practice: {
            think: "Look at a method that currently does `Connection conn = DriverManager.getConnection(...); PreparedStatement stmt = conn.prepareStatement(\"SELECT * FROM orders WHERE id = ?\"); ...` directly inside a use-case class that also computes a discount. Which parts of this method are business rules, and which parts are infrastructure detail that shouldn't be visible from here at all?",
            attempt: "Refactor a `FindOrderUseCase` that currently opens a raw JDBC connection and runs a SQL query directly inside its `execute()` method, so that it depends only on a port interface instead.",
            hint: "Extract everything that mentions `Connection`, `PreparedStatement`, or SQL text into a separate class implementing a new interface (`OrderRepository`) that the use case will depend on instead — the use case should have no import of `java.sql.*` left when you're done.",
            solution: "Define `interface OrderRepository { Optional<Order> findById(String id); }` in the same package as the use case. Move every line involving `Connection`/`PreparedStatement`/SQL text into a new `JdbcOrderRepository implements OrderRepository` class in an outer, infrastructure package. Change `FindOrderUseCase` to take an `OrderRepository` in its constructor and call `orders.findById(id)` instead of running SQL directly — the use case now has zero `java.sql.*` imports.",
            explanation: "This is the Dependency Rule applied mechanically: identify the framework/infrastructure import inside an inner-layer class, extract an interface expressing only what the inner layer actually needs, and push the concrete implementation to an outer-layer adapter class — exactly the `OrderRepository`/`JpaOrderRepository`/`InMemoryOrderRepository` pattern shown in this topic's code example, just starting from raw JDBC instead."
        },
        interviewQuestions: {
            beginner: ["What is the Dependency Rule in Clean Architecture, in one sentence?", "What is a 'port' and what is an 'adapter' in Hexagonal Architecture?", "Why shouldn't a business-rule class import a database driver or a web framework class directly?"],
            intermediate: ["How does the Dependency Rule relate to the Dependency Inversion Principle from SOLID?", "What is a 'composition root,' and why does only one place in the codebase know about concrete adapter classes?", "Give an example of a common mistake that leaks an outer-layer detail into an inner layer."],
            advanced: ["How would you decide, for a specific mid-sized project, whether full Clean Architecture layering is worth its overhead versus a simpler layered approach?", "What's the practical difference between Clean Architecture's four rings and Hexagonal Architecture's ports-and-adapters, if any, once the code is actually written?", "How do you handle a use case that genuinely needs to know about pagination/streaming (arguably an infrastructure concern) without letting a database-specific pagination API leak into the core?"],
            followUps: ["If a code reviewer flags that your use-case class imports `javax.persistence.Entity`, what's the concrete refactor to fix it?", "How would you structure integration tests differently from the unit tests that use InMemoryOrderRepository, and what should each type of test actually be verifying?"]
        },
        videos: [{ title: "Understand Clean Architecture in 7 Minutes", creator: "Amichai Mantinband", url: "https://www.youtube.com/watch?v=1OLSE6tX71Y" }],
        revisionCheatSheet: [
            "Dependency Rule: dependencies point inward only; inner layers never import outer-layer types.",
            "Clean Architecture rings (inner->outer): Entities -> Use Cases -> Interface Adapters -> Frameworks & Drivers.",
            "Port = interface defined by the core expressing what it needs. Adapter = concrete implementation living outside the core.",
            "This is DIP applied at the whole-application scale: high-level policy depends on abstractions, not concrete details.",
            "Composition root = the one place where concrete adapters are actually wired to ports (main() / DI config).",
            "Testability payoff: swap a real DB adapter for an in-memory fake in unit tests without touching business logic.",
            "Red flag: a domain/use-case class importing a framework annotation (@Entity, @RestController) or java.sql.* directly."
        ],
        assessment: {
            questions: [
                { q: "What does the Dependency Rule in Clean Architecture require?", options: ["Outer layers may depend on inner layers, and inner layers may depend on outer layers equally", "Source-code dependencies may only point inward, toward more abstract, higher-level policy", "All classes must implement at least one interface", "Database code must be written before business logic code"], correctIndex: 1, explanation: "The Dependency Rule specifically forbids inner layers (entities, use cases) from depending on outer layers (frameworks, databases, UI) — dependencies flow inward only." },
                { q: "In Ports and Adapters terminology, what is a 'port'?", options: ["A network port number the service listens on", "An interface defined by the core expressing what it needs from the outside world", "A concrete database connection class", "A REST API endpoint URL"], correctIndex: 1, explanation: "A port is an abstraction (interface) owned by the application core; adapters are the concrete implementations, living outside the core, that satisfy that interface." },
                { q: "Why is a unit test able to substitute an InMemoryOrderRepository for a JpaOrderRepository without changing the use case under test?", options: ["Because Java allows any class to be swapped for any other at runtime", "Because the use case depends only on the OrderRepository interface (port), not on either concrete implementation", "Because JPA and in-memory storage produce identical bytecode", "Because unit tests automatically mock all dependencies"], correctIndex: 1, explanation: "The use case's constructor takes an OrderRepository interface type; any class implementing that interface, real or fake, can be substituted without the use case's code changing at all." },
                { q: "A domain Order class is annotated with @Entity and @Column from JPA. What does this violate?", options: ["Nothing -- this is standard practice and encouraged", "The Dependency Rule, because an inner-layer (domain) class now depends on an outer-layer (persistence framework) detail", "The Single Responsibility Principle only", "The Liskov Substitution Principle"], correctIndex: 1, explanation: "JPA annotations are a framework/persistence detail belonging to the outer layer; putting them directly on a domain entity makes the innermost layer depend on outer-layer machinery, which the Dependency Rule forbids." },
                { q: "What is the 'composition root' in a Clean/Hexagonal architecture application?", options: ["The root folder of the Git repository", "The single place (e.g. main() or DI configuration) where concrete adapters are instantiated and wired to the ports the core defined", "The topmost interface in the class hierarchy", "The main business entity class"], correctIndex: 1, explanation: "The composition root is deliberately the only place in the codebase that knows about and instantiates concrete adapter classes, keeping every other part of the core dependent only on interfaces." }
            ]
        }
    }),

    buildTopic({
        id: "api-contracts",
        module: "lld-modeling-architecture",
        order: 906,
        title: "API Contracts",
        track: "LLD",
        prerequisites: ["interfaces-abstraction-encapsulation-polymorphism"],
        relatedTopics: ["clean-architecture-layering", "validation-and-error-handling", "microservices", "testability-and-unit-testing"],
        estimatedMinutes: 35,
        theory: {
            definition: `An **API contract** is the explicit, agreed-upon interface between two pieces of code — two classes, or two services across a network. It specifies not just method signatures but the behavioral promises each side makes:

- **Preconditions** — what the caller must guarantee before calling.
- **Postconditions** — what the callee guarantees is true after it returns.
- **Invariants** — what must remain true throughout.

This discipline was formalized as **Design by Contract** by Bertrand Meyer in the Eiffel language.`,
            whyItExists: `A compiler only checks that types line up, not that behavior is compatible. Code can compile against an interface and still violate the unwritten assumptions the caller depends on — "this list is never null," "amount must be positive."

In distributed systems this gets worse. Two teams evolve their halves of an integration independently, and without an explicit, verified contract, a change that looks harmless to the team making it can silently break every consumer in production — discovered only after deployment, rather than at compile time.`,
            coreConcepts: [
                "**Precondition**: what the caller must ensure is true before invoking an operation — e.g. `withdraw(amount)` requires `amount > 0`.",
                "**Postcondition**: what the callee guarantees is true after the operation completes — e.g. after `withdraw(amount)` succeeds, `balance == oldBalance - amount`.",
                "**Invariant**: a condition that must hold true both before and after every public operation on an object — e.g. `balance >= 0` always holds for a non-overdraft `Account`.",
                "**Backward-compatible (non-breaking) change**: existing consumers keep working unmodified — e.g. adding a new optional response field, or adding a new interface method as a `default` method with a sensible fallback.",
                "**Breaking change**: existing consumers stop compiling or start behaving incorrectly — e.g. adding a new abstract interface method, removing/renaming a field, tightening a precondition, or loosening a postcondition guarantee.",
                "**Consumer-Driven Contract (CDC) testing**: instead of the provider unilaterally deciding the contract, each consumer publishes the exact request/response shapes it actually depends on, and CI verifies the provider against the union of all consumer-authored contracts before every deploy."
            ],
            howItWorks: `Adding a method to a published Java interface breaks every existing implementer unless it's declared \`default\` with a workable fallback body. Java resolves interface implementation per class at compile time, so every class that ever wrote \`implements Foo\` must supply every abstract method that interface declares — adding a new abstract method retroactively changes the contract for code you don't control.

The same logic applies at the service boundary:

| Change | Java interface equivalent | Effect on consumers |
|---|---|---|
| Adding a **required** field to a JSON request body | Adding a new abstract interface method | Every existing caller who doesn't send that field now fails — breaking. |
| Adding an **optional** field with a sensible default | Adding a \`default\` method | Callers who don't care about it are unaffected — backward-compatible. |`,
            internalMechanics: `For interfaces, the JVM resolves a \`default\` method only when a class doesn't itself override it, giving old implementers a working fallback instead of a compile error. This is precisely why Java added \`default\` methods in Java 8 — to let the standard library add methods to interfaces like \`Collection\` without breaking every existing implementation.

For **consumer-driven contract testing** (commonly via Pact): a consumer's own test suite generates a contract file describing the exact requests it makes and the responses it expects, and publishes it to a shared broker. The provider's CI pipeline then pulls every currently-registered consumer contract and verifies its real API against each one before deploying — so a provider physically cannot ship a change that breaks a known consumer without its own CI failing first.`,
            analogy: "A restaurant menu is a contract: if the kitchen silently changes the Caesar salad recipe to include shellfish — an undocumented change to an implicit precondition ('vegetarian-safe') — a regular customer's order looks syntactically identical to before but is now unsafe. The menu text (the interface signature) didn't change; the semantic guarantee behind it did, which is exactly the kind of breakage type-checking alone can never catch."
        },
        mentalModel: "Types are the syntax of a contract. Preconditions, postconditions, and invariants are its semantics. Consumer-driven contract tests are how you verify the semantics actually held in practice, not just that the syntax lined up.",
        examples: {
            realWorld: [
                "Stripe's API versioning strategy freezes a contract per merchant account and treats all new fields as strictly additive/opt-in, so an integration written years ago against an old API version keeps working unmodified even as the API evolves.",
                "A microservices team lets its Orders service freely refactor its internal database schema, confident that CI will fail immediately if the refactor accidentally changes a field the separate Payments service's consumer-driven contract actually asserts on.",
                "Java's own standard library added default methods like `List.sort(Comparator)` in Java 8 specifically so millions of existing `List` implementations across the ecosystem wouldn't break when the interface gained new functionality."
            ],
            code: {
                language: "java",
                snippet: "// v1 -- published interface, already has external implementers\ninterface NotificationSender {\n    void send(String recipient, String message); // precondition: recipient non-null & non-empty\n}\n\n// BREAKING CHANGE: every existing implementer now fails to compile --\n// this silently changes the contract for code you don't own.\ninterface NotificationSenderBroken {\n    void send(String recipient, String message);\n    void sendBulk(List<String> recipients, String message); // new abstract method\n}\n\n// BACKWARD-COMPATIBLE: existing implementers are untouched;\n// only classes that want the new behavior override it.\ninterface NotificationSenderSafe {\n    void send(String recipient, String message);\n\n    default void sendBulk(List<String> recipients, String message) {\n        for (String r : recipients) send(r, message); // sane default in terms of the existing contract\n    }\n}\n\n// Design by contract in practice: precondition + invariant enforced explicitly\nclass Account {\n    private double balance; // invariant: balance must never go negative\n\n    void withdraw(double amount) {\n        if (amount <= 0) throw new IllegalArgumentException(\"precondition violated: amount must be positive\");\n        if (amount > balance) throw new IllegalStateException(\"precondition violated: insufficient funds\");\n        balance -= amount;\n        assert balance >= 0 : \"invariant violated: balance went negative\"; // postcondition/invariant check\n    }\n}",
                explanation: "`NotificationSenderBroken` adds a new abstract method, forcing every existing implementer to be edited before it compiles again — a breaking change. `NotificationSenderSafe` adds the identical new capability as a `default` method with a fallback implemented purely in terms of the existing `send()` method, so every existing implementer keeps compiling and behaving exactly as before. `Account.withdraw()` explicitly checks its precondition (`amount` positive, sufficient funds) before mutating state and asserts its invariant (`balance >= 0`) afterward — the kind of check a type signature alone can never express."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class NotificationSender {\n        <<interface>>\n        +send(recipient, message) void\n        +sendBulk(recipients, message) void\n    }\n    class EmailSender {\n        +send(recipient, message) void\n    }\n    class SmsSender {\n        +send(recipient, message) void\n        +sendBulk(recipients, message) void\n    }\n    NotificationSender <|.. EmailSender : uses default sendBulk()\n    NotificationSender <|.. SmsSender : overrides sendBulk()",
            caption: "Adding sendBulk() as a default method lets EmailSender keep compiling unchanged (inherits the default), while SmsSender optionally overrides it with a more efficient implementation -- a backward-compatible contract extension."
        },
        application: {
            whenToUse: ["Public library/framework interfaces with implementers you don't control.", "Service boundaries between independently-deployed teams, where consumer-driven contract testing catches breaking changes in CI before they reach production.", "Any method whose caller must satisfy non-obvious preconditions (ordering, non-null, positive values) that a type signature alone can't express — document and check them explicitly."],
            whenNotToUse: ["A private internal interface with a single implementation in the same module and the same deploy — refactoring both sides in one commit is simpler than contract-testing ceremony.", "Prototype code where the 'contract' is expected to change entirely within days.", "Overly defensive precondition checks on purely internal, already-validated data passed between trusted private methods in the same class."],
            comparisons: [
                { vs: "Schema validation (OpenAPI/protobuf)", note: "Schema validation checks the syntax of a message (field names, types) but says nothing about behavioral guarantees like 'refund amount can never exceed the original charge' — Design by Contract and consumer-driven contract tests check the semantics schema validation can't see." },
                { vs: "End-to-end testing", note: "CDC tests are fast and isolated (no real network calls to a live dependent service) but are only as good as what consumers actually assert; end-to-end tests catch integration issues CDC tests miss, at the cost of being slower and more brittle." }
            ],
            advantages: ["Makes implicit assumptions explicit and checkable instead of tribal knowledge that lives only in a senior engineer's head.", "Consumer-driven contract testing lets a provider team refactor freely and confidently, as long as CI-verified consumer contracts still pass.", "Default methods let a public interface evolve without forcing a coordinated release across every implementer at once."],
            disadvantages: ["Design by Contract checks (assertions) add runtime overhead and are sometimes disabled in production JVMs by default (`-ea` flag), so precondition violations can be silently skipped unless checks are written as real exceptions instead.", "Consumer-driven contract testing requires organizational buy-in — every consumer team must actually author and maintain contracts, or the safety net has gaps.", "Not every 'non-breaking-looking' change is actually safe — adding a required enum value can break a consumer that exhaustively switches on the old set of values, even though it looks additive."],
            tradeoffs: ["Strict, verified contracts (CDC, explicit pre/postcondition checks) cost setup and ongoing maintenance effort against the alternative — silent breakage discovered in production.", "Adding a `default` method preserves compatibility but can mask a genuinely new required responsibility that some implementers should be forced to think about explicitly rather than silently inherit a generic fallback for."],
            commonMistakes: [
                "Assuming any new field is automatically backward-compatible without checking whether existing consumers do strict/exhaustive validation that would reject the new, unrecognized field.",
                "Adding an abstract method to a published interface 'just this once' without providing a default, breaking every external implementer silently until their next build.",
                "Writing a provider-driven contract (the provider unilaterally decides what 'the contract' is) and calling it consumer-driven — real CDC testing means the contract's content comes from what consumers actually assert, not from provider documentation.",
                "Treating a loosened precondition or a tightened postcondition as automatically safe — loosening what the caller must provide is compatible, but tightening what the callee guarantees to deliver can still break a consumer relying on the old, stronger guarantee."
            ]
        },
        practice: {
            think: "A published `interface PaymentGateway { PaymentResult charge(String cardToken, BigDecimal amount); }` is already implemented by three separate teams' payment adapters (Stripe, Adyen, an internal test double). Product now wants a `refund` capability added to this interface.",
            attempt: "Propose how to add refund support to `PaymentGateway` without breaking any of the three existing implementers, and describe how you'd set up a consumer-driven contract test to protect this interface going forward.",
            hint: "Think about what happens if `refund(...)` is added as a plain abstract method versus a `default` method — and separately, think about what a 'consumer' even means for an interface implemented internally versus an interface exposed as a network API to other teams.",
            solution: "Add `default PaymentResult refund(String transactionId, BigDecimal amount) { throw new UnsupportedOperationException(\"Refunds not supported by this gateway\"); }` to the interface — every existing implementer keeps compiling untouched, and only gateways that actually support refunds need to override it with a real implementation (Stripe and Adyen likely would; the internal test double might not need to). For the network-API version of this same problem (if `PaymentGateway` were actually a remote service each team calls over HTTP), each consuming team would write a Pact-style consumer contract capturing exactly the request/response shape it depends on (e.g. 'a successful charge returns a `transactionId` and `status: SUCCEEDED`'), publish it to a shared broker, and the Payments provider team's CI would verify its real API against every registered consumer contract before every deploy — catching a breaking change to the charge/refund response shape before it ships, rather than after a consumer's production traffic starts failing.",
            explanation: "The `default` method with a safe fallback (throwing rather than silently no-op'ing) is the correct backward-compatible extension because it doesn't force existing code to change, but it also doesn't silently pretend refunds succeeded — it fails loudly and explicitly for implementers that haven't opted in, which respects the existing contract's honesty rather than papering over the gap."
        },
        interviewQuestions: {
            beginner: ["What are preconditions, postconditions, and invariants in Design by Contract?", "Why does adding a new abstract method to a published Java interface break its existing implementers?", "What problem does a `default` method solve when evolving an interface?"],
            intermediate: ["What is the difference between provider-driven and consumer-driven contract testing?", "Give an example of a change to a JSON API response that looks backward-compatible but actually isn't.", "How do preconditions/postconditions/invariants differ from simple type signatures in what they guarantee?"],
            advanced: ["How would you design a versioning strategy for a public API so that a majority of changes never require a new version number at all?", "Walk through how a Pact-style consumer-driven contract test actually prevents a provider from deploying a breaking change — what specifically runs, and where?", "When is loosening a precondition or tightening a postcondition still a breaking change, contrary to the usual intuition that 'loosening requirements is always safe'?"],
            followUps: ["If a consumer's contract test starts failing right before a planned deploy, what should happen next in the release process?", "How would you retrofit consumer-driven contract testing onto an existing API that currently has no contract tests at all, without stopping all feature work to do it?"]
        },
        videos: [{ title: "Contract Testing using PACT with CODE Examples", creator: "QA Underground", url: "https://www.youtube.com/watch?v=arfwmRNTwp0" }],
        revisionCheatSheet: [
            "Precondition: caller's obligation before calling. Postcondition: callee's guarantee after returning. Invariant: always true.",
            "Backward-compatible: adding an optional field, or an interface method as `default` with a sane fallback.",
            "Breaking: adding a required field, adding an abstract interface method, tightening a precondition, loosening a postcondition.",
            "Java `default` methods exist specifically so an interface can grow without breaking every existing implementer.",
            "Consumer-Driven Contract testing: consumers author the contract from what they actually use; providers verify against the union in CI before every deploy.",
            "Types check syntax; Design by Contract and CDC tests check semantics -- both are needed, neither alone is sufficient.",
            "Watch out: a 'looks additive' change (new required enum value, stricter validation) can still break a consumer's exhaustive/strict handling."
        ],
        assessment: {
            questions: [
                { q: "Why does adding a new abstract method to a published Java interface break its existing implementers?", options: ["Java forbids interfaces from having more than one method", "Every class that declared `implements` must supply every abstract method the interface declares, so a new one retroactively demands changes from code you don't control", "Interfaces cannot be extended after the first release", "It only breaks implementers if the method is public"], correctIndex: 1, explanation: "Java resolves interface implementation per class at compile time, requiring every abstract method to be supplied — adding one is equivalent to changing the contract retroactively for every existing implementer." },
                { q: "How does a `default` method preserve backward compatibility when extending an interface?", options: ["It removes the need for any implementer to ever override it", "It provides a fallback body so existing implementers compile and behave sensibly without being edited, while new implementers may still override it", "It makes the method private so it doesn't count as part of the contract", "It automatically generates unit tests for the new method"], correctIndex: 1, explanation: "A default method supplies a working implementation inherited by any class that doesn't override it, so existing implementers require zero changes to keep compiling, exactly like adding an optional field to a request." },
                { q: "In consumer-driven contract testing, who defines the contract that gets verified?", options: ["The provider team, unilaterally, based on their own documentation", "Each consumer, based on exactly what it actually depends on from the provider", "A neutral third-party standards body", "The contract is generated automatically from the provider's database schema"], correctIndex: 1, explanation: "Consumer-driven contract testing inverts the usual provider-first assumption: each consumer publishes a contract describing precisely the requests/responses it relies on, and the provider's CI verifies against the union of all of these before deploying." },
                { q: "Which of the following is an example of a postcondition (as opposed to a precondition)?", options: ["\"amount must be greater than zero\" before calling withdraw()", "\"balance equals the old balance minus the withdrawn amount\" after withdraw() completes", "\"the account object must not be null\"", "\"the caller must be authenticated\""], correctIndex: 1, explanation: "A postcondition describes what the callee guarantees is true after the operation finishes — here, that the balance was correctly decremented — as opposed to a precondition, which is an obligation on the caller before the call." },
                { q: "A team adds a new required field to an API's JSON request body and calls it a backward-compatible change. Why is this classification likely wrong?", options: ["JSON does not support adding new fields at all", "Existing callers who don't send the new required field will now fail, which is the definition of a breaking change", "Required fields are always backward-compatible by definition", "Only response bodies can have breaking changes, never request bodies"], correctIndex: 1, explanation: "A required field forces every existing caller to be updated before their requests succeed again — structurally identical to adding a new abstract interface method, which is a breaking change, not a backward-compatible one." }
            ]
        }
    })
];
