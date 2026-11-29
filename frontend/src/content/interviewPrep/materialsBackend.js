import { m } from "./util";

// Phase 3 (Days 43-63): persistence, security, testing, Redis, Kafka, microservices, LLD.
export const materials = [
    m({
        id: "hibernate-jpa", phase: 3, area: "Hibernate", title: "JPA and Hibernate: persistence context and entity lifecycle",
        why: "Hibernate hides SQL, which is great until it quietly runs 500 queries or silently skips an update.",
        intuition: "The persistence context is a per-transaction 'workspace' that tracks every entity you load. At flush time Hibernate compares each entity with its original snapshot and writes the differences (dirty checking).",
        depth: `
### Entity states
- **Transient**: new object, unknown to Hibernate.
- **Managed/Persistent**: attached to a session; changes are auto-detected.
- **Detached**: was managed, session closed.
- **Removed**: scheduled for deletion.

### Key behaviours
- **First-level cache**: same id loaded twice in one session returns the same instance.
- **Dirty checking**: modify a managed entity inside a transaction and §save()§ is unnecessary; flush happens at commit (or before a query that needs consistency).
- §save/persist§ vs §merge§: merge copies state of a detached object into a managed one.
- **Lazy vs eager**: §@ManyToOne§ and §@OneToOne§ default to EAGER, §@OneToMany§/§@ManyToMany§ to LAZY. Prefer LAZY everywhere and fetch explicitly. Accessing a lazy association after the session closes throws §LazyInitializationException§ (fix with fetch join / DTO projection, not Open-Session-In-View).
- **Relationships**: owning side holds the foreign key (§mappedBy§ on the inverse side). Keep both sides in sync with helper methods.
- **Cascade & orphanRemoval** control lifecycle propagation; use sparingly.
- **equals/hashCode** on entities: base on a business key or id carefully, never on lazy collections.
- **Inheritance mapping**: SINGLE_TABLE, JOINED, TABLE_PER_CLASS.

~~~java
@Entity
class Order {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) Long id;
    @Version long version;                               // optimistic locking
    @ManyToOne(fetch = FetchType.LAZY) Customer customer;
    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    List<OrderLine> lines = new ArrayList<>();
    void addLine(OrderLine l) { lines.add(l); l.setOrder(this); }
}
~~~`,
        mistakes: ["Leaving ManyToOne as EAGER and loading half the database.", "Exposing entities directly in APIs.", "Using §@Data§ (Lombok) on entities, breaking equals/hashCode/toString with lazy collections."],
        questions: {
            basic: ["What is the persistence context?", "Lazy vs eager?"],
            intermediate: ["What is dirty checking?", "persist vs merge?"],
            advanced: ["Why does LazyInitializationException occur and how do you fix it properly?", "What does the owning side of a relationship mean?"],
            scenario: ["An update to a managed entity did not hit the database. List the possible causes."],
        },
        task: "Turn on SQL logging, load an Order with lines and print the number of queries; explain every statement Hibernate emitted.",
        recall: ["Draw the four entity states and the transitions."],
        minutes: 60,
    }),

    m({
        id: "jpa-performance-locking", phase: 3, area: "Hibernate", title: "N+1, fetch strategies, batching and JPA locking",
        why: "N+1 queries are the number-one JPA production performance bug.",
        intuition: "Loading 100 orders and then touching each order's customer lazily fires 1 query for orders + 100 for customers = 101.",
        depth: `
### Detect
Enable §spring.jpa.show-sql§ or a datasource proxy / Hibernate statistics; assert query counts in tests.

### Fix options
1. **Fetch join**: §select o from Order o join fetch o.customer§ (careful: collection fetch joins + pagination apply in memory).
2. **@EntityGraph** on a repository method.
3. **Batch fetching**: §hibernate.default_batch_fetch_size=50§ turns N queries into N/50.
4. **DTO projection**: select only what the endpoint needs (§select new com.x.OrderDto(...)§ or interface projections), often the best choice for read APIs.
5. Avoid fetching two collections in one query (Cartesian product, MultipleBagFetchException).

### Writes
- JDBC batching (§hibernate.jdbc.batch_size§, ordered inserts); IDENTITY id generation disables insert batching, use SEQUENCE.
- Bulk updates with §@Modifying@Query§ bypass the persistence context (clear it afterwards).

### Locking
- **Optimistic**: §@Version§; a concurrent update throws §OptimisticLockException§ and you retry or tell the user.
- **Pessimistic**: §@Lock(PESSIMISTIC_WRITE)§ issues SELECT FOR UPDATE; keep it short; set a lock timeout.

~~~java
interface OrderRepo extends JpaRepository<Order, Long> {
    @EntityGraph(attributePaths = {"customer"})
    List<Order> findByStatus(Status s);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Product p where p.id = :id")
    Optional<Product> lockById(@Param("id") Long id);
}
~~~`,
        mistakes: ["Fixing N+1 by switching everything to EAGER.", "Paginating a collection fetch join.", "Relying on §findAll()§ for list screens."],
        questions: {
            basic: ["What is the N+1 problem?", "Fetch join vs entity graph?"],
            intermediate: ["How do you detect N+1 in a test?", "Optimistic vs pessimistic locking in JPA?"],
            advanced: ["Why does IDENTITY generation hurt batching?", "Why is pagination with collection fetch join dangerous?"],
            scenario: ["An orders list API takes 6 seconds with 200 rows. Walk through your diagnosis."],
        },
        task: "Create an N+1 in a demo, prove it with query count, fix it with an entity graph, then with a DTO projection, and compare.",
        recall: ["List five ways to fix N+1 and when each is best."],
        minutes: 60,
    }),

    m({
        id: "spring-security-jwt", phase: 3, area: "Security", title: "Spring Security, JWT and OAuth2 basics",
        why: "Security questions test whether you understand the request flow, not just annotations.",
        intuition: "Authentication answers 'who are you?', authorization answers 'what may you do?'. Spring Security is a chain of servlet filters in front of your controllers.",
        depth: `
- **Filter chain**: each request passes SecurityFilterChain filters; the authenticated principal is stored in the §SecurityContext§ (per request for stateless APIs).
- **Passwords**: store with a slow adaptive hash (bcrypt/argon2) via §PasswordEncoder§; never encrypt or use fast hashes.
- **Session vs JWT**: sessions keep state on the server; JWT is a signed token (header.payload.signature) the client sends in §Authorization: Bearer§. The server verifies the signature and expiry without a DB lookup.
- **JWT cautions**: do not put secrets in the payload (it is only base64-encoded), keep access tokens short-lived, use refresh tokens with rotation, plan for revocation (denylist or short expiry), validate §exp§, §iss§, §aud§, and never accept the §none§ algorithm.
- **OAuth2/OIDC**: OAuth2 is delegated *authorization* (authorization-code flow with PKCE for apps); OIDC adds an ID token for *authentication*. Roles: resource owner, client, authorization server, resource server.
- **Method security**: §@PreAuthorize("hasRole('ADMIN') or #id == principal.id")§; deny by default.
- **Web attacks**: CSRF matters for cookie-based sessions (disable for pure token APIs); CORS is a browser policy configured on the server; XSS (escape output, CSP); SQL injection (parameterised queries only).

~~~java
@Bean
SecurityFilterChain chain(HttpSecurity http, JwtFilter jwt) throws Exception {
    return http.csrf(c -> c.disable())
        .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .authorizeHttpRequests(a -> a.requestMatchers("/auth/**").permitAll()
                                     .anyRequest().authenticated())
        .addFilterBefore(jwt, UsernamePasswordAuthenticationFilter.class)
        .build();
}
~~~`,
        mistakes: ["Storing JWTs in localStorage without considering XSS.", "Long-lived access tokens.", "Authorising only in the UI, not on the API."],
        questions: {
            basic: ["Authentication vs authorization?", "How do you store passwords?"],
            intermediate: ["Session vs JWT trade-offs?", "What is CORS and who enforces it?"],
            advanced: ["Explain the OAuth2 authorization-code flow with PKCE.", "How do you revoke a JWT?"],
            scenario: ["A user can view another user's order by changing the id in the URL. What is the bug class and the fix?"],
        },
        task: "Add JWT login to a demo API with roles, plus an ownership check on /orders/{id}; write tests for 401, 403 and a cross-user access attempt.",
        recall: ["Explain the filter chain order for a JWT request."],
        minutes: 60,
    }),

    m({
        id: "testing-java", phase: 3, area: "Testing", title: "Testing: JUnit, Mockito, Spring Boot tests and Testcontainers",
        why: "Interviewers ask how you know your code works and how you test failures, not just the happy path.",
        intuition: "Fast unit tests catch logic errors, a smaller number of integration tests catch wiring and SQL errors, and a few end-to-end tests catch the rest (the testing pyramid).",
        depth: `
- **Unit tests** (JUnit 5): one behaviour per test, Arrange-Act-Assert, descriptive names (§shouldRejectOrderWhenStockIsZero§).
- **Mockito**: mock collaborators (§when(...).thenReturn§), verify interactions sparingly, §ArgumentCaptor§. Do not mock what you do not own or value objects.
- **Spring slices**: §@WebMvcTest§ (controllers + MockMvc), §@DataJpaTest§ (repositories on an embedded/real DB), §@SpringBootTest§ (full context; slowest).
- **Testcontainers**: run the real PostgreSQL/Kafka/Redis in Docker for integration tests, avoiding H2-vs-prod differences.
- **Testing failures**: timeouts, downstream 500s, duplicate messages, concurrent updates. These are where bugs live.
- **Testing async/Kafka**: embedded Kafka or Testcontainers; use Awaitility instead of Thread.sleep.
- **Contract testing** (Pact / Spring Cloud Contract): consumers and providers agree on the API shape.
- **Test data**: builders/fixtures; each test sets up its own data and cleans up.
- Coverage is a signal, not a goal; mutation testing shows whether tests really assert behaviour.

~~~java
@ExtendWith(MockitoExtension.class)
class OrderServiceTest {
    @Mock PaymentClient payments;  @Mock OrderRepository repo;
    @InjectMocks OrderService service;

    @Test void shouldNotSaveOrderWhenPaymentFails() {
        when(payments.charge(any())).thenThrow(new PaymentException("declined"));
        assertThrows(PaymentException.class, () -> service.place(request()));
        verify(repo, never()).save(any());
    }
}
~~~`,
        mistakes: ["Tests that assert implementation details and break on refactor.", "Using H2 and shipping Postgres-only SQL.", "Sleeping in tests."],
        questions: {
            basic: ["Unit vs integration test?", "What does @Mock do?"],
            intermediate: ["@WebMvcTest vs @SpringBootTest?", "Mock vs spy vs stub?"],
            advanced: ["How do you test a Kafka consumer's idempotency?", "Why use Testcontainers instead of H2?"],
            scenario: ["A bug reached production because a downstream service timed out. How would you have caught it with tests?"],
        },
        task: "Write unit tests for place-order including payment failure, out-of-stock and duplicate request; add one Testcontainers integration test for the repository query.",
        recall: ["Explain the testing pyramid and what each layer catches."],
    }),

    m({
        id: "redis-caching", phase: 3, area: "Redis", title: "Redis and caching strategies",
        why: "Caching is the first answer to 'make it faster' and the source of subtle consistency bugs.",
        intuition: "Redis is an in-memory data-structure server. It is fast because data lives in RAM and operations are handled by a single-threaded event loop.",
        depth: `
### Data structures
String (counters, locks, cache values), Hash (objects), List (queues), Set, Sorted Set (leaderboards, rate-limit windows), Bitmap, HyperLogLog, Stream. §TTL§ via §EXPIRE§.

### Caching patterns
- **Cache-aside** (most common): read cache → on miss read DB → write cache. Writes update DB then **invalidate** the key.
- **Write-through**: write to cache and DB together. **Write-behind**: write to cache, flush to DB asynchronously (risk of loss).
- **Read-through**: the cache library loads on miss.

### Problems and fixes
- **Stampede** (hot key expires, thousands hit the DB): request coalescing / per-key lock, jittered TTLs, refresh-ahead.
- **Penetration** (queries for keys that never exist): cache negative results briefly, Bloom filter.
- **Avalanche** (many keys expire together): randomise TTL.
- **Stale data**: choose TTL and invalidation deliberately; invalidation is the hard part.
- **Eviction**: §allkeys-lru§, §volatile-ttl§, §allkeys-lfu§; set §maxmemory§.

### Other uses
- **Distributed lock**: §SET key value NX PX 30000§ and release only if the value matches (Lua). Understand failure modes; use fencing tokens for correctness-critical work (Redlock is debated).
- **Rate limiting**: fixed window (INCR + EXPIRE), sliding window (sorted set), token bucket.
- **Persistence**: RDB snapshots vs AOF log. **Scaling**: replication, Sentinel for failover, Cluster for sharding (16384 slots).

~~~java
@Cacheable(cacheNames = "product", key = "#id")
public ProductDto get(Long id) { return mapper.toDto(repo.findById(id).orElseThrow()); }

@CacheEvict(cacheNames = "product", key = "#id")
public void update(Long id, UpdateReq r) { /* write DB */ }
~~~`,
        mistakes: ["Caching without an invalidation story.", "No TTL on cache keys.", "Using Redis as the only source of truth."],
        questions: {
            basic: ["Why is Redis fast?", "What is TTL?"],
            intermediate: ["Cache-aside vs write-through?", "Explain cache stampede and a fix."],
            advanced: ["How would you implement a safe distributed lock?", "How does Redis Cluster shard data?"],
            scenario: ["After a deploy, the DB CPU hits 100% for two minutes then recovers. The cache was flushed. What happened and how do you prevent it?"],
        },
        task: "Add cache-aside to a product-read endpoint, with TTL + jitter, and measure latency with/without cache. Add a sliding-window rate limiter with Redis.",
        recall: ["Name the three cache failure modes and a fix for each."],
    }),

    m({
        id: "kafka-fundamentals", phase: 3, area: "Kafka", title: "Kafka fundamentals: topics, partitions, offsets and consumer groups",
        why: "Event-driven systems are everywhere in product companies; Kafka is the default choice.",
        intuition: "Kafka is a distributed, append-only commit log. Producers append records; consumers read at their own pace by remembering an offset. Records are not deleted when read.",
        depth: `
- **Topic** split into **partitions**; each partition is an ordered log with increasing **offsets**. Ordering is guaranteed **only within a partition**.
- **Key → partition**: records with the same key go to the same partition (hash of key), so per-key ordering holds (e.g. all events for orderId=42).
- **Broker** stores partitions; each partition has a leader and followers (**replication factor**, **ISR**). §min.insync.replicas§ + §acks=all§ for durability.
- **Consumer group**: partitions of a topic are divided among consumers of the same group; each partition is read by at most one consumer in a group. Consumers > partitions means idle consumers. Different groups each get all messages.
- **Offsets** are committed per group per partition. **Rebalancing** happens when consumers join/leave; processing pauses briefly (cooperative rebalancing reduces this).
- **Retention** by time/size; **log compaction** keeps the latest value per key.
- **Throughput**: batching (§linger.ms§, §batch.size§), compression, sequential disk I/O, zero-copy.
- **Kafka vs RabbitMQ**: Kafka = durable replayable log, high throughput, consumers pull; RabbitMQ = smart broker routing, per-message ack/queue semantics, push, good for task queues.

~~~java
@KafkaListener(topics = "orders", groupId = "inventory")
void onOrder(ConsumerRecord<String, OrderCreated> rec, Acknowledgment ack) {
    inventory.reserve(rec.value());
    ack.acknowledge();                      // commit offset after successful processing
}
~~~`,
        mistakes: ["Assuming global ordering across partitions.", "Choosing a low-cardinality key causing hot partitions.", "Auto-committing offsets before processing finishes."],
        questions: {
            basic: ["What is a partition and why have it?", "What is a consumer group?"],
            intermediate: ["How is ordering guaranteed?", "What happens during a rebalance?"],
            advanced: ["Explain ISR and acks=all.", "How does log compaction work and when do you use it?"],
            scenario: ["Consumer lag keeps growing on one partition only. What are the possible causes?"],
        },
        task: "Run Kafka via Docker Compose, create a topic with 3 partitions, produce keyed messages, run two consumers in a group and observe assignment and ordering.",
        recall: ["Explain how partition count limits consumer parallelism."],
        minutes: 60,
    }),

    m({
        id: "kafka-reliability", phase: 3, area: "Kafka", title: "Delivery semantics, idempotency, retries and dead-letter queues",
        why: "'What if the consumer crashes after processing but before commit?' is the senior Kafka question.",
        intuition: "A network cannot tell you whether a message was processed, so you choose between losing it or processing it twice, and then make duplicates harmless.",
        depth: `
- **At-most-once**: commit before processing; a crash loses the message.
- **At-least-once** (default practical choice): process then commit; a crash causes redelivery, so duplicates happen.
- **Exactly-once**: Kafka supports it inside Kafka (idempotent producer + transactions + read_committed), but end-to-end with a database requires **idempotent consumers**.
- **Idempotent consumer**: store a processed message id (unique constraint) in the same DB transaction as the business change; or make the operation naturally idempotent (upsert, set state).
- **Idempotent producer** (§enable.idempotence=true§) avoids duplicates from producer retries.
- **Outbox pattern**: write the event to an *outbox table* in the same DB transaction as the business change, and a relay (poller/CDC e.g. Debezium) publishes it. This solves the dual-write problem (DB commit succeeded but Kafka publish failed).
- **Retries & DLQ**: retry transient errors with backoff (retry topics); send poison messages to a **dead-letter topic** with error metadata; alert and provide a replay tool.
- **Schema evolution**: use a registry (Avro/Protobuf), add optional fields, never reuse or remove fields casually; define compatibility mode (backward/forward).
- **Poison pill and ordering**: blocking retries preserve order but stall the partition; non-blocking retries break order.

~~~java
@Transactional
void handle(OrderCreated e) {
    if (processed.existsById(e.eventId())) return;       // idempotency check
    inventory.reserve(e.orderId(), e.items());
    processed.save(new ProcessedEvent(e.eventId()));      // same transaction
}
~~~`,
        mistakes: ["Publishing to Kafka inside a DB transaction and hoping both succeed.", "Retrying forever on a poison message.", "Assuming exactly-once covers external side effects."],
        questions: {
            basic: ["At-most vs at-least vs exactly-once?", "What is a dead-letter queue?"],
            intermediate: ["How do you make a consumer idempotent?", "What is the outbox pattern and what problem does it solve?"],
            advanced: ["How do Kafka transactions work?", "How do you evolve a message schema safely?"],
            scenario: ["Customers received two confirmation emails for one order. Trace how that happened and fix it."],
        },
        task: "Implement an outbox table + poller publisher for the order-created event, plus an idempotent consumer with a processed-events table. Kill the consumer mid-processing and show no duplicates.",
        recall: ["Draw the outbox flow."],
        minutes: 60,
    }),

    m({
        id: "microservices-resilience", phase: 3, area: "Microservices", title: "Microservices, communication and resilience",
        why: "Many interviewers use microservices to test whether you understand distributed-system failure, not buzzwords.",
        intuition: "Splitting a system into services trades in-process calls (reliable, fast) for network calls (slow, can fail, can be duplicated). Everything hard about microservices follows from that.",
        depth: `
- **Boundaries**: split by business capability / bounded context (Orders, Inventory, Payments), each owning its data. Do not share a database. Start with a **modular monolith** unless teams or scaling demand otherwise.
- **Communication**: synchronous REST/gRPC (simple, coupled in time) vs asynchronous events (decoupled, eventual consistency). gRPC: binary Protobuf, HTTP/2, streaming, strict contracts.
- **API gateway**: routing, auth, rate limiting, aggregation. **Service discovery**: registry or Kubernetes DNS. **Config**: central config + secrets manager.
- **Resilience**: always set **timeouts**; **retry** only idempotent calls with exponential backoff + jitter; **circuit breaker** (closed/open/half-open) stops hammering a failing dependency; **bulkhead** isolates pools; **fallback** gives a degraded answer; **rate limit** protects callers.
- **Distributed transactions**: no two-phase commit across services. Use the **Saga** pattern: a sequence of local transactions with compensating actions (orchestration = central coordinator, choreography = services react to events).
- **Eventual consistency**: design UX and APIs for it. **CQRS**: separate write and read models when read patterns differ. **Event sourcing**: store events, derive state (powerful, complex).
- **Observability**: correlation/trace ids across services, structured logs, metrics, distributed tracing.
- **Data duplication & versioning**: consumers tolerate unknown fields; version APIs/events.

~~~java
@CircuitBreaker(name = "payments", fallbackMethod = "pending")
@Retry(name = "payments")
@TimeLimiter(name = "payments")
CompletableFuture<PaymentResult> charge(PaymentRequest r) { return client.charge(r); }
~~~

**Order saga example**: Create order (PENDING) → reserve stock → charge payment → confirm. If payment fails: release stock, cancel order (compensations).`,
        mistakes: ["Distributed monolith: services that must deploy together.", "Retrying non-idempotent calls.", "No timeouts, so one slow service exhausts all threads."],
        questions: {
            basic: ["Monolith vs microservices?", "What is an API gateway?"],
            intermediate: ["Orchestration vs choreography saga?", "What does a circuit breaker do?"],
            advanced: ["How do you handle a distributed transaction across Order, Inventory and Payment?", "When would you choose gRPC over REST?"],
            scenario: ["Payment service is slow and the checkout service fails entirely. What design changes prevent a cascading failure?"],
        },
        task: "Sketch a saga for place-order with compensations and failure points. Add timeout + circuit breaker to one client call and simulate a slow dependency.",
        recall: ["List the resilience patterns and the failure each prevents."],
        minutes: 60,
    }),

    m({
        id: "design-patterns", phase: 3, area: "LLD", title: "Design patterns that actually matter",
        why: "Patterns give you shared vocabulary for solving recurring design problems in LLD rounds.",
        intuition: "A pattern is a named, proven solution to a recurring problem. Learn the *problem* first; the class diagram follows.",
        depth: `
| Pattern | Problem it solves | Backend example |
|---|---|---|
| **Strategy** | swap algorithms at runtime | discount rules, payment methods, rate-limit algorithms |
| **Factory** | hide object creation logic | create a Notifier (email/SMS/push) by type |
| **Builder** | many optional fields, immutable result | request objects, test data |
| **Observer** | notify many listeners of changes | domain events, Spring ApplicationEvent |
| **Adapter** | make an incompatible interface fit | wrap a third-party payment SDK |
| **Decorator** | add behaviour by wrapping | logging/caching/retry around a client |
| **State** | behaviour changes with state | order lifecycle (NEW → PAID → SHIPPED) |
| **Chain of Responsibility** | pass request along handlers | validation/approval pipelines, servlet filters |
| **Singleton** | one instance | prefer a Spring singleton bean; static singletons hurt testability |

~~~java
interface PaymentStrategy { Receipt pay(Money amount); }
class UpiPayment implements PaymentStrategy { public Receipt pay(Money a) { /* ... */ return null; } }
class CardPayment implements PaymentStrategy { public Receipt pay(Money a) { /* ... */ return null; } }

class PaymentFactory {
    private final Map<Method, PaymentStrategy> byMethod;
    PaymentFactory(Map<Method, PaymentStrategy> m) { this.byMethod = m; }
    PaymentStrategy get(Method m) { return Optional.ofNullable(byMethod.get(m)).orElseThrow(); }
}
~~~

State pattern sketch for orders: each state class implements §pay()§, §ship()§, §cancel()§ and returns the next state, so illegal transitions throw instead of being hidden in if/else chains.`,
        mistakes: ["Forcing patterns where an if-statement is enough.", "Singleton with global mutable state.", "Deep inheritance trees instead of composition."],
        questions: {
            basic: ["Strategy vs State?", "Why is Singleton criticised?"],
            intermediate: ["Decorator vs Proxy vs Adapter?", "When would you use Builder?"],
            advanced: ["How does Spring use patterns internally (proxy, factory, template, observer)?", "How do you add a new payment method without modifying existing code?"],
            scenario: ["An order has 6 states and rules about transitions that are scattered in if/else across the code. Redesign it."],
        },
        task: "Implement the order lifecycle with the State pattern and a payment module with Strategy + Factory. Write unit tests for illegal transitions.",
        recall: ["For each pattern, state the problem before the solution."],
        minutes: 60,
    }),

    m({
        id: "lld-machine-coding", phase: 3, area: "LLD", title: "LLD / machine coding method (Parking Lot, Splitwise, Rate Limiter...)",
        why: "LLD rounds are time-boxed coding exercises: you must model requirements into clean, extensible, runnable code.",
        intuition: "Do not start with classes. Start with requirements and behaviours; the nouns become entities and the verbs become methods.",
        depth: `
### The 60-minute method
1. **Requirements (5 min)**: in/out of scope, actors, core flows, constraints (concurrency? persistence?).
2. **Entities & relationships (5 min)**: nouns → classes; decide enums, value objects, IDs.
3. **APIs / services (5 min)**: the public methods a client calls (§park(vehicle)§, §addExpense(...)§).
4. **Extension points (5 min)**: where change is likely → interfaces/strategies (pricing, allocation, split type).
5. **Code (30 min)**: models → core service → one runnable demo/main/tests. Keep it compiling at every step.
6. **Edge cases & concurrency (5 min)**: invalid input, double booking, thread safety (locks / concurrent maps / atomic ops).
7. **Walk through** a scenario and discuss improvements.

### Worked sketch: Parking Lot
Entities: ParkingLot, Floor, Slot (type), Vehicle (type), Ticket, Payment. Strategies: SlotAllocationStrategy (nearest, cheapest), PricingStrategy (hourly, flat). Flow: §park(vehicle)§ → allocate slot → issue ticket; §unpark(ticket)§ → compute fee → free slot. Concurrency: allocation must be atomic.

### Other exercise skeletons
- **Splitwise**: Users, Expense, Split (Equal/Exact/Percent as Strategy), balance sheet map, simplify debts.
- **Rate limiter**: interface §allow(key)§; strategies: fixed window, sliding window, token bucket; per-key state in ConcurrentHashMap.
- **Notification system**: Channel strategy, templates, retries/backoff, observer for events, async queue.
- **Elevator**: state machine (IDLE, MOVING_UP/DOWN), scheduler strategy, request queue.
- **BookMyShow**: Show, Seat, Booking; seat locking with expiry to avoid double booking.
- **Food ordering / Inventory / Task scheduler**: state pattern for order, observer for updates, priority queue + worker pool for scheduling.

~~~java
interface RateLimiter { boolean allow(String key); }

class TokenBucket implements RateLimiter {
    private final long capacity, refillPerSec;
    private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();
    TokenBucket(long capacity, long refillPerSec) { this.capacity = capacity; this.refillPerSec = refillPerSec; }
    public boolean allow(String key) {
        return buckets.computeIfAbsent(key, k -> new Bucket(capacity, refillPerSec)).tryConsume();
    }
}
~~~`,
        mistakes: ["Over-designing with ten patterns before basic flow works.", "No runnable demo.", "Ignoring concurrency when the problem screams for it."],
        questions: {
            basic: ["How do you identify classes from requirements?", "What is the difference between composition and inheritance in your design?"],
            intermediate: ["How would you make the parking-lot allocation thread-safe?", "How do you add a new pricing rule?"],
            advanced: ["How would you persist this design and scale it to multiple servers?", "How do you test the design?"],
            scenario: ["Interviewer changes a requirement mid-way ('now support monthly passes'). How does your design cope?"],
        },
        task: "Timebox 60 minutes: implement Parking Lot (or Splitwise) end-to-end with a runnable main and 5 tests, then self-review against SOLID.",
        recall: ["Recite the 7-step LLD method."],
        minutes: 90,
    }),
];
