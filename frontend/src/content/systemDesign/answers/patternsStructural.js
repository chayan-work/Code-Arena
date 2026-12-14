import { a } from "./util";

// Model answers for "Design Patterns: Structural" (Adapter, Bridge, Composite,
// Decorator, Facade, Flyweight, Proxy). § = backtick, ~~~ = code fence.
export const answers = {
    "pattern-adapter": a({
        beginner: [
            `Adapter lets **classes with incompatible interfaces work together**. A client expects one interface (the Target), but the class it must use (a legacy or third-party class) offers a different one. Instead of changing either, you write an **Adapter** that **translates** calls from the Target interface into calls on the existing class.

Typical use: integrating third-party libraries, legacy code, or a new payment provider behind your existing §PaymentGateway§ interface.`,
            `- **Target:** the interface the **client expects** (§PaymentGateway { charge(...) }§).
- **Adaptee:** the **existing class** with a useful but incompatible interface (§LegacyBillingSdk { makePayment(...) }§).
- **Adapter:** the class that **implements the Target and wraps the Adaptee**, translating Target calls into Adaptee calls (data conversion, naming, error mapping).

The client only ever sees the Target.`,
            `**Object Adapter** (holds an Adaptee instance via composition) is preferred because:

- Java has **single inheritance**: a class adapter (extending the Adaptee and implementing the Target) uses up your one superclass slot.
- Composition is **more flexible**: the adapter can wrap **any subclass** of the Adaptee, and swap it at runtime.
- It's **loosely coupled** (no inheritance of unwanted methods, no fragile-base-class exposure), and easier to test.`,
        ],
        intermediate: [
            `The adapter **translates the exception** at the boundary: catch the Adaptee's checked exception and either **wrap it in an unchecked exception** (or a domain-specific exception declared by the Target):

~~~java
public Receipt charge(Money m) {
    try { return convert(legacy.makePayment(m.cents())); }
    catch (LegacyException e) { throw new PaymentFailedException("charge failed", e); }   // keep the cause
}
~~~

Preserve the **cause** for debugging and map specific failures to meaningful domain errors; never swallow them.`,
            `Yes: wrap the **common abstraction**, not each concrete type.

- Define a small **Adaptee interface** (or use the Target itself) and make the adapter depend on that, passing any implementation.
- Or create a **generic adapter that takes functions/lambdas** (§Function<A,B>§) for translation.
- Or use a **registry/strategy** keyed by type, delegating to the correct adaptee-specific translator.

If the adaptees are genuinely different, prefer **one adapter per adaptee** behind the Target; cramming multiple behaviours into one class with §instanceof§ checks is a smell.`,
            `JDBC defines **standard interfaces** (§Connection§, §Statement§, §ResultSet§) that application code uses. Each database **vendor's driver** is an **Adapter** that **implements those interfaces and translates the calls into the vendor's proprietary wire protocol/API**.

Your code (the client) targets the JDBC interface; switching from MySQL to PostgreSQL just means loading a different driver. (JDBC is often cited as Bridge too: abstraction = the JDBC API, implementors = drivers.)`,
        ],
        advanced: [
            `Wrap the callback API and complete a **§CompletableFuture§** from the callback:

~~~java
CompletableFuture<Result> fetchAsync(Request r) {
    var future = new CompletableFuture<Result>();
    legacy.fetch(r, new LegacyCallback() {
        public void onSuccess(LegacyResult res) { future.complete(convert(res)); }
        public void onError(Exception e)        { future.completeExceptionally(e); }
    });
    return future;
}
~~~

For a **blocking synchronous** facade call §future.get(timeout)§ (with timeouts and proper interrupt/exception handling). Take care with threads/executors, cancellation, timeouts, and ensuring the callback always completes the future (even on unexpected errors).`,
            `Define a **Target interface** that both the legacy and new implementations satisfy, and wrap the legacy system in an **Adapter**. Callers use only the interface. Then migrate gradually:

- Use a **feature flag/router** to choose old or new per tenant, endpoint or percentage (canary).
- **Shadow traffic / dual-run** and compare results.
- **Strangler**: move one operation at a time to the new implementation behind the same interface.
- Keep **rollback** one config switch away, and remove the adapter once the legacy is gone.

The interface isolates the rest of the codebase from the migration.`,
            `Silent swallowing or **mistranslation** of errors (returning a default, mapping every failure to "unknown", losing the cause, treating a *timeout* as "declined") produces **wrong business behaviour that's hard to detect** (money not charged but reported success).

Test it: **contract tests for each error category** (feed the fake adaptee each failure and assert the correct Target exception/status), verify the **cause is preserved**, test **edge values** (nulls, empty results, unit conversions), and run **integration/sandbox tests** against the real adaptee. Add logging/metrics on translation failures.`,
        ],
        followUps: [
            `The Target's contract may **imply behaviour the Adaptee can't provide** (fast, transactional, idempotent), so the Adapter can **mislead callers**: unexpected latency, partial failure, no rollback.

Responses: **document** the differences in the Target's contract, add **timeouts, retries, and caching** inside the adapter, implement **compensation/idempotency** if needed, or **change the Target** to reflect reality (async API, explicit failure modes). Don't hide fundamental differences behind a deceptively simple interface.`,
            `Test the adapter's **translation logic only**: replace the Adaptee with a **mock/stub** and call the adapter **directly with a hand-built input**, then assert on (1) the **calls and arguments** passed to the adaptee (verify the mapping) and (2) the **returned value or thrown exception** (including error mapping).

~~~java
LegacyBillingSdk legacy = mock(LegacyBillingSdk.class);
when(legacy.makePayment(1000)).thenReturn(legacyOk());
var adapter = new LegacyPaymentAdapter(legacy);
assertEquals(Status.OK, adapter.charge(Money.of(10)).status());
~~~

No real client is needed; the adapter is a pure translator.`,
        ],
    }),

    "pattern-bridge": a({
        beginner: [
            `Plain inheritance ties **two independent dimensions of variation into one hierarchy**, causing a **class explosion**: with shapes (Circle, Square) and rendering (Vector, Raster) you'd need §VectorCircle§, §RasterCircle§, §VectorSquare§, §RasterSquare§... (M × N classes).

**Bridge** separates them into **two hierarchies** connected by composition (an Abstraction holding an Implementor reference), so each can **vary and evolve independently**, giving M + N classes.`,
            `- **Abstraction:** the **high-level control layer** the client uses (§Shape§ and refined abstractions like §Circle§); it holds a **reference to an Implementor** and delegates the low-level work to it.
- **Implementor:** the **interface for the low-level implementation** (§Renderer§ with primitives like §renderCircle()§, §renderLine()§); **Concrete Implementors** (§VectorRenderer§, §RasterRenderer§) implement it.

The "bridge" is the reference from the abstraction to the implementor.`,
            `Examples of two **independent axes**:

- **Shape type × rendering technique** (Circle/Square × Vector/Raster).
- **Remote control (Basic/Advanced) × Device (TV/Radio).**
- **Notification type (Alert/Reminder) × Delivery channel (Email/SMS/Push).**
- **Report type × output format** (PDF/HTML).
- **UI window kinds × platform (Windows/Mac/Linux).**
- **Database access layer × vendor** (JDBC).`,
        ],
        intermediate: [
            `Structurally both are "an object holding an interface reference and delegating", but the **intent and scope** differ:

- **Strategy** (behavioural): **swap one algorithm** inside a context at runtime (sorting policy). Usually a single dimension, and the strategy is a small, focused behaviour.
- **Bridge** (structural): **separate a whole abstraction hierarchy from an implementation hierarchy** designed up front so both vary independently; the implementor is a **platform/low-level layer** with several related operations, and abstraction subclasses are refined.

Rule: if you're choosing an *algorithm*, it's Strategy; if you're splitting a *class hierarchy into two orthogonal parts*, it's Bridge.`,
            `JDBC separates the **abstraction** (your code using §DriverManager§, §Connection§, §Statement§, the standard JDBC API) from the **implementation** (the vendor **drivers** implementing those interfaces for MySQL, Oracle, PostgreSQL).

Your application holds references to the **JDBC interfaces**; at runtime the driver supplies concrete implementations. You can **change the database vendor (swap the driver and URL) without changing application code**, and vendors can evolve independently of the API: the two hierarchies vary independently, joined by interface references.`,
            `Decide by **what is high-level (what the client wants to do)** vs **what is low-level (how the work is carried out on a particular platform)**.

- The **Abstraction** is the part clients interact with and that varies in **features/policies** (§Shape§, §RemoteControl§).
- The **Implementor** is the part that offers **primitive operations** and varies in **technology/platform** (§Renderer§, §Device§).

They shouldn't mirror each other: the implementor interface exposes **primitives**, and the abstraction builds richer operations on top of them.`,
        ],
        advanced: [
            `Don't introduce Bridge **speculatively**. Signs you need it now: **two clearly independent axes of change already known** (several shapes and several renderers on the roadmap), or you must **switch implementation at runtime/across platforms**.

If you only have one variant today, **start simple** and refactor into Bridge when the second dimension actually arrives (the first sign of class explosion: subclasses named §XFoo§, §XBar§, §YFoo§, §YBar§). Refactoring is cheap with good tests; premature Bridge adds indirection with no benefit (YAGNI).`,
            `Add the third dimension as **another composed collaborator**, not as more subclasses:

~~~java
abstract class Shape {
    protected final Renderer renderer;   // dimension 2
    protected final Theme theme;          // dimension 3: colours, fonts
    Shape(Renderer r, Theme t) { this.renderer = r; this.theme = t; }
    abstract void draw();
}
new Circle(new VectorRenderer(), new DarkTheme());
~~~

You get M + N + K classes instead of M × N × K. If the dimensions interact (the renderer needs theme data), pass the theme to the renderer's primitives as a parameter, keeping each interface narrow.`,
            `If the Implementor interface **exposes abstraction-level concepts** (§renderShape(Shape s)§, §drawBlueButton()§), the **Implementor depends on the Abstraction**, so they aren't independent: adding a new shape forces every renderer to change, defeating the pattern.

In review, check: does the Implementor interface contain **only low-level primitives** (draw line/circle, write bytes) with **no knowledge of the abstraction's types**? Does adding an abstraction subclass require touching implementors? Does each side compile and test without the other? If not, push the logic up into the abstraction.`,
        ],
        followUps: [
            `§renderShape(Shape s)§ makes the **Renderer depend on the Shape hierarchy** (a cyclic/inverted dependency). Every new shape type forces **every renderer** to handle it (a switch on type or visitor), reintroducing the M × N coupling; renderers can't be reused for non-shape clients.

Low-level **primitives** (§renderCircle(x, y, r)§, §renderLine(...)§) keep the Implementor **stable and generic**: shapes compose primitives, and new shapes need no renderer changes.`,
            `- **Abstraction hierarchy tests:** use a **mock/fake Implementor** (a recording renderer) and verify that each abstraction calls the **right primitives with the right arguments**, i.e. test the abstraction's logic independent of any real rendering.
- **Implementor hierarchy tests:** test each concrete implementor's **primitives directly** (output/pixels/calls) with **no abstraction involved**.

Plus a small number of **combination/integration tests** to confirm a few abstraction + implementor pairs work together.`,
        ],
    }),

    "pattern-composite": a({
        beginner: [
            `Composite lets you treat **individual objects and groups of objects uniformly** in **tree-shaped (part-whole) structures** (files/folders, UI components, org charts, menus, expression trees). Clients call the same operation (§getSize()§, §render()§) on a leaf or a whole subtree, without checking which one it is, and the recursion is handled by the structure.`,
            `- **Component:** the **common interface** for both leaves and composites (§FileSystemItem { long getSize(); }§).
- **Leaf:** a **primitive element with no children** (§File§); implements the operation directly.
- **Composite:** a **container holding child Components** (§Directory§); implements the operation by **delegating to its children** and combining the results (§sum of children's sizes§), and typically offers §add()/remove()§.`,
            `Recursion needs a **stopping point**. A Composite's operation **calls the same operation on each child**; a **Leaf has no children**, so its implementation returns **a direct answer** (its own size) without further delegation, ending the recursion.

~~~java
class File implements Item { long getSize() { return bytes; } }                    // base case
class Directory implements Item { long getSize() { return children.stream().mapToLong(Item::getSize).sum(); } }
~~~`,
        ],
        intermediate: [
            `- **On the Component interface (transparency):** clients treat everything uniformly, but **Leaf must implement add/remove**, typically throwing §UnsupportedOperationException§: it's **type-unsafe** (errors at runtime) and violates Liskov/ISP.
- **Only on the Composite (safety):** the compiler prevents adding to a leaf, but clients must **know/cast** to Composite to modify children, losing uniformity for those operations.

Trade-off: **transparency vs safety**. Many designs choose safety: keep the Component for operations common to both, and put child management on Composite (GoF discusses both).`,
            `Each node implements §getSize()§ **its own way**: §File§ returns its bytes; §Directory§ sums its children's §getSize()§ calls. The caller invokes §item.getSize()§ on a variable typed as the Component interface, and the **JVM picks the right implementation at runtime** based on the actual object (**dynamic dispatch**). A Directory's children may be Files or other Directories; the right method runs for each automatically, so there's **no §instanceof§ or type switch** anywhere.`,
            `Add a **Visitor** interface (§visit(File)§, §visit(Directory)§), and give the Component one method §accept(Visitor v)§ whose implementation calls the correct §visit§ overload (double dispatch); the **Directory's §accept()§ also passes the visitor down to its children**. Now new operations (§SizeCalculator§, §VirusScanner§, §PermissionAuditor§) are **new Visitor classes**, and **File and Directory are not modified**.

Trade-off: adding a **new node type** later requires changing every visitor, so it fits when the structure is stable but operations change often.`,
        ],
        advanced: [
            `Prevent cycles in §add(child)§:

- **Check ancestry:** before adding, walk up from the parent (if nodes keep a parent pointer) or traverse the **child's subtree** to ensure the new parent isn't already inside it; reject with an exception.
- Maintain a **parent reference** and **forbid a node having more than one parent** (enforcing a tree, not a DAG/graph).
- For read-time safety, traversals can track a **visited set** and fail on repeats.

Make the check an invariant of the Composite so it can't be bypassed, and cover it with tests (adding an ancestor to a descendant).`,
            `Keep the **uniform interface** but change **how it's traversed**:

- Provide an **iterator/stream (§Iterable<Item>§, §Spliterator§)** that **lazily** walks the tree (a stack-based DFS or BFS), so consumers pull items on demand.
- For **parallel** work, implement a **§Spliterator§ that splits subtrees** so §parallelStream()§ can process them, or use a **ForkJoin** task per subtree; aggregate with associative reductions.
- **Cache** computed values (size) with invalidation on structural change.
- Avoid recursion depth issues with an explicit stack.

Clients still call the same methods; the traversal strategy is encapsulated.`,
            `Keep **capabilities explicit and type-safe** rather than throwing at runtime:

- Split interfaces by capability (**ISP**): §Item§ (read operations), §WritableItem extends Item§ (§write()§, §delete()§). §ReadOnlyFile§ implements only §Item§; §Directory§ implements both and accepts only compatible children where needed.
- Or expose **capability queries** (§supports(Operation.DELETE)§) plus a **policy object** (Protection Proxy / permission checker) that wraps nodes and **denies disallowed operations** with a clear exception.
- Use **sealed types / generics** to constrain what a Directory can contain, where the language allows.

Pick compile-time guarantees where possible, runtime checks with consistent errors otherwise.`,
        ],
        followUps: [
            `Plain recursion uses **one stack frame per level**, so a very deep (or degenerate, linked-list-like) tree can cause **§StackOverflowError§**. Each §getSize()§ also **re-walks the entire subtree** (O(n) every call).

Mitigate with an **iterative traversal** using an explicit stack/queue, **caching** subtree values (invalidated on change), or restructuring/balancing the tree. For typical file systems depth is small and recursion is fine, but for adversarial or generated data, don't assume it.`,
            `Serialise with a **type discriminator** on each node:

~~~json
{ "type": "directory", "name": "src", "children": [ { "type": "file", "name": "A.java", "size": 120 } ] }
~~~

Use Jackson's **polymorphic type handling** (§@JsonTypeInfo(use = NAME, property = "type")§ + §@JsonSubTypes§) so deserialisation instantiates the right **Leaf or Composite**, and children arrays recurse naturally. Validate input (depth limits, no cycles) and keep versions of the format.`,
        ],
    }),

    "pattern-decorator": a({
        beginner: [
            `Decorator adds **responsibilities to an individual object dynamically, at runtime**, and in **any combination**, without subclassing.

With inheritance you'd need a subclass for each combination (§BufferedCompressedEncryptedStream§...) fixed at compile time (a **class explosion**). With decorators you **wrap** the object and stack behaviours as needed: §new Encrypting(new Compressing(new FileStream()))§.`,
            `A Decorator **implements the same interface as the object it wraps** and **holds a reference to it** (composition). Calls go through the decorator, which adds behaviour **before/after delegating** to the wrapped component.

Because the interface is identical, **clients can't tell** whether they hold the raw component or a decorated one, and decorators can be **stacked** arbitrarily.`,
            `The **§java.io§ stream classes**: §BufferedInputStream§, §DataInputStream§, §GZIPInputStream§ wrap another §InputStream§: §new BufferedReader(new InputStreamReader(new FileInputStream(f)))§.

Others: **§Collections.unmodifiableList()§ / §synchronizedList()§** wrappers; **servlet request wrappers** (§HttpServletRequestWrapper§); Spring's **§BeanPostProcessor§** wrapping.`,
        ],
        intermediate: [
            `Each decorator transforms the data/behaviour of what's inside it, so **order changes the result**. Example: **compress then encrypt** is effective (compressed data is compact; encrypted data looks random so **can't be compressed afterwards**). **Encrypt then compress** yields almost no size benefit.

Similarly, **authentication before logging** vs after changes what's logged, and **caching before authorisation** may leak data. Document the intended order and encapsulate common stacks in a factory.`,
            `Both wrap another object, but with **different intent**:

- **Adapter:** **changes the interface**: converts one interface to another so incompatible classes can cooperate (wrapped object's interface ≠ target interface).
- **Decorator:** **keeps the same interface** and **adds behaviour** (logging, caching, compression). Decorators are designed to be **stacked recursively**.

Quick test: if the wrapper's type is the same as what it wraps → Decorator; if it makes something fit a *different* expected type → Adapter.`,
            `Hide the nesting behind **builders, factories or helper methods**:

- A **factory/DI configuration** that assembles the standard stack (§StreamFactory.secureStream(file)§).
- A **fluent builder** (§Pipeline.of(base).withLogging().withCaching().build()§).
- Use **lambdas/function composition** for functional-style decorators (§andThen§).
- Name the combinations (§SecureCompressedWriter§) and keep tests per decorator.

In frameworks, let the container (Spring AOP, middleware pipelines) handle wiring based on configuration.`,
        ],
        advanced: [
            `Ensure **ownership and closing** are explicit:

- Make decorators **delegate §close()§ to the wrapped component** (as §java.io§ does), and close **only the outermost** object with **try-with-resources**.
- In the **constructor** of a decorator, if setup throws, **close the inner resource** (or have a factory handle it), so a failing middle layer doesn't leak the underlying stream.
- Catch/rethrow with suppressed exceptions where multiple closes can fail.

~~~java
try (var out = new GZIPOutputStream(new FileOutputStream(f))) { /* ... */ }   // closes the whole chain
~~~`,
            `Use a **common handler interface** that each middleware decorates around the next handler:

~~~java
interface Handler { Response handle(Request r); }
abstract class Middleware implements Handler {
    protected final Handler next;
    Middleware(Handler next) { this.next = next; }
}
class AuthMiddleware extends Middleware { public Response handle(Request r) { if (!ok(r)) return Response.unauthorized(); return next.handle(r); } }
~~~

Compose: **logging → authentication → rate limiting → caching → handler**. **Ordering constraints:** log/trace first (see everything, including rejected), **authenticate before** rate-limiting per user and before caching user-specific data, **rate limit before expensive work**, cache last (closest to the handler) only for safe, authorised responses; error handling outermost.`,
            `Prefer **Decorator** when you add behaviour to **any instance dynamically, with arbitrary stacking**, and the added behaviour **wraps** the call (before/after, cross-cutting). It changes the object's *responsibilities* **externally**.

Prefer **Strategy** when there's **one pluggable algorithm** that the object **delegates to internally**, replacing (not wrapping) a step; the context knows about and manages the strategy. Decorators are for **adding layers**; strategies for **choosing an implementation**. Use Decorator when behaviours are optional, combinable, and independent.`,
        ],
        followUps: [
            `Shared mutable state creates **hidden coupling and ordering problems**: decorators modifying the same data (a request object, a header map, a counter) can **overwrite or corrupt** each other's changes, and thread-safety issues arise.

Avoid it: make the data **immutable** (each decorator returns a **new** modified copy), pass **context objects with clearly owned keys**, keep decorators **stateless** where possible, or synchronise access if sharing is unavoidable. Document which decorator owns which state.`,
            `Test each decorator **against a stub/mock of the Component interface** (the wrapped object), not a real implementation:

~~~java
Component inner = mock(Component.class);
when(inner.operation()).thenReturn("x");
var deco = new LoggingDecorator(inner, logger);
assertEquals("x", deco.operation());
verify(inner).operation();       // delegated
verify(logger).log(contains("operation"));   // added behaviour
~~~

Also test **ordering and exception propagation** in separate composition tests.`,
        ],
    }),

    "pattern-facade": a({
        beginner: [
            `Facade provides a **simple, unified interface to a complex subsystem** (many classes with intricate interactions), making it **easier to use** and reducing the number of objects clients must know about. For example, §OrderFacade.placeOrder()§ coordinates inventory, payment, shipping and notification services so the client makes **one call**.`,
            `A Facade mostly **simplifies**: it **doesn't add new capabilities**, it **orchestrates existing subsystem functionality** behind a convenient, higher-level API (hiding the order of calls and low-level details).

(It may contain orchestration logic, but it shouldn't become the place where core business rules live; those stay in the subsystem.)`,
            `**Yes.** A Facade is a **convenience layer, not a wall**: the subsystem classes stay public, so advanced clients that need finer control can **bypass the facade** and use them directly. (If you want to *force* use of the facade, make subsystem classes package-private or expose only the facade through module boundaries.)`,
        ],
        intermediate: [
            `Instead of clients depending on **many subsystem classes** (and knowing their call order and relationships), they depend on **one Facade class** with a small, stable API. Changes inside the subsystem (class renames, reorganisation, new internal steps) are absorbed by the facade, **so client code doesn't change**.

It reduces the number of **dependencies, imports and knowledge** each client needs, supports layered architecture (Law of Demeter), and gives one place to change the orchestration.`,
            `- **Facade:** **simplifies** a complex subsystem into a **new, simpler interface** (many classes → one convenient API); the clients are *written* against the facade.
- **Adapter:** **converts** an existing interface to **another interface that clients already expect**, usually wrapping **one** class so it fits.

Facade = *simplify* (new interface for convenience); Adapter = *make compatible* (translate to an existing expected interface).`,
            `A facade can hurt when:

- It **hides important details** or options, forcing everyone through a limited API that doesn't fit their needs, so people bypass it or keep adding methods.
- It becomes a **god object** with dozens of unrelated methods.
- It adds **indirection to a simple subsystem** that didn't need it (over-abstraction).
- Business logic leaks into it, making it a **tangle** and hard to test.
- It becomes a **single point of change/bottleneck** for all teams.

Use facades for genuinely complex subsystems, and keep them thin and cohesive.`,
        ],
        advanced: [
            `Keep it **thin and cohesive**:

- **Split by use case/domain** into several smaller facades (§OrderFacade§, §RefundFacade§, §ReportingFacade§) rather than one giant one.
- **No business rules inside**: facades only **orchestrate**; rules live in the subsystem/domain objects.
- Delegate to **use-case classes/services**, so each facade method is a few lines.
- Enforce **review rules** (size limits, one responsibility per facade), and remove methods that nobody calls.
- Expose only what clients genuinely need; let advanced users go to the subsystem directly.`,
            `Extract the **shared orchestration into reusable collaborators** (use-case or workflow classes, a "domain service"), and keep each facade as a **thin entry point** composing them:

- §OrderFacade§ and §RefundFacade§ both depend on **§PaymentService§, §InventoryService§** (the subsystem), and shared flows such as "reverse payment + restock" are put into a **common internal service** (§FulfilmentWorkflow§) that both facades call.
- Duplicate steps are placed in **private helper components** rather than copy-pasted.

So facades differ by **audience and API shape**, not by re-implementing orchestration.`,
            `An **API Gateway** is essentially a **Facade at the architecture level**: a single entry point that **hides the many microservices** behind one unified API, handling routing, aggregation (one call that fans out to several services), protocol translation, auth and rate limiting.

Both **simplify access to a complex system** and decouple clients from internal structure. Differences: a gateway is a **network component** with operational concerns (availability, scaling, security), often per client type (**BFF**), whereas the GoF Facade is typically an **in-process class**. Beware the same risk: the gateway becoming a god object.`,
        ],
        followUps: [
            `The Facade is the orchestrator, so it **owns the consistency of the workflow it coordinates**: if step 3 fails after steps 1 and 2 succeeded, it must **undo or compensate** (release inventory, refund) or surface a clear failure.

Options: implement **compensation steps** in the facade (or a delegated workflow/saga component), use a **transaction** if all steps share a resource, or move to an **orchestrator/saga** for distributed cases. Make steps **idempotent**, log the state, and decide a policy (retry, compensate, escalate). Subsystems shouldn't need to know about each other's failures.`,
            `Inject the subsystem dependencies through the **constructor** and supply **mocks/fakes** in the test:

~~~java
var facade = new OrderFacade(inventory, payment, shipping);   // all mocks
facade.placeOrder(order);
InOrder in = inOrder(inventory, payment, shipping);
in.verify(inventory).reserve(order);
in.verify(payment).charge(order);
in.verify(shipping).schedule(order);
~~~

Verify the **orchestration order and error handling** (e.g. payment fails → inventory released). The facade test doesn't need real subsystems; those have their own tests.`,
        ],
    }),

    "pattern-flyweight": a({
        beginner: [
            `- **Intrinsic state** is the **shared, context-independent** data stored **inside** the flyweight and the same for many objects (a tree's species name, texture and colour; a character's glyph shape).
- **Extrinsic state** is the **context-specific data that varies per use**, kept **outside** the flyweight and **passed in by the client** (a tree's position, a character's coordinates).

Splitting them lets many logical objects share a few heavy flyweights, saving memory.`,
            `Because a flyweight instance is **shared by many clients simultaneously**. If one client mutated shared state, **every other user would see the change** (a bug and a thread-safety problem). Intrinsic state must therefore be **immutable (set at construction, no setters)**, so sharing is safe without synchronisation and the same instance can be reused anywhere.`,
            `The **Flyweight Factory** **creates and manages flyweight instances**, ensuring they are shared: when a client asks for a flyweight with certain intrinsic state (§TreeType("oak", texture)§), the factory **returns the cached instance if one exists**, or **creates, caches and returns** a new one (typically a map keyed by the intrinsic state).

Clients never use §new§ directly, which guarantees uniqueness per intrinsic state.`,
        ],
        intermediate: [
            `§Integer.valueOf()§ uses a **cache of Integer objects for values -128 to 127** (a Flyweight): for values in that range it returns the **same cached instance**, so §==§ (reference comparison) is §true§. Outside the range (like 200) it creates a **new object each time** (the cache range is configurable but defaults there), so §==§ is usually §false§.

Lesson: always compare boxed values with **§equals()§**, never §==§. (Same idea in §Boolean.valueOf§, §Character.valueOf§, and string interning.)`,
            `Ask: **"is this data the same for many objects, and does it not depend on where/how the object is used?"**

- **Intrinsic (in the flyweight):** identical across instances, **immutable**, context-independent (texture, species, font glyph).
- **Extrinsic (pass in):** varies per usage or changes over time (position, owner, current state, size).

If a value is different for nearly every object, sharing saves nothing; keep it extrinsic. Measure to confirm that the shared portion is large relative to the per-object portion.`,
            `If a shared flyweight is **mutated**, **every client using it sees the change**, causing hard-to-trace bugs: all trees suddenly change colour, or one user's edit appears everywhere. In multi-threaded code it's also a **data race**.

Prevent it with **immutable intrinsic state** (final fields, no setters, no exposed mutable collections), defensive copies, and tests that assert flyweights can't be modified.`,
        ],
        advanced: [
            `Avoid a single global lock on every lookup:

- Use **§ConcurrentHashMap.computeIfAbsent(key, k -> create(k))§**: lock-free reads and per-bucket locking on creation, with **at-most-once creation per key**.
- Or a **double-checked** approach with **putIfAbsent** (accepting a rare duplicate creation, then discarding the loser).
- Use **per-key locks/stripes** for expensive creation, and keep creation **fast and side-effect free** inside §computeIfAbsent§.

Most lookups are hits, so reads dominate and scale well; only first creation of a key pays.`,
            `Flyweight pays off when **memory savings** (reduced allocation and GC pressure, better cache locality) exceed the **costs**: factory lookup time (hashing, map access, possible lock contention) and the complexity of passing extrinsic state.

Measure: **heap usage and GC time** with and without it (JFR, heap histograms), **throughput/latency** (JMH benchmarks on the lookup path), and object counts. If the number of objects is small or sharing ratio is low, or lookups sit on a hot path, the overhead may outweigh the benefit. Decide with numbers, not intuition.`,
            `Yes, a flyweight pool that **strongly references every flyweight it ever created can leak** memory, especially if keys are unbounded (user-provided strings, ever-growing combinations): entries are never garbage-collected.

Mitigations: **bound the cache with eviction** (LRU/size limits via Caffeine), use **§WeakReference§/§WeakHashMap§** (or §SoftReference§) so unused flyweights can be reclaimed, restrict the key space, and monitor the pool size.`,
        ],
        followUps: [
            `Position is **extrinsic** (different for every tree). Putting §(x, y)§ in the shared §TreeType§ would mean **all trees of that type share one position**, so all trees would appear at the same coordinates (and moving one would move them all), defeating the purpose. Alternatively you'd need a separate TreeType per tree, losing the memory savings entirely. The shared object must contain only state that's identical for every user.`,
            `- **Flyweight:** shares **immutable** objects to **reduce memory**: many references point to the same instance, and clients treat it as a read-only value; extrinsic state is passed in.
- **Object pool:** **recycles expensive mutable objects** (connections, threads, buffers) to avoid creation cost/GC churn: each object is **checked out by one client at a time, used, reset and returned**.

Flyweight = sharing concurrently, immutable, saves memory; Pool = exclusive reuse over time, mutable, saves creation cost.`,
        ],
    }),

    "pattern-proxy": a({
        beginner: [
            `Proxy provides a **surrogate/placeholder for another object to control access to it**. The proxy has the **same interface** as the real object, and can add behaviour around the access: lazy creation, access checks, caching, logging, remote communication, without clients changing.`,
            `1. **Virtual proxy:** **delays creating or loading an expensive object** until it's actually needed (lazy image loading).
2. **Protection proxy:** **checks permissions** before allowing access to the real object.
3. **Remote proxy:** **represents an object in a different address space/machine**, handling the network communication (RMI stubs, REST/gRPC clients).
4. **Smart (caching/logging) proxy:** adds housekeeping: **caching results**, reference counting, logging, locking or metrics.`,
            `Ideally **it can't**: the proxy **implements the same interface** as the RealSubject, so the client **uses both identically** and doesn't know which it holds. That transparency is the point (a client of a remote service calls methods as if local).

(Differences are visible only in behaviour: latency, access denials, lazy loading, or via reflection like §getClass()§.)`,
        ],
        intermediate: [
            `Both wrap an object behind the same interface, but the **intent differs**:

- **Decorator** **adds new behaviour/responsibilities** and is designed to be **stacked by clients** dynamically; the decorator is given the object to wrap.
- **Proxy** **controls access** to the object (lazy init, security, remote, caching), and typically **manages the lifecycle** of the real object itself (it may create it); the client typically **doesn't compose it**.

Structure is nearly identical; ask "am I enhancing what it does (Decorator) or controlling whether/how I reach it (Proxy)?"`,
            `§java.lang.reflect.Proxy§ creates at runtime a **class implementing the given interfaces**, whose every method call is routed to a single **§InvocationHandler.invoke(proxy, method, args)§**. Spring builds a proxy around your bean with a handler that does: **begin transaction → invoke the real method → commit or roll back (on exception)**.

So one generic handler provides transactional behaviour for **any interface** with no hand-written proxy class per interface. (For classes without interfaces, Spring uses **CGLIB** subclass proxies.)`,
            `**Race in lazy initialisation:** two threads may both see §realImage == null§ and **both create** the RealImage (double work, or inconsistent state), or one sees a **partially initialised** object.

Fixes: **synchronise** the initialisation (§synchronized§ method), **double-checked locking with a §volatile§ field**, the **holder idiom**, or use a thread-safe lazy primitive (§AtomicReference§ / §Supplier§ memoisation, e.g. §Suppliers.memoize§).`,
        ],
        advanced: [
            `Caching correctness hinges on **invalidation**:

- Use **TTLs** to bound staleness, plus **explicit invalidation** on writes (delete or update the cached entry when the underlying data changes).
- If the proxy is **the only path** to modify data, it can **invalidate on write** itself; otherwise subscribe to **change events** (CDC/pub-sub) to evict.
- Handle **concurrency** (a read repopulating stale data after an invalidation): use versions/ETags, short TTLs, or delete-after-write.
- Key the cache by **all inputs** that affect the result (user, parameters), and avoid caching errors or personalised data inappropriately.
- Provide metrics (hit ratio) and a bypass for debugging.`,
            `Put **cross-cutting transport and resilience concerns in the proxy**, keeping the real service logic separate:

- **Proxy:** serialisation/deserialisation, endpoint resolution/discovery, **timeouts, retries (idempotent only), circuit breaker, bulkheads**, authentication headers, correlation id propagation, error mapping to domain exceptions, metrics/tracing.
- **Real service call:** just the business operation on the server side.

The proxy implements the **same interface** as the remote service, so callers use it like a local object, while documenting that it can **fail or be slow** (declare checked/domain exceptions or return a Result), because "remote ≠ local".`,
            `Stacking proxies **multiplies behaviour and makes it order-dependent**: **cache in front of protection** can serve **cached data to users who aren't authorised** (leak); protection in front of caching is safe but misses reuse across users. Others: retry + circuit breaker ordering, duplicated logging, double transactions, and **harder debugging** (stack traces through many layers), plus **latency** from each layer.

Reason by **tracing a request through each layer** in order, decide which layer's decision is authoritative, **document and test** the intended order, and keep the number of layers small (or use a framework with explicit interceptor ordering).`,
        ],
        followUps: [
            `Without synchronisation, both threads may find §realImage == null§ and **each load the image**: duplicated expensive loading, and possibly the second assignment overwrites the first (resource waste, inconsistent instance, or double side effects). Worse, with no §volatile§/lock, a thread might see a **partially constructed** RealImage.

Fix with **synchronised/double-checked locking with §volatile§** (or a holder/lazy supplier), so exactly one thread loads and others wait for or reuse the result.`,
            `Inject a **mock/stub RealSubject** (and a fake user/permission) and test the **proxy's decision logic only**:

~~~java
Document real = mock(Document.class);
var proxy = new ProtectedDocument(real, currentUser("guest"));
assertThrows(AccessDeniedException.class, proxy::edit);
verifyNoInteractions(real);          // the real, expensive object was never touched
~~~

Also test the **allowed path**: verify delegation to the real subject. No expensive resources are needed because the real subject is replaced.`,
        ],
    }),
};
