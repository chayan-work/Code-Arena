import { sheet } from "./util";

// Cheat sheet 2 of 3 for "Spring Boot". Facts are for Spring Framework 6 / Spring Boot 3.x
// unless a version is named. § = backtick, ~~~ = code fence.
export const springAopTransactions = sheet({
    id: "spring-aop-transactions",
    module: "Spring Boot (2 of 3)",
    title: "Spring AOP, Proxies & Transactions",
    blurb: "How Spring proxies work (JDK vs CGLIB), why @Transactional silently fails, propagation, isolation, rollback rules, and @Async/@Cacheable behaviour.",
    minutes: 55,

    sections: [
        {
            no: 1, id: "overview", title: "Module overview", view: "full", type: "md",
            body: `**What it is:** Aspect-Oriented Programming (AOP) lets you apply **cross-cutting behaviour** (transactions, security, caching, logging, retries, metrics) around methods without editing them. Spring implements it with **runtime proxies**; §@Transactional§, §@Async§, §@Cacheable§ and §@PreAuthorize§ are all proxy-based.

**Why it exists:** repeating "begin, try, commit, catch, rollback" in every method is noisy and error-prone. Declarative annotations keep business code clean.

**The catch:** because the behaviour lives in a **proxy around the bean**, it only runs for calls that **go through the proxy**. This single fact explains most "my @Transactional does nothing" bugs.

**Why interviewers care:** transactions are the heart of backend correctness. "Why isn't my transaction rolling back?", propagation, isolation and proxy pitfalls are asked in nearly every Spring round.

**What a 3-5 year developer must know:** JDK vs CGLIB proxies, self-invocation, default rollback rules, propagation (especially REQUIRED vs REQUIRES_NEW), isolation levels and anomalies, transactions and JPA/threads, and how to diagnose and fix transaction bugs.

### Subtopic map (study in this order)

| # | Subtopic | Priority |
|---|---|---|
| A | AOP vocabulary and how Spring creates proxies | 🔴 P0 |
| B | Why proxies cause pitfalls (self-invocation, visibility, final) | 🔴 P0 |
| C | §@Transactional§ mechanics and rollback rules | 🔴 P0 |
| D | Propagation and isolation | 🔴 P0 |
| E | Transactions with JPA, threads, events, messaging | 🟡 P1 |
| F | §@Async§, §@Cacheable§, §@Retryable§ and ordering | 🟡 P1 |

> Sheet 1 covers **IoC/DI**; sheet 3 covers **Spring Boot essentials**.`
        },
        {
            no: 2, id: "concepts", title: "Fundamental concepts", view: "full", type: "md",
            body: `| Concept | Simple definition | Why it matters | Key detail | 💡 Example |
|---|---|---|---|---|
| 🔴 **Aspect** | A module of cross-cutting logic | Groups advice + pointcuts | §@Aspect§ class | logging aspect |
| 🔴 **Advice** | Code run at a join point | The behaviour | §@Before§, §@After§, §@AfterReturning§, §@AfterThrowing§, §@Around§ | start/commit transaction |
| 🔴 **Pointcut** | Expression selecting join points | Where advice applies | §execution(* com.app..*Service.*(..))§ | all service methods |
| 🔴 **Join point** | A point in execution | In Spring AOP: **method execution** only | on Spring beans | calling §save()§ |
| 🔴 **Proxy** | Wrapper object that intercepts calls | How Spring applies advice | JDK dynamic or CGLIB | |
| 🔴 **Weaving** | Applying aspects to targets | Spring: runtime proxy; AspectJ: compile/load time | | |
| 🔴 **Transaction** | Atomic unit of DB work | Correctness | ACID | transfer money |
| 🔴 **Propagation** | What happens when a transactional method calls another | Join vs new transaction | default REQUIRED | §REQUIRES_NEW§ |
| 🔴 **Isolation** | How concurrent transactions see each other | Prevents anomalies | READ_COMMITTED, REPEATABLE_READ... | |
| 🟡 **TransactionManager** | Strategy for begin/commit/rollback | Pluggable | §JpaTransactionManager§, §DataSourceTransactionManager§ | |
| 🟡 **Self-invocation** | A bean calling its own method via §this§ | Bypasses the proxy | advice skipped | |
| 🟡 **Rollback-only** | Transaction marked to roll back | Surprise §UnexpectedRollbackException§ | inner failure poisons outer | |`
        },
        {
            no: 3, id: "core", title: "Core knowledge", view: "full", type: "md",
            body: `### Spring AOP vs AspectJ 🔴
- **Spring AOP:** runtime **proxies**, only **method executions on Spring beans**, simple, covers 95% of needs.
- **AspectJ:** compile/load-time weaving; can advise field access, constructors, non-Spring objects, self-invocation. More powerful, more setup.

### Proxy types 🔴
| | JDK dynamic proxy | CGLIB proxy |
|---|---|---|
| Based on | **interfaces** | **subclass** of the target |
| Needs interface | ✅ | ❌ |
| Can't proxy | classes without interfaces | **final** classes/methods |
| Boot default | | ✅ (§spring.aop.proxy-target-class=true§) |
Injecting by the **concrete class** fails with a JDK proxy (the proxy only implements interfaces), another reason Boot defaults to CGLIB.

### Why advice sometimes doesn't run 🔴
The container injects the **proxy**. Calls from other beans hit the proxy → advice runs. Calls via **§this§ inside the same class** hit the raw object → **no advice** (self-invocation). Also skipped for: objects created with §new§, §private§ methods, §final§ methods/classes (CGLIB), non-Spring-managed beans, and early-created beans that missed the post-processor.
Fixes: move the method to **another bean**, use §TransactionTemplate§, inject the bean into itself (§@Lazy§), or AspectJ mode.

### @Transactional basics 🔴
- Interceptor gets a connection/EntityManager, **binds it to the current thread** (§TransactionSynchronizationManager§ uses ThreadLocals), runs the method, then **commits**, or **rolls back** on failure.
- Put it on the **service layer** (use-case boundary), on **public methods of classes** (Spring 6 also allows protected/package-private with class proxies).
- **Default rollback: unchecked exceptions (§RuntimeException§, §Error§) only.** Checked exceptions **commit** unless §rollbackFor§.
- §readOnly = true§: a **hint** (skips dirty checking in Hibernate; may route to replicas); not a security guard.
- §timeout§, §isolation§, §propagation§, §rollbackFor§, §noRollbackFor§.

### Propagation 🔴
| Level | Behaviour |
|---|---|
| **REQUIRED** (default) | join existing, else create |
| **REQUIRES_NEW** | suspend current, run in a **new independent** transaction (second connection) |
| SUPPORTS | join if present, else non-transactional |
| NOT_SUPPORTED | suspend and run non-transactionally |
| MANDATORY | must already be in a transaction, else exception |
| NEVER | must **not** be in a transaction |
| NESTED | savepoint inside the outer transaction (needs JDBC savepoint support) |

### Isolation and anomalies 🔴
| Level | Dirty read | Non-repeatable | Phantom |
|---|---|---|---|
| READ_UNCOMMITTED | possible | possible | possible |
| READ_COMMITTED | ❌ | possible | possible |
| REPEATABLE_READ | ❌ | ❌ | possible (engine dependent) |
| SERIALIZABLE | ❌ | ❌ | ❌ |
Database defaults differ (PostgreSQL READ_COMMITTED; MySQL InnoDB REPEATABLE_READ). Spring's §DEFAULT§ means "use the DB default".

### Transactions + JPA 🔴
- The **persistence context lives for the transaction**: changes to managed entities are flushed at commit (dirty checking), no §save()§ needed.
- Lazy loading outside a transaction → §LazyInitializationException§. Boot enables **open-in-view** by default (keeps the session for the web request; convenient but holds connections and hides N+1): consider turning it off.

### @Async, @Cacheable, @Retryable 🟡
- **§@Async§:** proxy submits the call to a §TaskExecutor§; needs §@EnableAsync§; return §void§/§CompletableFuture§; **transaction, security and MDC context are NOT propagated** (thread-bound).
- **§@Cacheable§/§@CacheEvict§:** proxy checks the cache first; same self-invocation limits; key design matters.
- **Ordering:** aspects are ordered by §@Order§. Retry should wrap the transaction (new transaction per attempt), not the other way round.

### Events and transactions 🟡
§@TransactionalEventListener§ (default **AFTER_COMMIT**) publishes side effects only if the transaction succeeded: avoids sending emails/messages for rolled-back work. The outbox pattern makes DB change + message atomic.`
        },
        {
            no: 4, id: "internals", title: "Internal working (under the hood)", view: "full", type: "md",
            body: `### How a proxy is created 🔴
~~~
 container creates target bean -> BPP.postProcessAfterInitialization
        |
 AnnotationAwareAspectJAutoProxyCreator: does any Advisor's pointcut match this bean?
   no  -> return raw bean
   yes -> wrap: JDK proxy (if interface) or CGLIB subclass  -> THIS proxy is registered as the bean
~~~
Other beans receive the **proxy**. The target sits inside it.

### A call through the proxy 🔴
~~~
 caller --> [PROXY] --> interceptor chain --> target.method()
                         (ex: TransactionInterceptor -> security -> cache ...)
 self-call: target.methodA() { this.methodB(); }  -> goes straight to target.methodB(), NO proxy, NO advice
~~~

### TransactionInterceptor flow 🔴
~~~
 invoke(method):
   attr = lookup @Transactional (method, then class)
   tx = txManager.getTransaction(attr)          // new or join, per propagation
        - bind Connection/EntityManager to THREAD (ThreadLocal)
   try {
       result = target.method()
       txManager.commit(tx)                     // flush + commit (only if outermost owner)
   } catch (Throwable ex) {
       if (rollbackOn(ex)) txManager.rollback(tx)   // RuntimeException/Error by default
       else                txManager.commit(tx)
       throw ex
   }
~~~
Only the **outermost** transaction really commits; a joined (REQUIRED) inner method that throws marks the shared transaction **rollback-only**.

### Rollback-only trap 🔴
~~~java
@Transactional void outer() {
    try { inner(); }                // inner is @Transactional (REQUIRED) in ANOTHER bean and throws RuntimeException
    catch (Exception e) { log(e); } // caught here...
}                                    // ...but the shared tx is already rollback-only -> commit fails:
                                     // UnexpectedRollbackException: Transaction silently rolled back
~~~
Use §REQUIRES_NEW§ for inner work that may fail independently, or don't let the inner transactional method throw.

### REQUIRES_NEW mechanics 🟡
~~~
 outer tx (connection A) --suspend--> new tx (connection B) --commit/rollback independently--> resume outer
~~~
Needs a **second connection** at the same time: with a small pool this can deadlock (all connections held by outers waiting for inners).

### Thread binding 🔴
Transaction resources are in **ThreadLocals**. So a new thread (§@Async§, §CompletableFuture§, parallel stream, executor) has **no transaction**, and an entity loaded in one transaction used in another thread is detached.

### Flush and commit 🟡
JPA changes are written at **flush** (before queries when needed, and at commit). Constraint violations and optimistic-lock errors often surface **at commit**, i.e. *after* your method returns (the exception appears in the proxy), which is why a try/catch inside the method may not see them.

### Isolation vs locks vs MVCC 🟢
Most engines use **MVCC** (snapshots) for reads and row locks for writes. Higher isolation → more conflicts/retries. For lost-update protection prefer **optimistic locking (§@Version§)** or atomic updates over blanket SERIALIZABLE.

### Aspect advice order 🟡
~~~
 @Around advice nests like onion layers by @Order (lower = outer):
   Retry (outer) -> Transaction -> Cache/Security -> target
~~~
Transaction advice default order is lowest precedence (innermost relative to most custom aspects) unless configured.`
        },
        {
            no: 5, id: "comparisons", title: "Comparison tables", view: "full", type: "md",
            body: `### JDK proxy vs CGLIB 🔴
| Feature | JDK dynamic proxy | CGLIB |
|---|---|---|
| Mechanism | implements interfaces | generates subclass |
| Needs interface | ✅ | ❌ |
| §final§ class/method | n/a | ❌ cannot proxy |
| Inject by class | ❌ | ✅ |
| **When** | interface-based design | Boot default, class-based |

### Spring AOP vs AspectJ 🔴
| Feature | Spring AOP | AspectJ |
|---|---|---|
| Weaving | runtime proxy | compile / load time |
| Join points | method execution on beans | methods, constructors, fields, etc. |
| Self-invocation | ❌ not advised | ✅ advised |
| Setup | trivial | build/agent config |
| **Choose** | default | need self-invocation or non-bean advice |

### Propagation: REQUIRED vs REQUIRES_NEW vs NESTED 🔴
| Feature | REQUIRED | REQUIRES_NEW | NESTED |
|---|---|---|---|
| Transaction | shared with caller | **independent** | same, with **savepoint** |
| Inner rollback affects outer | ✅ (rollback-only) | ❌ | partial rollback to savepoint |
| Inner commit survives outer rollback | ❌ | ✅ | ❌ |
| Extra connection | ❌ | ✅ | ❌ |
| **Use** | default | audit log, outbox write, independent failure | partial retry (JDBC) |

### Checked vs unchecked rollback 🔴
| Exception | Default Spring behaviour | Override |
|---|---|---|
| §RuntimeException§, §Error§ | **rollback** | §noRollbackFor§ |
| Checked (§Exception§) | **commit** | §rollbackFor = Exception.class§ |

### Isolation levels 🔴
| Level | Prevents | Cost |
|---|---|---|
| READ_COMMITTED | dirty reads | low |
| REPEATABLE_READ | + non-repeatable reads | medium |
| SERIALIZABLE | + phantoms | high (locks/retries) |

### Declarative vs programmatic transactions 🟡
| Feature | §@Transactional§ | §TransactionTemplate§ |
|---|---|---|
| Boundaries | method | any block |
| Self-invocation safe | ❌ | ✅ |
| Fine control inside a method | ❌ | ✅ |
| Readability | high | explicit |

### @Async vs CompletableFuture vs @Scheduled 🟡
| | §@Async§ | §CompletableFuture§ | §@Scheduled§ |
|---|---|---|---|
| Trigger | call | call | time |
| Executor | Spring §TaskExecutor§ | yours / common pool | scheduler pool (single thread by default) |
| Context propagation | ❌ | ❌ | n/a |
| Proxy limits | ✅ self-invocation | ❌ | proxy-free |

### Optimistic vs pessimistic locking 🟡
| | Optimistic (§@Version§) | Pessimistic (§FOR UPDATE§) |
|---|---|---|
| Conflict handling | detect at commit, retry | block others |
| Throughput | high at low contention | lower |
| Deadlock risk | none | yes |
| **Choose** | most business entities | hot rows, short transactions |`
        },
        {
            no: 6, id: "rules", title: "Rules and facts to memorise", view: "full", type: "md",
            body: `### Critical 🔴
- **Proxy-based AOP: only calls through the proxy are advised.** Self-invocation, §new§-created objects and non-bean calls skip it.
- **§@Transactional§ rolls back on §RuntimeException§/§Error§ only.** Checked exceptions commit unless §rollbackFor§.
- **Default propagation is REQUIRED**; inner failure in a joined transaction makes the whole transaction **rollback-only**.
- **REQUIRES_NEW uses another connection** and survives outer rollback.
- **Don't catch-and-swallow exceptions inside a transactional method** if you want rollback.
- **Transactions are thread-bound**: §@Async§/new threads don't join them.
- **Put §@Transactional§ on the service layer**, on classes/public methods; keep transactions **short** (no remote calls, no user think-time).
- **§readOnly§ is an optimisation hint**, not enforcement.
- **§final§ methods/classes can't be CGLIB-proxied.**
- **Lazy loading needs an open persistence context** (transaction or open-in-view).
- **Publish messages/emails after commit** (§@TransactionalEventListener§ or outbox), not inside the transaction.

### Important 🟡
- Boot default proxy type is **CGLIB**; JDK proxies hide concrete classes.
- Spring 6 supports §@Transactional§ on protected/package-private methods with class-based proxies; **private** still doesn't work.
- Annotate the **concrete class** (or its public methods) rather than relying on interface-level annotations; Spring's own guidance is to annotate concrete classes.
- Constraint/optimistic-lock failures often appear **at commit**, after your method body.
- §@Version§ gives optimistic locking; handle §OptimisticLockingFailureException§ with retry.
- §NESTED§ needs JDBC savepoints; JPA/Hibernate support depends on the dialect/transaction manager.
- §@Async§ needs §@EnableAsync§, and the default executor may be unbounded unless configured; return §CompletableFuture§ to propagate failures.
- A transaction §timeout§ is enforced by the transaction manager (checked on resource access and applied to JDBC statements where supported); it won't interrupt non-database work inside the method.

### Good to know 🟢
- §TransactionSynchronization§ callbacks: §afterCommit§, §afterCompletion§.
- §@Transactional(propagation = NEVER/MANDATORY)§ are assertions for design rules.
- §spring.jpa.open-in-view=false§ avoids holding connections during view rendering/serialisation.
- Reactive code uses reactive transaction managers; ThreadLocal binding doesn't apply.`
        },
        {
            no: 7, id: "complexity", title: "Complexity and performance", view: "full", type: "md",
            body: `### Cost model 🔴
| Cost | Driver | Implication |
|---|---|---|
| Proxy call overhead | extra method hops + interceptor chain | tiny; ignore unless in ultra-hot loops |
| Transaction begin/commit | connection checkout, round-trips, fsync/log flush | dominates cheap queries; batch work |
| Connection held | time inside the transaction | pool exhaustion when transactions are long |
| REQUIRES_NEW | second connection per nesting | pool pressure and deadlock risk |
| Flush/dirty checking | number of managed entities | large persistence contexts slow commits |

### Backend view 🟡
| Dimension | What drives it |
|---|---|
| **Latency** | time in transaction, lock waits, commit latency (log flush) |
| **Throughput** | connection pool size (Hikari default 10), lock contention, isolation level |
| **Memory** | persistence context size (entities × state snapshots) |
| **Failure modes** | deadlocks, lock timeouts, pool starvation, long transactions blocking vacuum/purge |

### Tuning 🟡
- **Shrink transactions:** read/prepare outside, write inside; no HTTP calls or sleeps in a transaction.
- **Batch writes** (§hibernate.jdbc.batch_size§), flush/clear in large imports.
- **Read-only** transactions for queries; consider replicas.
- **Size the connection pool** from DB capacity; avoid nested REQUIRES_NEW storms.
- Use **optimistic locking** and retries; keep lock order consistent to avoid deadlocks.
- Turn off **open-in-view** and fetch exactly what you need (DTO projections, fetch joins).`
        },
        {
            no: 8, id: "code", title: "Code cheat sheet", view: "full", type: "md",
            body: `### 1. A well-formed transactional service 🔴
~~~java
@Service
public class TransferService {
    private final AccountRepository accounts;
    public TransferService(AccountRepository accounts) { this.accounts = accounts; }

    @Transactional(rollbackFor = Exception.class)          // checked exceptions roll back too
    public void transfer(long from, long to, BigDecimal amount) throws InsufficientFundsException {
        Account a = accounts.findById(from).orElseThrow();
        Account b = accounts.findById(to).orElseThrow();
        a.debit(amount);                                    // managed entities: flushed on commit, no save() needed
        b.credit(amount);
    }
}
~~~

### 2. Self-invocation bug and fixes 🔴
~~~java
@Service class OrderService {
    public void process() { this.save(); }                  // BYPASSES the proxy: no transaction!
    @Transactional public void save() { }
}
// fix 1: move save() to another bean   fix 2: TransactionTemplate   fix 3: put @Transactional on process()
~~~

### 3. TransactionTemplate (programmatic) 🟡
~~~java
Result r = new TransactionTemplate(txManager).execute(status -> {
    // work inside a transaction; status.setRollbackOnly() to roll back without exception
    return doWork();
});
~~~

### 4. Independent audit write 🔴
~~~java
@Service class AuditService {
    @Transactional(propagation = Propagation.REQUIRES_NEW)   // commits even if the caller rolls back
    public void record(AuditEvent e) { repo.save(e); }
}
// must be a DIFFERENT bean from the caller (proxy), and watch the connection pool
~~~

### 5. Read-only query 🟡
~~~java
@Transactional(readOnly = true)
public List<OrderView> list(long userId) { return repo.findViewsByUserId(userId); }
~~~

### 6. Run something only after commit 🔴
~~~java
@Transactional
public void placeOrder(Order o) {
    repo.save(o);
    publisher.publishEvent(new OrderPlaced(o.getId()));
}
@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
void on(OrderPlaced e) { emailClient.send(e.orderId()); }   // not sent if the transaction rolls back
~~~
For guaranteed delivery use an **outbox table** written in the same transaction.

### 7. Optimistic locking with retry 🟡
~~~java
@Entity class Account { @Version long version; /* ... */ }

@Retryable(retryFor = OptimisticLockingFailureException.class, maxAttempts = 3)   // outside the transaction
public void adjust(long id, BigDecimal delta) { inner.adjustInTx(id, delta); }
~~~
Retry **around** the transactional method (new transaction per attempt).

### 8. A logging aspect 🟡
~~~java
@Aspect @Component
class TimingAspect {
    @Around("execution(* com.app..service..*(..))")
    Object time(ProceedingJoinPoint pjp) throws Throwable {
        long t0 = System.nanoTime();
        try { return pjp.proceed(); }
        finally { log.info("{} took {} ms", pjp.getSignature(), (System.nanoTime() - t0) / 1_000_000); }
    }
}
~~~

### 9. @Async with its own executor 🟡
~~~java
@Configuration @EnableAsync
class AsyncConfig {
    @Bean(name = "mailExecutor")
    Executor mailExecutor() {
        var ex = new ThreadPoolTaskExecutor();
        ex.setCorePoolSize(4); ex.setMaxPoolSize(8); ex.setQueueCapacity(200);
        ex.setThreadNamePrefix("mail-"); ex.setRejectedExecutionHandler(new ThreadPoolExecutor.CallerRunsPolicy());
        ex.initialize(); return ex;
    }
}
@Async("mailExecutor") public CompletableFuture<Void> sendAsync(Mail m) { /* no tx / security context here */ return CompletableFuture.completedFuture(null); }
~~~

### 10. Diagnosing transactions 🔴
~~~
logging.level.org.springframework.transaction.interceptor=TRACE      # begin/commit/rollback decisions
logging.level.org.springframework.orm.jpa=DEBUG
TransactionSynchronizationManager.isActualTransactionActive()          # am I in a tx right now?
spring.jpa.show-sql=true  (or datasource-proxy) to count queries per transaction
~~~`
        },
        {
            no: 9, id: "questions", title: "Common interview questions", view: "full", type: "qa",
            groups: [
                {
                    title: "Level 1: Fundamentals",
                    items: [
                        { q: "What is AOP and where does Spring use it?", a: "AOP separates cross-cutting concerns from business logic by applying advice around method calls. Spring uses it for §@Transactional§, §@Async§, §@Cacheable§, method security, retries and metrics, implemented with runtime proxies.", follow: ["Name the advice types.", "What is a pointcut?"] },
                        { q: "JDK dynamic proxy vs CGLIB?", a: "JDK proxies implement the target's interfaces (target needs one); CGLIB generates a subclass (can't proxy final classes/methods). Boot defaults to CGLIB so you can inject by concrete class.", follow: ["Why can't you inject by class with a JDK proxy?"] },
                        { q: "What does @Transactional do?", a: "A proxy interceptor opens or joins a transaction (binding the connection to the thread), runs the method, commits on success and rolls back on failure per the rollback rules.", follow: ["Where do you put it?", "What's the default rollback rule?"] },
                        { q: "Which exceptions trigger rollback by default?", a: "Unchecked: §RuntimeException§ and §Error§. Checked exceptions commit unless configured with §rollbackFor§.", follow: ["Why that default?"] },
                        { q: "What are ACID properties?", a: "Atomicity (all or nothing), Consistency (valid state to valid state), Isolation (concurrent transactions don't interfere beyond the level), Durability (committed data survives crashes).", follow: ["Which one do isolation levels tune?"] },
                        { q: "What are the transaction isolation levels?", a: "READ_UNCOMMITTED, READ_COMMITTED, REPEATABLE_READ, SERIALIZABLE; each prevents more anomalies (dirty, non-repeatable, phantom reads) at higher cost.", follow: ["What does DEFAULT mean?"] }
                    ]
                },
                {
                    title: "Level 2: Intermediate",
                    items: [
                        { q: "Why does @Transactional not work when a method calls another @Transactional method in the same class?", a: "Self-invocation bypasses the proxy: §this.method()§ calls the raw target, so no transaction interceptor runs. Move the method to another bean, use §TransactionTemplate§, put the annotation on the outer method, or use AspectJ mode.", follow: ["Other cases where it's skipped?"] },
                        { q: "Explain REQUIRED vs REQUIRES_NEW.", a: "REQUIRED joins the caller's transaction (or creates one); an inner failure makes the shared transaction rollback-only. REQUIRES_NEW suspends the caller and runs in a separate transaction on a second connection, committing or rolling back independently (e.g. audit log).", follow: ["Any risks of REQUIRES_NEW?", "What is NESTED?"] },
                        { q: "What is UnexpectedRollbackException?", a: "An inner REQUIRED method threw and marked the shared transaction rollback-only; the outer code caught the exception and tried to commit, so Spring throws to say the transaction was silently rolled back. Use REQUIRES_NEW or don't swallow.", follow: ["How do you prevent it?"] },
                        { q: "What does readOnly = true actually do?", a: "It's a hint: Hibernate skips dirty-checking/flush (FlushMode MANUAL), some drivers/routing use read replicas. It doesn't prevent writes at the database in general and isn't a security feature.", follow: ["When does it help?"] },
                        { q: "Why does @Async lose my transaction and security context?", a: "Transactions and security contexts are held in ThreadLocals; the async method runs on another thread. Pass the needed data as arguments, start a new transaction inside, or use delegating executors/TaskDecorators for context propagation.", follow: ["How would you propagate MDC?"] },
                        { q: "LazyInitializationException: why and how to fix?", a: "A lazy association was accessed after the persistence context closed. Fix by loading what you need inside the transaction (fetch join, entity graph, DTO projection), not by making everything eager. Open-in-view hides it but holds connections.", follow: ["What's wrong with EAGER everywhere?"] }
                    ]
                },
                {
                    title: "Level 3: Advanced",
                    items: [
                        { q: "How does Spring create a proxy for a bean?", a: "In a BeanPostProcessor (auto-proxy creator) after initialisation: it checks whether any advisor's pointcut matches the bean; if so, wraps it in a JDK or CGLIB proxy and registers that proxy as the bean. Other beans get the proxy; the target is hidden inside.", follow: ["Why do early-created beans miss proxies?"] },
                        { q: "Walk through what happens in a @Transactional call.", a: "The TransactionInterceptor reads the attributes, asks the PlatformTransactionManager for a transaction per propagation (binding the connection/EntityManager to the thread), invokes the target, then commits (only the outermost owner actually commits) or rolls back based on the exception and rules; on commit JPA flushes pending changes, so commit-time errors surface after the method returns.", follow: ["What binds a transaction to a thread?"] },
                        { q: "How would you design for atomic DB write + message publish?", a: "Use the transactional outbox: write the event row in the same DB transaction, a relay publishes it, consumers are idempotent. Alternatively publish after commit with §@TransactionalEventListener§ (risk of loss if the process dies).", follow: ["Why not publish inside the transaction?"] },
                        { q: "How do isolation levels differ in PostgreSQL vs MySQL?", a: "PostgreSQL defaults to READ_COMMITTED and its REPEATABLE_READ is snapshot isolation (no phantoms, but write skew; serialisation failures need retries). MySQL InnoDB defaults to REPEATABLE_READ with snapshot reads and next-key locks for locking reads. Don't assume identical semantics.", follow: ["How do you prevent lost updates?"] },
                        { q: "Optimistic vs pessimistic locking in JPA?", a: "Optimistic uses a §@Version§ column and fails at commit on conflict (retry); no locks held, best for low contention. Pessimistic (§PESSIMISTIC_WRITE§ / §FOR UPDATE§) blocks others, suited to hot rows with short transactions but risks deadlocks.", follow: ["What exception signals a conflict?"] },
                        { q: "Why retry outside the transaction?", a: "A failed transaction is already rolled back/rollback-only; re-running inside it is meaningless. Wrap the transactional call in a retry aspect with higher precedence so each attempt starts a fresh transaction.", follow: ["How does aspect order work?"] },
                        { q: "How can REQUIRES_NEW cause a deadlock?", a: "Each outer transaction holds a connection while waiting to acquire a second one for the inner transaction; with a small pool all connections are held by outers, so no inner can start. Increase the pool, avoid nesting, or restructure.", follow: ["How would you detect it?"] }
                    ]
                },
                {
                    title: "Level 4: Scenario-based",
                    items: [
                        { q: "Data is partially saved after an exception; the @Transactional didn't roll back.", a: "Check: checked exception (add §rollbackFor§), exception caught and swallowed inside, self-invocation, method not public/called on a non-proxy, final class, wrong thread, or non-transactional store. Enable transaction TRACE logging to see begin/commit/rollback decisions.", follow: ["How do you verify in a test?"] },
                        { q: "An audit record must persist even when the business transaction rolls back.", a: "Write it in a §REQUIRES_NEW§ method on a separate bean (proxy), or via an outbox/async path. Beware the second connection and failure handling inside the audit write.", follow: ["What if audit write fails?"] },
                        { q: "Emails are sent for orders that later roll back.", a: "The email is sent inside the transaction. Publish an event and send it in §AFTER_COMMIT§ (or via outbox) so only committed orders trigger emails.", follow: ["What if the app crashes after commit?"] },
                        { q: "Endpoint is slow and the DB connection pool is exhausted under load.", a: "Transactions are too long (remote calls, lazy loading during serialisation with open-in-view) or REQUIRES_NEW nesting. Shorten transactions, disable open-in-view, fetch with projections, size the pool, and add timeouts.", follow: ["What metrics would you look at?"] }
                    ]
                }
            ]
        },
        {
            no: 10, id: "scenarios", title: "Scenario-based engineering problems", view: "full", type: "scenarios",
            items: [
                {
                    title: "@Transactional silently does nothing",
                    body: `**Problem:** exceptions don't roll back; no transaction is active; data is partially saved.

**Possible causes**
- Self-invocation (§this.method()§) bypasses the proxy.
- Method is §private§/§final§, class is §final§, or object not a Spring bean (§new§).
- Checked exception without §rollbackFor§; exception swallowed inside.
- Call happens on another thread (§@Async§, executor).
- Wrong §@Transactional§ import or multiple transaction managers.

**Investigation**
- Set §org.springframework.transaction.interceptor=TRACE§; log §isActualTransactionActive()§; inspect the injected bean class (is it a proxy?).

**Solutions**
- Move the method to a different bean or use §TransactionTemplate§.
- Add §rollbackFor§, stop swallowing exceptions, keep work on the request thread or start a transaction in the async method.

**Trade-offs:** splitting beans adds classes; programmatic transactions are explicit but more verbose.`
                },
                {
                    title: "UnexpectedRollbackException: Transaction silently rolled back",
                    body: `**Problem:** the outer method catches an exception and returns normally but commit throws.

**Possible causes**
- An inner §REQUIRED§ transactional method threw, marking the shared transaction rollback-only; the outer swallowed the exception.

**Investigation**
- TRACE logs show "Participating in existing transaction" then "Marking as rollback-only".

**Solutions**
- Let the exception propagate, or run the risky inner part in §REQUIRES_NEW§, or restructure so the outer doesn't depend on the inner's failure.

**Trade-offs:** REQUIRES_NEW isolates failure but uses another connection and can leave partial results you must reconcile.`
                },
                {
                    title: "Connection pool exhausted / requests time out waiting for a connection",
                    body: `**Problem:** Hikari "Connection is not available, request timed out after 30000ms".

**Possible causes**
- Long transactions (remote calls, slow queries, user-think time).
- Open-in-view holding connections while serialising responses.
- Nested §REQUIRES_NEW§ requiring two connections per request.
- Connection leaks (manual JDBC not closed).

**Investigation**
- Hikari metrics (active/pending), thread dump showing threads waiting in §HikariPool.getConnection§, slow query log, transaction duration histograms.

**Solutions**
- Shrink transactions; remove I/O from them; disable open-in-view; fix leaks; right-size the pool; avoid nested new transactions.

**Trade-offs:** a bigger pool can overload the DB; shorter transactions may need re-architecture (outbox, async steps).`
                },
                {
                    title: "LazyInitializationException after a refactor",
                    body: `**Problem:** accessing a collection in the controller/mapper throws "could not initialize proxy - no Session".

**Possible causes**
- The service returns entities and the transaction ended; open-in-view disabled or request thread changed.

**Investigation**
- Check where the lazy association is touched relative to the transaction boundary; query log shows lazy selects.

**Solutions**
- Load needed data inside the transaction (§JOIN FETCH§/§@EntityGraph§/DTO projection); map to DTOs in the service.

**Trade-offs:** fetch joins can multiply rows or break pagination; projections reduce flexibility but are fast and explicit.`
                },
                {
                    title: "Lost updates: two requests overwrite each other's changes",
                    body: `**Problem:** concurrent edits to the same entity lose one update; stock/balance drifts.

**Possible causes**
- Read-modify-write under READ_COMMITTED with no locking/version check.

**Investigation**
- Reproduce with two parallel requests; inspect SQL (§UPDATE … WHERE id=?§ without version).

**Solutions**
- §@Version§ optimistic locking with retry; atomic SQL update (§SET qty = qty - ? WHERE qty >= ?§); pessimistic lock for hot rows.

**Trade-offs:** optimistic requires retry handling; pessimistic reduces concurrency; SERIALIZABLE is heavy and needs retries.`
                },
                {
                    title: "@Async method runs synchronously or loses context",
                    body: `**Problem:** the call blocks the caller, or MDC/security/transaction context is missing in the async work.

**Possible causes**
- Self-invocation or §@EnableAsync§ missing; method not public.
- Context is thread-bound and not copied to the executor thread.

**Investigation**
- Log thread names; confirm the bean is a proxy; check executor config.

**Solutions**
- Call from another bean; add §@EnableAsync§; configure a named executor with a §TaskDecorator§ copying MDC/security; pass data explicitly and start a new transaction inside.

**Trade-offs:** decorators add overhead; copying security context requires care.`
                }
            ]
        },
        {
            no: 11, id: "mistakes", title: "Common mistakes and misconceptions", view: "full", type: "md",
            body: `| ⚠️ Mistake / misconception | ✅ Correct understanding |
|---|---|
| "§@Transactional§ works anywhere." | Only through the Spring proxy: not self-invocation, §new§ objects, §private§/§final§ methods. |
| "Checked exceptions roll back." | They commit by default; use §rollbackFor§. |
| "Catching the exception keeps the transaction healthy." | The transaction may already be rollback-only (REQUIRED inner failure). |
| "§readOnly=true§ forbids writes." | It's a hint/optimisation, not enforcement. |
| "Put §@Transactional§ on repositories/controllers." | Put it on the **service** (use-case) layer. |
| "REQUIRES_NEW is a safe default." | It uses extra connections and can deadlock a small pool. |
| "@Async methods share the caller's transaction." | They run on another thread: no transaction/security/MDC. |
| "Send emails inside the transaction." | They fire even if the transaction rolls back; use after-commit/outbox. |
| "Increase isolation to SERIALIZABLE to be safe." | It trades correctness for throughput and retries; prefer targeted locking/versions. |
| "JPA §save()§ is required for changes." | Managed entities are flushed by dirty checking at commit. |
| "Open-in-view is harmless." | It holds a connection for the whole request and hides N+1/lazy issues. |
| "JDK and CGLIB proxies are interchangeable." | JDK needs interfaces; final members can't be CGLIB-proxied. |
| "Spring AOP can advise anything." | Only method executions on Spring beans via proxies. |
| "Long transactions are fine if the code is correct." | They hold connections/locks and cause pool exhaustion and contention. |
| "Interview mistake: reciting propagation tables." | Give the one scenario for each (audit log → REQUIRES_NEW) and the pitfalls. |`
        },
        {
            no: 12, id: "framework", title: "Interview answer framework", view: "full", type: "md",
            body: `### Structure
**Symptom → Proxy/Mechanism → Rule → Fix → Trade-off**

For transaction questions, always anchor on **what runs where**: *which proxy, which thread, which connection*.

### Example: "Why might @Transactional not roll back?"
**⛔ Weak answer**
> "Maybe the exception is checked or something is wrong with the config."

Why weak: no systematic list, no mechanism, no verification step.

**✅ Strong answer**
> "@Transactional is applied by a proxy, so I'd check four things. One, the call must go through the proxy: self-invocation, private/final methods, or an object created with new skip the interceptor. Two, the exception type: by default only RuntimeException and Error roll back, checked exceptions commit unless rollbackFor is set. Three, the exception must reach the interceptor: if it's caught and swallowed inside the method, or a joined REQUIRED inner call marked the transaction rollback-only, behaviour changes. Four, the thread: transactions are thread-bound, so @Async work isn't covered. I'd confirm with TRACE logging on the transaction interceptor and isActualTransactionActive(), then fix by moving the method to another bean or using TransactionTemplate."

### Drills
- **Always name the proxy and the thread** when explaining transaction behaviour.
- **Propagation:** attach a real scenario (audit log, outbox, report).
- **Isolation:** state the anomaly you're preventing and the database's default.
- **Bug hunts:** list causes in order of likelihood, then the single log/setting you'd use to confirm.`
        },
        {
            no: 13, id: "usecases", title: "Real-world engineering use cases", view: "full", type: "md",
            body: `### Backend use cases 🔴
- **Service-layer transactions** for use cases (place order, transfer funds): all-or-nothing writes.
- **Audit/outbox writes** with REQUIRES_NEW or same-transaction outbox rows.
- **Caching** read-heavy lookups with §@Cacheable§ and explicit eviction.
- **Method security** (§@PreAuthorize§) enforced via proxies.

### Production use cases 🟡
- **Retry + optimistic locking** for hot entities.
- **After-commit side effects** (emails, events) to avoid phantom notifications.
- **Timing/metrics aspects** (Micrometer §@Timed§) and structured logging.
- **Async processing** with bounded executors and context propagation.

### Architectural use cases 🟡
- Transaction boundaries as **consistency boundaries**; across services use sagas/outbox, not distributed transactions.
- CQRS-style read-only paths with replicas (§readOnly§ routing).

### Performance use cases 🟡
- Batch inserts within a single transaction; short read-only transactions; projections to avoid lazy loading and large persistence contexts.

### Failure scenarios ⚠️
- Silent non-transactional calls, rollback-only surprises, pool exhaustion, deadlocks from lock ordering/REQUIRES_NEW, lost updates, lost context in async work, duplicate side effects on retries.`
        },
        {
            no: 14, id: "quick", title: "Quick revision (5-10 minutes)", view: "quick", type: "md",
            body: `### ⚡ Proxies
Spring AOP = runtime proxies on beans; method execution only. JDK proxy (interfaces) vs CGLIB (subclass; no final). Boot defaults to CGLIB. Proxy created in BPP after init. **Self-invocation skips advice.**

### ⚡ @Transactional
Interceptor → TransactionManager → connection **bound to thread**. Service layer, public methods. Rollback on **RuntimeException/Error** only; checked → §rollbackFor§. §readOnly§ = hint. Errors at commit surface after the method.

### ⚡ Propagation
REQUIRED (join; inner failure ⇒ rollback-only) · **REQUIRES_NEW** (independent, 2nd connection) · SUPPORTS · NOT_SUPPORTED · MANDATORY · NEVER · NESTED (savepoint).

### ⚡ Isolation
READ_COMMITTED stops dirty reads; REPEATABLE_READ + non-repeatable; SERIALIZABLE + phantoms. Defaults: PostgreSQL RC, MySQL RR.

### ⚡ Pitfalls
self-invocation · private/final · swallowed exceptions · UnexpectedRollbackException · @Async/new thread · long transactions/pool exhaustion · open-in-view · REQUIRES_NEW deadlock · messages inside transactions.

### ⚡ Fixes
other bean / TransactionTemplate · rollbackFor · AFTER_COMMIT or outbox · §@Version§ + retry · shorten transactions.

### 🎯 Critical questions
1. Why doesn't @Transactional work? 2. REQUIRED vs REQUIRES_NEW. 3. Rollback rules. 4. JDK vs CGLIB. 5. Isolation anomalies. 6. How to publish after commit? 7. Lost update prevention.`
        },
        {
            no: 15, id: "onepage", title: "One-page ultra-quick revision", view: "quick", type: "md",
            body: `~~~
SPRING AOP & TRANSACTIONS: ONE-PAGE SHEET
==============================================================================
AOP          aspect / advice (@Before @After @AfterReturning @AfterThrowing @Around) / pointcut / join point
             Spring AOP = RUNTIME PROXY, method execution on beans only (AspectJ = compile/load weaving)
PROXIES      JDK (interfaces) vs CGLIB (subclass, no final) ; Boot default CGLIB ; created in BPP.afterInit
SKIPPED WHEN self-invocation (this.x()), new-created object, private/final method, other thread, non-bean
@TRANSACTIONAL  proxy -> TransactionInterceptor -> TxManager ; connection/EM bound to THREAD (ThreadLocal)
             service layer, public methods | rollback: RuntimeException/Error ONLY (checked -> rollbackFor)
             readOnly = hint | errors can surface at COMMIT (after method returns)
PROPAGATION  REQUIRED(default, join) | REQUIRES_NEW(independent, 2nd connection) | SUPPORTS | NOT_SUPPORTED
             MANDATORY | NEVER | NESTED(savepoint)
ROLLBACK-ONLY  inner REQUIRED failure + outer swallows -> UnexpectedRollbackException
ISOLATION    RC: no dirty | RR: + non-repeatable | SERIALIZABLE: + phantoms ; PG default RC, MySQL default RR
LOCKING      @Version optimistic + retry (outside tx) | PESSIMISTIC_WRITE for hot rows | atomic UPDATE
AFTER COMMIT @TransactionalEventListener(AFTER_COMMIT) or OUTBOX (same tx) ; never send inside the tx
ASYNC        another thread: NO tx / security / MDC ; @EnableAsync ; named executor ; same proxy limits
DIAGNOSE     TRACE org.springframework.transaction.interceptor ; isActualTransactionActive() ; Hikari metrics

CRITICAL MISTAKES
  - self-invocation               - swallowed exceptions / rollback-only
  - checked exception no rollbackFor - remote calls inside transactions
  - REQUIRES_NEW pool deadlock     - open-in-view + lazy loading, long transactions
~~~`
        },
        {
            no: 18, id: "priority", title: "Topic priority", view: "full", type: "md",
            body: `### 🔴 P0: Must know
- AOP basics; Spring proxies (JDK vs CGLIB); self-invocation and other bypass cases.
- §@Transactional§ mechanics and default rollback rules.
- Propagation (REQUIRED, REQUIRES_NEW) and rollback-only behaviour.
- Isolation levels and the anomalies they prevent.
- Transaction/JPA interplay (persistence context, lazy loading).

### 🟡 P1: Strongly recommended
- NESTED, SUPPORTS/NOT_SUPPORTED/MANDATORY/NEVER semantics.
- After-commit side effects, outbox pattern.
- Optimistic vs pessimistic locking and retry placement.
- §@Async§ pitfalls and context propagation; §@Cacheable§.
- Connection pool interaction; long transactions.

### 🟢 P2: Advanced differentiators
- Aspect ordering, writing custom aspects/pointcuts.
- Transaction synchronisation callbacks; multiple transaction managers.
- DB isolation differences (PostgreSQL vs MySQL), write skew.
- Open-in-view trade-offs.

### ⚪ P3: Specialised
- AspectJ load-time weaving, distributed transactions (XA/JTA), reactive transactions.
- Read/write splitting with routing datasources.
- Saga frameworks and compensating transactions.`
        }
    ],

    flashcards: [
        { q: "How does Spring implement AOP?", a: "With runtime proxies (JDK dynamic or CGLIB) created by BeanPostProcessors; only method executions on Spring beans are advised." },
        { q: "JDK proxy vs CGLIB?", a: "JDK: interface-based. CGLIB: subclass-based, can't proxy final classes/methods. Boot defaults to CGLIB." },
        { q: "Why does self-invocation skip @Transactional?", a: "this.method() calls the raw target, not the proxy, so no interceptor runs." },
        { q: "Default rollback rule?", a: "RuntimeException and Error roll back; checked exceptions commit unless rollbackFor is set." },
        { q: "Default propagation?", a: "REQUIRED: join the existing transaction or create one." },
        { q: "What does REQUIRES_NEW do?", a: "Suspends the current transaction and runs in a new, independent one on a second connection." },
        { q: "What is NESTED propagation?", a: "A savepoint inside the outer transaction (needs JDBC savepoint support); inner rollback goes back to the savepoint." },
        { q: "What causes UnexpectedRollbackException?", a: "An inner REQUIRED method failed (rollback-only) and the outer tried to commit after catching the exception." },
        { q: "Does readOnly=true prevent writes?", a: "No. It's a hint (skips dirty checking, may use replicas), not enforcement." },
        { q: "Where should @Transactional go?", a: "On the service layer, on public methods of classes (use-case boundaries)." },
        { q: "What binds a transaction to a thread?", a: "TransactionSynchronizationManager uses ThreadLocals for the connection/EntityManager." },
        { q: "Does @Async share the caller's transaction?", a: "No. It runs on another thread, so no transaction, security or MDC context." },
        { q: "Which isolation level prevents dirty reads?", a: "READ_COMMITTED and above." },
        { q: "Which anomaly does SERIALIZABLE additionally prevent?", a: "Phantom reads (and write skew)." },
        { q: "Default isolation in PostgreSQL and MySQL InnoDB?", a: "PostgreSQL: READ_COMMITTED. MySQL InnoDB: REPEATABLE_READ." },
        { q: "How do you send an email only if the transaction commits?", a: "@TransactionalEventListener(AFTER_COMMIT) or an outbox written in the same transaction." },
        { q: "Why retry outside the transaction?", a: "A failed transaction is rolled back; each attempt needs a fresh transaction, so the retry aspect must wrap the transactional method." },
        { q: "How do you prevent lost updates?", a: "@Version optimistic locking with retry, atomic UPDATE statements, or pessimistic locks for hot rows." },
        { q: "Why does LazyInitializationException occur?", a: "A lazy association was accessed after the persistence context closed. Load data inside the transaction (fetch join/projection)." },
        { q: "Open-in-view downsides?", a: "Holds a DB connection for the whole request, hides N+1 and lazy loading in the view layer." },
        { q: "How can REQUIRES_NEW deadlock a pool?", a: "Outer transactions hold connections while waiting for a second one for the inner; if the pool is exhausted nobody proceeds." },
        { q: "Which methods can't be proxied by CGLIB?", a: "final methods/classes (and private methods aren't advised)." },
        { q: "How do you use transactions programmatically?", a: "TransactionTemplate.execute(...) or PlatformTransactionManager; safe against self-invocation." },
        { q: "How do you diagnose transaction behaviour?", a: "TRACE logging of org.springframework.transaction.interceptor and isActualTransactionActive()." },
        { q: "What does @EnableAsync do?", a: "Registers async processing so @Async calls run via a TaskExecutor on another thread." },
        { q: "Why can commit-time exceptions surprise you?", a: "JPA flushes at commit; constraint/version errors appear after the method body, in the proxy, outside your try/catch." }
    ],

    checklist: {
        Beginner: [
            "I can explain what AOP and a proxy are in Spring.",
            "I know @Transactional's purpose and where to place it.",
            "I know ACID and the four isolation levels by name.",
            "I know the default rollback behaviour."
        ],
        Intermediate: [
            "I can explain self-invocation and fix it.",
            "I can explain REQUIRED vs REQUIRES_NEW with a real use case.",
            "I can explain why @Async loses transactions/context.",
            "I can explain readOnly and LazyInitializationException fixes.",
            "I use rollbackFor appropriately for checked exceptions."
        ],
        "Interview-ready": [
            "I can walk through a @Transactional call end to end (proxy, manager, thread binding, commit/rollback).",
            "I can explain rollback-only and UnexpectedRollbackException.",
            "I can design after-commit side effects and the outbox pattern.",
            "I can compare optimistic and pessimistic locking and place retries correctly.",
            "I can debug a non-working transaction using logs and checks."
        ],
        Strong: [
            "I can reason about isolation differences across databases and choose locking accordingly.",
            "I can diagnose pool exhaustion from transaction design and metrics.",
            "I can write custom aspects with correct ordering.",
            "I can design transaction boundaries across services without distributed transactions."
        ]
    }
});
