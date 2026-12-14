import { a } from "./util";

// Model answers for the "Modeling & Architecture" module (UML, domain modeling,
// entities/value objects, relationships, clean architecture, API contracts).
// § = backtick, ~~~ = code fence.
export const answers = {
    "uml-diagrams": a({
        beginner: [
            `In a class diagram the four basics are:

- **Association:** a plain **solid line** (optionally with an open arrow): one class **knows/uses** another ("Customer places Order").
- **Aggregation:** a solid line with a **hollow diamond** at the whole: "has-a" with **independent lifecycles** (Department has Employees).
- **Composition:** a solid line with a **filled diamond** at the whole: strong "owns-a"; parts **die with the whole** (House has Rooms).
- **Inheritance (generalisation):** a solid line with a **hollow triangle** pointing at the parent: "is-a".

(Realisation is a dashed line with a hollow triangle; dependency is a dashed open arrow.)`,
            `Both mark the "whole" end of a part-whole relationship:

- **Hollow diamond = aggregation:** the parts **can exist independently** of the whole (a Team and its Players; deleting the team doesn't delete the players).
- **Filled diamond = composition:** the whole **owns** the parts; they **share its lifecycle** and belong to only one whole (an Order and its OrderLines).

Ask: "if the whole is destroyed, should the part be destroyed too?"`,
            `A **dashed line with an open arrowhead** is a **return message** (the response sent back to the caller after a synchronous call), as opposed to the solid line with a filled arrowhead for the call itself.

It documents what's returned (e.g. §orderId§, §Receipt§) and helps show control flow returning along the lifelines. Dashed lines with open arrows in class diagrams are **dependencies**, a different meaning in a different diagram type.`,
        ],
        intermediate: [
            `Choose a **state diagram** when the interesting thing about an object is its **lifecycle**: the **states** it can be in and the **events/transitions** between them (Order: PLACED → PAID → SHIPPED → DELIVERED/CANCELLED; which transitions are legal).

A class diagram shows **static structure** (fields, methods, relationships) and doesn't capture "can I cancel after shipping?". Use both: the class diagram for structure, the state diagram for behavioural rules, especially for entities with workflows, protocols, or the State pattern.`,
            `An **activation bar** (execution specification) is a thin rectangle on a lifeline showing **when an object is active** (executing a call). For a **nested or recursive call**, a **second, smaller activation bar is drawn overlapping/stacked on the first bar** (offset to the side) at the point of the call, showing the object is re-entered while still processing the original call.

Nested bars stack in the order of the call stack, so you can read the call depth visually.`,
            `They express **different relationships**:

- **Inheritance (generalisation)** is **class extends class**, solid line with a hollow triangle: the child inherits **implementation and state**.
- **Realisation** is **class implements interface**, **dashed** line with a hollow triangle: the class promises to fulfil a **contract only**, with no inherited implementation or state.

The distinction matters for design: realisation is the preferred, looser coupling (multiple interfaces allowed), while inheritance is a strong, single-parent commitment.`,
        ],
        advanced: [
            `Draw an **association from §Employee§ to itself** (a loop line), labelled with **roles at each end** and cardinalities:

~~~
Employee  1 manager  ——————  0..* reports  Employee
~~~

For hierarchical management it's usually **many-to-one** (each employee has 0..1 manager; a manager has 0..* reports). If the question is truly **many-to-many** (matrix organisation: each employee can have several managers), both ends are §0..*§, and implement with a **join entity** (§ReportingLine§ with attributes like type or dates) in the model. Always label roles, since a self-association is otherwise ambiguous.`,
            `The **code violates the diagram's intent** (or the diagram doesn't match reality, and one must be fixed).

Composition means the parts are **exclusively owned**, with a lifecycle bound to the whole. Storing them in a **static shared cache** means they can outlive or be shared outside the owner, so the whole doesn't actually control their lifecycle. Either change the code (the owner creates and holds the parts; no sharing) or **change the diagram** to aggregation/association if sharing is genuinely intended. Diagrams are claims about design; keep them truthful.`,
            `Diagrams exist to **communicate a specific point to a specific audience**, not to document everything.

Decide by purpose:
- Show the **core domain model** (key entities and relationships), one diagram per **bounded context/module**.
- Draw the **complicated or risky parts**: patterns, state-heavy classes, tricky flows (sequence diagrams for important scenarios).
- **Omit** getters/setters, DTOs, utilities and obvious plumbing; show only relevant attributes/methods.
- Keep each diagram to **~7±2 elements** and a single level of abstraction (C4 style: context → container → component → code).

If a diagram doesn't help a reader decide or understand something, delete it.`,
        ],
        followUps: [
            `Ask the **lifecycle question**: *"If the whole is deleted, must the part be deleted too, and can the part exist or belong to another whole?"*

If yes (exclusive ownership, deleted together) → composition (filled). If the part can outlive or be shared → aggregation (hollow). Back it with the code: who creates the part, who holds the only reference, what happens on delete. It turns a stylistic argument into a factual one about **ownership and lifecycle**.`,
            `Keep diagrams **close to the code and cheap to regenerate**:

- Prefer **text-based diagrams as code** (PlantUML, Mermaid) stored in the repo, reviewed in PRs alongside the code change.
- **Generate** them from code or tests where possible (e.g. trace-based sequence diagrams).
- Document only **stable, important flows** and treat the diagram as part of the **definition of done** for flow changes.
- Add a "last verified" note, and delete diagrams nobody maintains: a **wrong diagram is worse than none**.`,
        ],
    }),

    "domain-modeling": a({
        beginner: [
            `A **domain model** represents the **business concepts, rules and behaviour** in code (entities, value objects, relationships and invariants), expressed in the language of the domain experts. A **database schema** describes **how data is stored** (tables, columns, keys, indexes) for persistence and performance.

They often differ: the domain model is shaped by behaviour and invariants (an §Order§ aggregate with rules), while the schema is shaped by storage and query needs (normalisation, indexes). An ORM maps between them. Don't let table structure dictate the model.`,
            `Ask: **does identity matter, or only the values?**

- If it has a **unique identity that persists over time and through changes** (a Customer is still the same customer after changing address), it's an **entity**.
- If it is **defined entirely by its attributes**, has **no identity of its own**, and two with the same values are **interchangeable** (Money 10 USD, Address, DateRange), it's a **value object**.

Default to value objects where possible (simpler, immutable, safer).`,
            `An **aggregate root** is the **single entry-point entity of a cluster of related objects**, the only object external code may reference and modify the aggregate through, so it can **enforce the cluster's invariants** and define the **consistency/transaction boundary** (e.g. §Order§ controls its §OrderLine§s).`,
        ],
        intermediate: [
            `Holding **direct object references** to another aggregate:

- **Blurs boundaries**: code can navigate into and modify another aggregate's internals, **bypassing its root** and invariants.
- Loads a **huge object graph** (lazy-loading chaos, performance issues, cascading changes) and tempts **cross-aggregate transactions**.
- Makes aggregates hard to **persist, distribute and shard** independently.

Referencing by **ID** keeps aggregates **loosely coupled and independently loadable/transactional**: to use the other aggregate you explicitly load it through its repository, making the consistency boundary visible.`,
            `**Anemic model:** classes with only **getters/setters (data bags)**, with all logic living in service classes.

~~~java
class Order { List<Item> items; BigDecimal total; String status; /* getters/setters only */ }
class OrderService { void addItem(Order o, Item i) { /* all rules here */ } }
~~~

**What's wrong:** invariants (e.g. "can't add items after shipping") can be **bypassed by anyone calling setters**; logic is scattered; objects can be in invalid states; it's procedural code dressed up as OO. A rich model puts behaviour with the data: §order.addItem(item)§ enforces its own rules.`,
            `When the operation **doesn't naturally belong to a single entity or value object**: it involves **multiple aggregates**, needs external collaborators, or represents a **domain concept that is a process, not a thing**.

**Example:** §TransferService.transfer(from, to, amount)§ coordinates **two Account entities**; putting it on one account is arbitrary. Others: pricing calculation across several objects, a domain-rule check requiring a repository. Domain services are **stateless**, named in domain language, and contain domain logic, unlike application services that only orchestrate use cases.`,
        ],
        advanced: [
            `Draw boundaries around **invariants that must be consistent at the same instant** (transactional consistency), and keep them **as small as possible**.

For a multi-warehouse inventory system:
- **§StockLevel§ per (SKU, warehouse)** is a natural aggregate: the rule "stock can't go negative" applies within it.
- Don't create one giant §Inventory§ aggregate for all warehouses (it would become a contention point and an unwieldy transaction).
- Cross-warehouse operations (transfers, global availability) coordinate via **domain events / sagas** with eventual consistency.

Ask: "which rules must never be violated even momentarily?" and "what's the contention pattern?"`,
            `- **One large aggregate (strong consistency):** all rules hold **atomically** in one transaction, simple reasoning; but **large locks/contention**, heavy loads, poor scalability, and conflicts on concurrent edits.
- **Several small aggregates (eventual consistency):** high **concurrency and scalability**, small transactions, independent evolution; but the invariants across them are **eventually** true, requiring events, sagas, compensation and tolerance for temporary inconsistency.

Rule of thumb (Vaughn Vernon): **design small aggregates**, and use eventual consistency between them unless the business truly requires instant consistency.`,
            `A **bounded context** gives each team/model **its own definition** of a term, so §Product§ in **Catalog** (descriptions, images, categories) and §Product§ in **Inventory/Shipping** (SKU, weight, stock) are **different models** that happen to share a name and perhaps an id.

So "is this the same entity?" is answered **per context**: they share an identity key but are separate objects, each with context-specific attributes and rules, linked through ids and integration (events, an anti-corruption layer). Forcing one global §Product§ class creates a bloated, conflicted model.`,
        ],
        followUps: [
            `That's a signal that the **boundary is wrong**: if two aggregates must be **instantly consistent**, they probably belong in **one aggregate** (one invariant spans both), or the **invariant is really a different concept** (e.g. a saga-managed business rule that can tolerate eventual consistency).

Options: **merge** them into one aggregate, or **relax** the requirement and use domain events plus compensation, accepting a short inconsistency window. Don't implement cross-aggregate transactions as a workaround; that defeats the purpose of aggregate boundaries.`,
            `Test through the **public API only**, and show that invalid operations are rejected and the state remains valid:

~~~java
Order order = new Order(customerId);
order.ship();
assertThrows(IllegalStateException.class, () -> order.addItem(item));   // invariant holds
assertEquals(0, order.itemCount());                                     // no partial change
~~~

Also: there should be **no public setters or exposed mutable collections** (verify getters return unmodifiable views and attempts to mutate them fail), and use **property-based tests** that apply random sequences of operations and assert invariants always hold.`,
        ],
    }),

    "entities-value-objects-services": a({
        beginner: [
            `- An **Entity** has a **unique identity** that persists over time; equality is **by id**, and its attributes may change (Customer, Order, Account).
- A **Value Object** has **no identity**; it is **defined by its attributes**, so two with equal values are **interchangeable** and equality is **by value** (Money, Address, DateRange).

Entities are tracked through a lifecycle; value objects are created, compared and replaced.`,
            `Because a value object is **defined by its values**, changing a value would effectively make it a **different** value. Immutability gives:

- **Safe sharing** between entities and threads: no one can change it from under another holder (**no aliasing bugs**).
- **Reliable equality and hashing** (it can be a map key or set element).
- **Simpler reasoning and testing**, no defensive-copy bugs, and **validation once** in the constructor, so it's always valid.

"Modification" returns a **new instance** (§money.add(other)§).`,
            `**§Money§** (amount + currency), **§DateRange§**, **§Email§**, **§Address§**, **§Color§**, **§Coordinates§**.

Why: "10 USD" is the same as any other "10 USD": there's no "which 10 USD?" question; its meaning comes entirely from its values; it should be **immutable, comparable by value, and self-validating** (no negative-currency garbage). By contrast an §Account§ with balance 10 USD is an entity: two accounts can both hold 10 USD but are different.`,
        ],
        intermediate: [
            `- **Entity:** §equals()§/§hashCode()§ based on the **identifier only** (e.g. §id§), because attributes change over time; two objects with the same id are the same entity. (Careful with ids assigned at persistence time.)
- **Value Object:** §equals()§/§hashCode()§ based on **all its attribute values** (§Objects.equals§/§Objects.hash§, or a Java **record** which generates them).

Mixing them up causes bugs: value-based equality on an entity breaks when a field changes; identity-based equality on a value object makes two equal Money objects "different".`,
            `Ask whether the behaviour is a **natural responsibility of one entity/value object** (it uses only that object's data and rules): then it belongs as a **method on it** (§order.addItem()§, §money.add()§).

Extract a **domain service** when the operation **spans multiple entities/aggregates**, doesn't naturally belong to any one of them, or needs **external collaboration** (repositories, policies): e.g. §TransferService§ for debiting one account and crediting another. Don't extract too eagerly: that leads to **anemic models** where everything is a service.`,
            `If a mutable value object is **shared** by two entities, a change made **through one entity changes the other too**, an **aliasing bug**.

Example: two §Customer§s share the same mutable §Address§ instance; one moves house (§address.setCity("Pune")§) and the other customer's address changes silently. Make value objects **immutable** (or copy on assignment) so shared references are safe.`,
        ],
        advanced: [
            `It depends on **whether room types have identity and a lifecycle in the domain** or are just descriptive values. Questions:

- Do they have **their own attributes that are managed over time** (a configurable "Deluxe Sea View" type that admins create, edit, price and track inventory for)? Then it's an **entity** (identity matters; other things reference it by id).
- Is it merely a **fixed classification** (STANDARD, DELUXE) with no independent lifecycle and interchangeable by value? Then it's a **value object (or enum)**.
- Does anything need to **reference or track it individually** (rates, availability per type)?

Context decides: the same concept can be an entity in one bounded context and a value in another.`,
            `1. **List the 20 methods** and group them by **the data and concepts** each manipulates.
2. Identify **entities** and **value objects** hiding in the groups (an §Address§ with its formatting/validation, §Money§ arithmetic, an §Order§'s own rules) and **move behaviour onto them**.
3. Methods genuinely spanning multiple aggregates or needing collaborators become **small, cohesive domain services** (§TransferService§, §PricingService§), each named for one capability.
4. Orchestration/use-case code (transactions, security, I/O) becomes **application services** (one per use case).
5. Refactor **incrementally** behind tests; the God Service shrinks until it disappears.`,
            `Making a value object wrapping a **large collection** fully immutable means **every "change" copies the whole collection (O(n))**, costly for big or frequently updated data.

Mitigations: use **persistent (structural-sharing) data structures** (e.g. Vavr/Scala/Clojure collections) where updates share most structure (O(log n)); **batch updates** with a builder/mutable phase then freeze; question whether it should be a value object at all (a big, frequently mutated collection might better be an entity/aggregate); use **copy-on-write** where reads dominate; and measure before optimising.`,
        ],
        followUps: [
            `Provide **"wither" methods** that return a **new instance** with the changed field:

~~~java
Address moved = address.withStreet("12 Park Lane");   // new Address, original unchanged
customer.relocate(moved);                              // entity swaps the value
~~~

The entity **replaces** its value object rather than mutating it. Records make this concise (§new Address(newStreet, a.city(), a.zip())§); builders with §toBuilder()§ help for many fields. Validation runs in the constructor each time.`,
            `Test **atomicity (all-or-nothing)** by injecting a failure into the second step and asserting that the first has been rolled back/not applied:

- With a **transactional repository** (or in-memory fake with transaction support): make §credit()§ throw, call §transfer()§, expect the exception, then assert **the debited account's balance is unchanged**.
- If atomicity relies on a **DB transaction**, test in an **integration test** with a real DB, since a pure unit test with mocks can't prove rollback behaviour.
- Alternatively design the domain service to **validate first** (no partial effects) and verify no changes occur when validation fails.`,
        ],
    }),

    "relationships-and-cardinality": a({
        beginner: [
            `**Aggregation** is a "has-a" where the parts **can exist independently** of the whole; **composition** is a stronger "owns-a" where the parts **cannot exist without the whole and die with it** (the whole controls their lifecycle).`,
            `**§1..*§** means **one or more** (at least one, no upper bound): the relationship can't be empty.

In Java use a **collection type**: §List<T>§ (ordered, duplicates allowed) or §Set<T>§ (unique), and **enforce "at least one"** in the constructor or methods (reject empty), since the type system won't. §0..*§ is "zero or more" (collection may be empty).`,
            `- **Association:** a **Teacher** teaches **Students** (they know each other; independent lifecycles; neither "has" the other).
- **Aggregation:** a **Department** has **Employees** (employees can exist without, or move between, departments).
- **Composition:** an **Order** has **OrderLines** (lines are created by and die with the order); a **House** has **Rooms**.`,
        ],
        intermediate: [
            `Look at **who creates and who owns** the parts:

- **Composition:** the **whole creates the parts inside** its constructor (§this.engine = new Engine();§) or the parts are created by methods of the whole and never exposed/shared; no one else holds a reference.
- **Aggregation:** the parts are **passed in from outside** as constructor parameters (§Department(List<Employee> employees)§) and exist independently; the whole merely references them.

(Dependency injection of a collaborator suggests aggregation/association; "new" inside suggests composition.)`,
            `§0..1§ means **"may be absent"**. A nullable §T§ hides that fact in the type, so callers forget to null-check and hit **§NullPointerException§**; §Optional<T>§ **makes absence explicit in the API**, forcing callers to handle it (§orElse§, §ifPresent§, §map§).

Guidelines: use §Optional§ for **return types** (and getters of optional relationships), not for fields or parameters in most cases. Alternatively model absence with a **Null Object**. The point is making optionality visible.`,
            `You encode the wrong **ownership and navigation**: a many-to-many (Students ↔ Courses) modelled as one-to-many (each Course has a list of Students, and each Student has a single course reference) can't represent a student in multiple courses, forcing **duplicated rows/objects, lost data or hacks**.

You also lose the ability to **attach data to the relationship itself** (enrolment date, grade), which needs a **join/association class** (§Enrollment§). Database design needs a join table; object model needs collections on both sides or a mediating entity.`,
        ],
        advanced: [
            `If rooms can be **moved between houses**, they **no longer die with the house or belong exclusively to one**: the relationship is **aggregation (or association)**, not composition. (They still have one current owner at a time.)

Code changes: stop creating §Room§ inside §House§'s constructor; **create rooms independently** (factory/repository) and **pass them in** or add §house.addRoom(room)§/§removeRoom(room)§; update the diagram (hollow diamond); handle **moving** (remove from the old house, add to the new one atomically); revisit cascading deletes (deleting a house no longer deletes rooms); and update tests.`,
            `Model it as an **association from §Employee§ to itself** with roles and multiplicities: each employee has **0..1 manager** and each manager has **0..* direct reports**.

~~~java
class Employee {
    private Employee manager;                       // 0..1  (Optional<Employee> getManager())
    private final List<Employee> reports = new ArrayList<>();   // 0..*
}
~~~

It's an **aggregation** (employees exist independently) and, for a hierarchy, must avoid **cycles** (no one is their own ancestor): enforce in the assignment logic. Keep both sides consistent (set manager and add to reports together).`,
            `§ON DELETE CASCADE§ says "delete child rows when the parent row is deleted", which **resembles composition** (parts die with the whole). But the DB constraint doesn't express the distinction **semantically**: it can't tell composition from aggregation, and cascades can also be misused where the child should survive (aggregation → use §SET NULL§ or §RESTRICT§).

Pitfalls: the object model (in-memory objects, caches, JPA cascade settings) can **diverge from the DB's cascade behaviour**, leaving stale references; and ORM cascade (§CascadeType.REMOVE§) vs DB cascade must be kept consistent. Treat the schema as enforcing composition where intended, and document it.`,
        ],
        followUps: [
            `For **aggregation**, the "part" outlives the "whole" and may be referenced from several places, so deletion of the part while others still reference it creates **dangling references**.

Defensive options: **disallow deleting** a referenced §Song§ (restrict/reference counting), **remove it from all playlists** when deleted (cascading removal in the library service), or use **soft delete / tombstones** and have playlists skip unavailable songs gracefully. Referencing by **id** plus null/absent handling prevents crashes, and the deletion policy must be an explicit, tested business rule.`,
            `- **Composition (Car-Engine):** the car **creates its own engine**, so tests construct only the whole and assert that the part exists and is wired correctly; you usually can't (and shouldn't) substitute the part. Test **lifecycle**: when the car is destroyed/closed, the engine is too.
- **Aggregation (Department-Employee):** the parts are **injected**, so tests **create parts separately**, pass them in, and verify the whole handles **empty/multiple/shared** parts; you can **mock or fake** employees; and check that removing the department doesn't destroy the employees, and that the same employee can be in another department.`,
        ],
    }),

    "clean-architecture-layering": a({
        beginner: [
            `**Source code dependencies may only point inward**, toward the higher-level business rules: inner layers (entities, use cases) know nothing about outer layers (frameworks, databases, UI), while outer layers depend on inner ones.`,
            `In **Hexagonal Architecture**:

- A **port** is an **interface owned by the application core** that defines how it talks to the outside (inbound: §PlaceOrderUseCase§; outbound: §OrderRepository§, §PaymentGateway§).
- An **adapter** is an **implementation or translator that plugs into a port** and connects the core to a specific technology (a REST controller calling the inbound port; §JpaOrderRepository§ implementing the outbound port; a Stripe client).

The core defines ports; adapters live outside and can be swapped or tested with fakes.`,
            `Because it **couples business rules to technology details**: the rules become impossible to **unit test** without a DB/web container, and any **framework or driver change** (switching from MySQL to MongoDB, upgrading Spring) forces changes in the core. The core should express **what the business does**; frameworks are **plugins** around it. Depend on abstractions (interfaces) owned by the core instead.`,
        ],
        intermediate: [
            `The **Dependency Rule** is the **architecture-level application** of the **Dependency Inversion Principle**: high-level policy (use cases) should not depend on low-level details (DB, web); both depend on **abstractions**, and **details depend on the abstractions defined by the core**.

Concretely, §OrderService§ (inner) declares §OrderRepository§ (an interface in the core); §JpaOrderRepository§ (outer) **implements** it. The compile-time dependency arrow points **inward**, even though at runtime the core calls the adapter, that's the "inversion".`,
            `The **composition root** is the **single place (usually the application entry point/config)** where objects are **created and wired together**: concrete adapters are instantiated and injected into the use cases via constructors.

Only there is knowledge of concrete classes allowed, so **the rest of the code depends only on abstractions** and remains independent and testable. In Spring it's the configuration/context; in a plain app it's §main()§. It keeps dependency creation out of business code.`,
            `Common leaks:

- A **JPA entity (§@Entity§, lazy proxies) used directly as a domain object** or returned from use cases to the UI.
- Use cases **importing HTTP types** (§HttpServletRequest§, §ResponseEntity§) or throwing HTTP-specific exceptions.
- Domain objects carrying **JSON/ORM annotations** that dictate their shape.
- Passing **framework pagination classes** (§Pageable§) into the core.
- A use case that **catches SQLException** or knows table names.

Fix by mapping at the boundary (DTOs, domain objects, adapters) and keeping the core framework-free.`,
        ],
        advanced: [
            `Weigh **overhead vs benefit**:

- **Choose full Clean/Hexagonal** when the domain has **rich business rules**, a **long lifespan**, multiple delivery mechanisms or integrations, strong testing needs, or technology likely to change.
- **Use simpler layering** (controller → service → repository) for **CRUD-heavy, short-lived or small apps** with few rules, where extra mapping layers, interfaces and DTOs add boilerplate without benefit.

Compromise: keep **domain logic separated and framework-light**, define ports only at **real volatility boundaries** (DB, external services), and evolve toward stricter layering as complexity grows. Don't pay for flexibility you won't use (YAGNI).`,
            `Conceptually they're the **same idea**: isolate the business core and invert dependencies so frameworks/I/O are replaceable. Differences are mostly **vocabulary and visualisation**:

- **Clean Architecture** describes concentric **layers/rings** (entities, use cases, interface adapters, frameworks) with the Dependency Rule.
- **Hexagonal** describes the core with **ports and adapters** (inbound/driving and outbound/driven), emphasising symmetry between sides.

In code, both result in: a framework-free core, interfaces owned by the core, adapters implementing them, a composition root, and the same tests (fast unit tests with fakes plus adapter integration tests).`,
            `Define **your own abstraction in the core** that expresses what the use case needs, independent of the persistence technology:

~~~java
record PageRequest(int pageSize, String cursor) {}
record Page<T>(List<T> items, String nextCursor) {}
interface OrderRepository { Page<Order> findByCustomer(CustomerId id, PageRequest req); }
~~~

The **adapter** translates to its own mechanism (§LIMIT/OFFSET§, keyset, Spring §Pageable§, DynamoDB tokens). The core knows only "a page with a cursor". For streaming, expose a core-level §Stream<T>§/iterator or callback, again implemented by the adapter. This keeps DB-specific details out of the core.`,
        ],
        followUps: [
            `Separate the **domain model from the persistence model**:

1. Remove §@Entity§ and JPA imports from the domain/use-case classes (plain Java objects).
2. Create a **persistence entity** (§OrderJpaEntity§) in the **infrastructure/adapter layer** with the annotations.
3. Write a **mapper** between §Order§ (domain) and §OrderJpaEntity§, and have §JpaOrderRepository§ (the adapter) implement the core's §OrderRepository§ port using it.
4. Wire it in the composition root.

The use case now depends only on the port and the domain object. (A pragmatic alternative accepted by some teams: allow JPA annotations on domain classes, but then document the trade-off.)`,
            `- **Unit tests** (with §InMemoryOrderRepository§): verify **business logic and use-case orchestration** (rules, state changes, the right calls) fast, with no I/O, covering many scenarios.
- **Integration tests**: verify that **adapters work against the real technology**: the JPA repository's mappings and queries against a real DB (Testcontainers), controller serialisation/validation, transactions, migrations, and the wiring (a few end-to-end tests of the composition root).

Unit tests prove the **rules**; integration tests prove the **plumbing**. Use contract tests so the in-memory fake and the real repository behave the same.`,
        ],
    }),

    "api-contracts": a({
        beginner: [
            `**Design by Contract** specifies method behaviour with three kinds of conditions:

- **Preconditions:** what must be **true before** the call, the **caller's** responsibility (§amount > 0§, list not null).
- **Postconditions:** what the method **guarantees after** it returns, the **implementer's** responsibility (balance reduced by amount).
- **Invariants:** conditions that **always hold** for an object between calls (balance never negative).

They capture semantics that types alone can't, and define who is at fault when something goes wrong.`,
            `Existing implementers were compiled against the **old interface**, which didn't have the new method. When the interface adds a **new abstract method**, every implementing class **fails to compile** (it doesn't implement it), and binary-compatible code already deployed throws §AbstractMethodError§ if the new method is called.

So for a published interface with external implementers, adding abstract methods is a **breaking change**. Use a **default method**, a new interface version, or an abstract adapter class instead.`,
            `A **§default§ method** (Java 8+) provides a **body in the interface**, so you can **add new methods without breaking existing implementers**: they inherit the default unless they choose to override it. It allows interface evolution (this is how §Collection.stream()§ was added to old collections) while preserving source and binary compatibility. Limitations: no instance state, and conflicts between defaults from multiple interfaces need explicit resolution.`,
        ],
        intermediate: [
            `- **Provider-driven (provider-side) testing:** the **provider** publishes a spec (e.g. OpenAPI) and tests that its implementation **conforms** to it. The provider decides the contract; consumers may use things the provider's tests don't cover.
- **Consumer-driven contract testing (e.g. Pact):** each **consumer records the interactions and fields it actually uses** (the "contract"), and the **provider verifies that it satisfies every consumer's contract** in its CI before release.

Consumer-driven is excellent for catching breaking changes that matter to **real consumers**, and for knowing who uses what; provider-driven is simpler when consumers are unknown (public APIs).`,
            `Examples of "looks safe but isn't":

- **Changing a field's type or format** (§id§ from number to string; date format change; number precision).
- **Adding a new enum value** that clients' strict deserialisers or §switch§ statements don't handle.
- Making a previously **optional field required** in requests, or a previously always-present response field **sometimes absent/null**.
- **Changing semantics** (units, ordering, default sort, pagination defaults) without changing the shape.
- Renaming a field or changing **error codes**; changing a status code.

Adding a new *optional* field is generally safe **only if clients are tolerant readers**.`,
            `**Type signatures** only guarantee **structure** (parameter and return types): "takes an int, returns a String". **Contracts** guarantee **meaning and behaviour**: "amount must be positive", "the returned list is never null and sorted", "the balance never goes below zero", "this call is idempotent".

Two implementations with the same signature can have very different behaviour; contracts (documented and ideally tested or asserted) let callers rely on specific semantics and make substitutability (LSP) well defined.`,
        ],
        advanced: [
            `Minimise breaking changes by design:

- **Evolve additively:** add optional fields/endpoints; never remove, rename or retype; treat unknown fields tolerantly (**Postel's law**/tolerant reader).
- Use **extensible formats** (JSON objects, protobuf field numbers) and **explicit defaults**.
- Introduce **capabilities and feature negotiation** (flags, content negotiation) instead of new versions.
- Use **expand/contract** for changes: add the new, support both, migrate consumers, then remove the old after a deprecation window.
- Reserve a **major version** only for genuine breaking changes; run versions side by side with **sunset policies** and usage telemetry.
- Back it with **contract tests and automated API diffing** in CI.`,
            `1. The **consumer team writes a test** against a **mock provider** (Pact mock server) that exercises the calls it makes; the run produces a **pact file** (JSON: requests and the response fields/types the consumer needs).
2. The pact is **published to a broker** (Pact Broker/PactFlow) with the consumer version.
3. In the **provider's CI**, a verification step **replays each pact request against the real provider** (with provider states set up) and checks the responses match the expectations.
4. If a provider change **breaks any consumer's pact, the build fails**, so it can't deploy (use "can-i-deploy" checks against the broker to gate releases for both sides).

Where it runs: consumer tests in consumer CI; verification in provider CI (and on pact changes via webhooks).`,
            `The textbook rule (Liskov) says a subtype may **weaken preconditions** and **strengthen postconditions**. That holds only for a single, in-process implementer being substituted. In practice, direction and who relies on what matter:

- **Loosening a precondition** (accepting inputs that used to be rejected) can break **callers or downstream code that relied on the rejection** as a guard: a service that now accepts a negative quantity may push it into a pipeline that assumed it could never arrive. It also breaks **other implementers** of the same interface who still reject it, so behaviour diverges.
- **Tightening a postcondition** (returning only a subset, or guaranteeing a narrower range) is fine for callers, but if consumers also **implement** that contract (callbacks, listeners, plugins), tightening what *they* must guarantee breaks them.
- On the wire, a **new value in a response** (a "stronger" result like an extra enum case) breaks strict clients.

So judge compatibility **per consumer and direction (who produces, who consumes)**, not by the slogan, and back it with contract tests.`,
        ],
        followUps: [
            `Treat it as a **real signal, not noise**: **stop the deploy of the breaking provider change** (the can-i-deploy gate fails). Then:

1. **Triage** quickly: is the break **intended** (a deliberate contract change) or an accident?
2. If **accidental**, fix the provider change (restore compatibility, e.g. keep the old field alongside the new).
3. If **intentional**, coordinate with the consumer: use **expand/contract**, support both versions, get the consumer to update the pact, then deploy.
4. Only proceed when contracts verify; document the decision.

Never override the gate to "ship now".`,
            `Do it **incrementally**, prioritised by risk:

- Start with the **highest-value, most-used consumers** and endpoints (or those that broke before).
- **Generate initial contracts from real traffic/OpenAPI specs** (record and replay) to avoid writing everything by hand.
- Add contract tests only for **new or changing endpoints** as part of normal feature work ("boy-scout rule").
- Add **provider verification** in CI in non-blocking mode first, then block once stable; introduce a broker and **can-i-deploy**.
- Use **API diff tooling** meanwhile for cheap protection.

Coverage grows steadily without a feature freeze.`,
        ],
    }),
};
