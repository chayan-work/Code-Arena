import { a } from "./util";

// Model answers for the "Robust Code Design" module (immutability, exceptions,
// validation, DIP, testability, concurrency, extensibility, code quality).
// § = backtick, ~~~ = code fence.
export const answers = {
    "immutability": a({
        beginner: [
            `1. Declare the class **§final§** (so it can't be subclassed to add mutability), or use private constructors with factory methods.
2. Make **all fields §private final§**.
3. Provide **no setters** or any method that mutates state.
4. Set all fields **in the constructor**, and **validate** there.
5. **Defensively copy mutable inputs** in the constructor (§List.copyOf(items)§, §new Date(d.getTime())§).
6. **Don't leak mutable internals**: return copies or unmodifiable views from getters.
7. Don't let §this§ escape during construction.

"Changes" are made by returning **new instances** (§withX()§ methods).`,
            `§String§ is immutable by design because strings are used everywhere as **keys, identifiers, class names, file paths, URLs and credentials**:

- **Security:** a validated path or class name can't change after the check.
- **Hash caching and safe keys:** hashes are computed once; a mutable key would silently break §HashMap§ lookups.
- **String pool sharing:** literals can be safely shared, saving memory.
- **Thread safety** for free.

If strings were mutable, one holder could alter text that others rely on, creating subtle bugs, security holes, and the need for defensive copies everywhere.`,
            `**Defensive copying** means copying a **mutable object** when you **accept** it into your object (constructor/setter) and when you **return** it, so outside code keeps no live reference to your internal state.

§final§ only prevents **reassigning the reference**; it doesn't make the **object it points to** immutable. A §private final List<String> tags§ assigned from the caller's list can still be changed by the caller (§callerList.add("x")§), changing your "immutable" object. So: §this.tags = List.copyOf(tags);§ and return unmodifiable views.`,
        ],
        intermediate: [
            `Thread-safety problems arise from **concurrent mutation** or from reading **partially updated** state. An immutable object's state **never changes after construction**, so there is nothing to race on: any number of threads can read it at any time and always see the same consistent values.

Combined with the **JMM final-field guarantee** (safe publication of final fields after the constructor completes), it needs no locks, no §volatile§ and no defensive coordination. That makes immutables ideal for shared data, cache values, and message passing.`,
            `Use a **Builder** when the class has **many fields, several optional**, or complex validation, because:

- A telescoping constructor with 8+ parameters is unreadable and error-prone (§new User("a", null, null, true, 0, ...)§).
- Builders give **named, readable construction**, allow **optional/default values**, and perform **validation once in §build()§**, so the resulting immutable object is always valid.
- It avoids setters (so immutability is preserved).

For 2-3 required fields a plain constructor, a static factory or a **record** is simpler.`,
            `- **§Collections.unmodifiableList(list)§** returns an **unmodifiable *view*** of the original list: callers can't modify through the view, but **if someone changes the underlying list, the view changes too** (it's not a snapshot).
- **§List.copyOf(list)§** (Java 10+) makes an **independent immutable copy** (snapshot); later changes to the original don't show up.

It matters when you store a list passed by a caller: with §unmodifiableList§ the caller can still mutate the original and corrupt your "immutable" object. Use §copyOf§ for true immutability (and note: §List.copyOf§ rejects nulls and doesn't deep-copy elements).`,
        ],
        advanced: [
            `The JMM guarantees that **a thread that sees a reference to an object will also see the correct values of its §final§ fields** (as set at the end of the constructor), and anything those final fields reference (reachable via them), *without synchronisation*, via a "freeze" at the end of the constructor.

Condition: **the object must be properly constructed: §this§ must not escape** (be published to another thread, registered as a listener, or stored in a static field) **before the constructor finishes**. And all fields should be §final§ for the guarantee (non-final fields get no such guarantee). Objects referenced via finals must not be modified after construction for the "reachable" guarantee to be meaningful.`,
            `Use **persistent (structurally shared) data structures**: each "update" produces a new version that **shares most of its structure** with the old one, so updates cost **O(log n)** (e.g. HAMT/tries/finger trees) rather than O(n).

In Java: libraries such as **Vavr**, **PCollections**, **Paguro**, or Scala/Clojure collections. Alternatives: a **builder/transient** phase for bulk mutation then freeze; **copy-on-write** (§CopyOnWriteArrayList§) if reads dominate and writes are rare; or rethink whether it should be immutable at all. Measure before choosing.`,
            `**Records** (Java 16+) give a **concise immutable data carrier**: §private final§ fields, canonical constructor, accessors, §equals/hashCode/toString§ auto-generated, and the class is implicitly §final§.

What they **don't** give automatically:
- **Deep immutability:** a record holding a §List§ or §Date§ still exposes/holds a **mutable object**. You must defensively copy in a **compact constructor** (§tags = List.copyOf(tags);§) and avoid exposing mutable components.
- **Validation:** add it in the compact constructor.
- **Inheritance flexibility** (records can't extend classes) and private-state hiding (components are the public API).`,
        ],
        followUps: [
            `Copy **both levels** (and make inner lists immutable too):

~~~java
Map<String, List<String>> copy = new HashMap<>();
for (var e : input.entrySet()) copy.put(e.getKey(), List.copyOf(e.getValue()));
this.attributes = Collections.unmodifiableMap(copy);   // or Map.copyOf(copy)
~~~

A shallow §Map.copyOf(input)§ would still share the **inner mutable lists** with the caller. Strings are immutable, so the keys/leaf values are safe. Also return only the unmodifiable map from the getter.`,
            `Because immutable objects can **never change**, they are **safe to cache and share across requests and threads** with no defensive copying, no locking and no staleness concerns for the object itself (only for whether it's still the latest version).

You can cache by key with confidence (§ConcurrentHashMap§, Caffeine), hand the same instance to many callers, and use them as map keys. To "update", create a **new** Event and replace the cache entry; invalidation and TTL then handle freshness, not mutation hazards.`,
        ],
    }),

    "exception-handling": a({
        beginner: [
            `- **Checked exceptions** (subclasses of §Exception§ excluding §RuntimeException§) must be **caught or declared** (§throws§); the compiler enforces it. They model **recoverable, expected conditions** outside the program's control.
- **Unchecked exceptions** (§RuntimeException§, §Error§ and their subclasses) are **not enforced** by the compiler; they typically indicate **programming errors** (null, bad arguments, illegal state) or unrecoverable system failures.`,
            `- **Checked:** §IOException§, §SQLException§, §FileNotFoundException§, §InterruptedException§.
- **Unchecked:** §NullPointerException§, §IllegalArgumentException§, §IllegalStateException§, §IndexOutOfBoundsException§, §ArithmeticException§ (and §Error§ types like §OutOfMemoryError§).`,
            `try-with-resources **guarantees that every resource is closed** (in reverse order), whether the block completes normally or throws, and it handles the tricky cases correctly:

- If both the body and §close()§ throw, the **body's exception is the primary one** and the close exception is attached as **suppressed** (with plain try/finally, a finally-block exception **replaces and hides** the original).
- If opening the second resource fails, the first is still closed.
- No nested try/finally boilerplate or forgotten §close()§.`,
        ],
        intermediate: [
            `A practical guideline:

- Make it **checked** only if **callers can realistically recover** and you *want* the compiler to force them to consider it (e.g. an expected business outcome like §InsufficientFundsException§ in an API where handling is mandatory).
- Make it **unchecked (RuntimeException)** for **programming errors, violated preconditions, and failures callers can't meaningfully handle** (the default for most modern code, and the Spring style).

Also consider the layer: wrap low-level checked exceptions (§SQLException§) in domain-specific unchecked ones at boundaries, so signatures aren't polluted with implementation details.`,
            `An empty catch **swallows the exception**: the error vanishes with **no log, no recovery and no signal**, so the program continues in an **unknown, probably corrupt state**, and the failure resurfaces later, far from its cause, impossible to debug. It "fixes" the crash only by hiding it.

Catching **§Exception§** is also too broad (catches unrelated bugs, even interrupts). Do instead: catch **specific** exceptions, **handle** (retry, fallback, translate), or **log and rethrow/wrap**; if you truly intend to ignore, comment why and log at debug.`,
            `**Exception chaining** (§new ServiceException("charge failed", cause)§) preserves the **original exception and its full stack trace** as the *cause*, while adding **context at the current abstraction level** (what operation failed, which order).

In production the logs then show **"Caused by:" chains** from the high-level failure down to the real root cause (a socket timeout in the DB driver) with line numbers. Without the cause you only get a generic message and lose the root cause, making incidents slow to diagnose.`,
        ],
        advanced: [
            `Functional interfaces (§Function§, §Consumer§...) **don't declare checked exceptions**, so a lambda body can't throw them: §stream.map(path -> Files.readString(path))§ **doesn't compile** because §readString§ throws §IOException§.

Workarounds:
- **Wrap** in an unchecked exception inside the lambda (§UncheckedIOException§): simple but verbose.
- A small **helper** that converts a throwing function into a normal one (a "ThrowingFunction" adapter / library like Vavr's §Try§).
- Return **Result/Either/Optional** instead of throwing.
- Use a regular **for-loop** when handling is complex.

It's one reason many modern APIs prefer unchecked exceptions.`,
            `Treat the cache as an **optimisation, not a dependency**: **fail open to the source of truth** and degrade.

~~~java
Value get(Key k) {
    try {
        Value v = cache.get(k);
        if (v != null) return v;
    } catch (CacheException e) {
        metrics.cacheError(); log.warn("cache unavailable, using DB", e);
    }
    Value v = db.load(k);
    try { cache.put(k, v); } catch (CacheException ignored) { /* best effort */ }
    return v;
}
~~~

Add a **short timeout**, a **circuit breaker** (stop calling the failing cache for a while), metrics/alerts, and protect the DB from the sudden load (rate limit, request coalescing). The service remains correct, just slower.`,
            `Create a **small hierarchy under a common base**, and keep HTTP concerns out of modules:

~~~java
abstract class OrderException extends RuntimeException {  // carries errorCode, safe message
    abstract ErrorCode code();
}
class ValidationException extends OrderException { /* 400 */ }
class NotFoundException   extends OrderException { /* 404 */ }
class ConflictException   extends OrderException { /* 409 */ }
class PaymentDeclinedException extends OrderException { /* 402/422 */ }
class DependencyUnavailableException extends OrderException { /* 503 */ }
~~~

Each module throws **domain exceptions** (with machine-readable error codes); the **API layer has one §@ControllerAdvice§** that maps the base type/categories to HTTP status and a **consistent error body** (code, message, correlation id), logging unexpected ones at error level and converting anything else to a generic 500 without leaking internals.`,
        ],
        followUps: [
            `Add a **field and getter on the exception subclass** (and keep the existing constructors), **without changing the type hierarchy**:

~~~java
class PaymentDeclinedException extends OrderException {
    private final DeclineReason reason;   // enum e.g. INSUFFICIENT_FUNDS, CARD_EXPIRED
    PaymentDeclinedException(String msg, DeclineReason reason) { super(msg); this.reason = reason; }
    DeclineReason getReason() { return reason; }
}
~~~

Existing §catch (PaymentDeclinedException e)§ blocks keep compiling and working; new code can call §getReason()§. Keep the old constructor (with a default reason like §UNKNOWN§) for backward compatibility.`,
            `- **Caller-bug paths (§IllegalArgumentException§):** test that **invalid input** (negative amount, null card) **throws immediately** and that **no side effects occur** (gateway never called). Typically simple parameterised tests of preconditions.
- **Business-condition paths (§PaymentDeclinedException§):** these are **expected outcomes**, so stub the gateway to decline and assert the **exception type and its reason code**, that the order is **not marked paid**, and that the caller-visible behaviour (retry prompt, status) is correct, i.e. behaviour and state, not only that "something threw".`,
        ],
    }),

    "validation-and-error-handling": a({
        beginner: [
            `- **Boundary validation** checks **untrusted external input** (HTTP requests, messages, files, user input) **as it enters the system**: format, required fields, ranges, size. It protects the system from garbage and attacks and produces user-friendly errors.
- **Deep validation inside business logic** enforces **domain invariants and rules** that must always hold regardless of the caller (balance can't go negative, state transitions are legal).

Both are needed: validate at the boundary for **input shape**, and enforce **invariants in the domain model** so internal callers can't violate them either.`,
            `§Optional<T>§ communicates, **in the type**, that a value **may be absent** and forces the caller to **deal with absence explicitly** (§orElse§, §orElseThrow§, §map§, §ifPresent§). A nullable §T§ gives no such signal: the possibility of null is hidden, callers forget to check, and you get **§NullPointerException§** at runtime.

Use §Optional§ mainly for **return values** (not fields or parameters), and don't call §get()§ blindly.`,
            `A consistent error response should include:

1. A **machine-readable error code/type** (§VALIDATION_FAILED§, §ORDER_NOT_FOUND§) clients can branch on.
2. A **human-readable message** (safe, without internals).
3. **HTTP status** (consistent with the code) and, for validation, **field-level details** (field, reason).
4. A **correlation/trace id** and timestamp for support and debugging.

(Following **RFC 7807 Problem Details**: §type§, §title§, §status§, §detail§, §instance§.) Never include stack traces or sensitive data.`,
        ],
        intermediate: [
            `Prefer **Result/Either** when the failure is an **expected, frequent, domain outcome** (validation failed, payment declined, parse error) rather than exceptional, and you want:

- Callers to be **forced to handle** it explicitly **without** the cost and control-flow jumps of exceptions.
- Failures to **compose cleanly** in functional pipelines (§map/flatMap§), including inside lambdas where checked exceptions don't work.
- To carry **structured error data** and return **multiple errors**.

Use exceptions for **truly exceptional/unrecoverable** situations and for propagating through many layers cheaply. Be consistent within a codebase.`,
            `1. Annotate the request DTO (§@NotNull§, §@Size(min=3)§, §@Email§) and mark the controller parameter with **§@Valid§** (or §@Validated§).
2. When Spring MVC **binds the request body** to the DTO, it calls the **Bean Validation (Hibernate Validator) §Validator§**.
3. If constraints are violated, it throws **§MethodArgumentNotValidException§** (or §ConstraintViolationException§ for method-level validation) **before the controller body runs**.
4. A **§@ControllerAdvice§ exception handler** turns it into a **400 response** with field errors.

The annotations are declarative metadata; the framework enforces them via proxies/argument resolvers.`,
            `A §null§ return **conflates "not found" with other states and hides the possibility** from the signature; callers forget to check and hit NPEs later, often far from the cause. §Optional<T>§ makes "may be absent" **explicit** and forces handling (§orElseThrow(() -> new NotFoundException(...))§), reads clearly in call chains, and can't be accidentally ignored.

(It's also why Spring Data's §findById§ returns §Optional§.) Keep §null§ out of public APIs as a rule.`,
        ],
        advanced: [
            `Don't fail-fast on the first problem: **collect violations** and report them together.

- Use **Bean Validation**, which by default evaluates **all constraints** and returns a **set of violations**; map them to a list of {field, code, message} in one **400 response**.
- For custom/business validation, build a **validator that accumulates errors** into a §ValidationResult§ (a list of errors) instead of throwing on the first; run all independent validators (in parallel or sequence), then decide.
- Use a **Notification pattern**: validators append to a notification object; check §hasErrors()§ at the end.

Return a **consistent structure** (field paths, error codes) so clients can show every issue at once.`,
            `**Single-field constraints** (§@NotNull§, §@Size§, §@Min§, §@Pattern§) check one value in isolation. They can't express **relationships between fields** (§endDate > startDate§, "either email or phone required") or **rules requiring other data** (unique username in the DB, stock availability).

Draw the line: Bean Validation annotations for **shape/format**; a **custom class-level constraint validator** (§@ValidDateRange§) for **cross-field rules on the same object**; and **domain/service-level checks** for rules needing state or collaborators (uniqueness, permissions), enforced in the domain model/use case with domain exceptions.`,
            `Don't rely on the controller's validation: **every entry point is a trust boundary**. If the same service method can be reached by an already-validated HTTP request and an **unvalidated queue message**, then:

- Put the **essential invariants inside the domain/service** (constructors, domain methods) so they hold **regardless of the caller**.
- Validate **at each boundary** (a message consumer validates payload schema/values, sends bad ones to a DLQ).
- Use **types/value objects** (§Email§, §PositiveAmount§) that can't be constructed invalid, so validation happens once and travels with the data.
- Don't assume "upstream already checked".`,
        ],
        followUps: [
            `Evolve the shape **additively**, keeping the existing fields: return stable **error codes** (and the current §message§) and add **optional new fields**, e.g. a **§params§ map** or a **§clientHints§/§messageKey§** so each client formats/localises its own text.

~~~json
{ "field": "email", "code": "EMAIL_INVALID", "message": "Invalid email", "params": {"max": 100} }
~~~

Older clients ignore unknown fields; new clients render from the **code + params** (or use content negotiation / a client-type header if messages must differ). Never repurpose existing fields.`,
            `- **§Optional<User>§ version:** test both branches of the **normal flow**: present → returns the user; absent → returns §Optional.empty()§, and the **caller's handling** (§orElseThrow§, default). No exception handling needed in the test.
- **§UserNotFoundException§ version:** use §assertThrows§ to verify the **exception type/message/code** for the missing case, and verify the happy path separately; also test callers that **catch** it.

Optional makes absence an ordinary return value (easier, branch-based tests); exceptions make it a control-flow event (tests assert on thrown types).`,
        ],
    }),

    "dependency-inversion": a({
        beginner: [
            `1. **Constructor injection:** dependencies passed through the constructor (preferred).
2. **Setter injection:** passed through setter methods after construction (for optional dependencies).
3. **Field injection:** the container sets annotated fields directly (§@Autowired private Foo foo;§) via reflection (discouraged).

(Spring also allows method/parameter injection and interface injection styles.)`,
            `A §final§ field must be **assigned exactly once, during object construction** (in the constructor or initializer). With **constructor injection** the dependency arrives as a constructor argument and is assigned there, so it can be §final§ (immutable, always set).

**Field injection** sets the field **after** the object is created, via reflection, so the field can't be assigned in the constructor and therefore can't be §final§; the object also exists briefly in a half-initialised state, with dependencies possibly null.`,
            `The **composition root** is the **one place in the application (usually the entry point / config)** where the **object graph is assembled**: concrete classes are instantiated and wired together via constructors. Everything else depends only on abstractions and never calls §new§ on collaborators. In Spring it's the configuration (the container); in a plain app it's §main()§.`,
        ],
        intermediate: [
            `Spring recommends constructor injection because it:

- Enables **immutability** (§final§ fields) and guarantees a **fully initialised object** (no null dependencies, no half-built state).
- Makes **required dependencies explicit** in the signature; the app **fails at startup** if one is missing or circular.
- Makes classes **easy to unit test** without Spring (just call the constructor).
- Reveals **design smells**: too many constructor parameters signals the class has too many responsibilities.
- Avoids reliance on reflection and container internals; the class works outside Spring.`,
            `With **constructor injection**, a test simply passes **mocks/fakes** to the constructor: no container, no reflection:

~~~java
var service = new NotificationService(new FakeEmailSender(), new FakeSmsSender());
~~~

With **field injection** the fields are private and set by the container, so tests need **reflection hacks, §@InjectMocks§ magic or a Spring context** (slow), and you can accidentally leave a dependency unset and get an NPE at runtime. Constructor injection makes the dependencies visible and the test fast.`,
            `Both avoid hard-coding concrete classes, but:

- **Dependency Injection:** collaborators are **pushed in from outside** (constructor), so the class **declares its dependencies in its signature** and doesn't know about the container.
- **Service Locator:** the class **pulls** dependencies by asking a global registry (§ServiceLocator.get(PaymentService.class)§). Dependencies are **hidden** (not in the signature), the class is coupled to the locator, failures appear at **runtime**, and testing requires configuring the locator.

DI is preferred: it keeps dependencies explicit, testable and framework-independent.`,
        ],
        advanced: [
            `With **constructor injection**, Spring must construct A before B and B before A, which is impossible, so during startup it **detects the cycle** and fails fast with a **§BeanCurrentlyInCreationException§** ("Requested bean is currently in creation: is there an unresolvable circular reference?") naming the beans involved.

With **field/setter injection**, Spring can instantiate both objects first and then inject references (using early/partially-initialised singletons via its three-level cache), so the cycle **silently works** (older versions) and the design flaw goes unnoticed. (Boot 2.6+ prohibits it by default.) Constructor injection surfaces the problem early; the fix is to break the cycle (extract a third class, use events).`,
            `The wiring belongs in **one place at the entry point (§main§, or a dedicated §ApplicationFactory§/§Main§ assembler class)**, not scattered in business classes:

~~~java
public static void main(String[] args) {
    // composition root
    OrderRepository repo = new FileOrderRepository(Path.of(args[0]));
    ReportFormatter formatter = new CsvFormatter();
    ReportService service = new ReportService(repo, formatter);
    new CliApp(service).run(args);
}
~~~

Only §main§ knows the concrete classes; §ReportService§ and §CliApp§ depend on interfaces/constructors only. Swap implementations by changing that one place (or by env/config).`,
            `Setter injection fits when:

- The dependency is **truly optional** or has a **sensible default** and may be changed later (a configurable §Strategy§).
- You must **resolve circular references** that can't be redesigned (a last resort; prefer redesigning).
- A **framework requires it** (some JavaBeans-style config, or classes instantiated by frameworks that need a no-arg constructor).
- The object must be **reconfigurable** at runtime.

For a *required* dependency, constructor injection is almost always better, and it is rarely correct to prefer a setter, because it permits the object to exist in an invalid state.`,
        ],
        followUps: [
            `Inject required collaborators via the **constructor** and the **optional** one via **setter injection** (or §Optional<PushNotificationSender>§/§ObjectProvider<T>§ in Spring), with a safe default when absent:

~~~java
@Autowired(required = false)
void setPushSender(PushNotificationSender push) { this.push = push; }
// or constructor: NotificationService(EmailSender e, SmsSender s, Optional<PushNotificationSender> p)
~~~

The service then checks §push.isPresent()§ before using it. Alternatively use a **Null Object** (§NoOpPushSender§) so no checks are needed.`,
            `Construct the service **without** the optional sender (null/empty/no-op) and assert it still works and doesn't throw:

~~~java
var service = new NotificationService(email, Optional.empty());   // sms omitted
service.notify(user, "hi");
verify(email).send(any());               // other channels still used
~~~

Also test the case **with** the sender present (it's invoked), and that nothing calls a null reference. A **Null Object** implementation makes this test trivial and avoids branching in the service.`,
        ],
    }),

    "testability-and-unit-testing": a({
        beginner: [
            `- **Arrange:** set up the **objects, data and test doubles** needed.
- **Act:** perform the **single action** under test (call the method).
- **Assert:** **verify the outcome** (return value, state change, interaction).

It keeps tests structured and readable: each test has one clear action and an obvious expected result. Separate the three sections visually.`,
            `- A **stub** provides **canned answers** to calls so the code under test can proceed (§when(repo.find(1)).thenReturn(user)§). You assert on the **result/state** of the system under test.
- A **mock** also **records interactions**, and you **verify** them (§verify(emailSender).send(msg)§). You assert on **behaviour**: that a call was made.

(In Mockito one object can be both; a **fake** is a lightweight working implementation like an in-memory repository.)`,
            `The **testing pyramid** reflects cost and feedback speed: **unit tests** are **fast, cheap, stable and precise** (pinpoint failures), so you can have thousands. **Integration tests** are slower and need more setup; **end-to-end** tests are the **slowest, most brittle, hardest to debug** and expensive to maintain.

So you put most coverage at the base (units), fewer at the middle (integration of components) and only a handful of critical user journeys on top, an inverted pyramid ("ice-cream cone") means slow, flaky suites.`,
        ],
        intermediate: [
            `You need a **mock** when the **interaction itself is the behaviour** you must prove: e.g. "when an order is placed, the **confirmation email is sent exactly once**", or "when payment fails, **the inventory is not reserved**" (verify never called). There is no return value to assert; the observable outcome is the **call to a collaborator** (an email, an event published, an audit log).

A stub is enough when you only need to **feed data** to the code and check its returned result.`,
            `Hard-coding §new ConcreteDependency()§ inside a class means a test **can't replace it with a fake**: the real dependency (DB, HTTP client, email, clock) runs in every test, making tests **slow, nondeterministic, environment-dependent and unable to simulate failures** (timeout, declined payment).

Fix: **inject the dependency** (constructor) through an interface so tests pass a stub/mock/fake, the core idea of Dependency Inversion and the reason DI improves testability.`,
            `Over-verifying every call (including **incidental ones**) **couples tests to the implementation**: any refactor that changes the *how* (call order, extra logging call, internal helper) breaks tests even though behaviour is unchanged (**brittle tests**), discouraging refactoring and producing noise.

Guideline: **assert on outcomes/state wherever possible**; use §verify()§ only for **meaningful side effects** (the interactions that *are* the requirement), and use §verifyNoMoreInteractions§ sparingly.`,
        ],
        advanced: [
            `Inject time through an interface and a **fake you control**:

~~~java
interface Clock { Instant now(); }                     // or java.time.Clock

class FakeClock implements Clock {
    private Instant now;
    FakeClock(Instant start) { this.now = start; }
    public Instant now() { return now; }
    void advance(Duration d) { now = now.plus(d); }
}

@Test void couponExpires() {
    var clock = new FakeClock(Instant.parse("2025-01-01T00:00:00Z"));
    var coupon = new Coupon(clock, Duration.ofDays(7));
    assertTrue(coupon.isValid());
    clock.advance(Duration.ofDays(8));
    assertFalse(coupon.isValid());
}
~~~

No sleeping, no static mocking; tests are instant and deterministic. (§java.time.Clock.fixed/offset§ also work.)`,
            `Decide by **what the test must prove and what it needs to be realistic**:

- **Unit:** pure logic or one class with collaborators faked; fast; most business rules.
- **Integration:** verifies **real collaboration with infrastructure**: SQL queries/mappings, serialisation, framework wiring, messaging, transactions (Testcontainers).
- **End-to-end:** a few **critical user journeys** across the whole deployed system.

Ask "**what could break that a lower-level test wouldn't catch?**" Push assertions as **low in the pyramid as possible**, and add higher-level tests only for integration risk.`,
            `Introduce a **seam you own**: wrap the third-party final class behind **your own small interface** (the **Adapter/Wrapper**), and make your code depend on that interface:

~~~java
interface PaymentClient { Receipt charge(Money m, Card c); }
class StripePaymentClient implements PaymentClient { /* delegates to final Stripe class */ }
~~~

Unit tests use a **hand-written fake/stub** of §PaymentClient§ (no bytecode tricks), and a few **integration/contract tests** exercise the real adapter against the library's sandbox. This keeps the third-party API from leaking into your core, which is a better design anyway.`,
        ],
        followUps: [
            `Add a **separate, focused test** for the audit behaviour instead of piling assertions into the existing ones: arrange the same scenario and **verify only the audit interaction** (§verify(audit).record(argThat(e -> e.orderId().equals(id))))§), using **argument matchers on relevant fields** only.

Don't use §verifyNoMoreInteractions§ on unrelated mocks. Keep existing tests as they are (they remain valid); the new one documents the new requirement. Alternatively, use a **fake audit log** and assert on its recorded entries.`,
            `A **fake** (a working in-memory implementation) lets tests assert on **resulting state** (stock after ordering) instead of **how** the service called the repository, so tests aren't coupled to internal call sequences. You can **refactor §OrderService§'s internals** (reorder calls, batch queries) and tests stay green if the behaviour is unchanged.

Mocks encode the interaction script, so refactors often break them. Hence higher confidence and lower maintenance with fakes for stateful collaborators (repositories); keep mocks for pure side-effect checks. Verify the fake matches the real repository with shared **contract tests**.`,
        ],
    }),

    "concurrency-and-thread-safety": a({
        beginner: [
            `A **race condition** is when the result depends on the **timing/interleaving** of threads accessing shared state. §count++§ looks atomic, but it's three steps: **read** count, **add 1**, **write** it back. Two threads can both read 5, both write 6: **one increment is lost** (expected 7).

~~~
T1: read 5       T2: read 5
T1: write 6      T2: write 6   // lost update
~~~

Fix: §AtomicInteger.incrementAndGet()§, §synchronized§, a lock, or avoid shared mutable state.`,
            `§synchronized§ guarantees, for code guarded by the **same monitor (lock object)**:

- **Mutual exclusion:** only **one thread at a time** executes any block synchronised on that lock.
- **Visibility / happens-before:** changes made inside by one thread are **visible to the next thread** that acquires the same lock (release → acquire), including memory writes.

It does **not** make unsynchronised code safe: all accesses to the shared state must use the **same lock**, and it doesn't prevent deadlocks or guarantee fairness.`,
            `- A plain **§Queue.add()/remove()§** (non-blocking, e.g. §LinkedList§, §ArrayDeque§) is **not thread-safe**, and §remove()§ on empty throws §NoSuchElementException§ (§add§ on a bounded full queue throws §IllegalStateException§).
- **§BlockingQueue.put()§** **blocks** the producer when the (bounded) queue is **full**, and **§take()§** **blocks** the consumer when it's **empty**, until space/an element is available. It's **thread-safe** and gives natural **back-pressure** for producer-consumer designs without manual wait/notify.`,
        ],
        intermediate: [
            `Use **AtomicInteger/LongAdder** for a **single shared counter** (or a single variable): it uses **lock-free CAS**, is simpler, avoids blocking and is usually faster at low/medium contention (§LongAdder§ is better at very high contention).

It's **insufficient** when you need to update **multiple variables together** (an invariant across fields), or a **check-then-act sequence** that must be atomic as a whole (§if (count < max) count++§ with other state): atomics make each operation atomic, not the combination. Then use **§synchronized§/locks** (or an immutable-state CAS on a single reference).`,
            `**Coffman conditions** (all four must hold for deadlock):

1. **Mutual exclusion:** resources are held exclusively.
2. **Hold and wait:** a thread holds a lock while waiting for another.
3. **No preemption:** locks can't be forcibly taken away.
4. **Circular wait:** a cycle of threads each waiting for a lock held by the next.

**Consistent lock ordering** breaks **circular wait** (everyone acquires locks in the same global order, so no cycle can form). §tryLock§ with timeouts breaks hold-and-wait/no-preemption.`,
            `§Collections.synchronizedMap(new HashMap<>())§ wraps every method in **one single lock** (the whole map), so **all operations serialise**: readers and writers block each other, creating a bottleneck under contention. Compound actions (iteration, check-then-put) still need external synchronisation.

§ConcurrentHashMap§ uses **fine-grained concurrency**: lock-free reads, **CAS for empty buckets**, and locking only the **single bucket** being updated, so many threads operate in parallel. It also provides **atomic compound operations** (§putIfAbsent§, §compute§, §merge§) and **weakly consistent iterators** (no ConcurrentModificationException).`,
        ],
        advanced: [
            `Keep **map lookup and eviction order consistent under one atomic structure**:

~~~java
class BoundedCache<K, V> {
    private final int max;
    private final Map<K, V> map = new LinkedHashMap<>(16, 0.75f, false);   // insertion order
    BoundedCache(int max) { this.max = max; }

    synchronized V get(K k) { return map.get(k); }
    synchronized void put(K k, V v) {
        map.put(k, v);
        if (map.size() > max) {                       // evict oldest atomically with insert
            var it = map.keySet().iterator();
            it.next(); it.remove();
        }
    }
}
~~~

The **race to avoid** is separate "check size → remove oldest" steps done outside the same lock. If you need more throughput use a library (Caffeine) or stripe locks; with §ConcurrentHashMap§ alone, size-check-then-evict is a **check-then-act race**, so serialise the eviction path (a lock around put+evict, or a single eviction queue guarded by one lock).`,
            `The JMM guarantees that **§final§ fields are safely visible** to any thread that obtains a reference to the object **after construction completes**, thanks to a "**freeze**" at the end of the constructor that orders those writes before publication of the reference (provided §this§ didn't escape). Reachable objects through final fields are also visible as of that moment.

If the object's state **never changes afterwards**, there are no later writes that could be partially seen or reordered: no data race is possible, so no happens-before edges (locks/volatile) are needed. Immutability therefore removes the cause of races at the **memory-model level**, not just conveniently.`,
            `Look for **lock-ordering inconsistencies** by reading the code:

1. **Inventory every place that acquires ≥2 locks** (nested §synchronized§, §lock()§ inside §lock()§, calling a synchronised method while holding another lock).
2. Write down the **order in each path** and look for **A→B in one place, B→A in another** (a cycle), including through **method calls into other classes** and callbacks ("alien methods" invoked while holding a lock).
3. Check **dynamic ordering** (e.g. transferring between two accounts: lock order depends on arguments; fix by ordering by id).
4. Look for **missing timeouts** (§tryLock§), lock-holding during **blocking I/O**, and static analysis (SpotBugs, ErrorProne) / lock-order annotations.
5. Prefer designs with a single lock or no locks.`,
        ],
        followUps: [
            `Don't call the external audit service **inside** the §compute()§ function: it runs **while the bucket lock is held**, blocking other updates to that bucket (and can deadlock or slow everything down).

Instead **decide inside, act outside**: do the atomic stock update in §compute()§ and **return a result** (reserved yes/no and details); **after** it returns (lock released), **emit the audit event**, ideally **asynchronously** via a queue/outbox so audit failures or latency don't affect reservation.

~~~java
Reservation r = stock.compute(sku, (k, s) -> /* atomic decrement */);
auditQueue.offer(new AuditEvent(sku, qty));   // outside the lock
~~~`,
            `Make the concurrent scenario **explicit and deterministic**:

- Use an **ExecutorService** with N threads and a **§CountDownLatch§ start gate** so all threads call §reserve()§ at once, then wait for completion.
- Set initial stock to K and have N > K threads each try to reserve 1; **assert exactly K succeed** and **final stock = 0** (never negative).
- Repeat many iterations (and use tools like **jcstress** or §RepeatedTest§) since races are probabilistic.
- Also unit-test the single-threaded logic separately.

No test can prove absence of races, but this stress test catches typical oversell bugs, and it should pass reliably only if the design is atomic.`,
        ],
    }),

    "extensibility-and-maintainability": a({
        beginner: [
            `- **Extensibility:** how easily you can **add new behaviour or features** without rewriting existing code (new payment method, new report format).
- **Maintainability:** how easily the code can be **understood, debugged, fixed and modified** over its lifetime by people other than the author.

They overlap, but extensibility is about **adding**, maintainability about **living with** code (readability, tests, low coupling, clear structure). Over-engineering for extensibility can hurt maintainability.`,
            `**Technical debt** is the **implied cost of future rework** caused by choosing a quick, easy solution now instead of a better one: like **borrowing money**. You get speed now (the loan) but pay **interest** later (slower changes, more bugs) until you pay down the **principal** (refactor).

Some debt is a deliberate, sensible trade-off (ship by the deadline); unmanaged debt compounds until every change is slow and risky. Track it, know the interest rate, and repay the costly parts.`,
            `Refactoring changes structure **without changing behaviour**, so you need a way to **prove behaviour didn't change**. An **automated test suite** gives fast, repeatable feedback after every small step: green means safe, red means you broke something and exactly where.

Without tests, refactoring old code relies on hope and manual testing; developers become afraid to touch it, and debt grows. Tests are the **safety net** that makes continuous improvement possible.`,
        ],
        intermediate: [
            `**Rule of three:** the **first** time you write something, just write it; the **second** time you see similar code, **tolerate the duplication**; on the **third**, **refactor into an abstraction**.

It avoids **premature abstraction**: with only one or two examples you can't know **what actually varies**, so the abstraction is often wrong (wrong parameters, flags, awkward inheritance) and costs more than the duplication. Three examples reveal the real pattern.`,
            `**Bump the version** only for a **breaking change** (consumers must change: removed/renamed/retyped fields, changed semantics, new required inputs). Follow semver for libraries: major for breaking, minor for backward-compatible additions, patch for fixes.

**Unnecessary** for **additive, backward-compatible** changes (new optional fields/endpoints, bug fixes, performance); churning versions forces clients to migrate for nothing and multiplies what you maintain. Prefer evolving compatibly and use deprecation windows.`,
            `- **Deliberate debt:** a **conscious, informed decision** ("we know this is a shortcut; we'll ship now and fix next sprint"), documented with a plan. It's a rational trade-off.
- **Inadvertent debt:** arises from **lack of knowledge or care**: poor design the team didn't recognise at the time, evolving requirements, or "we didn't know better". It is discovered later ("now we know how we should have done it").

Deliberate debt is manageable if tracked and repaid; inadvertent debt is reduced by learning, reviews and refactoring.`,
        ],
        advanced: [
            `Ask for **evidence of real variation**:

- Is there **more than one concrete need today** (a second implementation, a known upcoming requirement with an owner/date), or only "someone might want…" (speculation)?
- Does the extension point sit on a **known volatile boundary** (external providers, regulations, pricing rules) rather than arbitrary code?
- What's the **cost** (complexity, indirection, tests) vs the cost of adding it later (usually low in a well-tested codebase)?
- Can we implement **the simple version now** and refactor when the second case arrives?

If the answers are speculative, it's **premature generalisation (YAGNI)**; if variation is real and cheap to support, accept it.`,
            `Make the code **safe to change** first:

1. **Write characterisation tests** that capture **current behaviour** (even if it's wrong), through the class's public API or at a higher level (golden master/approval tests).
2. Find **seams** (places to substitute behaviour) and apply **small, safe refactorings** (extract method, rename, introduce an interface, break dependencies) in tiny commits, running tests each time (Michael Feathers' approach).
3. **Isolate the area** you'll change by extracting the part you need into a new, well-tested class.
4. Add the **new feature with tests (TDD)** in the clean area.
5. Don't refactor everything; improve only what you touch ("boy-scout rule").`,
            `- **Internal service (you control all consumers):** you can make **breaking changes** with **coordinated releases**, use **expand/contract** quickly, rely on **shared contract tests**, and often avoid formal versions (deploy provider and consumers together or in order). Consumers are discoverable via tracing/code search.
- **Public API (unknown consumers):** you **can't force upgrades**, so you need **explicit versioning**, strong **backward compatibility**, long **deprecation/sunset policies**, documentation, change communication, usage telemetry, and careful additive evolution.

The cost of a break scales with how many consumers you don't control.`,
        ],
        followUps: [
            `Don't add retry to the shared interface (that forces every channel to care). Use **composition/decoration**: keep §NotificationChannel§ as is (§send()§), and wrap SMS in a **§RetryingChannel§ decorator** (Decorator pattern) configured with its own policy:

~~~java
NotificationChannel sms = new RetryingChannel(new SmsChannel(), RetryPolicy.exponential(5));
NotificationChannel email = new EmailChannel();    // unchanged
~~~

Only the SMS wiring changes; existing implementations don't change, and the retry policy is reusable and testable on its own (Open/Closed + Interface Segregation).`,
            `Treat debt like an **investment decision**: quantify **interest** and **risk** versus the **cost to repay**.

- **Interest:** how often is this code touched and how much slower/buggier does the debt make changes there (**change frequency × friction**), shown by git churn, cycle time, defect rates and incident links.
- **Risk:** probability and impact of failure (security, outages, data loss).
- **Cost to fix** and the effort to repay incrementally.

Prioritise debt in **hot, high-churn, high-risk areas**; tolerate debt in **stable, rarely-touched code**. Keep a lightweight debt register and revisit with data, not feelings.`,
        ],
    }),

    "code-quality-best-practices": a({
        beginner: [
            `Names are the **primary documentation**. §d§ or §x§ forces every reader to **decode** what the variable means from surrounding code, slows understanding, and invites misuse and bugs (is §d§ days, distance or a dictionary?). Maintenance is mostly **reading**, so readable names pay back constantly.

Use **intention-revealing names** (§daysSinceLastLogin§, §customerById§), consistent vocabulary, and avoid abbreviations and noise words. Short names are OK only for tiny scopes (§i§ in a loop).`,
            `- A **code review** (human) catches things that need **judgement and context**: design/architecture, whether the logic is correct and meets requirements, naming and readability, missing edge cases, test quality, maintainability, knowledge sharing.
- A **linter/static analyzer** (automated) catches **mechanical, rule-based issues** consistently and cheaply: formatting, unused code, common bug patterns (null deref, resource leaks), security smells, complexity thresholds.

Automate the mechanical checks so reviewers can spend their attention on the design and logic.`,
            `Don't optimise before you know **where** the cost is, because you'll **guess wrong** and make the code complex for no gain. First write **clear, correct** code, **measure** with profiling/benchmarks against real requirements, then optimise **the proven bottleneck** (usually a small part), with evidence that it helped.

Most "optimisations" done early add complexity and bugs without improving user-visible performance. (Knuth's quote is about *small-scale micro-optimisations*; architectural performance decisions still deserve early thought.)`,
        ],
        intermediate: [
            `Size is a **symptom, not a cause**: a long method or large class often means **low cohesion** (doing several things), but a long method that is a **simple linear sequence** or a data table may be perfectly fine, while a 10-line method mixing three concerns is worse.

So use size as a **signal to investigate** ("what are the separate responsibilities here?") rather than a hard limit like "max 20 lines" that leads to meaningless splitting. Judge by cohesion, naming and how easily you can describe the unit in one sentence.`,
            `The diff shows **what** changed; the commit message explains **why**: the intent, the problem, the trade-offs, links to tickets. Months later, when debugging with §git blame§/§bisect§ or reviewing history, the **reason** is the thing you can't recover from code.

Good messages (concise summary line + body on motivation and approach) help **reviewers**, speed up **root-cause analysis**, enable **changelogs/release notes**, and capture decisions for future maintainers.`,
            `**Example:** a method named **§getUser()§** that actually **creates a user if absent** and writes to the database, or **§isValid()§** that also **mutates or saves** state. Another: **§calculateTotal()§** that sends an email, or §findById§ that returns a **default object instead of null/Optional.empty** (hides absence). Or §remove(user)§ that only **soft-deletes**.

The name is "technically" related but misleading about **side effects or semantics**, which leads to bugs: callers assume a pure query. Name what it does (§getOrCreateUser§, §validateAndSave§), or split query from command.`,
        ],
        advanced: [
            `Make the checklist **short, focused and mostly about what automation can't judge**:

- **Automate** formatting, style, static analysis, tests and coverage gates in CI so review time isn't spent on them.
- Checklist items (5-8): **correctness vs requirements**, **tests cover behaviour and edge cases**, **design/coupling and naming**, **error handling and security**, **observability and operability**, **backward compatibility/migrations**, **performance hotspots**.
- Keep **PRs small**, set **review SLAs**, prefer **risk-based depth** (more scrutiny on critical paths), distinguish **blocking vs non-blocking (nit)** comments, and encourage **author self-review**.
- Periodically **review the review process** with data (defects escaped, time-to-merge).`,
            `Only when **measurement shows** a real, user-impacting problem on a **proven hot path**, and **simpler options are exhausted** (better algorithm/data structure, caching, batching).

Required evidence: a **profile/benchmark (e.g. JMH)** identifying the bottleneck, **before/after numbers** on realistic data and load showing a meaningful improvement against a **stated target (SLO)**, and confirmation that it matters (e.g. p99 or cost).

Then **contain the ugliness**: isolate it in a small, well-named, well-tested unit with a **comment explaining why** and linking to the benchmark, and keep a readable reference implementation for tests.`,
            `Don't try to fix thousands of old violations at once. Use a **ratchet** approach:

1. **Baseline** the existing violations (record them) so **only new/changed code** is checked: fail the build only for **new** violations (e.g. SonarQube "new code", SpotBugs baseline, ErrorProne on changed files).
2. Start with **a small set of high-value, low-noise rules**, and add more gradually.
3. **Auto-fix** mechanical ones in bulk (formatters, OpenRewrite) in separate PRs.
4. Set **targets that reduce the baseline over time** (boy-scout rule, dedicated cleanup budget), and track the trend.
5. Communicate the rules' purpose and allow justified suppressions.`,
        ],
        followUps: [
            `Replace the constant with a **well-named, injected abstraction** so the method keeps its name and single responsibility:

~~~java
interface TaxRateProvider { BigDecimal rateFor(Region region); }

BigDecimal applyTaxRate(BigDecimal amount, Region region) {
    return amount.multiply(BigDecimal.ONE.add(taxRates.rateFor(region)));
}
~~~

The rate comes from a §TaxRateProvider§ (a config/DB-backed implementation, a fake in tests); the method still "applies a tax rate" and is easy to test per region. Avoid adding a §switch(region)§ inside the method.`,
            `Define **measurable proxies** and compare before/after, plus human signals:

- **Review/comprehension time:** timed code-reading tasks or onboarding questions about the code ("what does this do?"), error rates when people answer.
- **Defect rate / bug-introduction** near the renamed code, and **time-to-fix** for issues there.
- **Review comment counts** about confusion, search/grep ambiguity, and **developer surveys** (clarity ratings).
- Static metrics are weak (names can't be measured), so combine with **team agreement on naming conventions (a style guide)** and apply the change where it removes real ambiguity rather than preference.

Where evidence is ambiguous, defer to the **agreed convention**, not taste.`,
        ],
    }),
};
