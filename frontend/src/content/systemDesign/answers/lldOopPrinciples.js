import { a } from "./util";

// Model answers for the "OOP & Principles" module (SOLID, OOP pillars,
// composition vs inheritance, interfaces/abstraction/encapsulation/polymorphism).
// § = backtick, ~~~ = code fence.
export const answers = {
    "solid-kiss-dry-yagni": a({
        beginner: [
            `- **S**: **Single Responsibility:** a class should have **one reason to change**.
- **O**: **Open/Closed:** open for **extension**, closed for **modification** (add behaviour without editing tested code).
- **L**: **Liskov Substitution:** subtypes must be **usable wherever the base type is expected** without breaking correctness.
- **I**: **Interface Segregation:** prefer **small, focused interfaces**; don't force clients to depend on methods they don't use.
- **D**: **Dependency Inversion:** depend on **abstractions**, not concrete classes; high-level code shouldn't depend on low-level details.

Related: **KISS** (keep it simple), **DRY** (don't duplicate *knowledge*), **YAGNI** (don't build what you don't need yet).`,
            `**DRY** ("Don't Repeat Yourself") is about duplicated **knowledge or business rules** (the same decision encoded in two places that must change together), **not** about code that merely *looks* similar.

Two blocks that look alike but represent **different concepts that evolve independently** should often stay separate; merging them creates a shared abstraction that needs flags and special cases ("**wrong abstraction**" costs more than duplication). Rule of three: tolerate a bit of duplication until the real pattern is clear, then extract.`,
            `A classic example: an **§OrderProcessor§** that validates the order, charges the card, saves to the database, sends a confirmation email, and branches on order type for shipping. It has **many reasons to change**: validation rules, payment provider, DB schema, email template, shipping logic.

Each change risks breaking the others and is hard to test (you need a DB and payment gateway just to test validation). Split into focused collaborators (§OrderValidator§, §PaymentService§, §OrderRepository§, §NotificationService§, §ShippingStrategy§), with §OrderProcessor§ only orchestrating.`,
        ],
        intermediate: [
            `**OCP says add features by adding code, not editing it. DIP provides the mechanism.**

If §OrderProcessor§ depends on an abstraction like §PaymentGateway§ (an interface), you can add §PayPalGateway§ or §UpiGateway§ as **new classes** and inject them; **no edits** to §OrderProcessor§. If it depended directly on §StripeClient§ (a concrete class), every new provider would require modifying it.

So: abstractions are the **extension points**, dependency injection selects the implementation, and the high-level policy stays closed to modification.`,
            `**Classic:** §Square extends Rectangle§. A client does §r.setWidth(4); r.setHeight(5);§ and expects area 20; a Square that keeps sides equal returns 25, so substitution breaks.

**Backend example:** §ReadOnlyList extends List§ whose §add()§ throws §UnsupportedOperationException§, or a §Bird§ base class with §fly()§ and a §Penguin§ subclass that throws.

**Fix the design, not the symptom:** don't add §instanceof§ checks. Model the **real abstractions**: §Shape§ with §area()§ implemented by both; or split §Bird§ into §Bird§ and §FlyingBird§; favour **composition** or smaller interfaces that promise only what every subtype can do.`,
            `Even if every implementer eventually needs some of the methods, a fat interface:

- **Forces dummy/throwing implementations** for methods an implementer doesn't need now (violating LSP when they throw).
- **Couples every client** to all 10 methods: a change to an unrelated method forces recompiling/retesting callers and implementers.
- Makes **mocking and testing** heavier, and hides what a client actually requires.
- Signals multiple responsibilities.

Split into **role-based interfaces** (§Readable§, §Writable§, §Closeable§); a class can implement several, and clients depend only on the role they use.`,
        ],
        advanced: [
            `Beyond length, look for **evidence of multiple reasons to change**:

- **Distinct groups of methods and fields** that don't use each other (low cohesion; LCOM metric); you can split the class along those lines.
- The class name needs "**and/Manager/Util/Helper**", or you can't describe it in one sentence without "and".
- It imports **many unrelated dependencies** (DB, HTTP, email, PDF, business rules).
- **Version-control history:** different features/teams constantly touch the same file for unrelated reasons (high churn, merge conflicts).
- Tests need heavy setup/mocks of many collaborators; unrelated changes break its tests.

Then propose extractions along those seams.`,
            `DIP adds negative value when you introduce an interface and injection for something with **one implementation that will never realistically change**, purely "just in case".

**Concrete YAGNI violation:** a §StringUtils§ or §Clock§-like helper hidden behind §IStringFormatter§ plus §StringFormatterFactory§ plus a DI binding when the formatter is trivial and pure. Or an §IUserService§ interface with a single §UserServiceImpl§ for a small internal CRUD app. The cost: extra files, indirection, harder navigation, and speculative design that often guesses the *wrong* abstraction.

Apply DIP at **real volatility boundaries** (external systems, I/O, things you must mock, known variation points), not everywhere.`,
            `The *goals* (low coupling, high cohesion, extensibility, substitutability) still apply; the *mechanisms* change:

- **SRP:** small, focused **pure functions**; modules with one purpose.
- **OCP:** extend via **higher-order functions, function composition, and data-driven dispatch**/pattern-matching (and sum types) instead of subclassing.
- **LSP:** functions must honour their **type contracts**; types carry the guarantees.
- **ISP:** functions take **only the data/capabilities they need** (narrow parameters).
- **DIP:** **pass functions/dependencies as arguments** (dependency injection by parameters/closures) rather than hard-coding them; immutability makes this easy.

Functional style often makes SOLID the **default** rather than a discipline.`,
        ],
        followUps: [
            `Apply YAGNI to **speculation, not to seams you need now.** Justify each interface by **present value**:

- Does it let me **unit test** the class without a real DB or payment gateway? (That is an immediate benefit.)
- Does it isolate a **known volatile boundary** (payment provider, email service)?
- Is there already a **second implementation** (fake/test double, or a second provider on the roadmap)?

If an interface exists only for an extension "no one has asked for", **don't add it**; refactor when the second need appears (cheap in modern IDEs). Keep the design **ready to extend** (clean seams) without **pre-building** the extension.`,
            `After the refactor, §OrderProcessor§ depends only on **interfaces** passed via its constructor. In a unit test, supply **test doubles**: a **fake/stub** §OrderRepository§ (in-memory), a **mock** §PaymentGateway§ (stub a success/failure and verify it was called), and a mock §NotificationService§.

~~~java
PaymentGateway gateway = mock(PaymentGateway.class);
when(gateway.charge(any())).thenReturn(Receipt.ok());
OrderProcessor p = new OrderProcessor(validator, gateway, new InMemoryOrderRepository(), notifier);
p.process(order);
verify(gateway).charge(order.total());
~~~

Then test failure paths (gateway throws → order not saved, email not sent). No network or database is involved, so tests run in milliseconds.`,
        ],
    }),

    "oop-principles": a({
        beginner: [
            `- A **class** is a **blueprint/template**: it defines the fields (state) and methods (behaviour) that its instances have.
- An **object** is a **concrete instance** of a class, with its own state, created at runtime (§new Car()§).

Analogy: a class is the architectural plan for a house; objects are the actual houses built from it. Many objects can come from one class, each with different field values.`,
            `1. **Encapsulation:** bundle data with the methods that operate on it and **hide internal state**, exposing a controlled interface so invariants can't be broken from outside.
2. **Abstraction:** expose **what** something does and hide **how**; depend on simplified interfaces.
3. **Inheritance:** a class **reuses and extends** another ("is-a"), inheriting its members.
4. **Polymorphism:** the **same call behaves differently depending on the object's actual type** (method overriding / interface implementations).`,
            `- **Overloading:** the **same method name with different parameter lists** in one class (or hierarchy), chosen at **compile time** based on the static argument types.
- **Overriding:** a **subclass provides a new implementation** of an inherited method with the **same signature**, chosen at **run time** based on the object's actual class.

Overriding is how polymorphism works; use §@Override§ so typos are caught. Overloading is just a naming convenience.`,
        ],
        intermediate: [
            `Through **dynamic (virtual) dispatch**. Each class has a **method table (vtable)**; every object holds a reference to its class. For an overridden instance method, the JVM looks at the **actual runtime class** of the receiver object (not the declared variable type), finds its implementation in that class's method table (walking up the hierarchy if needed), and invokes it (the §invokevirtual§ bytecode, optimised by the JIT with inline caches).

So §Shape s = new Circle(); s.area();§ runs §Circle.area()§ even though §s§'s static type is §Shape§.`,
            `Encapsulation guarantees that an object's **invariants hold**: the only way to change its state is through methods that **enforce the rules**, so the object is **always in a valid state**, and its **internal representation can change** without breaking callers.

Private fields alone aren't enough: a **setter with no validation**, or a getter that returns a **mutable internal list**, leaks control. Real encapsulation exposes **behaviour** (§account.withdraw(amount)§ checks balance) instead of raw data (§getBalance()/setBalance()§), returns **immutable views/copies**, and validates in constructors.`,
            `Instead of:

~~~java
double area(Shape s) {
    if (s.type == CIRCLE) return Math.PI * s.r * s.r;
    else if (s.type == SQUARE) return s.side * s.side;
    // ...every new shape edits this method
}
~~~

define §abstract double area()§ on §Shape§ and let each subtype implement it:

~~~java
for (Shape s : shapes) total += s.area();  // the right implementation runs automatically
~~~

The type check disappears: adding §Triangle§ means **a new class**, not editing existing code (Open/Closed).`,
        ],
        advanced: [
            `**Overload resolution is done at compile time using the static (declared) types** of the arguments, which can match several candidates (§f(Object)§ vs §f(String)§ with a §null§; boxing/varargs vs widening), so the compiler may find the call **ambiguous** and refuse to compile.

**Overriding** is resolved at **run time** from a single, definite receiver object whose class has exactly one applicable implementation of that signature, so there's no ambiguity at call time. The compiler checks that the overridden signature exists; the runtime just picks the most specific implementation along the class chain.`,
            `Virtual dispatch applies to **instance methods that can be overridden**:

- **§private§** methods aren't inherited, so a subclass can't override them; calls are bound directly.
- **§static§** methods belong to the **class**, not an instance; they're resolved at compile time by the declared type (**hiding**, not overriding).
- **§final§** methods are explicitly **forbidden from being overridden**, so the call target is known (and the JIT can inline).

So they can't be "overridden"; a same-signature method in a subclass is either a **new, unrelated method** (private), a **hiding static** method, or a **compile error** (final). That is why §@Override§ on them fails.`,
            `**Right choice:** a stable true is-a hierarchy with shared state and behaviour, such as **§Employee§ → §FullTimeEmployee§ / §Contractor§**, or §Shape → Circle/Rectangle§ where all subtypes honour the base contract (§area()§, §perimeter()§) and share fields like name/colour. Substitution always works.

**Wrong for a superficially similar case:** §Stack extends Vector§ or §Square extends Rectangle§: the subtype **doesn't honour the base contract** (exposes index operations; breaks setWidth/setHeight) or the relationship is really **has-a / role-based** (an Employee who *becomes* a Manager). Use **composition** there. Test: *"Is every instance of the subclass truly usable anywhere the parent is, forever?"*`,
        ],
        followUps: [
            `With a polymorphic design (§Shape§ interface + a class per shape), adding §Hexagon§ requires **only one new file**: §Hexagon.java§ implementing §Shape§, plus possibly registering it where shapes are created (a factory/config), but **no edits to existing shapes or to code that uses §Shape§** (renderers, area calculators).

That count is meaningful because it measures the **Open/Closed Principle**: the fewer existing files you must touch, the lower the regression risk and the more modular the design. If many files change (switch statements spread around), the design has hidden coupling.`,
            `Encapsulation means tests should verify **observable behaviour through the public API**, not poke at internals. So you'd write tests like "withdraw more than the balance throws / leaves the balance unchanged" rather than asserting private fields.

Benefits: tests **don't break when internals are refactored**. If you feel the need to expose internals to test, it's often a sign that the class has too many responsibilities (extract a collaborator) or needs a better-designed public behaviour. Use package-private access or test seams sparingly.`,
        ],
    }),

    "composition-vs-inheritance": a({
        beginner: [
            `- **Is-a (inheritance):** a **Dog is an Animal**: the subclass is a specialised kind of the parent and can be used wherever the parent is expected.
- **Has-a (composition):** a **Car has an Engine**: an object **contains and uses** other objects to do its work, with no subtype relationship.

Test the relationship: if you can honestly say "X is a Y" **in all circumstances** and X honours Y's full contract, inheritance is possible; otherwise use composition. Many "is-a" intuitions are really "has-a" or "plays-a-role".`,
            `The **fragile base class problem**: a subclass depends on the **internal implementation details** of its parent, so an apparently safe change in the base class (for example, making §addAll()§ call §add()§ internally) can **silently break subclasses** that overrode those methods (e.g. double-counting in a counting subclass).

Because subclasses are tightly coupled to the parent's implementation, you can't evolve the base class safely without checking every subclass, including ones you don't control.`,
            `Composition gives **looser coupling and flexibility**: you depend only on a collaborator's **interface**, not its implementation, so you can **swap behaviour at runtime**, reuse behaviour across unrelated classes, avoid deep hierarchies, mock collaborators easily in tests, and you don't inherit unwanted methods or Java's single-inheritance limit. Changes inside the collaborator don't break you.`,
        ],
        intermediate: [
            `§Stack extends Vector§ made a stack **"be a" Vector**, so it inherits **index-based, random-access methods** (§add(index, e)§, §get(i)§, §remove(i)§) that **break the stack abstraction** (LIFO). Callers can insert in the middle, violating the stack's invariants.

It also inherits Vector's **synchronisation overhead**, and because it's a public API choice it can't be fixed without breaking compatibility. A **has-a** design (a Stack that *contains* a list and exposes only §push/pop/peek§), or §Deque§/§ArrayDeque§, is correct. It's the textbook example of misusing inheritance for code reuse.`,
            `With composition the object holds a **reference to a behaviour interface** that can be **replaced at runtime**:

~~~java
vehicle.setMovementBehavior(new FlyInAir());   // was DriveOnRoad a moment ago
~~~

Inheritance fixes behaviour at **compile time**: an object's class can't change, so to change behaviour you would have to create a different object of a different subclass (and an object can't be both a §Car§ and a §Plane§ subclass later). Composition also allows **combining multiple independent behaviours** (movement, sound) without a subclass for each combination.`,
            `**Strategy** *is* "composition over inheritance" applied to **algorithms**: instead of subclassing a class for each variant (§FlyingDuck§, §RubberDuck§...), you **extract the varying behaviour into an interface** (§FlyBehavior§), implement it in separate classes, and let the context object **hold and delegate** to one (set at construction or runtime).

It gives interchangeable algorithms, runtime switching, easy testing and no subclass explosion. Many GoF patterns (Decorator, State, Strategy) are applications of this principle.`,
        ],
        advanced: [
            `**Example:** a §Report§ type with two independent axes: **format** (PDF, HTML, CSV) and **data source** (Sales, Inventory, HR). With inheritance you need a subclass per combination: §SalesPdfReport§, §SalesHtmlReport§, §InventoryPdfReport§... that's **M × N** classes, and every new format or source multiplies them.

With composition (the **Bridge**/Strategy idea): §Report§ **has a** §DataSource§ and **has a** §Formatter§. You write M + N classes and combine them freely:

~~~java
new Report(new SalesDataSource(), new PdfFormatter());
~~~

Adding a new format adds one class, not N.`,
            `Deep implementation inheritance is justified when:

- There is a **genuine, stable is-a** relationship and the subclasses fully honour the parent's contract (LSP).
- You control **both** the base class and all subclasses (e.g. **within a framework or module**), and the base class is **designed for extension** (documented hooks: **Template Method**).
- There's significant **shared state and logic** where delegation would create heavy boilerplate.
- The hierarchy is **shallow and stable** (e.g. JDK collections' §AbstractList§).

Defend it by showing the substitutability test, the stability of the domain, documented extension points (protected hooks, final methods elsewhere), and tests; and name the alternative you rejected and why.`,
            `Refactor **incrementally** with the **Strangler / extract-and-delegate** approach:

1. **Add characterisation tests** around current behaviour.
2. Identify **what varies** at each level (the behaviours that subclasses override) and what is **shared state**.
3. **Extract one behaviour into an interface** with an implementation that simply **delegates to the existing code**; have the base class hold it (composition) while subclasses still work.
4. Move subclass-specific logic into **strategy classes**, one behaviour at a time, and delete overrides as they become unnecessary.
5. **Flatten the hierarchy** level by level (**Replace Inheritance with Delegation**), keeping tests green and releasing in small steps.

No big-bang rewrite: each step is shippable.`,
        ],
        followUps: [
            `With the refactored design (a §Vehicle§ holding a §MovementBehavior§), adding a new movement type (e.g. §Hover§) means **one new class** implementing §MovementBehavior§ (and optionally wiring it where vehicles are configured). **§Vehicle§ and all existing behaviours are untouched.**

In the original deep hierarchy, a new movement type could require **new subclasses for each vehicle category** (and possibly changes to intermediate classes), so the change count scales with the hierarchy. A **constant, small** change set is exactly the benefit: lower regression risk and cheaper extension.`,
            `Inject a **test double** for §MovementBehavior§: either a mock or a tiny **fake** that records the call.

~~~java
MovementBehavior behavior = mock(MovementBehavior.class);
Vehicle v = new Vehicle(behavior);
v.move();
verify(behavior).move();   // Vehicle delegates correctly
~~~

You test §Vehicle§'s delegation logic without any real driving/flying code, and test each §MovementBehavior§ implementation separately. That decoupling is itself an advantage of composition.`,
        ],
    }),

    "interfaces-abstraction-encapsulation-polymorphism": a({
        beginner: [
            `An **interface** is a **pure contract** (a set of method signatures; since Java 8 also §default§/§static§ methods) with no instance state; a class **implements** it and any number of unrelated classes can share it. An **abstract class** is a **partially implemented class**: it can have **fields, constructors and concrete methods** shared by subclasses, plus abstract methods.

Use an **interface** for a **capability/role** (§Comparable§, §PaymentGateway§); an **abstract class** for a **family of closely related classes sharing state and logic** (§AbstractList§).`,
            `Because multiple **inheritance of implementation (state and behaviour)** causes ambiguity, such as the **diamond problem**: if two parents define the same field or method, which one does the child inherit? Java avoids this by allowing only **single class inheritance**.

Interfaces are only **contracts** (and, with defaults, limited behaviour with explicit conflict resolution rules), so implementing several is safe: there is no conflicting state, and the class itself decides the implementation. Hence "one superclass, many interfaces".`,
            `A getter/setter pair **by itself protects almost nothing** if the setter just assigns the value: it merely hides the field name. Real protection comes from **what the methods enforce**: the setter can **validate** input (reject a negative §retryCount§), maintain **invariants** between fields, trigger side effects (events, audit), make the property **read-only**, or change the internal representation later without breaking callers.

A blanket "private field + public getter/setter" for everything is "**encapsulation theatre**". Prefer behaviour methods over exposing raw state.`,
        ],
        intermediate: [
            `Choose an **abstract class** when the subclasses are a **tight family** that shares **state and implementation**, and you want a **template** with some steps fixed.

**Example:** a family of §ReportGenerator§s (§PdfReport§, §CsvReport§, §HtmlReport§) that all share fields (title, date range, data source), common logic (fetching and sorting data, header/footer) and a fixed skeleton (§generate()§ = fetch → format → write), with only §format()§ varying. An abstract §ReportGenerator§ holds the shared fields/helpers and declares §abstract String format(Data d)§ (Template Method). An interface alone would force each class to **duplicate** all that.`,
            `**Default methods** (Java 8) let interfaces contain **implementations**, so you can **add methods to an existing interface without breaking implementers** and provide shared behaviour, blurring the old distinction ("interfaces can't have code").

What they still **cannot** do: hold **instance state** (no instance fields, only constants), have **constructors**, declare **protected/private-state-based** behaviour (only public defaults; Java 9 adds private helper methods), or define §final§ methods. They can't override §Object§ methods, and conflicts from multiple defaults must be resolved by the implementer. So abstract classes remain right when shared **state** is needed.`,
            `A setter such as:

~~~java
void setItems(List<Item> items) { this.items = items; }
~~~

gives **no encapsulation**: it just assigns the caller's reference. The caller still holds the same mutable list and can modify it later, **bypassing every rule** the class intends to enforce (max items, non-null). Same for a getter returning the internal mutable list.

Real encapsulation: validate and **defensively copy** (§List.copyOf(items)§), expose behaviour (§addItem()§ with rules) and return unmodifiable views.`,
        ],
        advanced: [
            `**Before (violates OCP):**

~~~java
void send(String type, String msg) {
    if (type.equals("EMAIL")) { /* ... */ }
    else if (type.equals("SMS")) { /* ... */ }
}   // adding Slack = editing this tested method
~~~

**After:** define §interface NotificationChannel { void send(String msg); }§ with §EmailChannel§, §SmsChannel§; the sender holds a channel and calls §channel.send(msg)§. Polymorphism picks the right implementation at runtime, so adding §SlackChannel§ is **a new class only**: the sender is **closed for modification, open for extension**, and the tests of existing code remain valid.`,
            `Use both for a **family with a shared skeleton**: e.g. payment processors.

- **Interface §PaymentProcessor§** (§process(Payment)§, §refund(...)§): the **public contract** clients depend on; allows unrelated implementations (a third-party SDK adapter, a test fake) and mocking.
- **Abstract class §AbstractPaymentProcessor implements PaymentProcessor§**: shares **validation, logging, retry and audit logic** and fields, with abstract hooks like §doCharge()§ that concrete processors (§StripeProcessor§, §PayPalProcessor§) implement.

The interface gives **flexibility and decoupling**; the abstract class gives **reuse and a consistent template**. (The JDK does this with §List§ / §AbstractList§.)`,
            `Evolve **without breaking** existing implementers:

- Add a **default method** to the interface with a sensible implementation (the safest route; implementers inherit it).
- Or introduce a **new interface that extends the old one** (§PaymentProcessorV2 extends PaymentProcessor§) with the new required method, and let consumers check/adapt (§instanceof§ or an adapter); migrate gradually.
- Provide an **abstract base/adaptor class** to absorb future additions.
- **Version** the API and deprecate the old one with a documented timeline.

Avoid changing the signature or adding a non-default abstract method to a published interface; that breaks every implementer at compile time.`,
        ],
        followUps: [
            `Sending to **two channels at once** doesn't change the §NotificationChannel§ abstraction: §NotificationSender§ would hold a **list of channels** (§List<NotificationChannel>§) and loop over them, or you add a **§CompositeChannel§** (Composite pattern) that implements §NotificationChannel§ and delegates to many, so §NotificationSender§ remains **unchanged**.

Concerns to mention: partial failure handling (one channel fails), parallelism/timeouts, and ordering; but the polymorphic design absorbs the change with a new class or small addition.`,
            `Because §retryCount§ is **private and set only via §setRetryCount(int)§ (which validates §>= 0§)**, a test can't put the object in an invalid state through normal use. You test the **public behaviour**: calling §setRetryCount(-1)§ **throws §IllegalArgumentException§** (and leaves the old value unchanged); you don't need (and can't) assign §-1§ directly.

~~~java
assertThrows(IllegalArgumentException.class, () -> sender.setRetryCount(-1));
~~~

It shows the benefit of encapsulation: the invariant is enforced in one place, and tests verify it there.`,
        ],
    }),
};
