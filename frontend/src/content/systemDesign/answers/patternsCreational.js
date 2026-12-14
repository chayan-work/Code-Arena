import { a } from "./util";

// Model answers for "Design Patterns: Creational" (Factory Method, Abstract
// Factory, Builder, Prototype, Singleton). § = backtick, ~~~ = code fence.
export const answers = {
    "pattern-factory-method": a({
        beginner: [
            `A plain §new SomeClass()§ **hard-codes the concrete class** into the calling code, so the caller is **coupled to it**: to use a different class you must edit the caller, and the caller must know how to construct it.

**Factory Method** moves creation into an overridable method (§createProduct()§) that returns an **interface/abstract type**. The calling code works with the abstraction, and **subclasses decide which concrete class** to instantiate. So you can introduce new product types **without changing the code that uses them**.`,
            `- The **Product** is the **interface or abstract type of the objects being created** (§Transport§, with §Truck§ and §Ship§ implementations).
- The **Creator** is the **class that declares the factory method** (§createTransport()§) and holds the business logic that uses the product (§planDelivery()§ calls §createTransport().deliver()§). **Concrete Creators** (§RoadLogistics§, §SeaLogistics§) override the factory method to return specific concrete products.

The creator's core logic depends only on the Product abstraction.`,
            `**Not really, it's a "simple factory" (or static factory), not the GoF Factory Method.** The pattern relies on **inheritance and polymorphism**: a subclass overrides the creation method. A static method with a switch is a **single central function that must be edited** whenever a new type is added, violating Open/Closed.

It's still a useful idiom (simple, readable), but it doesn't provide the **extension point via subclassing** that defines Factory Method.`,
        ],
        intermediate: [
            `The **Creator's logic is written against the Product interface** and calls the abstract factory method; it never mentions concrete classes. To add a **new product**, you add a **new Product class and a new Creator subclass** overriding the factory method. **No existing creator or client code is modified**: the code is **closed for modification but open for extension**.

(With a simple factory/switch you must edit the switch every time, which is exactly what OCP forbids.)`,
            `Examples:

- **§Calendar.getInstance()§** and **§NumberFormat.getInstance()§** return different concrete implementations depending on locale/environment.
- **§Collection.iterator()§**: each collection class implements the factory method to return its own §Iterator§ type (true GoF factory method).
- **§Executors.newFixedThreadPool()§**, §Optional.of§, §List.of§, §Charset.forName()§ (static factories, "simple factory" flavour).
- §DocumentBuilderFactory.newDocumentBuilder()§.`,
            `- **Factory Method** creates **one product** and uses **inheritance** (subclasses override the creation method).
- **Abstract Factory** creates **families of related products** (several factory methods on one factory object) using **composition** (an injected factory object).

**Picking wrong hurts:** using Factory Method when you need several coordinated products leads to **mismatched combinations** (a Mac button with a Windows checkbox) and scattered creation logic; using Abstract Factory for a single product is **over-engineering** with extra interfaces and classes to maintain.`,
        ],
        advanced: [
            `Replace the Creator subclasses with a **field of type §Supplier<Product>§** (or a function) passed in:

~~~java
class Logistics {
    private final Supplier<Transport> factory;
    Logistics(Supplier<Transport> factory) { this.factory = factory; }
    void plan() { factory.get().deliver(); }
}
new Logistics(Truck::new);   // no RoadLogistics subclass needed
~~~

**Gains:** less boilerplate, no class hierarchy, easy to inject in tests. **You give up:** the ability to override **other behaviour** in the Creator subclass along with creation (when the creator has several customisation points), named types that document intent, and compile-time enforcement of a fixed set of creators; also any state-dependent creation logic ends up in lambdas.`,
            `Use a **registry of factories keyed by type name**, populated at runtime (plugins, config, ServiceLoader, classpath scanning):

~~~java
class ProductRegistry {
    private final Map<String, Supplier<Product>> factories = new ConcurrentHashMap<>();
    void register(String type, Supplier<Product> f) { factories.put(type, f); }
    Product create(String type) {
        var f = factories.get(type);
        if (f == null) throw new IllegalArgumentException("Unknown type " + type);
        return f.get();
    }
}
~~~

Plugins register themselves at startup (e.g. through §ServiceLoader§ or a DI container). The Creator calls §registry.create(type)§, so new types need **no compile-time knowledge**. Handle versioning, duplicates and failure of third-party plugins.`,
            `**Risks:** inheritance-based factories create **parallel class hierarchies** (a Creator subclass for each Product), tight coupling to the base class, **class explosion**, fragile base class problems, and creation logic scattered across subclasses; behaviour is fixed at compile time.

**Composition/DI** addresses them: inject a **factory object or §Supplier§** (or let the DI container create the product), so creation is **configured, swapped and mocked** without subclassing; the hierarchy stays flat, and the wiring lives in a single **composition root**.`,
        ],
        followUps: [
            `If a new product needs **different constructor arguments**, the factory method's signature may not fit (§createProduct()§ takes none). Options:

- **Pass the needed data through the factory method** (§create(Config c)§) with a common parameter object (a config/context) that all products can accept (each takes what it needs).
- Give the Creator **fields** holding the extra data (set via its own constructor), so the no-arg factory method works.
- Introduce a **builder** or use a registry with lambdas (§() -> new Product(args)§) capturing arguments.

Avoid changing the shared interface for every product just for one outlier; encapsulate the variation.`,
            `- **Factory Method via subclassing:** to test the Creator's logic you create a **test subclass** that overrides the factory method to return a **fake/mock product**, i.e. you test through inheritance.
- **Injected factory object:** you simply pass a **fake factory (or lambda)** to the constructor: no subclassing needed, simpler, and the test can also verify how many times and with what arguments the factory was called.

The injected approach is generally easier, more flexible and less brittle.`,
        ],
    }),

    "pattern-abstract-factory": a({
        beginner: [
            `A **family of related products** is a set of **different kinds of objects that are designed to work together** and must be consistent in style or platform. For a UI toolkit, a "Windows family" has §WindowsButton§, §WindowsCheckbox§, §WindowsScrollbar§; a "Mac family" has the Mac versions. You must not mix a Windows button with a Mac checkbox.

Abstract Factory gives you **one object that creates the whole family consistently** (§createButton()§, §createCheckbox()§).`,
            `- The **AbstractFactory** is the **interface (or abstract class)** declaring the creation methods for each product type in the family (§GUIFactory { Button createButton(); Checkbox createCheckbox(); }§).
- A **ConcreteFactory** is a **specific implementation for one family** (§WindowsFactory§, §MacFactory§), whose methods return that family's concrete products.

Client code depends on the abstract factory and abstract products, and gets a concrete factory from configuration.`,
            `Examples: a **Button and a Checkbox** from the same OS theme (Windows/Mac/Linux); a **database Connection and its matching Command/Statement** for a given vendor (MySQL/Postgres); **cloud provider** resources (AWS §Storage§ + §Queue§ vs Azure); a **Document and its Printer/Exporter** for PDF vs HTML; a **dark vs light theme** where Button and Panel must share styling.

They belong together because they **must interoperate or look consistent**.`,
        ],
        intermediate: [
            `Each creation method on an Abstract Factory **is a factory method**: §createButton()§ in §WindowsFactory§ is overridden/implemented to return §new WindowsButton()§. So an Abstract Factory is essentially **a group of Factory Methods** bundled in one interface, and concrete factories often use Factory Methods internally (sometimes with prototypes). The difference is the **granularity**: Factory Method is one method on a class with other responsibilities; Abstract Factory is an object whose **sole purpose is creating a family**.`,
            `The client can **mix products from different families** (a Mac button with a Windows scrollbar), breaking the **consistency guarantee** that Abstract Factory exists to provide. It also **couples client code to a concrete class**, so swapping the family requires editing many places, and creation logic is duplicated.

Prevent it by making concrete product constructors package-private and funnelling all creation through the factory, and by having clients depend only on the abstract types.`,
            `Adding a **new product type** (e.g. §createTooltip()§) means **changing the AbstractFactory interface** and therefore **every ConcreteFactory** (and adding a new product class per family): a **wide, repetitive change that violates Open/Closed** for that axis. Adding a **new family** (a Linux factory) is easy (just a new class).

So Abstract Factory makes **new families cheap but new product types expensive**: it fits when product types are stable and families vary.`,
        ],
        advanced: [
            `A DI container with **profiles/conditional beans** (§@Profile("mac")§, §@ConditionalOnProperty§) selects **which family of beans** is registered, so clients just inject §Button§ and §Checkbox§ interfaces; the container acts as the factory.

**Gain:** no hand-written factory classes, configuration-driven selection, lifecycle/scope management, easier testing (swap beans), no compile-time dependency on concrete families. **Lose:** the **explicit guarantee** that the family is consistent (nothing stops someone wiring mismatched beans), runtime errors instead of compile-time structure, and the ability to create **multiple instances of different families at once** in the same context. Use a real factory when families must be created on demand.`,
            `Options when a family lacks a product (no scrollbar):

- Define the factory interface at **the smaller common level**, and move optional products to **separate, narrower factory interfaces** (§ScrollbarFactory§) that only families supporting them implement (Interface Segregation); clients check for the capability.
- Return a **Null Object / no-op** implementation (§NoScrollbar§) so callers don't need special cases.
- Make the method **optional** (§Optional<Scrollbar>§) or provide a **default method** in the interface.
- Split into several smaller abstract factories (a **hierarchy** of factories).

Choose based on whether absence is part of the domain or just an implementation detail.`,
            `They look similar (abstractions on two sides, concrete classes beneath), but **intent differs**:

- **Abstract Factory** is **creational**: its purpose is to **create families of related objects** without specifying concrete classes, keeping them consistent.
- **Bridge** is **structural**: its purpose is to **decouple an abstraction from its implementation** so both can **vary independently** (avoiding a class explosion), connecting them through composition at runtime.

They can combine: an Abstract Factory can create the Implementor objects that a Bridge's Abstraction uses.`,
        ],
        followUps: [
            `Doubling the product types means **every ConcreteFactory must add the new creation methods** (and the new product classes per family), because they all implement the same interface. The change is **wide and repetitive**: with N families and M new products you write N×M new classes plus factory edits.

This is the **inherent weakness** of Abstract Factory; mitigate with generic registries, default methods, splitting factories into smaller interfaces, or reconsidering whether the pattern is still the right fit (DI/registry-based creation).`,
            `Create a **fake/stub factory** implementing the **AbstractFactory interface** that returns **test doubles** (mock buttons and checkboxes) and inject it into the client:

~~~java
GUIFactory fake = new GUIFactory() {
    public Button createButton() { return new FakeButton(); }
    public Checkbox createCheckbox() { return new FakeCheckbox(); }
};
var screen = new SettingsScreen(fake);
~~~

The client depends only on the abstractions, so **no concrete family needs to exist**. Use mocks to verify the client requested the right products and used them consistently.`,
        ],
    }),

    "pattern-builder": a({
        beginner: [
            `A constructor with many optional parameters forces callers to **pass every argument in the right order** (including §null§/defaults for those they don't need), which is **unreadable and error-prone** (§new Pizza(12, true, false, null, true)§ means what?), and you'd need many constructor overloads.

**Builder** constructs the object **step by step with named methods**, setting only what's needed, and then §build()§ creates the finished (often immutable, validated) object.`,
            `The **telescoping constructor** anti-pattern is writing a **series of overloaded constructors, each adding one more parameter** (§Pizza(size)§, §Pizza(size, cheese)§, §Pizza(size, cheese, pepperoni)§...). It leads to **many overloads**, ambiguous argument orders, caller code that's hard to read (what does the third boolean mean?), and a combinatorial explosion when different subsets of options are needed.`,
            `Returning §this§ enables **method chaining (a fluent interface)**:

~~~java
Pizza p = new Pizza.Builder(12).cheese(true).pepperoni(true).build();
~~~

Each call configures one aspect and hands back the same builder, so you can write a readable, single expression instead of separate statements.`,
        ],
        intermediate: [
            `The Builder is **mutable and accumulates state step by step**, but the **product it creates is immutable**: §build()§ passes the collected values to the product's **private constructor**, which assigns **§final§ fields** (with validation and defensive copies). The product has **no setters**.

So the temporary mutability lives in the builder, and the finished object is thread-safe and always valid (the builder can validate required fields, and prevent invalid partially-built objects from ever being exposed).`,
            `The **Director** is an optional class that **encapsulates a particular construction sequence** (the order of builder calls to produce a standard configuration, e.g. "a vegetarian pizza"), so the same steps can be reused with different builders.

It's rarely used in modern Java because **fluent builders are already readable**: clients just chain the calls themselves, and presets can be static factory methods or named builder methods. A Director is mostly seen when you need multiple *different builders* (e.g. HTML vs PDF builders) driven by the same construction algorithm.`,
            `If §build()§ **copies a mutable list reference without defensive copying**, the caller (or the builder, if reused) **retains a handle to the same list** and can modify it **after** the object was built, **breaking immutability** and thread-safety and causing subtle bugs (the object changes unexpectedly). Another variant: reusing one builder to create two objects that **share the same list**.

Fix: §this.toppings = List.copyOf(builder.toppings);§ in the product's constructor.`,
        ],
        advanced: [
            `Lombok's **§@Builder§** is an **annotation processor that generates the Builder pattern boilerplate at compile time**: a nested §Builder§ class with a **setter-like fluent method for each field**, a §build()§ method calling the all-args constructor, and a static §builder()§ method (optionally §toBuilder()§, §@Singular§ for collections, §@Builder.Default§).

It saves writing the repetitive code, but you lose some control: the generated builder doesn't validate by default (add validation in the constructor or a custom §build()§), required fields aren't enforced unless you design for it, and it adds a compile-time dependency and tooling considerations.`,
            `Prefer to **make the scenario impossible**: a builder is meant to be used by **one thread to configure one object**, then discarded. Sharing it across threads is a design smell.

If you must: **synchronise** the builder methods (or make each step return a **new immutable builder** copy, a "persistent" builder), or use per-thread builders. Better: build the object on one thread and **share the immutable product**; that's where thread-safety matters.`,
            `Combine them when a **factory creates a family of complex products** that each need many configurable parts. The factory's creation method uses a **builder internally** to assemble the product with the family-specific defaults:

~~~java
Button createButton() {
    return new Button.Builder().style(theme.buttonStyle()).font(theme.font()).build();
}
~~~

The Abstract Factory guarantees **family consistency**; the Builder keeps each product's **construction readable and validated**. Also useful when one builder is parameterised by the factory's product family.`,
        ],
        followUps: [
            `- **Fail at §build()§ time:** flexible (any order), one place to validate **all cross-field rules** and report all problems; but the **error occurs at runtime** and developers can forget a required field, which the compiler can't catch.
- **Require the field in the Builder's constructor** (§new Builder(requiredField)§): the **compiler enforces** the required parameters, making invalid builders impossible; but the constructor grows if there are many required fields and ordering becomes unclear.

Good compromise: required fields in the builder constructor (or a step builder / staged builder for strict order), optional ones as fluent methods, and cross-field validation in §build()§.`,
            `Try to **modify the built object's state through every possible route** and assert nothing changes:

- Check there are **no setters**, and fields are §final§ (reflection-based check or test).
- **Mutate the collection you passed to the builder after §build()§** (§list.add(x)§) and assert the built object is unchanged (proves defensive copy).
- Try to **modify collections returned by getters** (expect §UnsupportedOperationException§).
- **Reuse the builder** for a second object, change it, and assert the first object is unaffected.
- Verify the object is safely published/equal by value if required.`,
        ],
    }),

    "pattern-prototype": a({
        beginner: [
            `Prototype solves **creating new objects by copying an existing one** (the prototype) instead of constructing from scratch, when:

- Construction is **expensive or complex** (heavy initialisation, DB/IO, many configuration steps).
- You want to create objects **without knowing their concrete class** (just call §prototype.copy()§).
- You need many objects that are **mostly similar** with a few differences.`,
            `- A **shallow copy** copies the object's **fields as-is**: for reference fields it copies the **reference**, so the original and the copy **share the same nested objects**.
- A **deep copy** **recursively duplicates** the referenced objects too, so the copy is **fully independent**.

With a shallow copy, changing a nested object through the copy also changes the original (a classic source of bugs); with a deep copy it doesn't.`,
            `Reasons: **performance** (copying a fully configured, expensive object is cheaper than rebuilding it: parsing config, loading from DB, complex initialisation); **avoid re-running complicated setup** (a game enemy template, a document template); **create objects whose class isn't known at compile time** (copy whatever the prototype is); and to **preserve a particular state/configuration** as a starting point (a "template" object).`,
        ],
        intermediate: [
            `§Cloneable§/§clone()§ is widely considered **flawed**:

- §Cloneable§ is a **marker interface with no §clone()§ method**; §Object.clone()§ is protected and relies on **magic (extralinguistic)** field-by-field copying, bypassing constructors.
- Default behaviour is a **shallow copy**; correct deep cloning is easy to get wrong.
- It conflicts with **§final§ fields**, throws a **checked §CloneNotSupportedException§**, and needs return type casts and consistent superclass cooperation.

A **copy constructor** (§new Foo(Foo other)§) or **static factory** is explicit, type-safe, works with final fields, can control depth of copying and can be used with interfaces. (Effective Java, Item 13.)`,
            `**Example:** a §Document§ has a §List<Page>§. Create a "copy" by shallow cloning:

~~~java
Document copy = original.clone();      // copies the reference to the same pages list
copy.getPages().add(new Page("extra"));
// original now ALSO has the extra page, because both share one list
~~~

The user editing the "copy" **silently corrupts the original** (or one user's change appears in another user's workspace). It's a real bug source for templates, undo history (shared snapshots) and cached objects. Fix with a deep copy (copy the list and its pages).`,
            `A **prototype registry (prototype manager)** is a **catalogue of pre-configured prototype objects keyed by name/type**. Clients ask the registry for "a copy of prototype X" instead of building it:

~~~java
Shape circle = registry.getClone("big-red-circle");
~~~

It solves: creating **complex pre-configured objects on demand** without knowing their classes, **runtime registration** of new prototypes (without subclassing creators), and avoiding repeated expensive configuration, centralising the "standard" instances.`,
        ],
        advanced: [
            `Use a **map from original objects to their copies (an identity map)** during copying:

~~~java
Node copy(Node n, Map<Node, Node> seen) {
    if (n == null) return null;
    Node existing = seen.get(n);
    if (existing != null) return existing;      // already copied: reuse, breaks the cycle
    Node c = new Node(n.value);
    seen.put(n, c);                             // register BEFORE recursing
    for (Node child : n.children) c.children.add(copy(child, seen));
    return c;
}
~~~

Registering the copy **before** copying its neighbours prevents infinite recursion and **preserves the graph's shape** (shared nodes remain shared). (Java serialisation round-trips handle cycles automatically but are slow.)`,
            `**Memoization/caching** stores and **reuses the same instance** (or result) for repeated requests: every caller gets **the same object**, which is typically immutable. **Prototype** creates a **new, independent copy** each time, which callers may then mutate.

The line: if consumers **need their own mutable instance**, use Prototype (copy from a cached/prototype instance). If consumers can **share** an immutable object, cache and share (Flyweight/cache) and don't copy. They combine: cache an expensive-to-build template and clone it per use.`,
            `Decide **per field by mutability and ownership**:

- **Immutable fields** (primitives, Strings, immutable value objects): **safe to share**, so copy references.
- **Mutable fields that the copy might change independently** (lists, maps, dates, nested entities): **must be deep-copied**.
- **Shared-by-design resources** (connections, caches, loggers, thread pools): **share, never copy**.
- **Identity fields** (ids, timestamps): often **regenerate**.

Document the policy per class, test that mutations on the copy don't affect the original, and prefer immutable fields to avoid needing deep copies.`,
        ],
        followUps: [
            `If **every field is immutable** (primitives, Strings, immutable value objects), **a shallow copy is effectively a deep copy**: sharing references is harmless since nobody can change the shared objects, so the distinction no longer matters in practice.

That's a strong argument for immutability: it removes a whole class of copy bugs (and also means you may not need to copy at all, just share the instance). The caveat: all nested objects must be *truly* immutable (deeply).`,
            `§Object.clone()§ throws the **checked §CloneNotSupportedException§** (if the class doesn't implement §Cloneable§).

It's considered a design wart because **most callers can't do anything useful with it** (the class is supposed to be cloneable), so you're forced to write try/catch boilerplate or wrap/rethrow it, the checked exception is **noise for a programming error**, and it contributes to a poorly designed, confusing cloning mechanism (the marker interface, the shallow default, the final-field issues).`,
        ],
    }),

    "pattern-singleton": a({
        beginner: [
            `Singleton guarantees **exactly one instance of a class** per JVM (more precisely, per classloader) and provides a **global access point** to it.

A typical implementation needs a **private constructor** (so nobody else can create instances), a **private static field** holding the single instance, and a **public static accessor** (§getInstance()§) that returns it, creating it on first use (or at class loading).`,
            `With **double-checked locking**:

~~~java
if (instance == null) {                    // 1st check (no lock)
    synchronized (Singleton.class) {
        if (instance == null) instance = new Singleton();   // 2nd check
    }
}
~~~

Without §volatile§, the JVM may **reorder** the steps of §new Singleton()§ (allocate memory, assign the reference, run the constructor), so another thread can see a **non-null reference to a partially constructed object** at the first check. §volatile§ prevents that reordering and ensures visibility, making the pattern safe (Java 5+).`,
            `Examples: **§Runtime.getRuntime()§** (one Runtime per JVM), **§Desktop.getDesktop()§**, the **§System§** class's static state, **§Logger§ managers**, §Toolkit.getDefaultToolkit()§. (Enums with a single constant also behave as singletons, and Spring's default bean scope is a container-managed singleton.)`,
        ],
        intermediate: [
            `The **enum singleton** (§enum Singleton { INSTANCE; }§):

- **Serialisation:** the JVM serialises an enum **by name** and guarantees deserialisation returns the **same constant**, so no second instance can be created (classic singletons need §readResolve()§).
- **Reflection:** the JVM **forbids creating enum instances reflectively** (§Constructor.newInstance§ throws §IllegalArgumentException: Cannot reflectively create enum objects§), so a private-constructor singleton can be broken by reflection, but an enum can't.
- Thread-safe class initialisation for free, concise.

Limitations: it can't extend a class, and eager initialisation at class load.`,
            `- **Eager:** the instance is created **when the class is loaded**: simple, inherently thread-safe, but the cost (memory, startup time) is paid even if never used, and failures during init occur at load time.
- **Lazy:** created **on first use** (holder idiom, double-checked locking): saves resources if it may never be used, and can defer expensive/conditional setup; costs complexity and needs thread-safety care.

Pick **eager** for cheap, always-needed instances; **lazy** (preferably the **initialisation-on-demand holder idiom**) for expensive, possibly unused ones.`,
            `Singletons make unit testing hard because they are **global state with hard-wired access** (§Singleton.getInstance()§ called inside classes):

- You **can't substitute a mock or fake** easily, because the dependency is hidden in the code, not injected.
- **State persists between tests** (test pollution/order dependence), since the single instance lives for the JVM.
- They create **hidden coupling** and make behaviour depend on global initialisation.

Prefer **dependency injection** with a container-managed single instance (scope), keeping the "one instance" decision outside the class.`,
        ],
        advanced: [
            `A hand-written singleton **enforces uniqueness inside the class** (private constructor + static field), and clients call §getInstance()§ (tight coupling, hard to mock). A Spring singleton bean is **just a class** created **once per container** by the **container's scope policy**; clients receive it by **injection**.

DI preserves what the classic pattern loses: **testability** (inject a fake), **loose coupling to the interface**, ability to change scope (prototype, request) or create several containers, and configuration-driven wiring. It also means the class isn't forced to be unique (a test can create its own instance), and "singleton" is per-container, not per-JVM.`,
            `**Reflection** can call §setAccessible(true)§ on a private constructor and invoke it (§constructor.newInstance()§), creating a second instance in a normal class.

For **enums**, the JVM (and language spec) **explicitly prohibits** reflective instantiation: §Constructor.newInstance()§ checks whether the declaring class is an enum and throws §IllegalArgumentException("Cannot reflectively create enum objects")§. Enum constants are created only by the JVM during class initialisation, so the single-instance guarantee holds. (You can mitigate normal singletons by throwing in the constructor if an instance exists, but it's not bulletproof.)`,
            `**Problems:** a global static instance assumes **one set of state for the whole JVM**; with multiple tenants you'd have **cross-tenant data leakage**, and you can't supply tenant-specific configuration or run tenant-scoped tests. Code that calls §getInstance()§ everywhere has **no way to know the tenant**.

**Redesign:** drop the static access. Create a **per-tenant instance** managed by a **registry/factory** (§TenantContext → Map<TenantId, Service>§) or **DI with tenant scope**, and **inject** the right instance into callers (or resolve it via an explicit tenant context from the request). Keep the class stateless where possible, and refactor callers incrementally to take the dependency as a parameter.`,
        ],
        followUps: [
            `A serialisable (non-enum) singleton must implement **§readResolve()§**:

~~~java
private Object readResolve() { return INSTANCE; }
~~~

During deserialisation Java creates a **new object**, then calls §readResolve()§ (if present) and **uses the returned object instead**, so you hand back the existing singleton and discard the new one. Also mark instance fields **§transient§**. (Using an enum avoids all of this.)`,
            `**Two instances (one per classloader)**: a class is identified by its **fully qualified name plus the classloader that defined it**. If two classloaders each load the Singleton class independently (e.g. separate webapps in a servlet container, OSGi bundles, plugin loaders), each has **its own copy of the class and its own static field**, so each creates its own instance.

So "singleton" really means **per-classloader**, which matters in application servers and plugin systems; share it via a common parent classloader if you need one instance.`,
        ],
    }),
};
