import { m } from "./util";

// Phase 2 (Days 22-42): core Java, concurrency, SQL depth, Spring and REST.
export const materials = [
    m({
        id: "exceptions-generics", phase: 2, area: "Java", title: "Exceptions and Generics",
        why: "Bad exception handling causes swallowed errors and broken transactions; generics questions reveal whether you understand type erasure.",
        intuition: "Exceptions separate the happy path from failure handling. Generics let one class work for many types while the compiler checks safety.",
        depth: `
### Exceptions
- **Checked** (extend §Exception§): compiler forces handling (IOException, SQLException). **Unchecked** (extend §RuntimeException§): programmer errors or unrecoverable states. **Errors** (OutOfMemoryError): do not catch.
- §try-with-resources§ closes anything implementing §AutoCloseable§ and records suppressed exceptions.
- §finally§ always runs (except JVM exit); do not §return§ from it.
- Never swallow: log with context **or** rethrow wrapped (§throw new OrderException("...", e)§) so the cause chain survives.
- In Spring, a @Transactional method rolls back by default only on **unchecked** exceptions.
- Use a global §@RestControllerAdvice§ to map exceptions to HTTP status + error body once.

### Generics
- Type parameters give compile-time safety: §List<String>§.
- **Type erasure**: generic types are erased at runtime, so you cannot do §new T()§ or §instanceof List<String>§.
- Wildcards: §? extends T§ (producer, read-only), §? super T§ (consumer, write) - **PECS**: Producer Extends, Consumer Super.
- §List<Object>§ is not a supertype of §List<String>§ (generics are invariant).

~~~java
static <T extends Comparable<T>> T max(List<? extends T> items) {
    T best = items.get(0);
    for (T x : items) if (x.compareTo(best) > 0) best = x;
    return best;
}

try (var conn = dataSource.getConnection()) {
    // conn is closed automatically
} catch (SQLException e) {
    throw new DataAccessException("Failed to load order " + id, e);
}
~~~`,
        mistakes: ["Empty catch blocks.", "Catching §Exception§ everywhere.", "Throwing a new exception and losing the original cause."],
        questions: {
            basic: ["Checked vs unchecked exceptions?", "What is try-with-resources?"],
            intermediate: ["What is type erasure?", "Explain PECS."],
            advanced: ["Why does @Transactional not roll back on a checked exception by default?", "What happens if both try and finally throw?"],
            scenario: ["An API returns 500 with no logs for a failing payment call. How should exception handling have been designed?"],
        },
        task: "Add a @RestControllerAdvice to a sample Spring Boot app that maps NotFound, Validation and unexpected exceptions to a consistent JSON error.",
        recall: ["Explain type erasure and its consequences.", "Explain exception translation across layers."],
    }),

    m({
        id: "lambdas-streams", phase: 2, area: "Java", title: "Lambdas, Streams and Optional",
        why: "Modern Java code is stream-heavy; interviewers use these to check clean, correct data transformation.",
        intuition: "A lambda is a small function you can pass around. A stream is a pipeline: source → intermediate operations (lazy) → terminal operation (triggers work).",
        depth: `
- **Functional interface**: exactly one abstract method (§Predicate§, §Function§, §Consumer§, §Supplier§, §Comparator§).
- **Lazy evaluation**: §filter§/§map§ do nothing until a terminal operation (§collect§, §count§, §forEach§, §findFirst§).
- **Common collectors**: §toList§, §toSet§, §toMap§, §groupingBy§, §partitioningBy§, §counting§, §joining§.
- **Streams are single-use**; they should be side-effect free. Do not mutate outside state in §map§.
- **Parallel streams** use the common ForkJoinPool; avoid for blocking I/O or small data.
- **Optional**: a return type meaning 'might be absent'. Use §map§, §orElse§, §orElseThrow§; never §get()§ blindly, and do not use it for fields or parameters.

~~~java
Map<String, Long> ordersPerCity = orders.stream()
    .filter(o -> o.getStatus() == Status.PAID)
    .collect(Collectors.groupingBy(Order::getCity, Collectors.counting()));

List<String> topEmails = users.stream()
    .sorted(Comparator.comparingInt(User::getScore).reversed())
    .limit(5).map(User::getEmail).toList();

String name = Optional.ofNullable(user).map(User::getProfile)
    .map(Profile::getName).orElse("Guest");
~~~

§map§ transforms 1→1; §flatMap§ flattens 1→many (e.g. list of lists). §toMap§ throws on duplicate keys unless you pass a merge function.`,
        mistakes: ["Using §Optional.get()§ without checking.", "Collecting to a Map without a merge function.", "Using a stream where a plain loop is clearer."],
        questions: {
            basic: ["map vs flatMap?", "What does 'lazy' mean for streams?"],
            intermediate: ["groupingBy vs partitioningBy?", "Why shouldn't you use parallel streams for DB calls?"],
            advanced: ["How do short-circuiting operations work in a stream?", "How would you implement a custom Collector?"],
            scenario: ["Given 1M orders, produce the top 3 customers by spend per city using streams."],
        },
        task: "Rewrite three loops from your project as stream pipelines, then decide for each whether the loop was actually clearer.",
        recall: ["Explain the stream pipeline stages aloud."],
    }),

    m({
        id: "jvm-memory-gc", phase: 2, area: "Java", title: "JVM memory model and garbage collection",
        why: "Memory leaks, OutOfMemoryError and GC pauses are classic production incidents and favourite scenario questions.",
        intuition: "The JVM manages memory for you, but you still decide what stays reachable. A leak in Java means 'still referenced, never used'.",
        depth: `
### Runtime areas
- **Heap**: all objects. Split into Young (Eden + Survivor S0/S1) and Old generation.
- **Stack** (per thread): frames with local variables and references; StackOverflowError on deep recursion.
- **Metaspace**: class metadata (native memory).
- **PC register, native stack**: per-thread internals.

### Object lifecycle
New objects start in Eden. A minor GC copies survivors to a survivor space; objects that survive enough cycles are promoted to Old. A **major/full GC** collects Old and can pause the application.

### Collectors
- **Serial/Parallel**: throughput-oriented, stop-the-world.
- **G1** (default on modern JDKs): region-based, targets pause time.
- **ZGC / Shenandoah**: very low pauses for big heaps.

### Reachability
An object is eligible for GC when no GC root (thread stacks, static fields, JNI) can reach it. Typical leaks: static collections that only grow, unclosed resources, listeners never deregistered, ThreadLocals in pooled threads, unbounded caches.

### Diagnosing
- §jstat -gc§, GC logs (§-Xlog:gc§), §jcmd§, §jmap -dump§ then Eclipse MAT / VisualVM to find the dominator.
- Flags to know: §-Xms§, §-Xmx§, §-XX:MaxMetaspaceSize§, §-XX:+HeapDumpOnOutOfMemoryError§.
- Strong, soft, weak, phantom references differ in when the GC may reclaim them (WeakHashMap uses weak keys).

~~~java
// Classic leak: static cache with no eviction
static final Map<String, byte[]> CACHE = new HashMap<>();
void handle(String id) { CACHE.put(id, loadBigPayload(id)); } // grows forever
~~~`,
        mistakes: ["Calling §System.gc()§ as a fix.", "Raising -Xmx before finding the leak.", "Confusing StackOverflowError with OutOfMemoryError."],
        questions: {
            basic: ["Heap vs stack?", "What is garbage collection?"],
            intermediate: ["Young vs Old generation and why generational GC works?", "What causes a memory leak in Java?"],
            advanced: ["Compare G1 and ZGC.", "How do you analyse a heap dump?"],
            scenario: ["Service memory climbs steadily until the container is OOMKilled. Walk me through your investigation."],
        },
        task: "Write a deliberate leak, run it with a small heap and §-XX:+HeapDumpOnOutOfMemoryError§, then open the dump in VisualVM or MAT and find the retaining path.",
        recall: ["Draw the heap layout and object promotion flow."],
        minutes: 60,
    }),

    m({
        id: "threads-basics", phase: 2, area: "Concurrency", title: "Threads, processes and the Java memory model",
        why: "Concurrency bugs are the hardest to debug; interviewers probe whether you understand visibility, atomicity and ordering.",
        intuition: "Threads share memory. Two threads reading and writing the same variable without coordination produces results that depend on timing (a race condition).",
        depth: `
- **Process vs thread**: process has its own address space; threads share heap and have their own stack. Context switching threads is cheaper than processes.
- **Thread states**: NEW, RUNNABLE, BLOCKED, WAITING, TIMED_WAITING, TERMINATED.
- Create via §Runnable§ + §Thread§ or, better, an executor. Never extend Thread just to run a task.
- **Three problems**: *atomicity* (§count++§ is read-modify-write), *visibility* (one thread's write may not be seen by another), *ordering* (reordering by compiler/CPU).
- §volatile§: guarantees visibility and ordering, **not** atomicity.
- **Happens-before**: unlock → later lock of the same monitor, volatile write → later volatile read, Thread.start/join create ordering guarantees.
- §wait()/notify()§ require holding the monitor; always wait in a loop on a condition.
- Daemon threads do not stop JVM exit.

~~~java
class Counter {
    private int c;                         // race: two threads can lose updates
    void inc() { c++; }
}
class SafeCounter {
    private final AtomicInteger c = new AtomicInteger();
    void inc() { c.incrementAndGet(); }    // atomic via CAS
}
~~~`,
        mistakes: ["Believing §volatile§ makes §count++§ safe.", "Swallowing InterruptedException (restore the flag: §Thread.currentThread().interrupt()§).", "Starting raw threads per request."],
        questions: {
            basic: ["Process vs thread?", "Runnable vs Callable?"],
            intermediate: ["What does volatile guarantee?", "Why is count++ not thread-safe?"],
            advanced: ["Explain happens-before.", "Why must wait() be called in a loop?"],
            scenario: ["Two requests update the same inventory row and stock goes negative. What are the layers where this can be fixed?"],
        },
        task: "Write a program where 4 threads increment a shared int 1M times each; show the wrong result, then fix with synchronized, AtomicInteger and LongAdder and compare.",
        recall: ["Explain atomicity vs visibility vs ordering with an example each."],
        minutes: 60,
    }),

    m({
        id: "concurrency-executors", phase: 2, area: "Concurrency", title: "ExecutorService, thread pools and CompletableFuture",
        why: "Every production Java backend runs on thread pools; misconfiguring them causes outages.",
        intuition: "Creating a thread is expensive. A pool keeps a fixed set of workers and a queue of tasks, giving you backpressure and reuse.",
        depth: `
### ThreadPoolExecutor
core size, max size, work queue, keep-alive, rejection policy. Behaviour: tasks go to core threads first, then the **queue**, and only when the queue is full does the pool grow to max. An unbounded queue means max is never used and memory can blow up.

- §Executors.newFixedThreadPool§ uses an unbounded queue; prefer constructing §ThreadPoolExecutor§ with a bounded queue and an explicit rejection policy.
- **Sizing**: CPU-bound ≈ cores (+1); I/O-bound ≈ cores × (1 + wait/compute). Measure.
- Always §shutdown()§ then §awaitTermination()§.
- **Future** blocks on §get()§. **CompletableFuture** composes async work: §supplyAsync§, §thenApply§, §thenCompose§ (flat), §thenCombine§, §allOf§, §exceptionally§/§handle§. Pass your own executor; default is the common pool.
- **Thread-pool exhaustion**: if tasks block waiting for other tasks in the same pool, you deadlock. Separate pools by workload (bulkhead).
- Virtual threads (Java 21) make blocking I/O cheap but do not fix shared-state bugs.

~~~java
ExecutorService pool = new ThreadPoolExecutor(
    8, 16, 60, TimeUnit.SECONDS,
    new ArrayBlockingQueue<>(200),
    new ThreadPoolExecutor.CallerRunsPolicy());

CompletableFuture<Price> price = CompletableFuture.supplyAsync(() -> pricing.get(id), pool);
CompletableFuture<Stock> stock = CompletableFuture.supplyAsync(() -> inventory.get(id), pool);
Offer offer = price.thenCombine(stock, Offer::of)
                   .exceptionally(ex -> Offer.unavailable())
                   .orTimeout(2, TimeUnit.SECONDS).join();
~~~`,
        mistakes: ["Unbounded queues hiding overload.", "Using the common ForkJoinPool for blocking calls.", "Forgetting timeouts on async calls."],
        questions: {
            basic: ["Why use a thread pool?", "Future vs CompletableFuture?"],
            intermediate: ["Explain how ThreadPoolExecutor decides to create a new thread.", "thenApply vs thenCompose?"],
            advanced: ["How would you size a pool for an I/O-bound service?", "What are the rejection policies?"],
            scenario: ["During a traffic spike all requests hang and the thread dump shows every pool thread waiting. What happened and how do you prevent it?"],
        },
        task: "Build an endpoint-like method that calls three slow services in parallel with CompletableFuture, with timeout and fallback, and measure latency vs sequential.",
        recall: ["Explain the core/queue/max growth order."],
        minutes: 60,
    }),

    m({
        id: "synchronization-locks", phase: 2, area: "Concurrency", title: "Synchronization, locks, deadlocks and concurrent collections",
        why: "Shared-state correctness is a staple of senior interviews and of real inventory/payment bugs.",
        intuition: "A lock makes a critical section run one thread at a time; the cost is waiting and the risk is deadlock.",
        depth: `
- §synchronized§: intrinsic monitor, reentrant, gives mutual exclusion + visibility. Method-level locks §this§ (or the Class for static).
- §ReentrantLock§: tryLock with timeout, interruptible, fairness, multiple Conditions. Always unlock in §finally§.
- §ReadWriteLock§ / §StampedLock§: many readers or one writer.
- **Deadlock** needs four conditions: mutual exclusion, hold-and-wait, no pre-emption, circular wait. Break one: acquire locks in a global order, use tryLock with timeout, hold fewer locks.
- **Livelock/starvation**: threads keep reacting without progress, or never get the lock.
- **Atomics** (CAS): §AtomicInteger§, §AtomicReference§, §LongAdder§ (better under heavy contention).
- **Concurrent collections**: §ConcurrentHashMap§, §CopyOnWriteArrayList§ (read-heavy), §BlockingQueue§ (producer-consumer), §ConcurrentLinkedQueue§.
- **Coordination**: §CountDownLatch§, §CyclicBarrier§, §Semaphore§, §Phaser§.
- **Immutability** and **thread confinement** avoid locks entirely.

~~~java
// Deadlock-prone: two threads transferring A->B and B->A
void transfer(Account a, Account b, long amt) {
    Account first = a.id() < b.id() ? a : b;    // global lock order fixes it
    Account second = first == a ? b : a;
    synchronized (first) { synchronized (second) {
        a.debit(amt); b.credit(amt);
    } }
}
~~~

**Database-level equivalent**: use optimistic locking (version column) or §SELECT ... FOR UPDATE§ when multiple application instances update the same row; JVM locks do not span servers.`,
        mistakes: ["Locking on a mutable or publicly reachable object.", "Holding a lock while making a network call.", "Assuming a JVM lock protects data across multiple service instances."],
        questions: {
            basic: ["synchronized vs ReentrantLock?", "What is a deadlock?"],
            intermediate: ["Four conditions for deadlock and how to avoid each?", "CountDownLatch vs CyclicBarrier?"],
            advanced: ["How does CAS work and what is the ABA problem?", "How does ConcurrentHashMap update a bucket safely?"],
            scenario: ["Two users buy the last item at the same time on two servers. How do you guarantee only one succeeds?"],
        },
        task: "Reproduce a deadlock, capture it with §jstack§, then fix it with lock ordering. Write the thread-dump excerpt in your notes.",
        recall: ["List the four deadlock conditions and a fix for each."],
        minutes: 60,
    }),

    m({
        id: "sql-advanced", phase: 2, area: "SQL", title: "Advanced SQL: window functions, CTEs, indexes and query plans",
        why: "Senior SQL rounds ask for ranking, running totals and 'why is this query slow'.",
        intuition: "Window functions compute across related rows without collapsing them. Indexes trade write cost and space for read speed.",
        depth: `
### Window functions
~~~sql
SELECT id, dept, salary,
       ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC) AS rn,
       DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) AS dr,
       SUM(salary)  OVER (PARTITION BY dept ORDER BY id) AS running,
       LAG(salary)  OVER (PARTITION BY dept ORDER BY id) AS prev
FROM employees;

-- Top 3 per department
WITH ranked AS (
  SELECT *, DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) AS dr FROM employees
)
SELECT * FROM ranked WHERE dr <= 3;
~~~
ROW_NUMBER has no ties, RANK leaves gaps after ties, DENSE_RANK has none.

### Indexes
- B-tree index: ordered, supports equality, range and ORDER BY.
- **Composite index** (a, b, c) follows the **leftmost-prefix rule**: it helps filters on a; a,b; a,b,c but not b alone.
- **Covering index** contains every column the query needs, avoiding table lookups.
- Index is ignored when you wrap the column in a function (§WHERE LOWER(email)=...§), use a leading wildcard §LIKE '%x'§, or the optimiser expects a scan to be cheaper (low selectivity).
- Every index slows writes and uses space; do not index everything.

### Reading a plan
§EXPLAIN (ANALYZE)§: look for sequential scans on big tables, estimated vs actual row mismatches, nested loop on large sets, sort spilling to disk. Fix with an index, a rewritten predicate, or fresher statistics.

### Pagination
OFFSET gets slower the deeper you go; use keyset pagination (§WHERE id > :last ORDER BY id LIMIT 50§).`,
        mistakes: ["Index on a low-cardinality column (gender, status) expecting a miracle.", "Wrong column order in a composite index.", "Deep OFFSET pagination."],
        questions: {
            basic: ["ROW_NUMBER vs RANK vs DENSE_RANK?", "What is an index?"],
            intermediate: ["Explain the leftmost-prefix rule.", "Clustered vs non-clustered index?"],
            advanced: ["What is a covering index?", "How do you read an EXPLAIN plan?"],
            scenario: ["A query on a 50M-row orders table went from 20 ms to 8 s after a new filter was added. What do you do?"],
        },
        task: "Load 1M generated rows, run a slow query, read the EXPLAIN, add the right composite index and show the before/after plan.",
        recall: ["Explain why (a,b) index does not help a filter on b alone."],
        minutes: 60,
    }),

    m({
        id: "transactions-isolation", phase: 2, area: "SQL", title: "Transactions, ACID, isolation levels and locking",
        why: "Payments, inventory and order flows depend on getting transactional boundaries right.",
        intuition: "A transaction is a group of operations that either all happen or none do, and that behave as if other transactions were not running at the same time (to a configurable degree).",
        depth: `
### ACID
Atomicity (all or nothing), Consistency (constraints hold), Isolation (concurrent transactions do not corrupt each other), Durability (committed data survives crashes via the write-ahead log).

### Anomalies
- **Dirty read**: reading uncommitted data.
- **Non-repeatable read**: same row read twice returns different values.
- **Phantom read**: same query returns different sets of rows.
- **Lost update**: two read-modify-write cycles overwrite each other.

| Level | Dirty | Non-repeatable | Phantom |
|---|---|---|---|
| READ UNCOMMITTED | yes | yes | yes |
| READ COMMITTED | no | yes | yes |
| REPEATABLE READ | no | no | (engine dependent) |
| SERIALIZABLE | no | no | no |

PostgreSQL default is READ COMMITTED; MySQL InnoDB default is REPEATABLE READ (with MVCC and gap locks).

### Locking strategies
- **Pessimistic**: §SELECT ... FOR UPDATE§ locks rows until commit. Safe under contention, can block or deadlock.
- **Optimistic**: version column; §UPDATE ... SET qty=?, version=version+1 WHERE id=? AND version=?§; zero rows updated means someone else won, so retry.
- **Atomic update**: §UPDATE stock SET qty = qty - 1 WHERE id=? AND qty > 0§ is often the simplest correct fix.
- **Deadlocks**: two transactions lock rows in opposite order; the DB kills one. Keep transactions short and lock in a consistent order.
- Keep transactions short: never hold one open across a network call.`,
        mistakes: ["Long transactions around HTTP calls.", "Assuming READ COMMITTED prevents lost updates.", "Not retrying on optimistic-lock failure."],
        questions: {
            basic: ["Explain ACID.", "What is a dirty read?"],
            intermediate: ["Compare optimistic and pessimistic locking.", "What is MVCC?"],
            advanced: ["Which anomalies does REPEATABLE READ allow in PostgreSQL vs MySQL?", "How does the write-ahead log provide durability?"],
            scenario: ["Two concurrent orders both pass a stock check and oversell. Show three ways to fix it and compare them."],
        },
        task: "Reproduce a lost update in two psql/MySQL sessions, then fix it with an atomic UPDATE, a version column and FOR UPDATE.",
        recall: ["Draw the isolation-level vs anomaly table from memory."],
        minutes: 60,
    }),

    m({
        id: "spring-ioc-di", phase: 2, area: "Spring", title: "Spring IoC, dependency injection and the bean lifecycle",
        why: "You use Spring daily. Interviews check whether you understand what the container is doing for you.",
        intuition: "Instead of your class creating its collaborators with §new§, the container builds objects, wires them together and hands them over. You declare *what you need*; Spring decides *how to provide it*.",
        depth: `
- **IoC container** (§ApplicationContext§) creates, configures and manages **beans**.
- **Injection styles**: constructor (preferred: immutable, testable, fails fast), setter (optional deps), field (avoid: hides dependencies, hard to test).
- **Resolution**: by type; disambiguate with §@Qualifier§ or §@Primary§. Circular constructor dependencies fail.
- **Scopes**: singleton (default, one per container, so must be stateless), prototype, request, session.
- **Stereotypes**: §@Component§, §@Service§, §@Repository§ (adds exception translation), §@Controller§; §@Configuration§ + §@Bean§ for third-party objects.
- **Lifecycle**: instantiate → inject dependencies → §BeanPostProcessor§ before-init → §@PostConstruct§ / §InitializingBean§ → BPP after-init (proxies are created here) → ready → §@PreDestroy§ on shutdown.
- **Singleton bean with a prototype dependency**: the prototype is injected only once; use §ObjectProvider§.

~~~java
@Service
class OrderService {
    private final OrderRepository repo;
    private final PaymentClient payments;
    OrderService(OrderRepository repo, PaymentClient payments) { // constructor injection
        this.repo = repo; this.payments = payments;
    }
}
~~~

Component scanning finds annotated classes under the main class's package. A bean that Spring did not create (you called §new§) gets none of this: no injection, no proxies, no @Transactional.`,
        mistakes: ["Field injection making unit tests hard.", "Mutable state in singleton beans.", "Calling §new§ on a Spring-managed class."],
        questions: {
            basic: ["What is dependency injection?", "Constructor vs field injection?"],
            intermediate: ["Explain bean scopes.", "What does @Repository add?"],
            advanced: ["Walk through the bean lifecycle.", "How does Spring resolve a circular dependency, and why is it a smell?"],
            scenario: ["Two beans implement the same interface and the app fails to start. Explain why and the fixes."],
        },
        task: "Write a custom BeanPostProcessor that logs each bean's creation time, then print the lifecycle order with @PostConstruct, constructors and @PreDestroy.",
        recall: ["Recite the bean lifecycle in order."],
    }),

    m({
        id: "spring-boot-internals", phase: 2, area: "Spring", title: "Spring Boot: auto-configuration, starters and configuration",
        why: "'How does Spring Boot work behind the scenes?' is asked in almost every interview.",
        intuition: "Spring Boot is Spring plus sensible defaults: it looks at what is on your classpath and what you have configured, and creates beans accordingly.",
        depth: `
- **@SpringBootApplication** = §@Configuration§ + §@EnableAutoConfiguration§ + §@ComponentScan§.
- **Starters** are dependency bundles (§spring-boot-starter-web§). They add libraries to the classpath.
- **Auto-configuration**: classes listed in §META-INF/spring/...AutoConfiguration.imports§ are evaluated; each is guarded by conditions: §@ConditionalOnClass§, §@ConditionalOnMissingBean§, §@ConditionalOnProperty§. Your own bean wins because of ConditionalOnMissingBean. Use §--debug§ to see the conditions report.
- **Externalised config** order (high to low): command-line args, env vars, §application-{profile}.yml§, §application.yml§, defaults. Use §@ConfigurationProperties§ for typed, validated config.
- **Profiles**: §spring.profiles.active=prod§; keep secrets in env vars or a vault, never in git.
- **Actuator**: §/actuator/health§, §metrics§, §prometheus§ for observability; secure it.
- **Embedded server** (Tomcat): one thread per request by default (200 max), so blocking calls consume the pool.
- **Startup**: SpringApplication.run creates context, runs auto-config, starts the server, then calls §CommandLineRunner§s.

~~~java
@ConfigurationProperties(prefix = "payment")
@Validated
public record PaymentProps(@NotBlank String baseUrl, @Positive int timeoutMs) {}
~~~`,
        mistakes: ["Business logic in @Configuration classes.", "Hard-coded secrets in application.yml.", "Exposing all actuator endpoints publicly."],
        questions: {
            basic: ["What does @SpringBootApplication do?", "What is a starter?"],
            intermediate: ["How does auto-configuration decide to create a bean?", "Order of configuration property precedence?"],
            advanced: ["How would you write your own starter?", "How do you override an auto-configured bean?"],
            scenario: ["Your app picks the wrong DataSource in production. How do you find out why?"],
        },
        task: "Run an app with §--debug§, find three auto-configurations that matched and three that did not, and explain why. Write a custom @ConfigurationProperties class.",
        recall: ["Explain auto-configuration to a beginner in 90 seconds."],
    }),

    m({
        id: "spring-aop-proxies", phase: 2, area: "Spring", title: "AOP, proxies and why @Transactional sometimes does nothing",
        why: "Self-invocation and proxy pitfalls explain many real bugs and are a favourite senior question.",
        intuition: "Spring wraps your bean in a proxy object that runs extra logic (transaction, caching, security) before and after your method. If you bypass the proxy, the extra logic never runs.",
        depth: `
- **AOP** separates cross-cutting concerns: aspect, join point, pointcut, advice (before, after, around).
- **Proxy types**: JDK dynamic proxy (interface-based) or CGLIB (subclass-based; Spring Boot default). Final classes/methods cannot be proxied by CGLIB.
- @Transactional, @Cacheable, @Async, @PreAuthorize are all implemented by proxies.
- **Self-invocation**: §this.methodB()§ inside the same class skips the proxy, so the annotation on methodB is ignored. Fix: move it to another bean, or inject the proxy.
- **@Transactional pitfalls**: applies to public methods called from outside; rolls back on unchecked exceptions by default (§rollbackFor§ to change); swallowing an exception inside prevents rollback; propagation §REQUIRED§ joins existing, §REQUIRES_NEW§ suspends and starts a new one.
- Readonly transactions (§readOnly=true§) are a hint that enables optimisations.

~~~java
@Aspect @Component
class TimingAspect {
    @Around("execution(* com.shop.service..*(..))")
    Object time(ProceedingJoinPoint pjp) throws Throwable {
        long t = System.nanoTime();
        try { return pjp.proceed(); }
        finally { log.info("{} took {} ms", pjp.getSignature(), (System.nanoTime() - t) / 1_000_000); }
    }
}
~~~`,
        mistakes: ["Putting @Transactional on a private method.", "Calling a transactional method from the same class.", "Catching the exception inside the transactional method and returning normally."],
        questions: {
            basic: ["What is AOP?", "JDK proxy vs CGLIB?"],
            intermediate: ["Why does self-invocation break @Transactional?", "Propagation REQUIRED vs REQUIRES_NEW?"],
            advanced: ["When is a transaction rolled back by default?", "How does @Async work internally?"],
            scenario: ["An audit-log write must succeed even when the main order transaction rolls back. How do you do it?"],
        },
        task: "Write a failing demo of self-invocation with @Transactional, prove it with logs, then fix it two ways.",
        recall: ["Explain how a proxy wraps a method call."],
    }),

    m({
        id: "rest-api-design", phase: 2, area: "Backend", title: "REST API design, validation and error handling",
        why: "API design quality is visible in every backend interview and code review.",
        intuition: "A REST API models resources with nouns and uses HTTP verbs and status codes so clients can predict behaviour.",
        depth: `
- **Resources & verbs**: §GET /orders/{id}§, §POST /orders§, §PUT§ (replace), §PATCH§ (partial), §DELETE§. GET is safe; GET/PUT/DELETE are **idempotent**; POST is not unless you add an **Idempotency-Key**.
- **Status codes**: 200, 201 (+Location), 204, 400 (malformed), 401 (unauthenticated), 403 (forbidden), 404, 409 (conflict), 422 (validation), 429 (rate limited), 500, 503.
- **Validation**: Bean Validation (§@Valid§, §@NotNull§, §@Size§) at the edge; domain rules in the service. Return field-level errors.
- **Error contract**: consistent body (RFC 7807 problem+json: type, title, status, detail, traceId).
- **Pagination/filtering/sorting**: §?page=&size=&sort=§ or cursor-based for large data; always cap page size.
- **Versioning**: URL (§/v1§) or header; avoid breaking changes.
- **DTOs vs entities**: never expose JPA entities; map to DTOs to avoid leaking fields and lazy-loading surprises.
- **Idempotency & retries**: clients retry on timeouts, so make create/payment endpoints safe to repeat.
- **Security headers, CORS, rate limits**, and no sensitive data in URLs/logs.

~~~java
@PostMapping("/orders")
ResponseEntity<OrderResponse> create(@Valid @RequestBody CreateOrderRequest req,
                                     @RequestHeader("Idempotency-Key") String key) {
    OrderResponse created = service.create(req, key);
    return ResponseEntity.created(URI.create("/orders/" + created.id())).body(created);
}
~~~`,
        mistakes: ["Returning 200 with an error body.", "Verbs in URLs (§/getOrder§).", "Returning entities directly."],
        questions: {
            basic: ["PUT vs PATCH?", "What does idempotent mean?"],
            intermediate: ["Which status code for validation vs conflict?", "Offset vs cursor pagination?"],
            advanced: ["How do you make POST /payments idempotent?", "How do you evolve an API without breaking clients?"],
            scenario: ["A mobile client retries a timed-out checkout and the user is charged twice. Fix the design."],
        },
        task: "Design the REST contract (paths, verbs, status codes, error body) for your Order system and implement the create-order endpoint with validation and an idempotency key.",
        recall: ["Explain idempotency with a real endpoint."],
    }),
];
