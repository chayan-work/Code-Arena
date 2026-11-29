import { buildTopic } from "./schema";

export const topics = [
    buildTopic({
        id: "oop-principles",
        module: "lld-oop-principles",
        order: 801,
        title: "OOP Principles",
        track: "LLD",
        prerequisites: [],
        relatedTopics: ["solid-kiss-dry-yagni", "interfaces-abstraction-encapsulation-polymorphism", "composition-vs-inheritance", "domain-modeling"],
        estimatedMinutes: 35,
        theory: {
            definition: `**Object-Oriented Programming (OOP)** organizes code around objects — bundles of state (fields) and behavior (methods) modeled after real-world or domain entities — rather than around a sequence of procedures acting on shared data.

It rests on four pillars:

| Pillar | What it means |
|---|---|
| **Encapsulation** | Bundling state with the behavior that operates on it, and hiding that state behind a controlled interface. |
| **Abstraction** | Exposing only what an object does, hiding how it does it. |
| **Inheritance** | A new class reuses and specializes an existing class's contract and implementation. |
| **Polymorphism** | Code written against a general type can work with many specific types, each responding in its own way to the same message. |`,
            whyItExists: `**Procedural code** that operates on loosely related data structures scales badly. Any function anywhere can read or mutate any piece of state, so a bug can originate far from where it manifests, and adding a new data variant means hunting down and editing every function that switches on its type.

OOP was designed so that state and the rules governing it live in exactly one place (the class), so that callers can be written against a stable contract instead of a concrete shape, and so that adding a new kind of object doesn't require touching code that already works.

Each pillar targets a distinct failure mode of procedural code:

- **Encapsulation** stops invariants from being violated from the outside.
- **Abstraction** stops callers from depending on implementation detail that might change.
- **Inheritance** stops behavior from being copy-pasted across similar types.
- **Polymorphism** stops call sites from needing an \`if/else\` or \`switch\` for every type variant.`,
            coreConcepts: [
                "**Class vs object**: a class is a blueprint — a type definition specifying what fields and methods every instance will have (e.g. `class Car { String plate; void drive() {...} }`); an object is one concrete instance of that blueprint at runtime, with its own field values (e.g. `Car myCar = new Car();` — `myCar` is an object of type `Car`, occupying its own memory, distinct from any other `Car` object).",
                "**Encapsulation**: bundling data with the methods that operate on it, and restricting direct outside access to that data (typically via `private` fields plus public getter/setter or behavior methods) so the class alone is responsible for keeping its own invariants true.",
                "**Abstraction**: modeling a concept by its essential behavior (\"what it does\") while hiding the mechanics of how that behavior is implemented — in Java, expressed through interfaces and abstract classes that let callers depend on a contract instead of a concrete implementation.",
                "**Inheritance**: a subclass (`extends` a class or `implements` an interface) acquires the members of its supertype and can add new members or specialize existing ones — modeling a genuine \"is-a\" relationship (a `Car` is a `Vehicle`).",
                "**Polymorphism** (\"many forms\"): the ability to invoke the same method call syntax on different underlying types and get behavior appropriate to each type, without the caller needing to know which concrete type it's holding.",
                "**Static (compile-time) polymorphism — method overloading**: multiple methods share a name but differ in parameter list; the compiler picks which one to call by matching argument types at the call site, before the program ever runs.",
                "**Dynamic (runtime) polymorphism — method overriding**: a subclass redefines a method inherited from its supertype; which version actually executes is decided at runtime by the JVM based on the object's real class, not the reference's declared type — this is called virtual dispatch."
            ],
            howItWorks: `**Encapsulation and abstraction work together.** A class encapsulates its fields as \`private\`, then exposes an abstraction — a small set of public methods — as the only way to interact with it, so the internal representation can change later without breaking anyone who only calls the public methods.

**Inheritance builds a type hierarchy** so a subclass reuses a supertype's already-implemented behavior and adds or overrides only what's genuinely different, avoiding duplication across similar classes.

**Polymorphism is what makes that hierarchy actually useful at call sites.** Code that holds a reference typed as the supertype (e.g. \`Shape shape = new Circle(...)\`) can call \`shape.area()\` without an \`if/else\` for every possible subtype, and the correct subtype's implementation runs automatically.`,
            internalMechanics: `**Method overloading (static polymorphism)** is resolved entirely at compile time. \`javac\` inspects the declared (static) types of the arguments at the call site and binds the call to one specific method signature, baking that decision directly into the compiled bytecode — there is no runtime decision involved. This is why overload resolution can be ambiguous at compile time (e.g. passing \`null\` when two overloads both accept reference types) but never at runtime.

**Method overriding (dynamic polymorphism)** works differently. The JVM does not look at the compile-time type of the variable holding the reference — it looks at the actual class of the object the reference points to, at the moment the call executes.

Concretely, instance methods are invoked via the \`invokevirtual\` bytecode instruction, which uses each object's runtime type to look up the correct method implementation in that class's method table (effectively a per-class **vtable**). This lookup is what lets \`Shape shape = new Circle(); shape.area();\` call \`Circle.area()\` even though \`shape\` is declared as \`Shape\`.

\`private\`, \`static\`, and \`final\` methods skip this lookup — they're resolved statically, which is also why you cannot override them, only hide or overload them.`,
            analogy: "A class is an architectural blueprint for a house; each built house from that blueprint is an object. Encapsulation is the house having a locked front door and let-in-only-through-reception rules rather than every wall being made of glass anyone can climb through. Abstraction is a car's steering wheel and pedals — you control speed and direction without knowing anything about fuel injection timing or transmission gear ratios. Inheritance is a franchise (McDonald's) template that every branch reuses and only lightly customizes for its local menu. Polymorphism is a universal remote: pressing 'power' produces the correct behavior whether it's currently paired with a TV, a soundbar, or a DVD player — the button (interface) is the same, the response (implementation) differs per device."
        },
        mentalModel: "Ask, for any code you're about to write: 'who is allowed to touch this state, and through what door?' (encapsulation), 'what does the caller actually need to know to use this?' (abstraction), 'is this genuinely a specialized version of that, or am I just reusing code?' (inheritance — the is-a test), and 'will I need an if/else on type here, or can the object itself decide what to do?' (polymorphism). The four pillars aren't independent trivia — encapsulation protects state, abstraction hides mechanism, inheritance reuses contract+implementation, and polymorphism is the payoff that lets calling code stay simple as new types are added.",
        examples: {
            realWorld: [
                "A `Car` class exposing only `accelerate()`, `brake()`, and `getSpeed()` while keeping `engineRpm`, `fuelInjectionTiming` etc. private is encapsulation + abstraction — drivers use pedals, not the engine control unit directly.",
                "Java's `Collection` hierarchy — `List`, `Set`, and `Queue` all `extend`/`implement` shared contracts from `Collection` and `Iterable` — is inheritance used to let one `for (Object o : collection)` loop work over any of them.",
                "`PrintStream.println(String)`, `println(int)`, `println(boolean)` in `java.io.PrintStream` is compile-time polymorphism — the compiler picks the right overload from the argument type, all at zero runtime cost.",
                "Calling `.draw()` on a list typed as `List<Shape>` containing `Circle`, `Square`, and `Triangle` objects and getting each one's correct rendering is runtime polymorphism via overriding — the classic graphics-editor example."
            ],
            code: {
                language: "java",
                snippet: "// ENCAPSULATION: balance is private; the class is the only code path that can\n// change it, so it can enforce its own invariant (never negative).\nclass BankAccount {\n    private double balance;\n\n    BankAccount(double openingBalance) {\n        if (openingBalance < 0) throw new IllegalArgumentException(\"Opening balance can't be negative\");\n        this.balance = openingBalance;\n    }\n\n    void withdraw(double amount) {\n        if (amount > balance) throw new IllegalStateException(\"Insufficient funds\");\n        balance -= amount;\n    }\n\n    // STATIC (compile-time) polymorphism: overloading. The compiler decides which\n    // withdraw(...) to call by matching int vs double at the call site — before\n    // the program ever runs.\n    void withdraw(int wholeDollars) { withdraw((double) wholeDollars); }\n\n    double getBalance() { return balance; }\n}\n\n// ABSTRACTION: callers depend on \"a Shape can compute its area\", never on how.\ninterface Shape {\n    double area();\n}\n\n// INHERITANCE: Circle and Rectangle each reuse (implement) the Shape contract\n// -- both genuinely ARE-A Shape.\nclass Circle implements Shape {\n    private final double radius;\n    Circle(double radius) { this.radius = radius; }\n    public double area() { return Math.PI * radius * radius; }\n}\n\nclass Rectangle implements Shape {\n    private final double w, h;\n    Rectangle(double w, double h) { this.w = w; this.h = h; }\n    public double area() { return w * h; }\n}\n\nclass AreaReport {\n    // DYNAMIC (runtime) polymorphism: overriding. The JVM looks at each object's\n    // ACTUAL class at runtime (virtual dispatch via invokevirtual) to decide\n    // whether to run Circle.area() or Rectangle.area() -- the loop never checks\n    // \"if shape instanceof Circle\".\n    double totalArea(Shape[] shapes) {\n        double total = 0;\n        for (Shape s : shapes) total += s.area();\n        return total;\n    }\n}",
                explanation: "`BankAccount` shows encapsulation (private `balance`, invariant enforced in one place) plus static polymorphism: `withdraw(int)` and `withdraw(double)` are two distinct compiled methods, and javac wires up the correct one at the call site based on argument type alone — no runtime decision is involved. `Shape`/`Circle`/`Rectangle`/`AreaReport` show abstraction (callers only know about `area()`), inheritance (`Circle`/`Rectangle` reuse the `Shape` contract), and dynamic polymorphism: `totalArea` never inspects what kind of `Shape` it has — `s.area()` is dispatched at runtime to whichever class `s` actually is, which is exactly what lets you add a new `Shape` implementation later without changing `AreaReport` at all."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class Shape {\n        <<interface>>\n        +area() double\n    }\n    class Circle {\n        -double radius\n        +area() double\n    }\n    class Rectangle {\n        -double w\n        -double h\n        +area() double\n    }\n    class AreaReport {\n        +totalArea(Shape[]) double\n    }\n    Shape <|.. Circle\n    Shape <|.. Rectangle\n    AreaReport --> Shape : calls area() polymorphically",
            caption: "AreaReport depends only on the Shape abstraction. At runtime, calling area() on a reference declared as Shape dispatches to Circle.area() or Rectangle.area() depending on the object's real class -- dynamic polymorphism via virtual dispatch."
        },
        application: {
            whenToUse: [
                "Modeling a domain with multiple related entity types that share behavior but differ in specifics (payment methods, shapes, notification channels) — inheritance/polymorphism lets calling code stay uniform as new types are added.",
                "Any codebase more than one person will maintain or that will outlive its first release — encapsulation and abstraction are what let one developer change an implementation without reading every caller.",
                "Systems where you expect to add new variants of a concept over time (new shape types, new payment providers) — that's precisely what polymorphism is engineered to make cheap."
            ],
            whenNotToUse: [
                "Tiny scripts or single-use data-transformation code, where building a class hierarchy is pure ceremony over a few lines of logic.",
                "Purely mathematical/stateless transformations with no meaningful 'identity' or invariant to protect — plain functions are simpler and there's nothing to encapsulate.",
                "Forcing an inheritance hierarchy onto types that don't have a genuine is-a relationship, just to reuse a few methods — that's what composition is for (see Composition vs Inheritance)."
            ],
            comparisons: [
                { vs: "Procedural programming", note: "Procedural code separates data and the functions that operate on it, so any function can touch any data; OOP couples data with the operations allowed on it, so a class alone controls how its state can change." },
                { vs: "Functional programming", note: "FP favors immutable data and pure functions with no hidden state; OOP favors objects that own mutable state behind an interface. Java routinely mixes both — immutable value objects with behavior methods take the best of each." }
            ],
            advantages: [
                "Encapsulation prevents invalid states — an invariant enforced in the constructor/setters can never be bypassed by external code.",
                "Abstraction lets an implementation change (e.g. swap a `HashMap` cache for a `Redis` client) without touching any calling code, as long as the interface contract holds.",
                "Polymorphism eliminates type-checking branches — adding a new subtype means writing a new class, not editing every switch statement that handles the existing ones."
            ],
            disadvantages: [
                "Deep inheritance hierarchies can become rigid and hard to reason about — a change several levels up can have non-obvious effects several levels down (see Composition vs Inheritance).",
                "Over-encapsulating trivial data (wrapping every primitive in getters/setters with no real invariant) adds boilerplate without adding safety.",
                "Excess abstraction (an interface with exactly one implementation and no real variation point) adds a layer of indirection a reader has to trace through for no benefit."
            ],
            tradeoffs: [
                "Encapsulation trades a small amount of directness (you must go through a method instead of touching a field) for the guarantee that invariants can never be violated from outside.",
                "Inheritance trades some duplication-avoidance for coupling — a subclass is tied to its superclass's implementation choices, which is the exact problem composition is designed to avoid."
            ],
            commonMistakes: [
                "Providing a public getter and setter for every private field with no actual validation — this is 'encapsulation' in name only; the invariant it should protect is never checked.",
                "Confusing overloading with overriding — overloading is resolved at compile time by parameter types; overriding is resolved at runtime by the object's actual class. Mixing them up (e.g. expecting an overload to be chosen based on the runtime type of an argument) is a classic interview trip-up.",
                "Using inheritance purely to reuse a couple of utility methods when there's no real is-a relationship — leads to the fragile hierarchies covered in Composition vs Inheritance.",
                "Making fields `protected` 'just in case a subclass needs them' — this leaks encapsulation down the hierarchy and lets any subclass silently break the parent's invariants."
            ]
        },
        practice: {
            think: "Before writing a class, ask: what state does it own, what rule must always stay true about that state, and what's the smallest public surface that lets callers get useful work done without ever being able to break that rule?",
            attempt: "You're given this class: `class Employee { public String name; public double salary; public double bonus; }` used elsewhere as `emp.salary = -5000;` and `emp.bonus = emp.salary * 10;` by mistake. Redesign it to apply encapsulation, and add a `Manager` type that IS-A `Employee` but computes bonus differently — demonstrate this with overriding.",
            hint: "Make fields private with validation in a constructor/setter (encapsulation). Give `Employee` a `calculateBonus()` method with a base implementation, then have `Manager extends Employee` override just that one method — this is exactly the case where inheritance genuinely fits (a Manager IS-A Employee, with one specialized rule) and demonstrates dynamic polymorphism when you call `calculateBonus()` on a mixed list.",
            solution: "```java\nclass Employee {\n    private final String name;\n    private double salary;\n\n    Employee(String name, double salary) {\n        this.name = name;\n        setSalary(salary);\n    }\n\n    void setSalary(double salary) {\n        if (salary < 0) throw new IllegalArgumentException(\"Salary can't be negative\");\n        this.salary = salary;\n    }\n\n    double getSalary() { return salary; }\n\n    double calculateBonus() { return salary * 0.05; }\n}\n\nclass Manager extends Employee {\n    Manager(String name, double salary) { super(name, salary); }\n\n    @Override\n    double calculateBonus() { return getSalary() * 0.15; } // overridden rule\n}\n```",
            explanation: "Salary can no longer go negative from outside the class — the invariant is enforced in exactly one place. `Manager` is a legitimate is-a specialization of `Employee`, so inheritance is appropriate here (unlike forcing unrelated types together). Calling `emp.calculateBonus()` on a `List<Employee>` containing both `Employee` and `Manager` objects dispatches to the correct override at runtime for each object — that's dynamic polymorphism doing real work: the loop never needs an `instanceof Manager` check."
        },
        interviewQuestions: {
            beginner: [
                "What is the difference between a class and an object?",
                "Name and briefly define the four pillars of OOP.",
                "What is the difference between method overloading and method overriding?"
            ],
            intermediate: [
                "How does the JVM decide, at runtime, which overridden method implementation to actually execute?",
                "Why is encapsulation more than just 'making fields private' — what does it actually guarantee?",
                "Give an example where polymorphism removes the need for an if/else or switch on type."
            ],
            advanced: [
                "Why can overload resolution be ambiguous at compile time but overriding never is?",
                "Explain why `private`, `static`, and `final` methods are not subject to virtual dispatch, and what that implies about whether they can be 'overridden'.",
                "Design a small class hierarchy where inheritance is clearly the right choice, and explain what would make it the wrong choice for a superficially similar case."
            ],
            followUps: [
                "If you added a new Shape subtype tomorrow, exactly which files would need to change under your design, and why is that count meaningful?",
                "How would encapsulation change your approach to writing a unit test for the class you just designed?"
            ]
        },
        videos: [{ title: "OOP 3 | Principles - Inheritance, Polymorphism, Encapsulation, Abstraction", creator: "Kunal Kushwaha", url: "https://www.youtube.com/watch?v=46T2wD3IuhM" }],
        revisionCheatSheet: [
            "Class = blueprint (type); Object = a concrete instance of that blueprint at runtime.",
            "Encapsulation: private state + a controlled public surface so invariants can't be violated from outside.",
            "Abstraction: expose what an object does, hide how — callers depend on the contract, not the implementation.",
            "Inheritance: a subclass reuses and specializes a supertype's contract and implementation — only when a genuine is-a relationship exists.",
            "Polymorphism: same call, different behavior per actual type — the payoff that removes type-checking branches.",
            "Overloading = static/compile-time (resolved by argument types at the call site). Overriding = dynamic/runtime (resolved by the object's actual class via virtual dispatch/invokevirtual)."
        ],
        assessment: {
            questions: [
                { q: "What decides which overloaded method gets called in Java?", options: ["The object's runtime class", "The declared (static) types of the arguments at the call site, resolved by the compiler", "A hash of the method name", "The order methods are declared in the class"], correctIndex: 1, explanation: "Overload resolution happens at compile time — the compiler matches the argument types at the call site to a specific method signature and bakes that choice into the bytecode." },
                { q: "A variable is declared `Shape s = new Circle();` and `Circle` overrides `area()`. Which `area()` runs when you call `s.area()`?", options: ["Shape's area(), because that's the declared type", "Circle's area(), because the JVM dispatches based on the object's actual runtime class", "It won't compile", "Whichever was compiled first"], correctIndex: 1, explanation: "This is dynamic (runtime) polymorphism: the JVM looks at the object's real class, not the reference's declared type, via virtual dispatch (invokevirtual)." },
                { q: "Which best describes what encapsulation actually guarantees?", options: ["Fields are renamed to start with an underscore", "The class is the only code path that can change its own state, so it alone can enforce its invariants", "The class has fewer than five public methods", "All methods are static"], correctIndex: 1, explanation: "Encapsulation isn't about naming conventions — it's about ensuring state can only be changed through methods the class controls, so any rule about that state (e.g. 'balance can't be negative') can't be bypassed." },
                { q: "Why are private methods not subject to dynamic dispatch (i.e., not overridable)?", options: ["Private methods don't compile to bytecode", "They are resolved statically at compile time since a subclass has no visibility into them to override", "Java doesn't allow private methods in any class", "They are always inlined by the JIT"], correctIndex: 1, explanation: "A subclass can't even see a superclass's private methods, so there's nothing to override — calls to private methods are resolved statically rather than looked up via a per-class method table at runtime." },
                { q: "What is the key difference between a class and an object?", options: ["They are the same thing in Java", "A class is a runtime instance; an object is its type definition", "A class is the blueprint/type definition; an object is one concrete instance of that blueprint at runtime", "An object can have multiple classes but not vice versa"], correctIndex: 2, explanation: "The class defines what fields and methods every instance will have; each `new` call produces a distinct object with its own field values, all created from that same blueprint." }
            ]
        }
    }),
    buildTopic({
        id: "composition-vs-inheritance",
        module: "lld-oop-principles",
        order: 803,
        title: "Composition vs Inheritance",
        track: "LLD",
        prerequisites: ["oop-principles"],
        relatedTopics: ["pattern-strategy", "pattern-decorator", "extensibility-and-maintainability", "solid-kiss-dry-yagni"],
        estimatedMinutes: 35,
        theory: {
            definition: `**"Favor composition over inheritance"** is a design principle: when one class needs to reuse or extend another's behavior, building a **has-a relationship** (one object holds a reference to another and delegates to it) is usually a more flexible and less fragile choice than building an **is-a relationship** (one class \`extends\` another).

Composition assembles behavior at runtime out of interchangeable parts. Inheritance fixes behavior at compile time by choosing a fixed position in a class hierarchy.`,
            whyItExists: `Inheritance looks like free code reuse, but it silently couples a subclass to its superclass's **implementation details**, not just its contract. This is the **fragile base class problem**: a superclass author can make an internal change that looks completely safe in isolation (e.g. changing which of its own methods calls which other one), and that change can silently break every subclass that happened to depend on the old internal call pattern — even though the subclass never touched the superclass's source code.

The Gang of Four popularized "favor composition over inheritance" in *Design Patterns* (1994) precisely because so many of their patterns (**Strategy**, **Decorator**, **State**) exist to solve problems a naive inheritance hierarchy creates: a combinatorial explosion of subclasses, behavior fixed at compile time, and an inability to change an object's behavior after it's constructed.`,
            coreConcepts: [
                "**Is-a vs has-a**: inheritance models \"a `Manager` IS-A `Employee`\"; composition models \"a `Car` HAS-A `Engine`\" — the car doesn't become an engine, it delegates to one it holds a reference to.",
                "**Fragile base class problem**: because a subclass can call, override, and depend on a superclass's internal methods (not just its public contract), a seemingly safe internal refactor of the superclass can break subclass behavior that depends on assumptions the superclass author never intended to promise.",
                "**Compile-time fixed vs runtime swappable**: which superclass a subclass extends is decided when the code is written and compiled, and can never change for an existing object; which collaborator a composed object holds a reference to can be assigned in the constructor and reassigned later via a setter, changing behavior while the program is running.",
                "**Delegation**: composition works by having the outer object forward calls to its inner collaborator (`this.engine.start()`) rather than inheriting `start()` directly — the outer object's public method signature can stay stable even if the inner implementation is swapped entirely.",
                "**Combinatorial explosion**: modeling two independent axes of variation (e.g. \"can fly or not\" x \"can quack or not\") via subclassing forces a new subclass for every combination; composing two independent behavior objects needs only as many classes as there are actual behaviors, combined freely."
            ],
            howItWorks: `In an **inheritance-based design**, a subclass automatically gets a fixed copy of behavior from up its chain — swapping that behavior for a \`Duck\` object that already exists is impossible, because its class was chosen once, at construction.

In a **composition-based design**, the containing class stores a reference to a behavior object typed as an interface, and simply calls the interface method. Because the field can be reassigned, the exact same \`Duck\` object can behave differently at 9am and 9:05am if you call a setter to swap its \`FlyBehavior\` in between.

This is precisely the mechanism the **Strategy pattern** formalizes:

1. Extract the varying behavior into its own interface.
2. Put each variant behind its own implementing class.
3. Have the context object hold and delegate to one of them.`,
            internalMechanics: `Mechanically, inheritance binds subclass method calls to superclass internals through direct field/method access — \`protected\` members, and non-\`final\` methods a superclass calls on itself that a subclass happens to override. This is why changing which method a superclass internally calls can change subclass behavior with no source change in the subclass at all.

Composition, mechanically, is just a reference held as a field (\`private FlyBehavior flyBehavior;\`) plus one level of indirection: a call to \`duck.performFly()\` becomes \`duck.flyBehavior.fly()\` — an extra virtual dispatch, but it means \`flyBehavior\` can point to any object satisfying the interface, assigned however and whenever the program logic decides.`,
            analogy: "Inheritance is like being born into a family business — you inherit the business's existing customer list, its lease, and its debts whether you want them or not, and if the family patriarch changes a supplier contract, your branch is affected too, sight unseen. Composition is like hiring a contractor — you (the object) keep your own identity and simply plug in whichever contractor (behavior object) currently does the job, and you can fire and rehire a different contractor at any time without becoming a different kind of business."
        },
        mentalModel: "Ask 'is this genuinely a specialized version of that thing, permanently and unconditionally' (then inheritance may fit) or 'does this thing merely need to make use of that behavior, possibly a different one tomorrow' (then composition fits). If you ever find yourself overriding a method just to make it do nothing, or writing a subclass for every combination of two independent traits, that's the fragile-hierarchy smell composition is designed to remove.",
        examples: {
            realWorld: [
                "The Head First Design Patterns 'Duck' example: `MallardDuck extends Duck` with an abstract `fly()` forces `RubberDuck` to override `fly()` with a no-op — the classic textbook case for switching to a `FlyBehavior`/`QuackBehavior` composed design.",
                "Java's `java.util.Stack extends Vector` is a widely cited real-world fragile-base-class mistake in the JDK itself — `Stack` inherits all of `Vector`'s public methods (like `insertElementAt` at an arbitrary index), which lets callers violate the LIFO invariant a stack is supposed to guarantee.",
                "GUI frameworks composing a `Button` out of a `Renderer` and a `ClickHandler` (both swappable at runtime) instead of subclassing `Button` for every visual style x click-behavior combination.",
                "`HttpClient` implementations composing a pluggable `RetryPolicy` and `AuthProvider` rather than creating a subclass for every retry-strategy/auth-scheme pairing."
            ],
            code: {
                language: "java",
                snippet: "// BEFORE -- inheritance: flying behavior is fixed by which subclass you picked\n// at compile time, and every subclass is coupled to Duck's assumptions.\nabstract class Duck {\n    void quack() { System.out.println(\"Quack!\"); }\n    abstract void fly(); // forces EVERY subclass to provide one, even if it can't fly\n}\n\nclass MallardDuck extends Duck {\n    void fly() { System.out.println(\"Flying with wings\"); }\n}\n\nclass RubberDuck extends Duck {\n    // forced to override with a meaningless no-op just to satisfy the compiler\n    void fly() { /* rubber ducks can't fly -- this method shouldn't exist at all */ }\n}\n// Adding \"DecoyDuck\" (can't fly OR quack) or \"RocketDuck\" (flies differently) means\n// either more no-op overrides or a combinatorial explosion of subclasses.\n\n// AFTER -- composition (Strategy-flavored): Duck delegates flying to a swappable\n// FlyBehavior collaborator instead of inheriting a fixed implementation.\ninterface FlyBehavior {\n    void fly();\n}\nclass FlyWithWings implements FlyBehavior {\n    public void fly() { System.out.println(\"Flying with wings\"); }\n}\nclass FlyNoWay implements FlyBehavior {\n    public void fly() { System.out.println(\"I cannot fly\"); }\n}\n\nclass Duck2 {\n    private FlyBehavior flyBehavior; // HAS-A FlyBehavior, is not required to BE one\n\n    Duck2(FlyBehavior flyBehavior) { this.flyBehavior = flyBehavior; }\n\n    void performFly() { flyBehavior.fly(); } // delegates -- doesn't inherit the behavior\n\n    // Behavior can change on an ALREADY-CONSTRUCTED object, at runtime --\n    // something inheritance can never do, because a class choice is fixed forever.\n    void setFlyBehavior(FlyBehavior flyBehavior) { this.flyBehavior = flyBehavior; }\n}",
                explanation: "In the BEFORE version, `RubberDuck` is forced into a meaningless override because it inherited a contract (`fly()`) it can't honestly fulfill — a symptom of forcing a not-quite-is-a relationship through inheritance, and any future duck variant needs a whole new subclass even for a single differing trait. In the AFTER version, `Duck2` doesn't inherit flying behavior at all — it holds a `FlyBehavior` reference and delegates `performFly()` to it. This means: (1) a `RubberDuck`-equivalent simply gets constructed with `new FlyNoWay()`, no forced empty override, (2) a new flying behavior is a new class implementing `FlyBehavior`, with zero changes to `Duck2`, and (3) `setFlyBehavior` lets one already-existing `Duck2` object change how it flies while the program is running — something no inheritance-based design can do, since which class an object was constructed from can never change."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class FlyBehavior {\n        <<interface>>\n        +fly() void\n    }\n    class FlyWithWings {\n        +fly() void\n    }\n    class FlyNoWay {\n        +fly() void\n    }\n    class Duck2 {\n        -FlyBehavior flyBehavior\n        +performFly() void\n        +setFlyBehavior(FlyBehavior) void\n    }\n    FlyBehavior <|.. FlyWithWings\n    FlyBehavior <|.. FlyNoWay\n    Duck2 --> FlyBehavior : has-a (composition, swappable at runtime)",
            caption: "Duck2 holds a FlyBehavior reference and delegates to it instead of inheriting a fixed fly() implementation -- setFlyBehavior lets an already-constructed object change its behavior at runtime, which a fixed inheritance hierarchy cannot do."
        },
        application: {
            whenToUse: [
                "The behavior in question varies independently of the type's core identity and might need to change at runtime (payment strategy, sorting comparator, notification channel, retry policy).",
                "You notice two or more independent axes of variation on the same type (can-fly x can-quack) that would otherwise force a subclass per combination.",
                "You want to unit-test a class's logic in isolation from a collaborator's behavior — composition lets you inject a test double implementing the same interface; inheritance makes this much harder."
            ],
            whenNotToUse: [
                "The relationship is a genuine, stable is-a: a `Manager` really is permanently a kind of `Employee` with no plausible need to change what it fundamentally is at runtime — inheritance is simpler here and correctly expresses that permanence.",
                "You need Liskov-substitutable polymorphism through a shared type hierarchy specifically so a collection of mixed subtypes can be processed uniformly (e.g. `List<Shape>` calling `.area()`) — that IS the intended use of inheritance/interfaces, not a case to avoid it.",
                "The hierarchy is shallow (one level), stable, and every subclass genuinely honors every inherited method's contract without any forced no-op overrides."
            ],
            comparisons: [
                { vs: "Strategy pattern", note: "Composition over inheritance is the general principle; Strategy is the concrete pattern that formalizes it for a single varying algorithm/behavior — extract the behavior to an interface, inject an implementation, delegate to it." },
                { vs: "Decorator pattern", note: "Decorator also composes rather than inherits, but layers behavior around an object (wrapping) instead of choosing one behavior at a time — useful when you need to stack multiple independent add-ons rather than swap one." },
                { vs: "Interfaces (is-a contract) vs implementation inheritance", note: "Implementing an interface is still an is-a relationship but carries no implementation coupling — you can combine 'is-a Shape' (interface) with 'has-a FlyBehavior' (composition) in the same design; the caution here is specifically about inheriting a class's concrete implementation." }
            ],
            advantages: [
                "Behavior can be swapped at runtime on an already-existing object (setFlyBehavior) — impossible with inheritance, where the class is fixed at construction.",
                "No forced no-op overrides — you only construct with the behaviors that genuinely apply, instead of inheriting ones that don't.",
                "Each behavior class is independently testable and reusable across unrelated context classes (a `FlyWithWings` could be reused by any flying entity, not just ducks).",
                "Avoids combinatorial subclass explosion for independent traits."
            ],
            disadvantages: [
                "More classes and interfaces to navigate for a reader unfamiliar with the codebase — a simple two-level inheritance tree can be easier to read at a glance.",
                "One extra level of indirection per delegated call (an extra virtual dispatch) — negligible in practice, but a real trace-through cost.",
                "Requires upfront design effort to identify the right seams (which behaviors actually vary) — over-applying composition to something that never varies is unnecessary ceremony (a YAGNI violation in the other direction)."
            ],
            tradeoffs: [
                "Runtime flexibility (composition) vs. compile-time simplicity and directness (inheritance) — pick based on whether the variation point is real and needed, not hypothetical.",
                "Composition avoids the fragile base class problem but shifts responsibility onto the developer to correctly wire up collaborators (constructor injection, setters) rather than getting them 'for free' via extends."
            ],
            commonMistakes: [
                "Using inheritance purely to reuse a couple of utility methods from an unrelated class ('code-reuse inheritance') when there's no real is-a relationship — leads directly to the fragile base class problem.",
                "Overriding a method with an empty or exception-throwing body just to satisfy an inherited abstract contract the subclass can't honestly fulfill (the RubberDuck smell) — a sign the hierarchy itself is wrong, not that the override is a normal thing to do.",
                "Assuming 'favor composition over inheritance' means 'never use inheritance' — a true, stable is-a hierarchy (Manager extends Employee, Circle implements Shape) is still the right and simplest tool.",
                "Forgetting that composition still needs the behavior interface to be well-designed — composing around a poorly segregated interface just relocates the coupling problem instead of solving it."
            ]
        },
        practice: {
            think: "For the class hierarchy you're about to build, list every method a subclass would inherit and ask, for each one, 'does this specific subclass actually want this exact behavior, or am I about to override it with something trivial/empty just to compile?' Any 'yes' to the second half is the fragile-hierarchy smell.",
            attempt: "Refactor this design: `abstract class Vehicle { abstract void move(); void honk() { System.out.println(\"Beep\"); } }` with subclasses `Car extends Vehicle`, `Boat extends Vehicle` (overrides `move()` to swim, but a `Boat` has no horn — has to override `honk()` to do nothing), and now you're asked to add a `SelfDrivingCar` that needs to swap between 'manual driving' and 'autopilot' movement at runtime for the SAME object.",
            hint: "The forced empty `honk()` override on `Boat` is the tell that `Vehicle` conflated two independent traits (how it moves, whether it can honk) into one rigid hierarchy. Extract `MovementBehavior` and (optionally) `HornBehavior` as interfaces, have `Vehicle` hold references to them via composition, and give it a `setMovementBehavior()` — that single method is exactly what lets one `SelfDrivingCar` object swap from manual to autopilot without changing its class.",
            solution: "```java\ninterface MovementBehavior { void move(); }\nclass DriveOnRoad implements MovementBehavior {\n    public void move() { System.out.println(\"Driving\"); }\n}\nclass Swim implements MovementBehavior {\n    public void move() { System.out.println(\"Swimming\"); }\n}\nclass Autopilot implements MovementBehavior {\n    public void move() { System.out.println(\"Driving autonomously\"); }\n}\n\ninterface HornBehavior { void honk(); }\nclass StandardHorn implements HornBehavior {\n    public void honk() { System.out.println(\"Beep\"); }\n}\nclass NoHorn implements HornBehavior {\n    public void honk() { /* genuinely does nothing -- and that's fine, it's a real choice, not a forced override */ }\n}\n\nclass Vehicle {\n    private MovementBehavior movementBehavior;\n    private final HornBehavior hornBehavior;\n\n    Vehicle(MovementBehavior movementBehavior, HornBehavior hornBehavior) {\n        this.movementBehavior = movementBehavior;\n        this.hornBehavior = hornBehavior;\n    }\n\n    void move() { movementBehavior.move(); }\n    void honk() { hornBehavior.honk(); }\n\n    // The SelfDrivingCar requirement, solved with ZERO new classes for Vehicle itself:\n    void setMovementBehavior(MovementBehavior movementBehavior) { this.movementBehavior = movementBehavior; }\n}\n\n// Usage: one Vehicle object, swapping behavior at runtime\nVehicle selfDrivingCar = new Vehicle(new DriveOnRoad(), new StandardHorn());\nselfDrivingCar.move(); // Driving\nselfDrivingCar.setMovementBehavior(new Autopilot());\nselfDrivingCar.move(); // Driving autonomously -- SAME object, no reconstruction, no new class\n```",
            explanation: "`Boat` no longer needs a forced empty `honk()` override — you simply construct it with `new NoHorn()`, which is an honest, explicit choice instead of a compiler-mandated no-op. The self-driving requirement is solved without touching `Vehicle`'s class definition at all: `setMovementBehavior` reassigns the field on an already-existing object, something an inheritance hierarchy structurally cannot do, because which class an object was instantiated from is fixed forever once `new` runs."
        },
        interviewQuestions: {
            beginner: [
                "What is the difference between an is-a relationship and a has-a relationship?",
                "What is the fragile base class problem, in your own words?",
                "Give one advantage composition has over inheritance."
            ],
            intermediate: [
                "Why is `java.util.Stack extends Vector` considered a design mistake in the JDK?",
                "How does composition let you change an object's behavior at runtime in a way inheritance cannot?",
                "What's the relationship between 'favor composition over inheritance' and the Strategy design pattern?"
            ],
            advanced: [
                "Describe a scenario where two independent axes of variation on the same type would cause a combinatorial explosion of subclasses, and how composing two separate behavior interfaces solves it.",
                "Under what circumstances is deep implementation inheritance still the correct choice over composition, and how do you defend that choice in a design review?",
                "How would you refactor an existing 5-level-deep inheritance hierarchy toward composition incrementally, without a big-bang rewrite?"
            ],
            followUps: [
                "In your refactored design, which class(es) would need to change if a brand-new movement type is added next month — and why is that count meaningfully smaller than in the original hierarchy?",
                "How would you unit test `Vehicle.move()` in isolation from any specific `MovementBehavior` implementation?"
            ]
        },
        videos: [{ title: "The Flaws of Inheritance", creator: "CodeAesthetic", url: "https://www.youtube.com/watch?v=hxGOiiR9ZKg" }],
        revisionCheatSheet: [
            "Inheritance = is-a, fixed at compile time, couples subclass to superclass implementation details (fragile base class problem).",
            "Composition = has-a, assembled/reassignable at runtime, couples only to an interface, not an implementation.",
            "Forced empty/no-op overrides (like RubberDuck.fly() or Boat.honk()) are the tell that a hierarchy conflated unrelated traits.",
            "Composition + an interface + delegation is exactly the mechanism the Strategy pattern formalizes.",
            "Still use inheritance for a genuine, stable is-a relationship — the principle is 'favor', not 'never use'.",
            "Independent axes of variation (fly x quack) → separate composed behaviors, not a subclass per combination."
        ],
        assessment: {
            questions: [
                { q: "What is the 'fragile base class problem'?", options: ["A superclass with too many fields", "A seemingly safe internal change to a superclass silently breaking subclasses that depended on its old internal behavior", "A class that cannot be instantiated", "A subclass that has no methods of its own"], correctIndex: 1, explanation: "Because subclasses can depend on a superclass's internal implementation details (not just its public contract), an internal refactor the superclass author thought was safe can silently break subclass behavior." },
                { q: "Why can composition change an object's behavior at runtime while inheritance cannot?", options: ["Composition uses static methods", "A composed collaborator is held as a reassignable field reference, while which class an object was instantiated from is fixed forever once constructed", "Inheritance is only available in abstract classes", "Composition doesn't use interfaces"], correctIndex: 1, explanation: "A field like `flyBehavior` can be reassigned via a setter at any time; an object's class, chosen at construction via inheritance, can never change for that object's lifetime." },
                { q: "A subclass is forced to override an inherited method with an empty or no-op body just to compile. What does this usually indicate?", options: ["The subclass is well designed", "The inheritance hierarchy has conflated two independent traits and composition would fit better", "The superclass needs more fields", "This is a required Java pattern with no design implication"], correctIndex: 1, explanation: "A forced empty override (like a RubberDuck overriding fly() to do nothing) is the classic tell that a behavior was baked into a rigid hierarchy where not every subtype genuinely has that behavior." },
                { q: "Which scenario is still best modeled with inheritance rather than composition?", options: ["A payment method that might switch providers at runtime", "A logging strategy that changes per environment", "A Manager that is permanently and unconditionally a specialized kind of Employee", "A sort order that the user can change in the UI"], correctIndex: 2, explanation: "A genuine, stable is-a relationship with no plausible runtime-variation need is exactly where inheritance is simpler and appropriate — the principle favors composition, it doesn't forbid inheritance." },
                { q: "Two independent traits (can-fly, can-quack) are each subclassed separately in an inheritance design. What problem does this create as more variants are added?", options: ["Faster compilation", "A combinatorial explosion of subclasses needed to cover every combination", "Automatic thread safety", "Reduced memory usage"], correctIndex: 1, explanation: "Modeling independent axes of variation through subclassing requires a new subclass for every combination of traits; composing two separate behavior objects needs only as many classes as there are actual distinct behaviors." }
            ]
        }
    }),
    buildTopic({
        id: "interfaces-abstraction-encapsulation-polymorphism",
        module: "lld-oop-principles",
        order: 804,
        title: "Interfaces, Abstraction, Encapsulation, Polymorphism",
        track: "LLD",
        prerequisites: ["oop-principles"],
        relatedTopics: ["solid-kiss-dry-yagni", "composition-vs-inheritance", "dependency-inversion", "immutability"],
        estimatedMinutes: 40,
        theory: {
            definition: `This topic goes one level deeper than the four pillars themselves, into the concrete Java constructs that implement them:

- **\`interface\` vs \`abstract class\`** — the two mechanisms for abstraction.
- **Access modifiers plus accessor methods** — the mechanism for encapsulation.
- **Polymorphism through interfaces** (rather than concrete class inheritance) — the specific technique that makes the Open/Closed Principle achievable in real code.`,
            whyItExists: `Java gives you two different tools — \`interface\` and \`abstract class\` — that both let you define a type without a full implementation. Picking the wrong one for the situation either forces awkward workarounds (needing multiple inheritance Java doesn't allow) or throws away useful shared code.

Similarly, **encapsulation** is often taught as "just make fields private," but a private field with an unchecked public setter provides zero actual protection. The real reason encapsulation exists is to guarantee a class's invariants can never be violated by any caller, which requires deliberate validation, not just access modifiers.

Understanding these mechanics precisely is what separates "I can define an interface" from "I know when and why to reach for one over an abstract class, and what encapsulation is actually supposed to prevent."`,
            coreConcepts: [
                "**Interface**: a pure contract (in modern Java, methods are `public abstract` by default, plus optionally `default` and `static` methods with bodies, and `static final` constants) — a class can implement any number of interfaces, so interfaces are how Java achieves multiple inheritance of type.",
                "**Abstract class**: a partial implementation that can hold state (instance fields), constructors, and a mix of abstract and concrete methods — a class can extend only one class (single inheritance of implementation), so an abstract class is the right tool when subclasses genuinely share both a contract and meaningful common code/state.",
                "**Default methods** (Java 8+): let an interface ship a method body so existing implementers don't break when a new method is added to the interface — but they don't give interfaces instance state, so they don't replace what an abstract class is for.",
                "**Encapsulation via access modifiers + accessor methods**: `private` fields plus deliberate, validating public methods (not blind getters/setters) are what let a class enforce an invariant — \"can never be observed in an invalid state\" — that a public raw field can never guarantee, since any external code could assign it anything.",
                "**Abstraction as \"what, not how\"**: an interface or abstract class publishes the operations a caller can perform, while the concrete class decides the mechanism — this is what lets an implementation be swapped (a `List` backed by an array vs a linked list) with zero change to code written against the interface.",
                "**Polymorphism through interfaces enabling OCP**: because callers depend on an interface type, adding a new implementing class is purely additive — no existing code (interface, callers, other implementations) needs to change, which is the literal definition of \"open for extension, closed for modification.\""
            ],
            howItWorks: `When designing a type, work through the decision in order:

1. Do you need **multiple unrelated capabilities** on one class (e.g. a class that is both \`Comparable\` and \`Serializable\`)? Java only allows that through interfaces, since extending two classes isn't legal.
2. Does **meaningfully shared code or state** exist across implementers (e.g. every payment method needs the same \`validate(amount)\` check and a stored \`accountId\`)? If so, an abstract class (optionally implementing an interface itself) lets you write that once instead of duplicating it in every implementer.
3. You can combine both: implement one or more interfaces for the contract, and extend one abstract class for shared plumbing.

For **encapsulation**, the discipline is different: every public setter should ask "what would make this value invalid, and do I check for it here?" If the answer is "nothing, I just assign it," you likely don't need a setter at all — favor constructing a valid object once, especially with immutable fields, rather than exposing a door with no lock on it.`,
            internalMechanics: `At the bytecode level, interface methods a class implements are still resolved via \`invokeinterface\` (or \`invokevirtual\` for default methods actually inherited/overridden) — a slightly different, historically slower-but-now-JIT-optimized dispatch mechanism than a plain class method call. In practice this difference is invisible in real applications and should never drive a design decision.

What matters practically is visibility and single-inheritance rules enforced by the compiler: \`implements\` can be repeated (\`class Foo implements A, B, C\`), but \`extends\` cannot (\`class Foo extends A, B\` is a compile error). This compiler-enforced asymmetry is exactly why interfaces are Java's mechanism for combining multiple independent capabilities, while abstract classes are reserved for a single shared lineage.

For encapsulation, \`private\` is enforced by the compiler/JVM access-control checks at compile time (and verified again by the class-file verifier) — external code genuinely cannot read or write a \`private\` field, even via reflection, without explicitly disabling access checks. That's what makes a validating setter a real guarantee rather than a convention.`,
            analogy: "An interface is a job posting that lists required qualifications ('must be able to `pay(amount)`') — anyone from any background can apply as long as they meet the listed requirements, and one candidate can qualify for several different job postings at once (implement several interfaces). An abstract class is more like a training program with a shared curriculum plus a few electives — everyone who goes through it (extends it) gets the same core skills for free, but you can only enroll in one training program at a time (single inheritance). Encapsulation is a bank teller window: you hand over a request (call a method) and the teller enforces the bank's rules before touching the vault (the private state) — you never get to reach behind the counter yourself (a raw public field)."
        },
        mentalModel: "For interface vs abstract class: 'do multiple, unrelated types need this one capability?' -> interface; 'do a family of related types share real code, not just a signature?' -> abstract class (often implementing an interface too). For encapsulation: a setter with no validation is not encapsulation, it's a public field wearing a disguise — ask 'what makes this value wrong, and where is that checked?' For polymorphism/OCP: if adding a new case ever requires editing an existing `switch`/`if-else` instead of writing one new class behind an existing interface, the design isn't actually open for extension yet.",
        examples: {
            realWorld: [
                "`Comparable<T>` and `Serializable` are interfaces precisely because completely unrelated classes (a `String`, a `Point`, an `Employee`) each need to independently opt into 'can be compared' and/or 'can be serialized' without being forced into a shared class lineage.",
                "`AbstractList`, `AbstractMap` in the JDK are abstract classes providing real shared code (e.g. `AbstractList` implements `iterator()`, `equals()`, `hashCode()` in terms of a few abstract primitives like `get(int)` and `size()`) so every concrete list implementation doesn't reimplement them from scratch.",
                "`java.time.LocalDate` exposes no public field for its year/month/day and no raw setters at all — it's immutable, constructed once through validating factory methods (`LocalDate.of(...)` throws `DateTimeException` for an invalid date), which is encapsulation taken to its strongest, safest form.",
                "A `PaymentGateway` interface implemented by `StripeGateway`, `PayPalGateway`, and later `RazorpayGateway` lets a checkout service add a new provider without touching a single line of the checkout code that only calls `gateway.charge(amount)` — OCP delivered entirely through interface-based polymorphism."
            ],
            code: {
                language: "java",
                snippet: "// INTERFACE: pure contract; a class can implement MANY of these (multiple\n// inheritance of TYPE). Default method ships shared code without forcing\n// every future implementer to write it.\ninterface Payable {\n    void pay(double amount);\n    default void printReceipt(double amount) {\n        System.out.println(\"Paid: \" + amount);\n    }\n}\ninterface Auditable {\n    String auditTrail();\n}\n\n// ABSTRACT CLASS: partial implementation + shared STATE; a class can extend\n// only ONE (single inheritance of implementation).\nabstract class PaymentMethod implements Payable {\n    protected final String accountId;\n    protected PaymentMethod(String accountId) { this.accountId = accountId; }\n\n    // shared validation every subclass gets for free -- written once\n    protected boolean isValid(double amount) { return amount > 0; }\n}\n\nclass CreditCardPayment extends PaymentMethod implements Auditable {\n    CreditCardPayment(String accountId) { super(accountId); }\n\n    public void pay(double amount) {\n        if (!isValid(amount)) throw new IllegalArgumentException(\"Invalid amount\");\n        System.out.println(\"Charged card \" + accountId + \": \" + amount);\n    }\n    public String auditTrail() { return \"card:\" + accountId; }\n}\n\n// Adding PayPalPayment later needs ZERO changes to Payable, PaymentMethod,\n// or any code that calls gateway.pay(amount) -- polymorphism through the\n// Payable interface is what makes this genuinely OPEN for extension.\nclass PayPalPayment extends PaymentMethod {\n    PayPalPayment(String accountId) { super(accountId); }\n    public void pay(double amount) {\n        if (!isValid(amount)) throw new IllegalArgumentException(\"Invalid amount\");\n        System.out.println(\"Charged PayPal \" + accountId + \": \" + amount);\n    }\n}\n\n// ENCAPSULATION -- what a raw public field vs a validating accessor ACTUALLY buys you:\nclass RawTemperatureBad {\n    public double celsius; // any caller can set this to -500 -- physically impossible, but legal Java\n}\n\nclass Temperature {\n    private double celsius; // the invariant lives in exactly ONE place\n\n    Temperature(double celsius) { setCelsius(celsius); }\n\n    void setCelsius(double celsius) {\n        if (celsius < -273.15) throw new IllegalArgumentException(\"Below absolute zero\");\n        this.celsius = celsius;\n    }\n    double getCelsius() { return celsius; }\n}",
                explanation: "`Payable` and `Auditable` are separate interfaces so `CreditCardPayment` can implement both (multiple capabilities) while extending only the single `PaymentMethod` abstract class for its shared `isValid` logic and `accountId` state — this combination is exactly why Java gives you both tools. `printReceipt` as a default method shows how an interface can ship real code without ever giving up the 'a class can implement many' property. `RawTemperatureBad` vs `Temperature` is the encapsulation payoff made concrete: the raw field can be set to any `double` including physically nonsensical ones, while `Temperature.setCelsius` guarantees, permanently, that no `Temperature` object anyone holds can ever have an invalid value — that guarantee is what encapsulation is actually for, not the `private` keyword by itself. Finally, `PayPalPayment` being addable with zero edits to `Payable`, `PaymentMethod`, or any calling code is OCP delivered specifically through polymorphism over the `Payable`/`PaymentMethod` abstraction."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class Payable {\n        <<interface>>\n        +pay(amount) void\n        +printReceipt(amount) void\n    }\n    class Auditable {\n        <<interface>>\n        +auditTrail() String\n    }\n    class PaymentMethod {\n        <<abstract>>\n        #String accountId\n        #isValid(amount) boolean\n    }\n    class CreditCardPayment {\n        +pay(amount) void\n        +auditTrail() String\n    }\n    class PayPalPayment {\n        +pay(amount) void\n    }\n    Payable <|.. PaymentMethod\n    PaymentMethod <|-- CreditCardPayment\n    PaymentMethod <|-- PayPalPayment\n    Auditable <|.. CreditCardPayment",
            caption: "PaymentMethod implements the Payable interface and extends nothing else (single inheritance of implementation); CreditCardPayment additionally implements Auditable (multiple interfaces = multiple inheritance of type). Adding PayPalPayment requires editing nothing that already exists -- polymorphism over Payable is what delivers the Open/Closed Principle here."
        },
        application: {
            whenToUse: [
                "Use an interface when unrelated classes need to opt into the same capability independently (Comparable, Serializable, a PaymentGateway contract implemented by totally different providers).",
                "Use an abstract class when a family of closely related types shares real, non-trivial code or state, not just a method signature (shared validation, a shared constructor, shared protected fields).",
                "Use validating accessor methods (not raw public fields) any time a class has even one rule about what values its state can legally hold.",
                "Reach for interface-based polymorphism specifically when you expect new variants of a concept to be added over time — that's the concrete situation OCP is meant for."
            ],
            whenNotToUse: [
                "Don't create an interface with exactly one implementation and no plausible second one 'just in case' — that's premature abstraction, not real OCP.",
                "Don't use an abstract class purely to share two or three utility methods across otherwise unrelated types — that couples them into one hierarchy; a static utility method or composition usually fits better.",
                "Don't add a public setter for a field with no actual validation rule to enforce — if any value is legal, encapsulating it behind a trivial pass-through setter adds no safety, only boilerplate (though it may still be worth it if you anticipate needing validation soon).",
                "Don't reach for a default method to add real business logic to an interface — default methods exist for source compatibility when evolving an interface, not as a substitute for a proper abstract class with real state."
            ],
            comparisons: [
                { vs: "Abstract class", note: "Interface = contract only (plus optional default code, no instance state), multiple implementable; abstract class = contract + real shared state/code, single inheritable. Choose based on whether you need multiple unrelated capabilities (interface) or one family with genuinely shared implementation (abstract class)." },
                { vs: "Encapsulation via a raw public field", note: "A public field with no validation is not 'simpler encapsulation' — it is the absence of encapsulation. A private field with a validating setter is what actually prevents an invalid object state from ever existing." },
                { vs: "Open/Closed Principle", note: "OCP is the design goal; polymorphism through an interface (or abstract class) is the concrete Java mechanism that achieves it — this topic is the 'how' behind that one SOLID letter." }
            ],
            advantages: [
                "Interfaces let one class satisfy several independent contracts at once, closely mirroring how real capabilities (payable, auditable, comparable) are genuinely independent of each other.",
                "Abstract classes eliminate duplicated code/state across a family of related implementers by writing shared logic exactly once.",
                "Validating encapsulation guarantees an invariant permanently, for every instance, everywhere in the codebase, instead of relying on every caller to remember to check it themselves.",
                "Interface-based polymorphism lets new variants be added as pure, additive new classes — reducing regression risk on code that already works and is already tested."
            ],
            disadvantages: [
                "Overusing abstract classes for 'shared code' when the relationship isn't a true is-a can force awkward workarounds later, since a class can only extend one.",
                "A pile of tiny single-method interfaces with no real independent variation can make a codebase harder to navigate than a few concrete classes would have been.",
                "Over-encapsulating fields that have no real invariant (wrapping every primitive in a validating setter 'to be safe') adds ceremony without adding protection."
            ],
            tradeoffs: [
                "Interface flexibility (multiple implementation) vs abstract class code reuse (single implementation, real shared logic) — you often want both, achieved by implementing an interface from within an abstract class, as shown in the code example.",
                "Encapsulation strictness (validate everything, expose nothing raw) vs directness (fewer accessor methods to write and trace through) — the right amount of validation is exactly as much as the domain's real invariants require, no more."
            ],
            commonMistakes: [
                "Choosing an abstract class purely because 'I need to share this one method' when the types involved aren't a genuine family — this blocks them from extending anything else later.",
                "Assuming a private field is automatically 'safe' even when its setter performs no validation at all — encapsulation without enforcement is cosmetic.",
                "Adding real, mutable, complex business logic inside an interface's default method instead of promoting it to an abstract class — default methods can't hold instance state, so this often leads to awkward static-field or parameter-threading workarounds.",
                "Writing a switch/if-else on an enum or type field to decide behavior, instead of letting polymorphism over an interface decide it — the tell that OCP isn't actually being achieved yet."
            ]
        },
        practice: {
            think: "For the type you're modeling, list every capability it needs (can be compared, can be persisted, can be audited) separately from every piece of shared implementation it needs (a common constructor, a common validation rule) — capabilities usually want an interface each; shared implementation usually wants one abstract class.",
            attempt: "You have: `class NotificationSender { void send(String type, String message) { if (type.equals(\"EMAIL\")) { /* smtp code */ } else if (type.equals(\"SMS\")) { /* sms gateway code */ } else if (type.equals(\"PUSH\")) { /* push code */ } } }` and a raw public field `public boolean isUrgent;` on a `Notification` class with no validation anywhere. Redesign both to use interface-based polymorphism and real encapsulation.",
            hint: "Extract a `NotificationChannel` interface with `send(String message)`, implement one class per channel, and have `NotificationSender` hold/accept a `NotificationChannel` and just call `channel.send(message)` — adding a new channel later becomes a new class, no edits to `NotificationSender`. For `isUrgent`, ask what an invalid value would even look like — if none exists, a plain private boolean with a getter is enough; the real encapsulation lesson here is to find a field that DOES have a rule (e.g. a `retryCount` that must be >= 0) and enforce it in a setter.",
            solution: "```java\ninterface NotificationChannel {\n    void send(String message);\n}\nclass EmailChannel implements NotificationChannel {\n    public void send(String message) { /* smtp code */ }\n}\nclass SmsChannel implements NotificationChannel {\n    public void send(String message) { /* sms gateway code */ }\n}\nclass PushChannel implements NotificationChannel {\n    public void send(String message) { /* push code */ }\n}\n\nclass NotificationSender {\n    private final NotificationChannel channel;\n    NotificationSender(NotificationChannel channel) { this.channel = channel; }\n    void send(String message) { channel.send(message); } // no if/else on type at all\n}\n\nclass Notification {\n    private boolean urgent;\n    private int retryCount;\n\n    void setRetryCount(int retryCount) {\n        if (retryCount < 0) throw new IllegalArgumentException(\"retryCount can't be negative\");\n        this.retryCount = retryCount;\n    }\n    void setUrgent(boolean urgent) { this.urgent = urgent; } // no invariant to violate -- a plain accessor is fine\n    boolean isUrgent() { return urgent; }\n    int getRetryCount() { return retryCount; }\n}\n```",
            explanation: "`NotificationSender` no longer branches on a string type — it depends on the `NotificationChannel` abstraction and lets polymorphism pick the right `send()` implementation, so adding `SlackChannel` later means writing one new class and changing nothing else (OCP). For `Notification`, `isUrgent` genuinely has no invalid value, so a plain accessor is appropriate — not every field needs heavy validation; `retryCount`, however, has a real invariant (can't be negative), and that's exactly the kind of rule a validating setter exists to enforce permanently for every instance."
        },
        interviewQuestions: {
            beginner: [
                "What is the main difference between an interface and an abstract class in Java?",
                "Why can a class implement multiple interfaces but extend only one class?",
                "What does a getter/setter pair actually protect against, if anything?"
            ],
            intermediate: [
                "When would you choose an abstract class over an interface, concretely, given a real family of related classes?",
                "How do default methods change the traditional distinction between interfaces and abstract classes, and what do they still NOT let an interface do?",
                "Give an example of a setter that provides zero real encapsulation, and explain why."
            ],
            advanced: [
                "Explain precisely how interface-based polymorphism enables the Open/Closed Principle, using a concrete before/after example.",
                "Design a case where you'd combine an interface AND an abstract class for the same family of classes, and justify each choice.",
                "How would you evolve a published interface used by external implementers to add a new required method without breaking them?"
            ],
            followUps: [
                "In your redesigned NotificationSender, what would change (or not) if you needed two channels to receive the same message simultaneously?",
                "How would encapsulating `retryCount` change how you'd write a unit test that tries to set it to -1?"
            ]
        },
        videos: [{ title: "Abstract Classes vs Interfaces in Java — Full Breakdown", creator: "Matej (kangarko)", url: "https://www.youtube.com/watch?v=sr1KlA7Ibis" }],
        revisionCheatSheet: [
            "Interface = contract (+ optional default/static methods), no instance state, multiple implementable.",
            "Abstract class = contract + real shared code/state, single inheritable.",
            "A class can `implements` many interfaces but `extends` only one class — this asymmetry drives the choice between them.",
            "Encapsulation means enforcing an invariant, not just hiding a field — a setter with no validation is not real protection.",
            "Abstraction = expose what an object does, hide how — callers depend on the interface/abstract type, not the concrete class.",
            "Interface-based polymorphism is the concrete mechanism that delivers the Open/Closed Principle: new behavior = new class, zero edits to existing code."
        ],
        assessment: {
            questions: [
                { q: "Why can a Java class implement multiple interfaces but extend only one class?", options: ["It's an arbitrary JDK version limit that may change", "Interfaces provide type contracts (and default methods) without instance state, avoiding the ambiguity that multiple concrete state/implementation inheritance would create", "Interfaces are compiled differently and cannot be combined", "Abstract classes are faster to invoke"], correctIndex: 1, explanation: "Multiple inheritance of concrete state/implementation creates ambiguity (which superclass's field/implementation wins); Java sidesteps this by allowing multiple interfaces (contract only, no state) but only single class inheritance (which can carry state and constructors)." },
                { q: "A class has `private int retryCount;` with `public void setRetryCount(int r) { this.retryCount = r; }` and no validation. What does this achieve?", options: ["Full encapsulation, since the field is private", "Little real protection — any invalid value (e.g. negative) can still be assigned; the invariant is never actually enforced", "Automatic thread safety", "It prevents the field from ever changing"], correctIndex: 1, explanation: "Encapsulation's real purpose is enforcing invariants. A private field with an unchecked setter can still be set to any value, including invalid ones — the private keyword alone provides no guarantee." },
                { q: "You need a family of classes that share both a method contract AND real, non-trivial common code/state. Which is the better fit?", options: ["An interface with only default methods", "An abstract class (optionally also implementing an interface for the contract)", "A raw public field on each class", "Static methods only"], correctIndex: 1, explanation: "An abstract class can hold instance state and concrete shared logic that every subclass reuses, which a pure interface (even with default methods, which cannot hold instance state) cannot provide." },
                { q: "How does polymorphism through an interface enable the Open/Closed Principle?", options: ["It makes code compile faster", "New behavior is added as a new class implementing the interface, requiring zero edits to existing code that depends on the interface", "It removes the need for any interfaces at all", "It automatically generates unit tests"], correctIndex: 1, explanation: "Because calling code depends only on the interface type, adding a new implementing class is purely additive — existing, already-tested code never needs to change, which is exactly what 'open for extension, closed for modification' means." },
                { q: "What is a default method in a Java interface primarily used for?", options: ["Giving an interface instance fields", "Providing a method body so existing implementers don't break when a new method is added to the interface", "Replacing abstract classes entirely", "Allowing multiple class inheritance"], correctIndex: 1, explanation: "Default methods let an interface evolve (add new methods) without forcing every existing implementing class to immediately provide an implementation — they still cannot hold instance state, so they don't replace what abstract classes are for." }
            ]
        }
    })
];
