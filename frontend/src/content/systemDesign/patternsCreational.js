import { buildTopic } from "./schema";

export const topics = [
    buildTopic({
        id: "pattern-factory-method",
        module: "patterns-creational",
        order: 1101,
        title: "Factory Method",
        track: "Design Pattern",
        category: "Creational",
        prerequisites: ["oop-principles", "solid-kiss-dry-yagni"],
        relatedTopics: ["pattern-abstract-factory", "pattern-builder", "pattern-singleton"],
        estimatedMinutes: 25,
        theory: {
            definition: `**Factory Method** defines an interface for creating an object, but lets subclasses decide which concrete class to instantiate. Instead of the client (or a base class) calling \`new ConcreteProduct()\` directly, it calls an abstract \`createProduct()\` method that each subclass overrides to return the specific product it's responsible for.`,
            whyItExists: `Without it, a class that needs to produce different kinds of related objects ends up littered with \`if/else\` or \`switch\` blocks calling \`new EmailNotification()\`, \`new SmsNotification()\`, and so on. Every time a new type is added, you have to edit that block — which violates the **Open/Closed Principle** and scatters \`new\` calls (concrete-class coupling) across the codebase.

**Factory Method** exists to push the "which concrete class do I build" decision down into subclasses, so the code that *uses* the product only ever depends on an abstract base or interface, never on a concrete type.`,
            coreConcepts: [
                "**Product**: the abstract type (interface or abstract class) that all concrete products implement.",
                "**Creator**: an abstract class that declares the factory method (often `abstract Product createProduct()`) and usually contains other logic that uses the product without knowing its concrete type.",
                "**ConcreteCreator**: a subclass of `Creator` that overrides the factory method to return one specific `ConcreteProduct`.",
                "**The key inversion**: the Creator's other methods call `createProduct()` polymorphically — the decision of *which* product to build is deferred to whichever ConcreteCreator is instantiated, not hard-coded in the base class."
            ],
            howItWorks: `\`Creator\` declares \`abstract Notification createNotification()\` plus a concrete method like \`send(String message)\` that calls \`Notification n = createNotification(); n.deliver(message);\`. \`Creator\` never knows or imports \`EmailNotification\` or \`SmsNotification\`.

\`EmailNotificationCreator extends Creator\` overrides \`createNotification()\` to \`return new EmailNotification();\`, and \`SmsNotificationCreator\` does the same for \`SmsNotification\`.

The client picks *which creator* to instantiate once (e.g. based on user preference), and from then on calls only \`creator.send(message)\` — the branching on notification type has been replaced by polymorphic dispatch through subclassing.`,
            internalMechanics: `A very common lightweight variant seen in real Java code (and often confused with Factory Method) is the **"simple factory"**: a single static method like \`NotificationFactory.create(String type)\` with a \`switch\` inside.

That is NOT the GoF Factory Method pattern — it's just a centralized \`if\`/\`switch\`, still requires editing the method to add a new type, and there is no subclassing or polymorphism involved. True Factory Method requires a Creator *hierarchy* where each subclass supplies its own product, so adding a new product type means adding a new Creator subclass without touching existing code (true Open/Closed).

Frameworks lean on this constantly: \`java.util.Calendar.getInstance()\` is technically a static factory, but JDBC's \`Connection.createStatement()\` and \`Collection.iterator()\` are closer to real Factory Method — the concrete \`Connection\`/\`Collection\` implementation decides which concrete \`Statement\`/\`Iterator\` to hand back, and calling code only ever sees the interface.`,
            analogy: "A logistics company's abstract `Transporter` class has a `deliver()` method that calls `abstract Vehicle createVehicle()`. A `RoadLogistics` subclass returns a `Truck`; a `SeaLogistics` subclass returns a `Ship`. The shipping/delivery workflow in `deliver()` is written once against the abstract `Vehicle` interface and never changes — plugging in `AirLogistics` to return a `Plane` requires zero edits to existing classes."
        },
        mentalModel: "Ask: 'does this class need to produce ONE kind of related object, but the exact concrete type should be pluggable by subclassing rather than by an if/switch?' If yes, and only a single product type is involved (not a whole family), that's Factory Method. The tell-tale smell it fixes is a base class or utility riddled with `new ConcreteX()` calls that grow every time a new variant ships.",
        examples: {
            realWorld: [
                "A cross-platform notification system where `EmailNotificationCreator` and `SmsNotificationCreator` each know how to build their own `Notification` product, while shared delivery/logging logic lives once in the abstract `NotificationCreator`.",
                "`java.util.Collection.iterator()` — each concrete collection (`ArrayList`, `HashSet`) implements the factory method to return the `Iterator` implementation appropriate to its internal structure, while code that loops with `for (T t : collection)` never knows or cares which concrete iterator it got.",
                "GUI toolkits: an abstract `Dialog` class calls `createButton()` to render its OK button; `WindowsDialog` returns a `WindowsButton`, `WebDialog` returns an `HTMLButton` — the dialog's rendering logic is written once."
            ],
            code: {
                language: "java",
                snippet: "abstract class Notification {\n    abstract void deliver(String message);\n}\n\nclass EmailNotification extends Notification {\n    void deliver(String message) { System.out.println(\"Email: \" + message); }\n}\n\nclass SmsNotification extends Notification {\n    void deliver(String message) { System.out.println(\"SMS: \" + message); }\n}\n\n// Creator: declares the factory method, and uses it without knowing concrete types\nabstract class NotificationCreator {\n    abstract Notification createNotification();\n\n    // Shared logic every creator gets for free\n    void send(String message) {\n        Notification n = createNotification();\n        System.out.println(\"[audit] dispatching notification...\");\n        n.deliver(message);\n    }\n}\n\nclass EmailNotificationCreator extends NotificationCreator {\n    Notification createNotification() { return new EmailNotification(); }\n}\n\nclass SmsNotificationCreator extends NotificationCreator {\n    Notification createNotification() { return new SmsNotification(); }\n}\n\n// Client code depends only on NotificationCreator/Notification, never on concrete classes\nclass Client {\n    void run(NotificationCreator creator) {\n        creator.send(\"Your order has shipped\");\n    }\n}",
                explanation: "`NotificationCreator.send()` is written once and never touched again; adding push notifications later means writing `PushNotification` + `PushNotificationCreator` — two new classes — with zero edits to `NotificationCreator`, `EmailNotificationCreator`, or `Client`. That is the Open/Closed Principle in action, delivered specifically through subclass-overridden object creation."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class Notification {\n        <<interface>>\n        +deliver(message)\n    }\n    class EmailNotification {\n        +deliver(message)\n    }\n    class SmsNotification {\n        +deliver(message)\n    }\n    class NotificationCreator {\n        <<abstract>>\n        +createNotification() Notification\n        +send(message)\n    }\n    class EmailNotificationCreator {\n        +createNotification() Notification\n    }\n    class SmsNotificationCreator {\n        +createNotification() Notification\n    }\n    Notification <|.. EmailNotification\n    Notification <|.. SmsNotification\n    NotificationCreator <|-- EmailNotificationCreator\n    NotificationCreator <|-- SmsNotificationCreator\n    NotificationCreator ..> Notification : creates",
            caption: "NotificationCreator declares the factory method and shared logic; each ConcreteCreator overrides createNotification() to supply one specific product."
        },
        application: {
            whenToUse: [
                "A class can't anticipate which concrete class of object it needs to create ahead of time — the decision belongs to a subclass.",
                "You want to give users of a library a hook to extend which product gets created, without forking the library's shared logic.",
                "You keep seeing a growing if/switch on a 'type' field that constructs a different concrete class in each branch."
            ],
            whenNotToUse: [
                "Only one product type will ever exist — a plain constructor is simpler and doesn't need an inheritance hierarchy.",
                "You need to create a whole *family* of related products that must stay consistent with each other (e.g. matching button + checkbox for one theme) — that's Abstract Factory, not Factory Method.",
                "The extra Creator subclass hierarchy adds more ceremony than the variation actually justifies for a small, rarely-changing set of types."
            ],
            comparisons: [
                { vs: "Simple Factory (static factory method)", note: "A single static method with a switch statement is NOT a GoF pattern — it centralizes creation but still requires editing the method for every new type. Factory Method uses real subclassing and polymorphism so new types are added via new classes, not new branches." },
                { vs: "Abstract Factory", note: "Factory Method produces one product via subclass overriding; Abstract Factory produces a whole family of related products (e.g. button + checkbox + scrollbar for one theme) through composition, typically by injecting a factory object rather than subclassing the caller." },
                { vs: "Builder", note: "Builder solves a different problem entirely — constructing one complex object step by step with many optional parts; Factory Method solves 'which class do I instantiate,' not 'how do I assemble a complicated instance.'" }
            ],
            advantages: ["Client code depends only on abstractions (Product/Creator), never concrete classes, satisfying Dependency Inversion.", "New product types are added by creating new classes, with zero changes to existing Creator or client code (Open/Closed).", "Shared behavior across all creators lives once in the base Creator class."],
            disadvantages: ["Introduces a parallel class hierarchy (one Creator subclass per Product subclass), which can feel like a lot of ceremony for a simple app.", "Can be overused — reaching for a whole Creator hierarchy when a single `if` statement would have been perfectly readable.", "Requires the caller to already know which ConcreteCreator to instantiate, so the 'which type' decision doesn't disappear, it just moves earlier."],
            tradeoffs: ["Flexibility vs simplicity: every new product type is cheap to add later, but the initial hierarchy is more code than a single constructor call for a one-off case.", "Static typing benefit vs verbosity: Java needs an explicit abstract method and subclass per variant, whereas a language with first-class functions could pass a lambda instead — worth remembering that a `Supplier<Notification>` field injected at construction time achieves a similar decoupling with less class-hierarchy overhead."],
            commonMistakes: [
                "Calling a static utility method with a switch statement a 'Factory Method' — that's a simple factory, not the GoF pattern; there is no subclass overriding a virtual factory method.",
                "Putting concrete `new ConcreteProduct()` calls inside the base Creator class 'just this once' — that immediately re-couples the base class to a concrete type and defeats the pattern's purpose.",
                "Creating a new ConcreteCreator subclass for every trivial variation when a constructor parameter or a simple factory would have sufficed.",
                "Confusing this with Abstract Factory when the real requirement is a *family* of related products, not a single product type."
            ]
        },
        practice: {
            think: "Look at any place in your own code where a `switch` on a `type` string decides which class to `new` up. Before writing code, decide: is this really one product type varying by subtype (Factory Method), or a whole matching family of objects (Abstract Factory)?",
            attempt: "Refactor a `PaymentProcessorFactory.create(String type)` static method (with a switch returning `CreditCardProcessor`, `PayPalProcessor`, or `BankTransferProcessor`) into a real Factory Method design: an abstract `PaymentProcessorCreator` with a `process(BigDecimal amount)` method that calls an abstract `createProcessor()`, and one ConcreteCreator subclass per payment type.",
            hint: "The shared logic (e.g. logging, fraud-check hook) belongs in `PaymentProcessorCreator.process()`, which calls `createProcessor()` polymorphically — it should never reference `CreditCardProcessor` or `PayPalProcessor` by name.",
            solution: "Define `interface PaymentProcessor { void charge(BigDecimal amount); }` with `CreditCardProcessor`, `PayPalProcessor`, `BankTransferProcessor` implementations. Define `abstract class PaymentProcessorCreator { abstract PaymentProcessor createProcessor(); void process(BigDecimal amount) { System.out.println(\"Starting fraud check...\"); createProcessor().charge(amount); } }`. Then `class CreditCardProcessorCreator extends PaymentProcessorCreator { PaymentProcessor createProcessor() { return new CreditCardProcessor(); } }`, and similarly for the other two. The client picks the right `PaymentProcessorCreator` subclass once (e.g. from user's saved payment method) and calls `.process(amount)` — no switch statement anywhere at call time.",
            explanation: "The fraud-check/logging logic that used to live next to (or inside) the switch statement now lives exactly once, in the shared `process()` method, and is automatically inherited by every current and future payment type. Adding Apple Pay later means writing `ApplePayProcessor` + `ApplePayProcessorCreator` — nothing else changes, which is the concrete payoff of Open/Closed here."
        },
        interviewQuestions: {
            beginner: ["What problem does Factory Method solve that a plain `new SomeClass()` call doesn't?", "What's the difference between a 'Creator' and a 'Product' in this pattern?", "Is a static method with a switch statement that returns different classes an example of Factory Method? Why or why not?"],
            intermediate: ["How does Factory Method achieve the Open/Closed Principle specifically?", "Give an example from the Java standard library that resembles Factory Method.", "What's the practical difference between Factory Method and Abstract Factory, and when would picking the wrong one hurt you?"],
            advanced: ["In a language with first-class functions, how could you replace an entire Creator subclass hierarchy with a single field holding a factory lambda (`Supplier<Product>`), and what do you give up by doing that?", "How would you extend a Factory Method hierarchy to support a plugin system where new product types are registered at runtime rather than known at compile time?", "What are the risks of relying heavily on inheritance-based Factory Method in a large codebase, and how does composition-based dependency injection address them?"],
            followUps: ["If a new product type needs different constructor arguments than the existing ones, how does that affect the factory method's signature?", "How would unit tests differ for a class that receives its dependencies via Factory Method subclassing versus one that receives an injected factory object?"]
        },
        videos: [{ title: "Factory Method Pattern – Design Patterns (ep 4)", creator: "Christopher Okhravi", url: "https://www.youtube.com/watch?v=EcFVTgRHJLM" }],
        revisionCheatSheet: [
            "Intent: defer instantiation of a single product type to subclasses via an overridden factory method.",
            "Creator declares abstract createProduct() plus shared logic that uses it polymorphically; ConcreteCreator overrides createProduct() to return one specific Product.",
            "NOT the same as a 'simple factory' (a static method with a switch) — that's not a GoF pattern and still requires editing to add new types.",
            "Adding a new product = new Product class + new ConcreteCreator class, zero edits to existing code (Open/Closed).",
            "One product type varying by subtype = Factory Method; a whole family of related products = Abstract Factory."
        ],
        assessment: {
            questions: [
                { q: "What does the abstract Creator class in Factory Method typically depend on?", options: ["Every concrete Product class it might ever create", "Only the abstract Product type, via the factory method's return type", "A switch statement listing all product types", "Nothing — it has no knowledge of Product at all"], correctIndex: 1, explanation: "The Creator's shared logic calls the abstract factory method and works only with the abstract Product type; it never imports or references concrete product classes." },
                { q: "A static `NotificationFactory.create(String type)` method with an internal switch statement returning different concrete classes is:", options: ["Exactly the GoF Factory Method pattern", "A 'simple factory' — useful, but not the GoF pattern, since there's no subclassing or polymorphic override", "Abstract Factory", "An anti-pattern with no legitimate use"], correctIndex: 1, explanation: "True Factory Method requires a Creator hierarchy where subclasses override a factory method; a static method with a switch is a common, simpler technique sometimes called a 'simple factory,' but it isn't the GoF pattern and still requires editing to add a type." },
                { q: "How does Factory Method satisfy the Open/Closed Principle?", options: ["By making every field private", "New product types are added via new ConcreteCreator subclasses, without modifying existing Creator or client code", "By using final classes everywhere", "It doesn't — Factory Method has nothing to do with Open/Closed"], correctIndex: 1, explanation: "Because the Creator depends only on the abstract factory method, adding a new product+creator pair requires no edits to existing classes — the system is open for extension, closed for modification." },
                { q: "What is the key difference between Factory Method and Abstract Factory?", options: ["They are the same pattern with different names", "Factory Method creates one product via subclass overriding; Abstract Factory creates a whole family of related products, typically via an injected factory object", "Abstract Factory only works with primitives", "Factory Method requires a database"], correctIndex: 1, explanation: "Factory Method is about deferring creation of a single product type to subclasses; Abstract Factory groups creation of multiple related products (that must stay consistent with each other) behind one factory interface." }
            ]
        }
    }),
    buildTopic({
        id: "pattern-abstract-factory",
        module: "patterns-creational",
        order: 1102,
        title: "Abstract Factory",
        track: "Design Pattern",
        category: "Creational",
        prerequisites: ["oop-principles", "pattern-factory-method"],
        relatedTopics: ["pattern-factory-method", "pattern-builder", "solid-kiss-dry-yagni"],
        estimatedMinutes: 25,
        theory: {
            definition: `**Abstract Factory** provides an interface for creating families of related or dependent objects without specifying their concrete classes. Each concrete factory implementation produces one complete, mutually consistent set of products (e.g. all the widgets for one UI theme), and client code is coded entirely against the abstract factory and abstract product interfaces.`,
            whyItExists: `This problem only shows up once a system needs *multiple related products that must match*. If code independently picks a \`LightButton\` here and a \`DarkCheckbox\` there, you can end up with visually or behaviorally inconsistent combinations — a light-theme button next to a dark-theme checkbox.

**Abstract Factory** exists to guarantee that whichever factory you're handed, every product it creates belongs to the same consistent family. Swapping the entire family (e.g. light theme to dark theme) then becomes a single change: swap which factory instance you're using.`,
            coreConcepts: [
                "**AbstractFactory**: an interface declaring one creation method per distinct product type in the family (e.g. `createButton()`, `createCheckbox()`).",
                "**ConcreteFactory**: implements the whole interface, and every method it implements returns products from the *same* family — this consistency is the entire point of the pattern.",
                "**AbstractProduct**: an interface for each kind of product in the family (e.g. `Button`, `Checkbox`), implemented once per family.",
                "**Client code**: only ever handed an `AbstractFactory` reference (usually via dependency injection or configuration) and only ever calls its creation methods — it never instantiates a concrete product or a concrete factory itself."
            ],
            howItWorks: `\`interface UIFactory { Button createButton(); Checkbox createCheckbox(); }\` declares one method per product in the family.

- \`LightThemeFactory implements UIFactory\` returns \`new LightButton()\` and \`new LightCheckbox()\`.
- \`DarkThemeFactory implements UIFactory\` returns \`new DarkButton()\` and \`new DarkCheckbox()\`.

A \`Dialog\` class receives a \`UIFactory\` — injected, or chosen once at startup based on user settings — and builds its UI by calling \`factory.createButton()\` and \`factory.createCheckbox()\`, never \`new LightButton()\` directly. Switching the entire application's theme is then just handing \`Dialog\` a different \`UIFactory\` implementation; every product it creates from then on is automatically theme-consistent.`,
            internalMechanics: `Internally, each \`ConcreteFactory\` method is very often implemented using Factory Method (a \`createButton()\` override that just does \`return new LightButton();\`), which is why the two patterns are frequently taught back-to-back and confused. **Abstract Factory** is really "a whole interface of factory methods, grouped so their outputs are guaranteed to be a matching set."

In real Java systems this shows up as JDBC driver factories — \`DriverManager\` hands back a \`Connection\` whose \`createStatement()\`, \`prepareStatement()\`, and \`createArray()\` all produce objects specific to that one database vendor, guaranteed to interoperate with each other — and cross-platform toolkit APIs like \`javax.xml.parsers.DocumentBuilderFactory\`, where swapping the underlying parser implementation swaps every related object it produces together.`,
            analogy: "A furniture manufacturer's `FurnitureFactory` interface declares `createChair()` and `createSofa()`. A `VictorianFurnitureFactory` produces a Victorian chair and Victorian sofa that visually match; a `ModernFurnitureFactory` produces a matching modern pair. A customer who orders 'Victorian' gets a chair and sofa that go together — they never end up with a Victorian chair paired with a Modern sofa, because both pieces came from the same concrete factory."
        },
        mentalModel: "Ask: 'if I create more than one kind of object here, do they need to belong to the same consistent family/variant, and would mixing families from different calls be a bug?' If yes, group all those creation methods behind one AbstractFactory interface, and only ever construct products through whichever concrete factory instance you were given.",
        examples: {
            realWorld: [
                "Cross-platform GUI toolkits: a `WindowsUIFactory` produces a matching `WindowsButton` + `WindowsCheckbox` + `WindowsScrollbar`; a `MacUIFactory` produces the Mac-native equivalents — the app's rendering code is written once against the abstract factory and products.",
                "Database access layers: swapping a `MySQLFactory` for a `PostgresFactory` changes which concrete `Connection`, `Statement`, and `ResultSet` implementations get created together, without touching the DAO code that uses them.",
                "Theming systems (light/dark mode) where every themed component (button, input field, card, icon set) must be created from the same theme's factory to stay visually consistent."
            ],
            code: {
                language: "java",
                snippet: "interface Button { void render(); }\ninterface Checkbox { void render(); }\n\nclass LightButton implements Button { public void render() { System.out.println(\"[Light Button]\"); } }\nclass LightCheckbox implements Checkbox { public void render() { System.out.println(\"[Light Checkbox]\"); } }\nclass DarkButton implements Button { public void render() { System.out.println(\"[Dark Button]\"); } }\nclass DarkCheckbox implements Checkbox { public void render() { System.out.println(\"[Dark Checkbox]\"); } }\n\n// Abstract Factory: one method per product in the family\ninterface UIFactory {\n    Button createButton();\n    Checkbox createCheckbox();\n}\n\nclass LightThemeFactory implements UIFactory {\n    public Button createButton() { return new LightButton(); }\n    public Checkbox createCheckbox() { return new LightCheckbox(); }\n}\n\nclass DarkThemeFactory implements UIFactory {\n    public Button createButton() { return new DarkButton(); }\n    public Checkbox createCheckbox() { return new DarkCheckbox(); }\n}\n\n// Client: depends only on UIFactory + abstract products\nclass SettingsDialog {\n    private final Button button;\n    private final Checkbox checkbox;\n\n    SettingsDialog(UIFactory factory) {\n        this.button = factory.createButton();\n        this.checkbox = factory.createCheckbox();\n    }\n\n    void render() { button.render(); checkbox.render(); }\n}",
                explanation: "`SettingsDialog` never imports `LightButton` or `DarkCheckbox` — it is handed a `UIFactory` once (e.g. `new SettingsDialog(userPrefersDark ? new DarkThemeFactory() : new LightThemeFactory())`) and every product it creates from that point on is guaranteed to belong to the same theme family, because both creation methods live on the same concrete factory instance."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class UIFactory {\n        <<interface>>\n        +createButton() Button\n        +createCheckbox() Checkbox\n    }\n    class LightThemeFactory {\n        +createButton() Button\n        +createCheckbox() Checkbox\n    }\n    class DarkThemeFactory {\n        +createButton() Button\n        +createCheckbox() Checkbox\n    }\n    class Button {\n        <<interface>>\n        +render()\n    }\n    class Checkbox {\n        <<interface>>\n        +render()\n    }\n    class LightButton\n    class DarkButton\n    class LightCheckbox\n    class DarkCheckbox\n    UIFactory <|.. LightThemeFactory\n    UIFactory <|.. DarkThemeFactory\n    Button <|.. LightButton\n    Button <|.. DarkButton\n    Checkbox <|.. LightCheckbox\n    Checkbox <|.. DarkCheckbox\n    LightThemeFactory ..> LightButton : creates\n    LightThemeFactory ..> LightCheckbox : creates\n    DarkThemeFactory ..> DarkButton : creates\n    DarkThemeFactory ..> DarkCheckbox : creates",
            caption: "Each ConcreteFactory implements the entire family of creation methods, guaranteeing every product it returns belongs to the same consistent variant."
        },
        application: {
            whenToUse: [
                "Your system must create multiple related products, and mixing products from different families would be a correctness bug (e.g. a light button with a dark checkbox).",
                "You want to make swapping an entire product family (theme, platform, database vendor) a one-line change — swap which concrete factory is injected.",
                "You're building a plugin or portability layer where the concrete implementations genuinely vary by platform/vendor but the shared interface stays the same."
            ],
            whenNotToUse: [
                "You only ever create one kind of product — that's plain Factory Method (or just a constructor), and an Abstract Factory interface would be unnecessary ceremony.",
                "The 'families' rarely or never change in practice — hard-coding a single concrete implementation is simpler and the abstraction buys you nothing.",
                "Adding a new product *type* (not just a new family) is common — Abstract Factory makes that expensive, since every existing concrete factory must be updated to implement the new creation method."
            ],
            comparisons: [
                { vs: "Factory Method", note: "Factory Method defers creation of a single product to subclasses; Abstract Factory groups creation of several related products behind one interface so an entire family stays consistent — and is often implemented internally using several Factory Methods." },
                { vs: "Builder", note: "Builder assembles one complex object step by step (many optional parts of the same object); Abstract Factory creates several separate but related objects that must match each other. They can be combined: an Abstract Factory can use a Builder internally to construct one of its complex products." },
                { vs: "Dependency Injection container", note: "In modern Java, a DI container (e.g. Spring) configured with profile-specific beans often replaces a hand-written Abstract Factory — the container decides which family of implementations to wire up based on active profile/configuration, achieving the same 'swap the whole family in one place' goal with less boilerplate." }
            ],
            advantages: ["Guarantees product consistency within a family — impossible to accidentally mix a light button with a dark checkbox.", "Swapping an entire family is a single change (which concrete factory gets instantiated/injected).", "Client code is fully decoupled from concrete product classes, satisfying Dependency Inversion."],
            disadvantages: ["Adding a brand-new product type to the family requires changing the AbstractFactory interface and every ConcreteFactory that implements it — expensive if new product types appear often.", "More interfaces and classes than a simple factory method for the same functionality — real overhead for small families.", "Can feel over-engineered if the number of families in practice is fixed at one and never actually varies."],
            tradeoffs: ["Consistency guarantee vs extensibility cost: you get strong compile-time guarantees that families stay matched, at the cost of every family implementation needing to grow in lockstep whenever a new product type is introduced.", "Compile-time family selection (subclassing/injection) vs configuration-driven family selection (a DI container profile) — the latter is more flexible operationally but pushes the wiring decision to configuration files instead of code."],
            commonMistakes: [
                "Building an Abstract Factory for a system that will only ever have one concrete family — this is speculative generality with no real payoff.",
                "Letting client code reach past the factory and instantiate one concrete product directly 'just this once,' silently breaking the consistency guarantee the whole pattern exists for.",
                "Confusing this pattern with Factory Method when only a single product type is actually being varied.",
                "Forgetting that adding a new product type means touching every ConcreteFactory — underestimating this maintenance cost when picking the pattern."
            ]
        },
        practice: {
            think: "Before writing code, list every product type your factory interface must create, and confirm they genuinely need to travel together as a family (would mixing them from two different concrete factories actually be wrong?).",
            attempt: "Design an Abstract Factory for a cross-database persistence layer supporting MySQL and PostgreSQL, where each vendor needs its own consistent `Connection` and `QueryBuilder` implementation that must be used together (a MySQL QueryBuilder generates SQL incompatible with a Postgres Connection).",
            hint: "Declare `interface DatabaseFactory { Connection createConnection(); QueryBuilder createQueryBuilder(); }`, then one ConcreteFactory per vendor implementing both methods consistently.",
            solution: "Define `interface Connection { void open(); }` and `interface QueryBuilder { String buildSelect(String table); }`, with `MySqlConnection`/`MySqlQueryBuilder` and `PostgresConnection`/`PostgresQueryBuilder` implementations. Define `interface DatabaseFactory { Connection createConnection(); QueryBuilder createQueryBuilder(); }`, then `class MySqlFactory implements DatabaseFactory { ... returns MySqlConnection/MySqlQueryBuilder ... }` and `class PostgresFactory implements DatabaseFactory { ... returns Postgres equivalents ... }`. A `Repository` class receives a single `DatabaseFactory` in its constructor and calls `factory.createConnection()` / `factory.createQueryBuilder()` — it can never end up with a MySQL connection paired with a Postgres query builder, because both come from the same factory instance.",
            explanation: "The pattern's payoff here is structural, not just stylistic: it is *impossible* by construction for `Repository` to mismatch a connection and query builder from different vendors, because there is no code path that lets it request them from two different factories. Migrating the whole app to a new database is then a one-line change at the composition root — swap `new MySqlFactory()` for `new PostgresFactory()`."
        },
        interviewQuestions: {
            beginner: ["What does 'family of related products' mean in the context of Abstract Factory?", "How does a ConcreteFactory differ from an AbstractFactory?", "Give a simple example of two products that would need to belong to the same family."],
            intermediate: ["How is Abstract Factory typically implemented in terms of Factory Method internally?", "What goes wrong if client code is allowed to construct one concrete product directly instead of going through the factory?", "What's the cost of adding a brand new product type (not just a new family) to an existing Abstract Factory design?"],
            advanced: ["How would a Spring-style dependency injection container with configuration profiles replace a hand-written Abstract Factory, and what do you gain or lose doing that?", "How would you evolve an Abstract Factory design if you needed to support families that share most, but not all, products (e.g. one family lacks a scrollbar concept)?", "Abstract Factory and the Bridge pattern can look structurally similar — how do their intents differ?"],
            followUps: ["If the number of product types in the family were to double, how would that affect every existing ConcreteFactory implementation?", "How would you unit test client code that depends on an AbstractFactory, without needing every concrete family to exist?"]
        },
        videos: [{ title: "Abstract Factory Pattern – Design Patterns (ep 5)", creator: "Christopher Okhravi", url: "https://www.youtube.com/watch?v=v-GiuMmsXj4" }],
        revisionCheatSheet: [
            "Intent: create a family of related products, guaranteeing they stay mutually consistent, without exposing concrete classes to the client.",
            "AbstractFactory interface declares one method per product type; each ConcreteFactory implements the whole interface for one family.",
            "Client depends only on AbstractFactory + abstract product interfaces — never instantiates a concrete product directly.",
            "Adding a new FAMILY (e.g. new theme) = one new ConcreteFactory. Adding a new PRODUCT TYPE = editing the interface + every existing ConcreteFactory (expensive).",
            "Often implemented internally via several Factory Methods, one per creation method on the interface."
        ],
        assessment: {
            questions: [
                { q: "What is the primary guarantee an Abstract Factory provides that a set of independent Factory Methods would not?", options: ["Faster object creation", "That every product created together belongs to the same consistent family/variant", "Thread safety", "Automatic serialization"], correctIndex: 1, explanation: "Because all creation methods for one family live on the same ConcreteFactory instance, it's structurally impossible to accidentally mix products from different families." },
                { q: "What is the main cost of adding a brand-new product TYPE (not a new family) to an Abstract Factory design?", options: ["There is no cost, it's free", "The AbstractFactory interface and every existing ConcreteFactory implementation must be updated", "It requires switching languages", "Only the client code needs to change"], correctIndex: 1, explanation: "Every ConcreteFactory implements the full interface, so adding a new creation method means every concrete family implementation must now supply that product too." },
                { q: "How does Abstract Factory differ from Builder?", options: ["They are the same pattern", "Abstract Factory creates several related but separate objects that must match; Builder assembles one complex object step by step from many optional parts", "Builder can only build primitives", "Abstract Factory requires a database connection"], correctIndex: 1, explanation: "Builder is about the step-by-step construction of a single complex object; Abstract Factory is about producing multiple distinct objects that must belong to the same consistent family." },
                { q: "In the light/dark theme UI example, what would break the pattern's core guarantee?", options: ["Injecting a single UIFactory into the Dialog constructor", "Client code calling `new DarkButton()` directly instead of going through the injected factory", "Having both LightThemeFactory and DarkThemeFactory implement the same interface", "Declaring createButton() and createCheckbox() on the same interface"], correctIndex: 1, explanation: "If client code bypasses the factory and constructs a concrete product directly, it can mismatch families (e.g. a light button next to factory-created dark checkboxes), defeating the entire purpose of the pattern." }
            ]
        }
    }),
    buildTopic({
        id: "pattern-builder",
        module: "patterns-creational",
        order: 1103,
        title: "Builder",
        track: "Design Pattern",
        category: "Creational",
        prerequisites: ["oop-principles", "immutability"],
        relatedTopics: ["immutability", "pattern-factory-method", "pattern-abstract-factory"],
        estimatedMinutes: 25,
        theory: {
            definition: `**Builder** separates the construction of a complex object from its final representation, letting the same step-by-step construction process create different configurations of that object. A \`Builder\` accumulates configuration via chained setter-like methods and produces the finished — often immutable — object only when \`build()\` is called.`,
            whyItExists: `It exists to kill the **"telescoping constructor"** anti-pattern: a class with many optional fields ends up with a pile of overloaded constructors, for example:

- \`Pizza(size)\`
- \`Pizza(size, cheese)\`
- \`Pizza(size, cheese, pepperoni)\`
- \`Pizza(size, cheese, pepperoni, mushrooms)\`

This is unreadable at the call site — \`new Pizza(12, true, false, true, false, true)\` gives no clue what each boolean means — and it combinatorially explodes as more fields are added.

**Builder** replaces that with named, chainable calls (\`new PizzaBuilder().size(12).cheese().mushrooms().build()\`) that are self-documenting and let you add new optional fields without creating new constructor overloads.`,
            coreConcepts: [
                "**Builder**: exposes one fluent method per configurable field/part (`withX()` or just `x()`), each returning `this` so calls can be chained, plus a terminal `build()` method.",
                "**Product**: the object being constructed — ideally immutable once built, with a constructor that is only ever called from inside `build()`.",
                "**Fluent interface**: the chained method-call style (`builder.a().b().c().build()`) that reads like a mini configuration DSL at the call site.",
                "**Director** (optional): a class that knows a specific *sequence* of builder calls to produce a particular standard configuration, so that sequence isn't duplicated at every call site — rarely used in modern Java, since named builder methods usually make the sequence obvious already."
            ],
            howItWorks: `The target class's constructor is made \`private\` (or package-private) and only accepts a fully-populated \`Builder\`. The \`Builder\` has one field per optional/required parameter, a chainable method per field that sets it and returns \`this\`, and validates required fields inside \`build()\` before calling \`new Product(this)\`.

Because the resulting \`Product\` copies its final state out of the builder in that one constructor call and exposes no setters afterward, the finished object is immutable and safe to share across threads without defensive copying at every read.`,
            internalMechanics: `A very common Java idiom pairs Builder with a static nested class: \`public class HttpRequest { public static class Builder { ... } }\`, so callers write \`new HttpRequest.Builder().url(...).method("GET").build()\`.

Real-world examples include \`StringBuilder\`/\`StringBuffer\` (each \`.append()\` call returns \`this\`), \`java.time.LocalDate\` construction helpers, most HTTP client libraries' request builders (OkHttp's \`Request.Builder\`), and Lombok's \`@Builder\` annotation, which generates exactly this boilerplate — private constructor, static nested Builder class, chained setters, \`build()\` — automatically from field declarations.

A subtlety worth knowing: if \`build()\` doesn't defensively copy mutable fields like a \`List\` passed into the builder, a caller who still holds a reference to that list can mutate the "immutable" product after construction. A true deep-immutable builder copies collections at \`build()\` time.`,
            analogy: "Ordering a custom sandwich at a deli: instead of a single overwhelming form with fifty checkboxes (or fifty different pre-set sandwich constructors), you make one incremental decision at a time — bread, then protein, then toppings, then sauce — and the sandwich is only actually assembled once you say 'that's everything.' Two different customers can use the exact same ordering *process* to end up with two completely different finished sandwiches."
        },
        mentalModel: "Ask: 'does this object have several optional fields, such that different valid instances would need different subsets configured, and would a single constructor for all of them be unreadable or require dozens of overloads?' If yes, that's the telescoping-constructor smell Builder exists to cure.",
        examples: {
            realWorld: [
                "`StringBuilder` in the JDK — `.append()` returns `this`, chaining calls, and `.toString()` acts as the terminal 'build' step producing the final immutable `String`.",
                "HTTP client request builders (e.g. OkHttp's `Request.Builder`, or `HttpRequest.newBuilder()` in `java.net.http`) — a request has many optional parts (headers, method, body, timeout) best set incrementally.",
                "Lombok's `@Builder` annotation, which generates this exact private-constructor-plus-static-Builder-class boilerplate automatically from a POJO's fields."
            ],
            code: {
                language: "java",
                snippet: "public final class UserProfile {\n    private final String username;   // required\n    private final String email;      // required\n    private final String bio;        // optional\n    private final String avatarUrl;  // optional\n    private final boolean isPublic;  // optional, defaults to false\n\n    private UserProfile(Builder b) {\n        this.username = b.username;\n        this.email = b.email;\n        this.bio = b.bio;\n        this.avatarUrl = b.avatarUrl;\n        this.isPublic = b.isPublic;\n    }\n\n    public static class Builder {\n        private final String username; // required, set via constructor\n        private final String email;    // required, set via constructor\n        private String bio = \"\";\n        private String avatarUrl = null;\n        private boolean isPublic = false;\n\n        public Builder(String username, String email) {\n            this.username = username;\n            this.email = email;\n        }\n\n        public Builder bio(String bio) { this.bio = bio; return this; }\n        public Builder avatarUrl(String url) { this.avatarUrl = url; return this; }\n        public Builder makePublic() { this.isPublic = true; return this; }\n\n        public UserProfile build() {\n            if (username == null || username.isBlank()) throw new IllegalStateException(\"username required\");\n            return new UserProfile(this);\n        }\n    }\n}\n\n// Usage:\nUserProfile profile = new UserProfile.Builder(\"amit\", \"amit@example.com\")\n        .bio(\"Backend engineer\")\n        .makePublic()\n        .build();",
                explanation: "Required fields (`username`, `email`) are forced through the Builder's own constructor so it's impossible to `build()` without them; optional fields (`bio`, `avatarUrl`, `isPublic`) each get a clearly-named chainable method instead of a growing pile of constructor overloads. `UserProfile` itself has no public constructor and no setters, so once built it is immutable and safe to hand to other threads without copying."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class UserProfile {\n        -String username\n        -String email\n        -String bio\n        -String avatarUrl\n        -boolean isPublic\n        -UserProfile(Builder)\n    }\n    class Builder {\n        -String username\n        -String email\n        -String bio\n        -String avatarUrl\n        -boolean isPublic\n        +Builder(username, email)\n        +bio(bio) Builder\n        +avatarUrl(url) Builder\n        +makePublic() Builder\n        +build() UserProfile\n    }\n    Builder ..> UserProfile : constructs\n    UserProfile *-- Builder : static nested class",
            caption: "Builder accumulates optional configuration via chained calls; build() validates required state and constructs the immutable UserProfile in a single step."
        },
        application: {
            whenToUse: [
                "An object has several optional parameters/fields, especially more than 3-4, where a single constructor would be unreadable or need many overloads.",
                "You want the finished object to be immutable, but construction genuinely needs to happen incrementally (values arrive from different places before the object is finalized).",
                "You want self-documenting construction — `builder.withTimeout(30).withRetries(3).build()` reads far better than five positional constructor arguments."
            ],
            whenNotToUse: [
                "The object has one or two required fields and no optional ones — a plain constructor is simpler and Builder is unnecessary ceremony.",
                "All fields are always required together and there's no meaningful 'partial' state — a constructor plus validation is just as clear.",
                "You need to create a family of *different but related* objects rather than configure one object — that's Abstract Factory's job, not Builder's."
            ],
            comparisons: [
                { vs: "Telescoping constructors", note: "The anti-pattern Builder directly replaces: instead of `new Pizza(12, true, false, true)` with unclear positional booleans, you get self-documenting chained calls naming exactly what each option means." },
                { vs: "Abstract Factory", note: "Builder constructs one complex object step by step; Abstract Factory constructs several separate, related objects that must be consistent with each other as a family. The two can be combined — an Abstract Factory's creation method can internally use a Builder for one of its complex products." },
                { vs: "JavaBeans setter pattern", note: "Plain setters allow constructing an object in an invalid, half-initialized intermediate state that's visible to other code; Builder confines that half-initialized state to the Builder instance and only exposes the target object once it's fully valid, via build()." }
            ],
            advantages: ["Eliminates telescoping constructors and unclear positional arguments — each option is named at the call site.", "Lets the final product be genuinely immutable while still supporting flexible, incremental construction.", "Validation of required fields and invariants is centralized in one place: build()."],
            disadvantages: ["Adds an extra class (the Builder) and some boilerplate for what might be a simple object.", "If mutable objects (like a `List`) are stored by reference instead of defensively copied, the 'immutable' product can still be mutated after construction through a lingering reference.", "Overkill for objects with very few fields, all of which are required."],
            tradeoffs: ["Readability and immutability vs extra code: Builder is more verbose to write once, but every call site becomes clearer and safer, which usually pays off as the number of optional fields grows.", "Whether to make the Builder itself mutable (typical, since it's a short-lived scratch object) versus immutable-with-copy-on-each-call (safer for reuse across threads, but adds allocation)."],
            commonMistakes: [
                "Forgetting to defensively copy a mutable field (like a `List` or `Map`) inside build(), letting a caller mutate the supposedly-immutable product afterward through their original reference.",
                "Using Builder for an object with only one or two required fields and nothing optional — unnecessary indirection.",
                "Not validating required fields inside build(), allowing an invalid/incomplete object to be constructed silently.",
                "Making the Builder's setter methods return void instead of `this`, which breaks the fluent chaining that is the whole ergonomic point of the pattern."
            ]
        },
        practice: {
            think: "Before coding, list every field of your target object and mark each required vs optional. If you have more than two or three optional fields, or a constructor call site would need unclear boolean/numeric positional arguments, that's your Builder signal.",
            attempt: "Refactor a `HttpRequestConfig` class currently constructed via a 6-argument constructor `HttpRequestConfig(String url, String method, int timeoutMs, boolean followRedirects, Map<String,String> headers, String body)` into a fluent, immutable Builder-based design.",
            hint: "Make `url` and `method` required (passed into the Builder's own constructor), everything else optional with sensible defaults (e.g. `timeoutMs = 5000`, `followRedirects = true`) set via chained methods, and defensively copy the `headers` map inside build().",
            solution: "`public final class HttpRequestConfig { private final String url, method, body; private final int timeoutMs; private final boolean followRedirects; private final Map<String,String> headers; private HttpRequestConfig(Builder b) { this.url = b.url; this.method = b.method; this.timeoutMs = b.timeoutMs; this.followRedirects = b.followRedirects; this.headers = Map.copyOf(b.headers); this.body = b.body; } public static class Builder { private final String url, method; private int timeoutMs = 5000; private boolean followRedirects = true; private final Map<String,String> headers = new HashMap<>(); private String body = null; public Builder(String url, String method) { this.url = url; this.method = method; } public Builder timeoutMs(int ms) { this.timeoutMs = ms; return this; } public Builder followRedirects(boolean f) { this.followRedirects = f; return this; } public Builder header(String k, String v) { this.headers.put(k, v); return this; } public Builder body(String b) { this.body = b; return this; } public HttpRequestConfig build() { if (url == null || url.isBlank()) throw new IllegalStateException(\"url required\"); return new HttpRequestConfig(this); } } }` Usage: `new HttpRequestConfig.Builder(\"https://api.example.com\", \"POST\").timeoutMs(10000).header(\"Authorization\", token).body(json).build();`",
            explanation: "`Map.copyOf(b.headers)` inside the private constructor is the critical detail: it defensively copies the builder's mutable `HashMap` into an immutable map, so even though the caller could keep calling `.header()` on their `Builder` instance after `build()`, or held a reference to a map they passed in, the already-built `HttpRequestConfig` is unaffected. Without that copy, the 'immutable' object would actually still be mutable through the builder's backing collection."
        },
        interviewQuestions: {
            beginner: ["What problem does Builder solve that a constructor with many optional parameters creates?", "What is the 'telescoping constructor' anti-pattern?", "Why does each setter-like method on a Builder typically return `this`?"],
            intermediate: ["How does Builder help produce an immutable final object even though construction happens step by step?", "What's the role of the optional Director class, and why is it rarely used in modern Java code?", "What's a subtle bug that occurs if build() doesn't defensively copy a mutable field like a List?"],
            advanced: ["How does Lombok's `@Builder` annotation relate to this pattern, and what boilerplate does it generate for you?", "How would you make a Builder thread-safe if multiple threads might configure the same builder instance concurrently — or would you instead make that scenario impossible by design?", "When would you combine Builder with Abstract Factory — i.e., have a factory's creation method use a builder internally?"],
            followUps: ["If validation logic in build() finds a missing required field, what's the tradeoff between throwing at build() time versus making the field required in the Builder's constructor instead?", "How would you test a Builder-based class for the immutability guarantee — what specifically would you try to mutate after construction?"]
        },
        videos: [{ title: "The Builder Pattern Explained and Implemented in Java | Creational Design Patterns | Geekific", creator: "Geekific", url: "https://www.youtube.com/watch?v=MaY_MDdWkQw" }],
        revisionCheatSheet: [
            "Intent: construct a complex object step by step, separating the construction process from the final representation.",
            "Cures the telescoping-constructor anti-pattern (many overloaded constructors / unclear positional booleans).",
            "Required fields go into the Builder's own constructor; optional fields get named chainable methods returning `this`.",
            "build() validates required state and constructs the target object in one shot — target class should have no public constructor/setters.",
            "Watch for: forgetting to defensively copy mutable fields (List/Map) inside build(), which silently breaks the immutability guarantee.",
            "Optional Director role: encapsulates a specific known sequence of builder calls — rarely needed when builder methods are already self-descriptive."
        ],
        assessment: {
            questions: [
                { q: "What anti-pattern does Builder most directly replace?", options: ["The God Object anti-pattern", "The telescoping constructor anti-pattern (many overloaded constructors with unclear positional arguments)", "The singleton anti-pattern", "Circular dependencies"], correctIndex: 1, explanation: "Builder replaces a pile of overloaded, hard-to-read constructors with named, chainable configuration methods and a single build() call." },
                { q: "Why does each configuration method on a Builder typically return `this`?", options: ["To satisfy the compiler's type checker", "To enable fluent method chaining like `builder.a().b().build()`", "Because Java requires all methods to return something", "To make the object immutable"], correctIndex: 1, explanation: "Returning `this` lets each call chain directly into the next, producing the readable fluent-interface style that is central to Builder's ergonomics." },
                { q: "A Builder collects a `List<String>` field and passes the same list reference straight into the built object's field without copying. What's the risk?", options: ["No risk, this is standard and safe practice", "The caller can still mutate that list afterward, silently changing the supposedly-immutable built object", "The code will fail to compile", "It will cause a stack overflow"], correctIndex: 1, explanation: "Without a defensive copy (e.g. `List.copyOf(...)`), the built object shares a mutable reference with the builder/caller, so the 'immutable' object can still change after construction." },
                { q: "How does Builder differ from Abstract Factory?", options: ["They are interchangeable names for the same pattern", "Builder assembles one complex object step by step; Abstract Factory produces several distinct, related objects that must be consistent as a family", "Builder can only be used with primitives", "Abstract Factory always uses a fluent interface"], correctIndex: 1, explanation: "Builder is about incrementally constructing a single object's many optional parts; Abstract Factory is about creating multiple separate but related objects from a matching family." }
            ]
        }
    }),
    buildTopic({
        id: "pattern-prototype",
        module: "patterns-creational",
        order: 1104,
        title: "Prototype",
        track: "Design Pattern",
        category: "Creational",
        prerequisites: ["oop-principles", "immutability"],
        relatedTopics: ["pattern-builder", "pattern-factory-method"],
        estimatedMinutes: 25,
        theory: {
            definition: `**Prototype** creates new objects by copying (cloning) an existing instance — the **prototype** — instead of instantiating a class from scratch through its constructor. The clone starts as an independent copy of the prototype's current state, which the caller can then modify without affecting the original.`,
            whyItExists: `It exists for cases where constructing an object fresh is expensive — heavy computation, a database round-trip, parsing a large file to populate initial state — or where you don't statically know the exact concrete class you need to produce, only that you have a live instance of it in hand.

Rather than re-running that expensive setup or writing a \`switch\` over every possible concrete type, you ask an existing object to hand you a copy of itself — it alone knows how to duplicate its own internal state correctly.`,
            coreConcepts: [
                "**Prototype**: an object that exposes a way to produce a copy of itself — either Java's `Cloneable`/`clone()` mechanism or, far more commonly recommended, a copy constructor (`new Order(existingOrder)`).",
                "**Shallow copy**: duplicates the object's own fields, but if a field is a reference to a mutable object (e.g. a `List` or another custom object), the copy still points at the *same* underlying object as the original.",
                "**Deep copy**: recursively duplicates referenced mutable objects too, so the clone and the original share no mutable state at all.",
                "**Registry** (optional): a map of named prototypes (`Map<String, Shape> prototypes`) that callers can clone from by key, avoiding repeated expensive initialization for common starting configurations."
            ],
            howItWorks: `With \`Cloneable\`, a class overrides \`Object.clone()\` (which does a shallow field-by-field copy by default), calls \`super.clone()\`, and then must manually deep-copy any mutable reference fields before returning — forgetting this step is the pattern's most common bug.

A **copy constructor** instead does this explicitly and visibly: \`public Order(Order other) { this.id = other.id; this.items = new ArrayList<>(other.items); }\`. Every field copy is written out in plain code, so there's no hidden shallow-copy trap and no need to implement the awkward \`Cloneable\` marker interface — which has no methods of its own and is famously poor design, as documented by Joshua Bloch in *Effective Java*.`,
            internalMechanics: `Java's \`Object.clone()\` is notoriously fragile:

- \`Cloneable\` is a marker interface with no methods.
- \`clone()\` itself is \`protected\` on \`Object\`, so you must override and widen its visibility.
- It throws checked \`CloneNotSupportedException\` if \`Cloneable\` isn't implemented.
- The default implementation performs only a shallow, field-by-field copy — meaning any field holding a reference type is aliased, not duplicated, between original and clone.

This is exactly why *Effective Java* recommends copy constructors or static factory copy methods over \`Cloneable\` in almost all cases: they're simpler, don't fight Java's exception model, and make deep-vs-shallow behavior an explicit, readable decision in application code rather than an easy-to-miss override.`,
            analogy: "Photocopying a filled-out paper form is much faster than fetching a blank form and re-entering all the same information by hand — but if the original form has a sticky note attached (a mutable reference), a naive photocopier just copies the *page*, and both the original and the copy end up pointing at the exact same physical sticky note; write on one, and it looks changed on both, until you specifically photocopy the sticky note too (a deep copy)."
        },
        mentalModel: "Ask: 'is creating this object from scratch expensive, or do I only have an instance and not its concrete class in hand?' If yes, look at whether cloning is cheaper — and always ask, for every reference-typed field, 'does the clone need its own independent copy of this, or is sharing it actually fine?' That question is the entire shallow-vs-deep-copy decision.",
        examples: {
            realWorld: [
                "A game engine cloning a fully-configured `Enemy` prototype (already carrying loaded textures, stats, AI behavior tree) to spawn dozens of instances instantly, instead of re-running expensive asset loading and configuration for every spawn.",
                "A document-editing app duplicating a complex, deeply-nested `Slide` object ('Duplicate Slide') by cloning it rather than manually re-parsing/re-building every shape and style on it from a template file.",
                "A configuration object that took a slow network call to build (`AppConfig fetchFromServer()`) being cloned locally as a starting point for a per-request override, instead of every request re-fetching from the network."
            ],
            code: {
                language: "java",
                snippet: "class Address {\n    String city;\n    Address(String city) { this.city = city; }\n    Address(Address other) { this.city = other.city; } // copy constructor\n}\n\nclass Employee {\n    String name;\n    Address address; // mutable reference field\n\n    Employee(String name, Address address) {\n        this.name = name;\n        this.address = address;\n    }\n\n    // BROKEN shallow copy: reuses the SAME Address instance\n    Employee shallowCopy() {\n        return new Employee(this.name, this.address);\n    }\n\n    // CORRECT deep copy: clones the mutable Address too\n    Employee deepCopy() {\n        return new Employee(this.name, new Address(this.address));\n    }\n}\n\n// Demonstrating the bug:\nEmployee original = new Employee(\"Asha\", new Address(\"Pune\"));\nEmployee broken = original.shallowCopy();\nbroken.address.city = \"Mumbai\";\nSystem.out.println(original.address.city); // prints \"Mumbai\" -- original was corrupted!\n\nEmployee safe = original.deepCopy();\nsafe.address.city = \"Delhi\";\nSystem.out.println(original.address.city); // still \"Mumbai\", unaffected -- correct",
                explanation: "`shallowCopy()` copies the `address` reference itself, not the `Address` object it points to, so `original` and `broken` end up sharing one mutable `Address` — mutating the copy's address corrupts the original. `deepCopy()` explicitly constructs a new `Address` via its own copy constructor, giving the clone fully independent state. This is the exact bug class the shallow-vs-deep distinction exists to prevent, and why every reference field must be considered individually when writing a clone method."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class Employee {\n        -String name\n        -Address address\n        +Employee(name, address)\n        +shallowCopy() Employee\n        +deepCopy() Employee\n    }\n    class Address {\n        -String city\n        +Address(city)\n        +Address(Address other)\n    }\n    Employee --> Address : references\n    class ShallowCopyResult {\n        <<note>>\n        original.address == copy.address\n    }\n    class DeepCopyResult {\n        <<note>>\n        original.address != copy.address\n    }",
            caption: "Employee holds a reference to a mutable Address; shallowCopy() shares that same Address instance between original and clone, while deepCopy() constructs an independent Address via its own copy constructor."
        },
        application: {
            whenToUse: [
                "Constructing an object from scratch is measurably expensive (heavy computation, I/O, parsing) and you already have a fully-initialized instance to copy from.",
                "You need to duplicate an object whose exact concrete class isn't statically known at the call site — cloning an existing instance sidesteps needing to name that class.",
                "You want to capture 'variations on a known-good starting configuration' (a prototype registry) rather than rebuilding common configurations repeatedly."
            ],
            whenNotToUse: [
                "Construction is already cheap — cloning adds complexity (and shallow/deep-copy bugs) for no real benefit over just calling the constructor.",
                "The object is naturally immutable and shared safely already — there's nothing to gain from producing a redundant copy.",
                "The object graph is large and deeply nested such that a correct deep copy would be complex and error-prone to maintain — consider a Builder or explicit reconstruction instead."
            ],
            comparisons: [
                { vs: "Factory Method", note: "Factory Method builds a new instance via a constructor call inside a subclass; Prototype builds a new instance by copying an existing runtime object's state — useful specifically when you don't know or don't want to name the concrete class being produced." },
                { vs: "Builder", note: "Builder constructs a new object from individually-specified parts; Prototype starts from an existing fully-formed object and copies it wholesale, optionally tweaking a few fields afterward — cheaper when most of the state should stay exactly as-is." },
                { vs: "Memento", note: "Both involve capturing object state, but Memento's purpose is saving/restoring a snapshot of one object's history (for undo/rollback) opaquely, while Prototype's purpose is producing a new, independent, usable object to move forward with." }
            ],
            advantages: ["Avoids re-running expensive initialization logic when a suitable starting instance already exists.", "Lets you copy an object without depending on or even knowing its exact concrete class — only that it supports cloning.", "A prototype registry can offer a small library of ready-made starting configurations that are cheap to specialize."],
            disadvantages: ["Deep-copying complex object graphs correctly is genuinely hard to get right and easy to silently get wrong (missed a mutable field somewhere).", "Java's built-in `Cloneable`/`clone()` mechanism is widely considered poorly designed (a no-method marker interface, protected clone(), checked exceptions) and actively discouraged by experienced Java authors.", "Circular references between objects can make a naive deep-copy implementation infinite-loop or require extra bookkeeping (e.g. an identity map of already-copied objects)."],
            tradeoffs: ["Cloning cost vs construction cost: cloning only wins when the source object's state is genuinely expensive to reconstruct from scratch — for cheap objects, a constructor is simpler and just as fast.", "Shallow copy is fast and simple but shares mutable state (a real correctness risk); deep copy is safe but costs more to write and more CPU/memory per copy — pick per-field, not blanket, whenever there's any doubt."],
            commonMistakes: [
                "Using Java's default `Object.clone()`/`Cloneable` without realizing it performs only a shallow copy, then being surprised when mutating the clone corrupts the original through a shared reference field.",
                "Implementing `Cloneable` at all when a plain copy constructor would be simpler, safer, and doesn't require handling `CloneNotSupportedException`.",
                "Forgetting to deep-copy nested mutable collections (a `List<Item>` field needs `new ArrayList<>(other.items)` at minimum, and possibly copies of each `Item` too if `Item` is itself mutable).",
                "Reaching for Prototype when construction is actually cheap — adding cloning complexity purely out of habit rather than measured need."
            ]
        },
        practice: {
            think: "For the class you're about to clone, list every field and ask individually: 'if the clone mutates this field's value directly, is that fine (immutable/primitive), or does it need its own independent copy (mutable reference)?' That checklist IS the shallow-vs-deep-copy design decision.",
            attempt: "Given a `ShoppingCart` class holding a `String customerId` and a `List<CartItem> items` (where `CartItem` has mutable `quantity`), implement a correct deep-copy `duplicate()` method used to let a customer 'save this cart as a template' without the template being silently altered by later changes to their live cart.",
            hint: "Copying the `items` list reference alone (`new ShoppingCart(customerId, this.items)`) is a shallow copy and is wrong here — both carts would share the exact same `CartItem` objects, so quantity changes on one would appear on the other.",
            solution: "`class CartItem { String sku; int quantity; CartItem(String sku, int quantity) { this.sku = sku; this.quantity = quantity; } CartItem(CartItem other) { this(other.sku, other.quantity); } } class ShoppingCart { String customerId; List<CartItem> items; ShoppingCart(String customerId, List<CartItem> items) { this.customerId = customerId; this.items = items; } ShoppingCart duplicate() { List<CartItem> copiedItems = new ArrayList<>(); for (CartItem item : this.items) { copiedItems.add(new CartItem(item)); } return new ShoppingCart(this.customerId, copiedItems); } }` — `duplicate()` builds a new `ArrayList` (not sharing the original list object) and, critically, copies each `CartItem` individually via its own copy constructor (not sharing the original item objects either).",
            explanation: "Both levels of copying matter: `new ArrayList<>(this.items)` alone would still share the same `CartItem` object references inside the new list, so changing `copiedCart.items.get(0).quantity` would still mutate the same object visible through `originalCart.items.get(0)`. Only copying each `CartItem` itself via `new CartItem(item)` gives the duplicated cart fully independent state — this is exactly the depth of copying 'deep copy' requires whenever mutable objects are nested more than one level."
        },
        interviewQuestions: {
            beginner: ["What problem does the Prototype pattern solve?", "What is the difference between a shallow copy and a deep copy?", "Name one reason you might prefer cloning an existing object over constructing a new one."],
            intermediate: ["Why do many experienced Java developers recommend a copy constructor over implementing `Cloneable`/`clone()`?", "Walk through a concrete example where a shallow copy causes a real bug.", "What is a prototype registry, and what problem does it solve?"],
            advanced: ["How would you correctly deep-copy an object graph that contains circular references, without infinite-looping?", "How does Prototype relate to memoization or caching of expensive-to-construct objects — where's the line between the two?", "In a system using Prototype heavily for performance, how would you decide, field by field, which fields need deep copying and which are safe to share?"],
            followUps: ["If a class's fields are all immutable (Strings, primitives, immutable value objects), does the shallow-vs-deep distinction still matter? Why or why not?", "What checked exception does Java's `Object.clone()` throw, and why is that considered a design wart by many practitioners?"]
        },
        videos: [{ title: "Prototype Design Pattern Tutorial", creator: "Derek Banas", url: "https://www.youtube.com/watch?v=AFbZhRL0Uz8" }],
        revisionCheatSheet: [
            "Intent: create new objects by cloning an existing instance instead of constructing from scratch.",
            "Prefer a copy constructor over Java's Cloneable/clone() — clone() is protected, throws a checked exception, and Cloneable is a method-less marker interface widely considered poor design.",
            "Shallow copy: fields copied as-is, so mutable reference fields are SHARED between original and clone.",
            "Deep copy: mutable reference fields are independently copied too, so original and clone share no mutable state.",
            "Use Prototype when construction is expensive, or the concrete class isn't statically known — not as a default habit.",
            "Watch for: circular references breaking a naive recursive deep copy; forgetting to copy nested mutable collections."
        ],
        assessment: {
            questions: [
                { q: "What does a shallow copy do with a field that references a mutable object?", options: ["Recursively duplicates it so original and copy are fully independent", "Copies only the reference, so original and copy point at the exact same underlying object", "Sets the field to null in the copy", "Throws a compile error"], correctIndex: 1, explanation: "Shallow copy duplicates the field's reference value, not the object it points to, so mutations through either reference are visible to both original and copy." },
                { q: "Why do many experienced Java developers avoid `Cloneable`/`Object.clone()` in favor of a copy constructor?", options: ["clone() is faster in all cases", "Cloneable is a method-less marker interface, clone() is protected and throws a checked exception, and the default behavior is an easy-to-miss shallow copy", "Copy constructors are required by the Java language specification", "clone() cannot be used with interfaces"], correctIndex: 1, explanation: "Cloneable/clone() has several well-documented design problems in Java; a copy constructor is simpler, makes every field copy explicit and visible, and avoids the checked-exception and marker-interface awkwardness." },
                { q: "In the ShoppingCart deep-copy example, why isn't `new ArrayList<>(this.items)` alone sufficient for a correct duplicate()?", options: ["ArrayList cannot be copied in Java", "It creates a new list object, but the CartItem objects inside it are still the same shared references as the original", "It throws a runtime exception", "It only works for lists of Strings"], correctIndex: 1, explanation: "Copying the list container alone is a shallow copy of the list — the CartItem elements themselves are still shared, so mutating an item's quantity through the copy still affects the original cart." },
                { q: "When is Prototype most justified over simply calling a constructor?", options: ["Always — cloning is universally faster than constructing", "When constructing the object from scratch is expensive, or the concrete class isn't known/available at the call site", "Only when the object is a primitive type", "Only inside unit tests"], correctIndex: 1, explanation: "Prototype earns its complexity specifically when fresh construction is costly (heavy setup/I/O) or when you only have a runtime instance and not its concrete type to construct against." }
            ]
        }
    }),
    buildTopic({
        id: "pattern-singleton",
        module: "patterns-creational",
        order: 1105,
        title: "Singleton",
        track: "Design Pattern",
        category: "Creational",
        prerequisites: ["oop-principles", "concurrency-and-thread-safety"],
        relatedTopics: ["dependency-inversion", "testability-and-unit-testing", "concurrency-and-thread-safety"],
        estimatedMinutes: 25,
        theory: {
            definition: `**Singleton** ensures a class has exactly one instance and provides a single, well-known global access point to it. Every caller anywhere in the program that asks for "the" instance gets back the same object, and the class itself is responsible for preventing a second one from ever being created.`,
            whyItExists: `Some things genuinely should exist exactly once per process — a single connection pool, a single configuration object loaded from disk, a single hardware resource manager. Constructing multiple copies would waste resources or, worse, cause conflicting state (two connection pools independently opening connections against the same limit).

**Singleton** exists to enforce that "exactly one" constraint at the language level, so no code path anywhere can accidentally instantiate a second one.`,
            coreConcepts: [
                "**Private constructor**: prevents any external code from calling `new SingletonClass()` directly.",
                "**Static instance field**: holds the one and only instance, created either eagerly (at class-load time) or lazily (on first access).",
                "**Static access method** (`getInstance()`): the single global entry point every caller uses to reach the instance.",
                "**Thread safety**: because static state is shared across all threads, naive lazy initialization is a classic race condition — two threads can both see the field as `null` and both construct an instance."
            ],
            howItWorks: `There are three common implementation variants, trading off simplicity, laziness, and safety differently:

| Variant | How it works | Trade-off |
|---|---|---|
| **Eager initialization** | \`private static final Config INSTANCE = new Config();\` is created once when the class is loaded by the JVM's classloader, which is inherently thread-safe. | Simple and safe, but always pays construction cost even if the instance is never used. |
| **Lazy initialization** (double-checked locking) | Checks \`if (instance == null)\` outside a \`synchronized\` block (avoiding lock overhead on every call after the first), then re-checks inside the lock before actually constructing. | Defers construction cost until first use, but the field must be declared \`volatile\` or it can break under the JVM's memory model due to instruction reordering during partially-constructed-object visibility. |
| **Enum singleton** | \`public enum Config { INSTANCE; ... }\` relies entirely on the JVM's own guarantees around enum instance creation. | Sidesteps the concurrency problem, and closes two extra bypass routes — see Internal Mechanics. |

Most production code defaults to **eager** initialization when construction is cheap, and reaches for the **enum** form when the strongest safety guarantees matter.`,
            internalMechanics: `The enum form is specifically recommended by Joshua Bloch (*Effective Java*) as the best way to implement a singleton in Java, for two precise, non-obvious reasons:

1. **Reflection resistance**: reflection can normally call \`setAccessible(true)\` on a private constructor and instantiate a second copy of a would-be singleton class directly, bypassing \`getInstance()\` entirely — but the JVM explicitly forbids reflective instantiation of enum types, throwing \`IllegalArgumentException\` if attempted.
2. **Serialization safety**: naive \`Serializable\` singletons can have a second instance silently created during deserialization (\`readObject()\` builds a brand new object from the byte stream unless you correctly implement \`readResolve()\`) — but Java's enum serialization mechanism guarantees only the existing enum constant is ever returned, with no extra code required.

Both double-checked locking and eager singletons need extra, easy-to-forget code (\`readResolve()\`, defending the constructor against reflection) to close these two holes; the enum form closes both by construction.`,
            analogy: "A country has exactly one currently-sitting president, and there's a well-defined, singular procedure ('the office of the presidency') that always resolves to that one person no matter who asks — but if a shady side door existed where anyone with the right key (reflection) could self-appoint a second 'president', the whole 'exactly one' guarantee would collapse. The enum singleton is like a constitution that structurally makes that side door impossible to build in the first place, rather than merely asking people not to use it."
        },
        mentalModel: "Ask two separate questions, not one: 'does exactly one instance need to exist?' AND 'does making it globally accessible from anywhere in the codebase, with no visibility into who depends on it, actually make the design better or worse?' Singleton correctly answers the first question but is frequently criticized because its typical implementation answers the second one poorly — a container-managed single instance handed out via dependency injection gets you the same 'exactly one' guarantee without the global-access-point problems.",
        examples: {
            realWorld: [
                "A single application-wide `Logger` or `ConfigurationManager` that must reflect the exact same loaded configuration everywhere, rather than each caller getting an independently-loaded (and possibly stale or inconsistent) copy.",
                "`java.lang.Runtime.getRuntime()` in the JDK — there is exactly one `Runtime` object representing the current JVM process, and `getRuntime()` is the single global access point to it.",
                "In Spring, a `@Service` or `@Component` bean is, by default, scoped as a single container-managed instance shared across the whole application — achieving the singleton guarantee through the DI container rather than a private-constructor-plus-static-field pattern."
            ],
            code: {
                language: "java",
                snippet: "// 1. Eager initialization -- simplest, thread-safe by classloading guarantees\npublic class EagerConfig {\n    private static final EagerConfig INSTANCE = new EagerConfig();\n    private EagerConfig() { /* load config from disk */ }\n    public static EagerConfig getInstance() { return INSTANCE; }\n}\n\n// 2. Lazy initialization with double-checked locking\npublic class LazyConfig {\n    private static volatile LazyConfig instance; // volatile is required, not optional\n    private LazyConfig() { }\n    public static LazyConfig getInstance() {\n        if (instance == null) {                 // 1st check, no lock (fast path)\n            synchronized (LazyConfig.class) {\n                if (instance == null) {         // 2nd check, inside lock\n                    instance = new LazyConfig();\n                }\n            }\n        }\n        return instance;\n    }\n}\n\n// 3. Enum singleton -- safest against reflection and serialization\npublic enum EnumConfig {\n    INSTANCE;\n    public void doSomething() { /* ... */ }\n}\n// Usage: EnumConfig.INSTANCE.doSomething();",
                explanation: "In `LazyConfig`, `volatile` prevents another thread from ever observing a partially-constructed `LazyConfig` object due to instruction reordering, and the double check avoids acquiring the lock on every call once `instance` is set. `EnumConfig` needs none of this: the JVM guarantees enum constants are constructed exactly once, safely across threads, and reflection cannot construct a second `EnumConfig.INSTANCE` the way it could bypass `LazyConfig`'s private constructor."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class LazyConfig {\n        -static volatile LazyConfig instance\n        -LazyConfig()\n        +static getInstance() LazyConfig\n    }\n    class EnumConfig {\n        <<enumeration>>\n        INSTANCE\n        +doSomething()\n    }\n    class Client\n    Client ..> LazyConfig : getInstance()\n    Client ..> EnumConfig : INSTANCE.doSomething()\n    note for LazyConfig \"private constructor blocks 'new', but reflection can still bypass it\"\n    note for EnumConfig \"JVM forbids reflective instantiation of enum constants\"",
            caption: "Both variants expose one global access point; only the enum form is structurally immune to reflection-based and deserialization-based second-instance creation."
        },
        application: {
            whenToUse: [
                "There must be exactly one instance managing a genuinely process-global resource (a hardware handle, a single configuration snapshot, a global counter/registry).",
                "You need the strongest guarantee against accidental double-instantiation from any code path, including reflection and deserialization — the enum form.",
                "In a codebase without a DI container already in place, and the singleton's dependencies are simple enough that hidden global state is an acceptable tradeoff."
            ],
            whenNotToUse: [
                "You're using it purely as a convenient way to avoid passing a dependency through constructors — that's exactly the 'disguised global variable' criticism, and dependency injection solves the same problem more testably.",
                "You need per-request, per-tenant, or per-thread instances eventually — a hard-coded Singleton makes that migration painful since callers are wired directly to a static access point.",
                "In a codebase already using a DI container (Spring, Guice, etc.) — let the container manage a single-instance-scoped bean instead of hand-rolling the pattern."
            ],
            comparisons: [
                { vs: "Factory Method / Abstract Factory", note: "Those patterns are about deferring *which* concrete class gets created; Singleton is about guaranteeing *how many* instances of one specific class can ever exist — orthogonal concerns that are sometimes combined (a factory that always returns the same cached instance)." },
                { vs: "DI container-managed singleton-scoped bean", note: "A Spring `@Component`/`@Service` bean is singleton-scoped by default within the container, giving you 'exactly one instance' without a private constructor or static access point — dependencies are injected explicitly, so classes that use it are easy to unit test with a mock, unlike a hard-wired static `getInstance()` call." },
                { vs: "Monostate pattern", note: "Monostate lets you have multiple instances of a class, but all instances share the same static state — a lesser-known alternative that gives singleton-like shared state while still allowing normal object construction and subclassing." }
            ],
            advantages: ["Guarantees exactly one instance, which is genuinely correct and necessary for some process-global resources.", "The enum variant is airtight against reflection-based and deserialization-based second-instance bugs, with no extra code required.", "Provides a convenient, well-known global access point that requires no wiring through constructors."],
            disadvantages: ["Introduces hidden global state — any class can silently depend on the Singleton without that dependency being visible in its constructor signature, making the true dependency graph of the system harder to see.", "Makes unit testing significantly harder: you can't easily substitute a mock/stub for a hard-coded `getInstance()` call the way you can substitute an injected constructor parameter.", "Couples every caller directly to one concrete class and its static access method, disguising what should often be an explicit, injectable dependency."],
            tradeoffs: ["Enforcing 'exactly one instance' at the language level (Singleton) vs enforcing it at the composition/configuration level (a DI container's singleton scope) — the container approach keeps the same guarantee while preserving testability and explicit dependencies.", "Eager initialization is simpler and avoids all concurrency concerns but pays construction cost unconditionally; lazy initialization defers cost but requires careful `volatile` + double-checked-locking to be correct."],
            commonMistakes: [
                "Implementing lazy initialization without `volatile` on the instance field — under the Java Memory Model, another thread can observe a non-null but partially-constructed object due to instruction reordering.",
                "Reaching for Singleton purely to avoid passing a dependency around, rather than because 'exactly one instance' is a real requirement — this is the single most common misuse of the pattern.",
                "Forgetting that a private constructor alone does not stop reflection (`Constructor.setAccessible(true)`) from creating a second instance — only the enum form is safe against this.",
                "Making a Singleton class implement `Serializable` without implementing `readResolve()`, allowing deserialization to silently produce a second, distinct instance."
            ]
        },
        practice: {
            think: "Before reaching for Singleton, ask: is 'exactly one instance, globally' a real requirement of the domain (like one hardware resource manager), or am I just trying to avoid threading a dependency through a few constructors? If it's the latter, dependency injection is very likely the better tool.",
            attempt: "Implement a thread-safe `ConnectionPoolManager` singleton two ways — first with lazy double-checked locking, then with the enum form — and explain concretely why the enum form is safer if this class will ever need `implements Serializable` or run in a codebase where reflection-based frameworks are present.",
            hint: "For double-checked locking, the instance field must be `volatile`; for the enum form, remember enum constants can hold fields, methods, and even constructors (private, implicitly), so `ConnectionPoolManager` can still carry real state and behavior.",
            solution: "Double-checked locking: `public class ConnectionPoolManager { private static volatile ConnectionPoolManager instance; private final List<Connection> pool = new ArrayList<>(); private ConnectionPoolManager() { /* initialize pool */ } public static ConnectionPoolManager getInstance() { if (instance == null) { synchronized (ConnectionPoolManager.class) { if (instance == null) { instance = new ConnectionPoolManager(); } } } return instance; } }`. Enum form: `public enum ConnectionPoolManager { INSTANCE; private final List<Connection> pool = new ArrayList<>(); public Connection borrow() { ... } }` — usage becomes `ConnectionPoolManager.INSTANCE.borrow()`.",
            explanation: "If `ConnectionPoolManager` (the class form) were made `Serializable` without a carefully written `readResolve()` method, deserializing a previously-serialized instance would construct a brand-new `ConnectionPoolManager` object distinct from the one returned by `getInstance()` — two pools now silently exist. Likewise, a reflection-heavy framework (or malicious code) can call `Constructor.setAccessible(true)` on the private constructor and instantiate a second instance directly, bypassing `getInstance()` entirely. The enum form is immune to both: the JVM guarantees enum constants are serialized/deserialized as themselves (no `readResolve()` needed) and explicitly throws if reflection attempts to construct a new enum instance."
        },
        interviewQuestions: {
            beginner: ["What does the Singleton pattern guarantee, and what two things does a typical implementation need (a private constructor and what else)?", "Why must a lazily-initialized singleton's instance field be `volatile` when using double-checked locking?", "Name one real class from the JDK that behaves like a singleton."],
            intermediate: ["Why is the enum form of Singleton considered the safest against both reflection and serialization attacks?", "What's the practical difference between eager and lazy singleton initialization, and when would you pick one over the other?", "What is the most common criticism of Singleton in terms of unit testing, and why does it apply?"],
            advanced: ["How does a Spring `@Component` bean achieve a 'singleton' guarantee differently from a hand-written private-constructor-plus-static-field Singleton, and what does the DI approach preserve that the classic pattern loses?", "How could reflection bypass a private constructor on a normal class, and precisely why does the JVM prevent this specifically for enum types?", "If you needed to migrate a heavily-used Singleton to support one instance per tenant in a multi-tenant system, what problems would the original design cause, and how would you redesign it?"],
            followUps: ["What extra method must a Serializable (non-enum) singleton implement to avoid deserialization creating a second instance, and what does it do?", "If two classloaders load the same Singleton class independently, how many instances actually exist, and why?"]
        },
        videos: [{ title: "Singleton Pattern – Design Patterns (ep 6)", creator: "Christopher Okhravi", url: "https://www.youtube.com/watch?v=hUE_j6q0LTQ" }],
        revisionCheatSheet: [
            "Intent: exactly one instance of a class, with a single global access point.",
            "Eager init: simple, thread-safe via classloading, but always pays construction cost.",
            "Lazy init + double-checked locking: defers cost, but the instance field MUST be volatile or it's broken under the Java Memory Model.",
            "Enum singleton (Effective Java's recommendation): JVM forbids reflective instantiation of enums, and enum serialization needs no readResolve() — safest against both known bypass routes.",
            "Criticisms: hides global state/dependencies, makes unit testing hard (can't inject a mock for a static getInstance() call), often misused just to avoid threading a dependency through constructors.",
            "Modern alternative: let a DI container (e.g. Spring) manage a singleton-scoped bean — same 'exactly one instance' guarantee, but dependencies stay explicit and mockable."
        ],
        assessment: {
            questions: [
                { q: "Why must the instance field be declared `volatile` in a double-checked-locking Singleton implementation?", options: ["It's a stylistic convention with no functional effect", "Without it, another thread can observe a non-null reference to a partially-constructed object due to instruction reordering under the Java Memory Model", "volatile makes the field final", "It prevents the field from ever being null"], correctIndex: 1, explanation: "Without volatile, the JVM/CPU may reorder the write to the instance field before the constructor has finished running, letting another thread see a non-null but incompletely-initialized object." },
                { q: "Why is the enum singleton considered safer than a private-constructor-plus-static-field singleton against reflection?", options: ["Enums cannot have private constructors", "The JVM explicitly forbids reflective instantiation of enum types, throwing an exception if attempted, whereas a normal private constructor can be bypassed via setAccessible(true)", "Enums are always faster at runtime", "Reflection cannot access static fields on enums"], correctIndex: 1, explanation: "Reflection can call setAccessible(true) on a normal class's private constructor and instantiate a second copy, but the JVM specifically blocks this for enum constants, closing that hole entirely." },
                { q: "What is the most common valid criticism of the Singleton pattern regarding unit testing?", options: ["Singletons cannot hold any state", "A hard-coded static getInstance() call can't easily be substituted with a mock or stub the way an injected constructor dependency can", "Singletons run slower than normal classes", "Singletons cannot be written in Java"], correctIndex: 1, explanation: "Because dependent code calls a static access point directly rather than receiving the dependency through its constructor, it's much harder to substitute a test double, making unit tests that isolate the class under test more difficult to write." },
                { q: "How does a Spring-managed singleton-scoped `@Component` bean address the classic Singleton pattern's main criticism?", options: ["It doesn't — it has exactly the same problems", "Dependencies are still injected explicitly through constructors/fields, so the class remains easy to test with mocks, while the container still guarantees only one instance exists", "It removes the need for the class to have any state", "It requires every class to implement Serializable"], correctIndex: 1, explanation: "DI-container-managed singleton scope gives you the same 'exactly one instance' guarantee as the classic pattern, but because the instance is handed to dependents via injection rather than a static getInstance() call, dependencies stay visible and substitutable in tests." }
            ]
        }
    })
];
