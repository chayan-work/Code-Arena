import { a } from "../util";

// Model answers for the backend materials (JPA, security, testing, Redis, Kafka,
// microservices, design patterns, LLD). Arrays line up by index with the
// questions in ../materialsBackend.js. § = backtick, ~~~ = code fence.
export const answers = {
    "hibernate-jpa": a({
        basic: [
            `The **persistence context** is the set of entity instances an §EntityManager§ (Hibernate §Session§) is currently **managing**. It is the **first-level cache** and acts as an **identity map**: within one persistence context, loading the same row twice returns the **same Java object**.

~~~java
User a = em.find(User.class, 1L);
User b = em.find(User.class, 1L);   // no second SQL; a == b
~~~

It also tracks every change to managed entities (dirty checking) and decides when to **flush** SQL to the database. In Spring it is normally scoped to a **transaction** (§@Transactional§): entities loaded inside are *managed*; once the transaction ends they become *detached* and changes are no longer tracked.`,
            `- **LAZY:** the association is loaded **only when first accessed** (a proxy or lazy collection is put in its place).
- **EAGER:** loaded **immediately** together with the owner.

JPA defaults: §@ManyToOne§ and §@OneToOne§ are **EAGER**; §@OneToMany§ and §@ManyToMany§ are **LAZY**.

Best practice: make **everything LAZY** and fetch what a use case needs explicitly (§join fetch§, §@EntityGraph§, DTO projections). EAGER is a trap: it cannot be turned off per query, silently loads huge object graphs and is a leading cause of N+1 queries. Lazy loading needs an open session, otherwise §LazyInitializationException§.`,
        ],
        intermediate: [
            `**Dirty checking** is Hibernate's automatic detection of changes to managed entities. When an entity is loaded, Hibernate keeps a **snapshot** of its state. At **flush** time (commit, or before a query that could be affected) it compares each managed entity with its snapshot and issues an §UPDATE§ only for entities that changed.

~~~java
@Transactional
void rename(long id, String name) {
    User u = repo.findById(id).orElseThrow();
    u.setName(name);          // no save() needed: UPDATE is issued at commit
}
~~~

Implications: calling §save()§ on a managed entity is redundant; modifying a managed entity by accident (even in a "read" method) will write to the DB; and a large persistence context makes flush slower (compares every entity). §@Transactional(readOnly = true)§ lets Hibernate skip dirty checking.`,
            `Both attach an entity to the persistence context, but they behave differently:

- **persist(entity):** for a **new (transient)** entity. The *same instance* becomes managed, and an INSERT is scheduled. Returns void. Throws for a detached entity.
- **merge(entity):** for a **detached or new** entity. Hibernate loads (or creates) a **managed copy**, **copies the state** from your object onto it and **returns the managed copy**. The object you passed stays detached, so you must use the return value.

~~~java
User managed = em.merge(detachedUser);  // use 'managed' afterwards
~~~

Spring Data's §save()§ calls §persist§ if the entity is new (null id or version) and §merge§ otherwise. Merge can issue an extra SELECT and overwrite unseen concurrent changes, so be careful with it.`,
        ],
        advanced: [
            `§LazyInitializationException§ means you touched a **lazy association after the Hibernate session was closed**, so it can no longer run the SQL. Typical case: a service returns an entity, the transaction ends, and the controller or JSON serialiser accesses §order.getItems()§.

**Proper fixes:**
1. **Load what you need while the session is open:** §join fetch§ or §@EntityGraph§ in the repository query.
2. **Return DTOs** (projections or mapped inside the service transaction), so lazy loading never leaks out of the service layer.
3. Keep the transaction boundary around the whole use case.

**Bad fixes:** switching the association to §EAGER§ (causes N+1 and bloat), §hibernate.enable_lazy_load_no_trans§ (opens a connection per lazy access), or relying on **Open-Session-In-View** (it hides the issue and keeps a DB connection for the whole request). Treat the exception as a design signal.`,
            `In a bidirectional relationship, the **owning side** is the one whose table holds the **foreign key**. It is the side Hibernate uses to write the relationship to the database. The other side is the **inverse side** and is marked with §mappedBy§.

~~~java
@Entity class Order {
    @OneToMany(mappedBy = "order", cascade = ALL)   // inverse side
    private List<OrderItem> items = new ArrayList<>();
    public void addItem(OrderItem i) { items.add(i); i.setOrder(this); } // keep both in sync
}
@Entity class OrderItem {
    @ManyToOne(fetch = LAZY) @JoinColumn(name = "order_id")   // owning side (FK here)
    private Order order;
}
~~~

**Key trap:** changes made **only to the inverse side are ignored when persisting**. If you add an item to §order.getItems()§ but never set §item.setOrder(order)§, the FK stays null. Always update both sides with a helper method.`,
        ],
        scenario: [
            `Possible reasons a change to an entity never reaches the DB:

1. **The entity is detached / not managed:** it was loaded outside the current transaction, is a copy, or came from a previous session, so there is no dirty checking.
2. **No active transaction:** missing §@Transactional§, the method is called via self-invocation (the proxy is bypassed), or it is non-public.
3. **§readOnly = true§** (flush mode MANUAL), so changes are not flushed.
4. **Flush has not happened yet** at the point you inspect, or you used a native query and the persistence context is out of sync.
5. **Exception swallowed** inside the transaction, or the transaction is marked **rollback-only** and rolled back.
6. **Not-updatable mapping:** §@Column(updatable = false)§, §@Immutable§, §@Transient§ field, or a field not mapped at all.
7. **Mutable value not detected** (modifying an array/Date in place), or you changed the inverse side of a relationship only.
8. **Wrong persistence unit / datasource**, or the commit happens later than you think (async, event listeners).

Debug by turning on SQL logging, checking §em.contains(entity)§ and the transaction boundaries.`,
        ],
    }),

    "jpa-performance-locking": a({
        basic: [
            `The **N+1 problem**: loading a list issues **1 query** for the parent rows, then **N additional queries**, one per row, to load a lazy association.

~~~java
List<Order> orders = orderRepo.findAll();          // 1 query
for (Order o : orders) o.getCustomer().getName();  // N queries (lazy proxy loads)
~~~

200 orders become 201 round trips to the DB, so latency grows linearly with data and the app feels fine in dev with 5 rows but crawls in production.

**Fixes:** a **fetch join** or §@EntityGraph§ to load the association in the same query, a **DTO projection** selecting only the needed columns, or **batch fetching** (§@BatchSize§ / §hibernate.default_batch_fetch_size§) so lazy loads happen in groups of IDs (§WHERE id IN (...)§).`,
            `Both tell JPA to load an association **in the same SQL query**, avoiding N+1.

- **Fetch join** (JPQL): the query itself says so: §SELECT o FROM Order o JOIN FETCH o.items WHERE ...§. Explicit and per-query, but the fetch is baked into the query text, and you cannot filter or alias the fetched collection meaningfully.
- **Entity graph** (§@EntityGraph(attributePaths = "items")§ on a Spring Data method, or the JPA §fetchgraph§/§loadgraph§ hint): **declarative and reusable**; the same query can be run with different graphs, and it keeps the query text unchanged.

Common limits of both: fetching **two collections (bags)** at once causes §MultipleBagFetchException§ or a Cartesian explosion; and fetching a collection with **pagination** is dangerous (see the pagination question). Use DTO projections when you only need a few fields.`,
        ],
        intermediate: [
            `Make N+1 a **failing test** rather than a surprise in production: count the SQL statements.

- Enable Hibernate statistics (§hibernate.generate_statistics=true§) and assert §statistics.getPrepareStatementCount()§ (or entity fetch counts) for the scenario.
- Use a **datasource proxy** (datasource-proxy / p6spy / Hypersistence Utils §SQLStatementCountValidator.assertSelectCount(2)§) to assert the exact number of queries.
- Run the test against a realistic dataset with **several rows**: with one parent row, N+1 looks like 2 queries and goes unnoticed.
- Turn on SQL logging in dev (§spring.jpa.show-sql§ or the §org.hibernate.SQL§ logger) and look for repeating statements.

Add the assertion to the integration test of each list endpoint, so future refactors cannot silently reintroduce N+1.`,
            `**Optimistic locking** (§@Version§): a version column is incremented on each update. The UPDATE has §WHERE id = ? AND version = ?§; if someone else changed the row first, zero rows are affected and JPA throws §OptimisticLockException§ (Spring: §ObjectOptimisticLockingFailureException§). No DB locks are held; handle by retry or by telling the user. Best for **low contention**.

**Pessimistic locking** (§LockModeType.PESSIMISTIC_WRITE§ / §PESSIMISTIC_READ§, or §@Lock§ on a repository method): runs §SELECT ... FOR UPDATE§, so other transactions **block** until you commit. Best for **high contention** on hot rows where retries would be wasteful, but it needs short transactions, lock timeouts (§jakarta.persistence.lock.timeout§) and consistent ordering to avoid deadlocks.

Also: §OPTIMISTIC_FORCE_INCREMENT§ to bump the version of an aggregate root when only children changed.`,
        ],
        advanced: [
            `With §GenerationType.IDENTITY§ the **database assigns the id on INSERT**, so Hibernate has to execute the INSERT **immediately** to learn the id and make the entity managed. That means it cannot **defer** inserts and group them into **JDBC batches**; each row is an individual round trip.

**Fix:** use **§SEQUENCE§** generation with a pooled optimiser (§allocationSize = 50§): Hibernate fetches a block of ids from the sequence in one call, assigns ids in memory, and can then batch the INSERTs. Combine with:

~~~
hibernate.jdbc.batch_size=50
hibernate.order_inserts=true
hibernate.order_updates=true
~~~

MySQL has no sequences, so batching inserts there requires alternatives (a generated id table, application-assigned UUIDs/ULIDs, or JDBC batch utilities). Also remember to flush and clear periodically in large imports.`,
            `Hibernate cannot apply SQL §LIMIT§ to a join with a collection correctly: a fetch join **multiplies parent rows** (one per child), so §LIMIT 20§ would cut parents incorrectly. So Hibernate **loads all rows into memory and paginates in the application**, logging "firstResult/maxResults specified with collection fetch; applying in memory" (HHH000104). With a big table this is slow and can cause an OutOfMemoryError.

**Safe patterns:**
1. **Two queries:** page the **root ids** first (§SELECT o.id FROM Order o ORDER BY ... LIMIT 20§), then load those orders with §JOIN FETCH§ using §WHERE o.id IN (:ids)§.
2. **Batch fetching** (§@BatchSize§ / §default_batch_fetch_size§) while paginating only the root entity.
3. A **DTO / projection query** that avoids the collection.`,
        ],
        scenario: [
            `Treat 6 s for 200 rows as a sign of **query count, query shape or payload**, and measure before changing anything.

1. **Count and view the SQL** (SQL log, Hibernate statistics, APM trace): is it 1 query or 800? A repeating pattern means **N+1** (order → items → product → category).
2. **Inspect the biggest queries with EXPLAIN:** missing **index on a foreign key**, full scans, a join explosion, §SELECT *§ pulling large columns (blobs, JSON).
3. **Check the payload**: are we serialising whole entity graphs (eager associations, bidirectional cycles) when the screen needs 6 fields?
4. Check for hidden work: Open-Session-In-View lazy loads during JSON serialisation, per-row remote calls, or an unbounded page size.

**Fix:** a **DTO projection** for the list view (the cheapest fix), a fetch join or entity graph / batch size where entities are needed, add the FK index, paginate, and cache reference data. Then add a **query-count assertion test** and re-measure (target a handful of queries and tens of milliseconds).`,
        ],
    }),

    "spring-security-jwt": a({
        basic: [
            `- **Authentication (AuthN)**: *who are you?* Verifying identity: password, token, certificate, MFA. Result: an authenticated principal. Failure → **401 Unauthorized**.
- **Authorization (AuthZ)**: *what are you allowed to do?* Checking permissions of the authenticated principal: roles, scopes, ownership. Failure → **403 Forbidden**.

In Spring Security: the filter chain authenticates (e.g. a JWT filter validates the token and puts an §Authentication§ in the §SecurityContext§); then authorisation is applied by URL rules (§authorizeHttpRequests§) and method security (§@PreAuthorize("hasRole('ADMIN')")§, §@PreAuthorize("#id == authentication.name")§).

Remember that authorisation also covers **ownership** ("can *this* user see *this* order?"), not only roles.`,
            `**Never store a password in plain text, and don't "encrypt" it** (reversible). Store a **salted hash from a slow, adaptive password-hashing function**: **bcrypt** (Spring's default §BCryptPasswordEncoder§), **Argon2** or **scrypt** (or PBKDF2).

- **Salt:** a unique random value per password (built into bcrypt) defeats rainbow tables and hides equal passwords.
- **Slow / tunable work factor:** makes brute-forcing expensive; raise it over time.
- **Fast hashes (MD5, SHA-1, plain SHA-256) are unsuitable**: GPUs compute billions per second.

~~~java
PasswordEncoder enc = new BCryptPasswordEncoder(12);
String hash = enc.encode(raw);
boolean ok = enc.matches(raw, hash);
~~~

Also: enforce length rather than weird complexity rules, rate-limit login, never log passwords, and consider MFA. §DelegatingPasswordEncoder§ allows migrating algorithms over time.`,
        ],
        intermediate: [
            `| | Server session | JWT (stateless) |
|---|---|---|
| State | Server stores session; client holds an id cookie | Token carries claims; server stores nothing |
| Scaling | Needs sticky sessions or shared store (Redis) | Any instance can validate with the signing key |
| Revocation / logout | **Easy**: delete the session | **Hard**: valid until it expires |
| Size | Tiny cookie | Larger header on every request |
| Theft | Cookie hijack (mitigate: HttpOnly, SameSite) | Token theft grants access until expiry |

Typical JWT design: **short-lived access token** (5-15 min) + **rotating refresh token** that *is* stored and revocable server-side. Store tokens in memory or an **HttpOnly Secure cookie** (not localStorage, which is exposed to XSS). Sessions are often the simpler and safer choice for a classic web app; JWTs fit APIs and multi-service systems. Never put secrets in a JWT: it is only signed, not encrypted (unless JWE).`,
            `**CORS (Cross-Origin Resource Sharing)** relaxes the browser's **same-origin policy**: it lets a page from §https://app.example.com§ call an API on §https://api.example.com§ if the API says it is allowed, using headers like §Access-Control-Allow-Origin§, §-Methods§, §-Headers§ and §-Allow-Credentials§.

**Who enforces it? The browser**, not the server. The server just declares the policy; for non-simple requests the browser first sends a **preflight §OPTIONS§** request. Tools like curl and other servers ignore CORS entirely, so it is **not an authentication or authorization mechanism**, and it does not stop CSRF by itself.

Configure allowed **origins explicitly** (do not combine §*§ with credentials), handle preflight before the security filter chain so it isn't rejected with 401, and in Spring use §CorsConfigurationSource§ with §http.cors()§.`,
        ],
        advanced: [
            `**OAuth2 Authorization Code flow with PKCE** is the recommended flow for browser (SPA) and mobile apps that cannot keep a client secret.

1. The client generates a random **§code_verifier§** and sends **§code_challenge = BASE64URL(SHA256(verifier))§**.
2. It redirects the user to the **authorization server** with §client_id§, §redirect_uri§, §scope§, a random §state§ (CSRF protection) and the code challenge.
3. The user **authenticates and consents** at the authorization server (the app never sees the password).
4. The server redirects back with a short-lived **authorization code** (+ §state§, which the client verifies).
5. The client calls the **token endpoint** (back-channel) with the code **and the original §code_verifier§**.
6. The server checks that SHA256(verifier) matches the challenge, and returns an **access token** (+ refresh token, and an ID token for OpenID Connect).

**PKCE's purpose:** if an attacker steals the authorization code (a malicious app, a redirect interception), they cannot redeem it without the verifier.`,
            `A signed JWT is **self-contained**, so you cannot "recall" it before §exp§ without extra state. Options:

1. **Short expiry (5-15 min) + revocable refresh tokens:** the standard approach. Revoking the refresh token stops new access tokens, and exposure is limited to the remaining lifetime.
2. **Deny-list:** store revoked token ids (§jti§) in Redis with TTL = remaining lifetime; check on each request. This reintroduces a state lookup.
3. **Per-user token version / "valid-after" timestamp:** put a §tokenVersion§ claim in the token and compare it to the user's current value (bump it on logout or password change).
4. **Opaque tokens + introspection** (the token is just a reference that the server looks up), if immediate revocation is a requirement.
5. **Rotate the signing key** only as a last resort (invalidates everything).

Also: use refresh-token **rotation with reuse detection**, and keep tokens out of localStorage.`,
        ],
        scenario: [
            `This is **Insecure Direct Object Reference (IDOR)**, also called **Broken Object Level Authorization (BOLA)**, the #1 item in the OWASP API Security Top 10. The app authenticates the user but never checks whether *this* user owns *that* order.

**Fix on the server (never in the client):**

~~~java
@GetMapping("/orders/{id}")
Order get(@PathVariable long id, @AuthenticationPrincipal UserPrincipal user) {
    return orderRepo.findByIdAndOwnerId(id, user.getId())     // scope the query by owner
                    .orElseThrow(() -> new NotFoundException());  // 404: do not reveal existence
}
// or: @PreAuthorize("@orderAuth.isOwner(#id, authentication)")
~~~

Defence in depth: centralise ownership checks, add tests that user B gets 403/404 on user A's resources for **every** endpoint, avoid trusting ids/roles sent by the client, and use unguessable ids (UUIDs) only as an extra layer, never as the control itself.`,
        ],
    }),

    "testing-java": a({
        basic: [
            `- A **unit test** checks **one unit** (a class or method) **in isolation**: collaborators are replaced with mocks/stubs, no Spring context, no DB, no network. It runs in milliseconds, so you can have thousands and they pinpoint failures.
- An **integration test** checks that **several real components work together**: controller + service + repository + a real database, serialisation, security filters, a Kafka consumer. It is slower and more complex but catches wiring, SQL, mapping and configuration bugs that mocks hide.

Think in a **test pyramid**: many unit tests, fewer integration tests, very few end-to-end tests. Test business logic with unit tests; test the boundaries (DB queries, HTTP contracts, messaging) with integration tests against real infrastructure (Testcontainers).`,
            `§@Mock§ (Mockito) creates a **mock object** of a type: a fake that records calls and returns defaults (§null§, §0§, empty) until you stub it. You usually pair it with §@InjectMocks§ (inject the mocks into the class under test) and the §MockitoExtension§.

~~~java
@ExtendWith(MockitoExtension.class)
class OrderServiceTest {
    @Mock PaymentGateway gateway;
    @InjectMocks OrderService service;

    @Test void chargesOnce() {
        when(gateway.charge(any())).thenReturn(Receipt.ok());
        service.place(order);
        verify(gateway, times(1)).charge(any());
    }
}
~~~

Don't confuse it with Spring's §@MockBean§ (§@MockitoBean§ in newer Boot), which replaces a bean **in the Spring context**; use that only in Spring tests, and prefer plain §@Mock§ for fast unit tests.`,
        ],
        intermediate: [
            `- **§@WebMvcTest§** is a **slice test**: it starts only the **web layer** (controllers, §@ControllerAdvice§, filters, JSON converters, validation) and gives you §MockMvc§. Services and repositories are **not** loaded; you provide them with §@MockBean§. Fast. Use it to test routing, status codes, request validation, JSON shape, security rules.
- **§@SpringBootTest§** loads the **full application context** (optionally with a real server on a random port). Slower, but verifies the real wiring end to end. Use sparingly, for a few critical flows.

Other slices: §@DataJpaTest§ (repositories + an embedded or Testcontainers DB), §@JsonTest§, §@RestClientTest§. Prefer the **narrowest slice** that proves the thing, and share contexts between tests (identical config is cached) to keep the suite fast.`,
            `Terms from Mockito and "test doubles":

- **Stub:** returns **canned answers** so the code under test can proceed (§when(repo.find(1)).thenReturn(user)§). You assert on the *result*.
- **Mock:** a double used to **verify interactions** ("was §send()§ called once with these arguments?", §verify(...)§). You assert on the *behaviour*.
- **Spy:** wraps a **real object**; real methods run unless you stub them, and you can still verify calls. Useful for partial mocking of legacy code, but a smell if overused.
- **Fake:** a lightweight **working implementation** (an in-memory repository).

In Mockito one §@Mock§ can act as both stub and mock. Rule of thumb: prefer stubbing + asserting on outcomes; verify interactions only for side effects that *are* the behaviour (sending an email, publishing an event).`,
        ],
        advanced: [
            `Idempotency means processing the **same message twice produces the same end state**. Test it at two levels:

1. **Handler unit test:** call §handle(event)§ **twice with the same event id** and assert that the side effect happened once (one DB row, one email, balance changed once). Also simulate a failure after the side effect but before the offset commit.
2. **Integration test with Testcontainers Kafka** (or §@EmbeddedKafka§): publish the same record twice (or reprocess after a forced rebalance), wait with **Awaitility**, then assert on the database state. Also confirm that the **unique constraint** on the processed-event table actually blocks duplicates.

Add cases for **poison messages** (goes to the DLQ after N retries) and **out-of-order delivery**. Avoid §Thread.sleep§; poll the condition.`,
            `**H2 is not your production database.** It differs in SQL dialect, features and behaviour, so tests can pass on H2 and fail in production (or the reverse): JSONB/array types, window functions, partial/functional indexes, locking (§FOR UPDATE SKIP LOCKED§), isolation semantics, case sensitivity, sequences, and migration scripts.

**Testcontainers** runs the **real engine** (PostgreSQL/MySQL, Kafka, Redis) in a throwaway Docker container, so you test the real SQL, your **Flyway/Liquibase migrations**, locking and concurrency. The cost is slower startup and the need for Docker in CI; mitigate by reusing containers across tests (singleton container / §withReuse§) and sharing one Spring context.

Use H2 only for trivial cases where fidelity doesn't matter, and make sure that every query-heavy repository is tested on the real engine.`,
        ],
        scenario: [
            `A timeout is a **failure mode**, so test the failure mode explicitly rather than only the happy path.

1. **Simulate the slow/failing dependency:** use **WireMock/MockServer** (fixed delay, 500s, connection reset, malformed body) or **Toxiproxy** for real network faults.
2. **Assert the behaviour:** the call times out within the configured limit (a low timeout in test config), the right fallback or error is returned (e.g. 504/503, not 500 or a hung request), the **circuit breaker** opens, retries are bounded and idempotent, and no thread/connection leak occurs.
3. **Contract tests** (Pact / Spring Cloud Contract) to catch interface changes with the downstream service.
4. **Resilience tests in staging** (chaos / load) to validate pool sizing and bulkheads.
5. Review the timeout configuration itself: *every* HTTP client needs an explicit connect and read timeout; the default is often infinite.

This turns "the downstream was slow" into a regression test that fails before release.`,
        ],
    }),

    "redis-caching": a({
        basic: [
            `Several design choices combine:

1. **In-memory:** data lives in RAM, so access takes microseconds rather than disk-milliseconds.
2. **Single-threaded command execution:** one thread processes commands sequentially, so no lock contention or context switching, and each command is atomic.
3. **I/O multiplexing** (epoll): one thread serves thousands of connections efficiently.
4. **Efficient data structures** (hash tables, skip lists, compact encodings) and a simple binary-safe protocol.
5. **Pipelining** to batch many commands per round trip (Redis 6+ also uses extra threads for network I/O only).

Trade-offs: the dataset must fit in memory, a single slow command (§KEYS *§, a huge §SMEMBERS§) blocks everyone, and durability is optional (RDB snapshots / AOF), so Redis is mainly a cache and fast data store, not your system of record.`,
            `**TTL (time to live)** is the number of seconds (or milliseconds) after which a key is **automatically deleted** (§EXPIRE key 60§, §SET key v EX 60§, §TTL key§).

Redis removes expired keys **lazily** (when accessed) and with a periodic **active sampling** process, so memory may not be reclaimed the exact instant a key expires.

Why use TTLs: they **bound staleness** of cached data, free memory automatically and act as a safety net when explicit invalidation is missed. Add **random jitter** (±10%) to TTLs so many keys do not expire at the same moment (a cause of cache stampedes). Pair TTLs with a sensible §maxmemory-policy§ (e.g. §allkeys-lru§) so Redis evicts instead of failing when full.`,
        ],
        intermediate: [
            `**Cache-aside (lazy loading):**
- **Read:** check the cache; on a miss read the DB, put the value in the cache, return it.
- **Write:** update the DB, then **invalidate (delete)** the cache entry.
- Simple, resilient (the app works if the cache is down), caches only what is read. Risks: a brief stale window, and the first request after a miss is slow.

**Write-through:**
- Writes go to the cache layer, which **synchronously writes to the DB** as well. The cache is always fresh and reads are fast.
- Costs: higher **write latency**, and the cache fills with data that may never be read.

**Write-behind** (write-back) writes to the cache and persists to the DB **asynchronously**: fastest writes but you can lose data on a crash.

Most Spring/Redis apps use **cache-aside** (§@Cacheable§ + §@CacheEvict§). Prefer deleting on write over updating, to avoid races that leave stale data.`,
            `A **cache stampede** (thundering herd) happens when a **hot key expires** and many concurrent requests all miss at once and **hit the database simultaneously** to rebuild the same value, possibly overloading it.

**Fixes:**
- **Request coalescing / single-flight:** only one caller rebuilds (a per-key lock via §SET lock:key token NX PX 5000§); the others wait briefly or serve stale data.
- **TTL jitter** so keys do not expire together.
- **Probabilistic early refresh:** refresh slightly before expiry.
- **Stale-while-revalidate:** keep serving the old value while one background thread refreshes.
- **Logical expiry** (never expire physically; refresh in background) for very hot keys.
- **Cache warming** and protecting the DB with rate limiting or bulkheads.`,
        ],
        advanced: [
            `Use a lock with a **unique token and expiry**, and release it **only if you still own it**.

~~~
SET lock:order:42 <random-token> NX PX 30000     // acquire: only if absent, auto-expires
-- release atomically with a Lua script:
if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) else return 0 end
~~~

Why each part matters: **NX** gives mutual exclusion; **PX** ensures that a crashed holder does not block forever; the **random token + compare-and-delete** prevents deleting a lock that expired and was re-acquired by someone else.

Remaining risks: the holder may pause (GC) longer than the TTL and then act on a stale lock. Mitigate with a **watchdog that extends the TTL** (Redisson) and a **fencing token** checked by the protected resource. For **correctness-critical** exclusion, a lock in Redis is not enough (failover can break it, even with Redlock); use a DB constraint/row lock or a consensus system (ZooKeeper/etcd). Redis locks are fine for **efficiency** (avoiding duplicate work).`,
            `Redis Cluster splits the key space into **16,384 hash slots**. A key's slot is §CRC16(key) mod 16384§. Each **master** node owns a range of slots, and each master has one or more **replicas** for failover.

- **Smart clients** fetch and cache the slot→node map and send each command straight to the owner. If the topology changed, the node answers **§MOVED§** (permanent) or **§ASK§** (during migration) and the client updates its map.
- **Resharding** moves slots (and their keys) between nodes without downtime.
- **Multi-key operations** (MGET, transactions, Lua) only work when all keys are in the **same slot**; force that with **hash tags**: §{user:42}:cart§ and §{user:42}:profile§ hash only the part inside braces.
- If a master fails, the cluster promotes a replica (needs a majority of masters to agree).`,
        ],
        scenario: [
            `After the cache was flushed, every request became a **miss** and went to the database at once: a **cold-cache stampede** (thundering herd). DB CPU stays at 100% until enough keys are repopulated (about two minutes), then it recovers.

**Prevent it:**
1. **Do not flush the whole cache** on deploys. Use versioned keys or targeted invalidation, and avoid restarting a non-persistent cache in the same step as a deploy.
2. **Warm the cache** before taking traffic (pre-load hot keys) and use **rolling/canary deploys** so only part of the traffic is cold at a time.
3. **Single-flight / request coalescing** so each key is rebuilt by one request, not hundreds.
4. **TTL jitter** and stale-while-serve for hot data.
5. **Protect the database:** connection pool limits, rate limiting/load shedding, a circuit breaker, and read replicas.
6. Persist Redis (RDB/AOF) or use replicas so a restart is not cold.

Add dashboards for cache hit ratio and DB load, and alert when the hit ratio drops suddenly.`,
        ],
    }),

    "kafka-fundamentals": a({
        basic: [
            `A **topic** is split into **partitions**. Each partition is an **ordered, append-only log** of records, each with an **offset** (its position). Partitions can live on different brokers.

**Why partitions:**
- **Scalability:** a topic's data and traffic are spread over many brokers instead of one.
- **Parallelism:** up to one consumer per partition in a group can process in parallel, so partition count caps consumer throughput.
- **Ordering:** records are ordered **within a partition**. A record's **key** is hashed to choose the partition, so all events for one key (e.g. one order id) stay in order.

Trade-offs: no ordering across partitions; changing the partition count later changes key→partition mapping; too many partitions increase broker overhead and rebalance time.`,
            `A **consumer group** is a set of consumers sharing a §group.id§ that **cooperate to read a topic**. Kafka assigns each partition to **exactly one consumer in the group**, so the group processes each record once and work is **load-balanced**.

- More consumers than partitions → the extra consumers sit idle (max parallelism = partitions).
- If a consumer dies or joins, partitions are **rebalanced** among the rest.
- **Different groups** are independent: each group gets *all* the records and tracks its own offsets. That is how one topic feeds many services (billing, analytics, notifications), unlike a traditional queue.

Offsets are committed per (group, partition) in the internal §__consumer_offsets§ topic.`,
        ],
        intermediate: [
            `Kafka guarantees **ordering only within a single partition**, not across a topic.

How to preserve the order that matters:
1. **Use a key** (e.g. §orderId§) so all events for that entity go to the **same partition**.
2. **Producer settings:** §enable.idempotence=true§ (prevents duplicates and reordering on retries, with up to 5 in-flight requests); otherwise limit §max.in.flight.requests.per.connection§ to 1 when retries are enabled.
3. **One consumer per partition** (the group guarantees this), and **process records of a partition sequentially**. If you hand records to a thread pool, you lose ordering (partition the work by key).
4. Do not change the partition count casually: it remaps keys.

If you need a strict global order, you need a single partition (which sacrifices throughput), and usually the real requirement is per-key order.`,
            `A **rebalance** redistributes partitions among the consumers of a group. Triggers: a consumer **joins or leaves**, **crashes** or misses its heartbeat (§session.timeout.ms§), takes too long between polls (§max.poll.interval.ms§), or the topic's partitions change.

Effects: with the classic **eager** protocol all consumers **stop and give up their partitions** (a "stop-the-world" pause), and partitions get reassigned. Records processed but **not yet committed** will be **re-delivered** to the new owner, so consumers must be idempotent.

Mitigations: **cooperative sticky assignor** (incremental rebalance, only moved partitions pause), **static membership** (§group.instance.id§) so quick restarts don't trigger a rebalance, keep per-poll processing short (tune §max.poll.records§), commit offsets promptly, and avoid long GC pauses.`,
        ],
        advanced: [
            `Each partition has a **leader** and **follower replicas**. The **ISR (in-sync replicas)** is the set of replicas (including the leader) that are fully caught up with the leader within §replica.lag.time.max.ms§.

**§acks§** controls when a producer considers a write successful:
- §acks=0§: don't wait (fastest, can lose data).
- §acks=1§: the leader wrote it. If the leader crashes before followers copy it, the record is **lost**.
- **§acks=all§** (or -1): the leader waits until **all ISR members** have it.

Durable setup: **replication factor 3**, **§acks=all§**, **§min.insync.replicas=2§**. A write needs at least 2 replicas, so one broker can fail with no data loss and no availability loss; if fewer than 2 are in sync the producer gets an error (**consistency over availability**). Also set §unclean.leader.election.enable=false§ so an out-of-sync replica can never become leader and lose data.`,
            `**Log compaction** (§cleanup.policy=compact§) makes Kafka keep **at least the latest record for each key** and, in the background, remove older records with the same key. Instead of time-based retention, the topic becomes a **changelog of current state** per key.

- A record with a key and a **§null§ value** is a **tombstone**: it deletes that key (it is retained for a while so consumers see the deletion, then removed).
- Offsets and the **order** of the remaining records are preserved. The "head" of the log is not compacted immediately, so recent history is still visible.

Use cases: restoring state for a service on startup (a table of users, config, product catalogue), Kafka Streams state-store changelogs, §__consumer_offsets§. Not for event history/auditing where every event matters (use time or size retention).`,
        ],
        scenario: [
            `Lag on **one partition only** means the problem is specific to that partition or its consumer, not global capacity. Possible causes:

1. **Hot key / skewed partitioning:** one key (a big customer, a null key hashed badly) sends a disproportionate share of traffic to one partition. Check per-partition message rates and key distribution.
2. **Poison message / stuck retry loop:** one record keeps failing and is retried forever, blocking that partition (ordering means you cannot skip it). Check the consumer logs; use a **retry topic + DLQ**.
3. **Slow processing for certain records** (a slow downstream call, a big payload) on that partition's consumer.
4. **The consumer assigned to it is unhealthy:** GC pauses, CPU/IO contention, a stuck thread, or an overloaded node.
5. **Broker side:** that partition's leader is on a busy or degraded broker, or a replica is out of sync.
6. **Repeated rebalances** affecting that partition.

Diagnose with per-partition lag metrics, consumer thread dumps and logs for the owning consumer. Fixes: DLQ the poison message, improve the key choice (e.g. add a salt/sub-key), speed up processing; adding partitions won't fix a hot key.`,
        ],
    }),

    "kafka-reliability": a({
        basic: [
            `Delivery semantics describe how many times a record may be **processed** under failures:

- **At-most-once:** commit the offset **before** processing. A crash loses the message (never duplicates). Use when loss is acceptable (metrics sampling).
- **At-least-once:** process, **then** commit the offset. A crash leads to **re-processing**, so duplicates are possible but nothing is lost. **The practical default**, paired with **idempotent consumers**.
- **Exactly-once:** each record's effect happens exactly once. Kafka provides it **within Kafka** (idempotent producer + transactions + §read_committed§ consumers, e.g. consume-transform-produce). For external side effects (a DB write, an email) you get "effectively once" by making the operation idempotent.

Interview takeaway: "exactly-once" end to end is really **at-least-once delivery + idempotent processing**.`,
            `A **dead-letter queue (DLQ)** (or dead-letter topic) is where you **park messages that cannot be processed** after a limited number of retries (a malformed payload, a missing referenced entity, a bug), so they don't block the partition.

Typical flow: consumer fails → retry with backoff (possibly via **retry topics** with increasing delay) → after N attempts publish the original record plus **error metadata** (exception, original topic/partition/offset, attempt count) to §orders.DLT§ → the main consumer moves on.

Then you must **monitor and alert** on the DLQ, investigate, fix the cause and **replay** messages. Never use a DLQ as a black hole. Spring Kafka supports this with §DefaultErrorHandler§ + §DeadLetterPublishingRecoverer§. Don't DLQ *transient* errors (a downstream outage) immediately; retry them first.`,
        ],
        intermediate: [
            `With at-least-once delivery the same record can arrive twice, so make processing **idempotent**:

1. **Dedupe by a unique event id** (carry it in the message): in the **same DB transaction** as the business change, insert the id into a §processed_events§ table with a **unique constraint**. A duplicate violates the constraint, so skip it.
2. **Naturally idempotent operations:** upserts (§INSERT ... ON CONFLICT DO UPDATE§), "set status to SHIPPED" rather than "increment", writes guarded by a **version number**.
3. For external calls, pass an **idempotency key** to the provider.
4. A Redis §SET NX§ with a TTL can dedupe cheaply, but it is weaker (the key can expire or be lost).

The atomicity point is crucial: the dedupe record and the side effect must succeed or fail **together**.`,
            `**Problem it solves: the dual-write problem.** You must update your database **and** publish an event to Kafka, but they are two systems, so you cannot make both atomic. If you write the DB then publish and crash in between, the event is lost; if you publish first and the DB commit fails, you announced something that never happened.

**Outbox pattern:** in the **same local DB transaction** as the business change, also insert the event into an **outbox table**. A separate **relay** then reads the outbox and publishes to Kafka, either by **polling** or by **CDC** (e.g. Debezium on the transaction log), and marks or deletes the rows.

Result: state change and event are **atomic**. Delivery to Kafka is **at-least-once** (the relay may publish twice), so consumers must be idempotent. Order is preserved per aggregate if you key by the aggregate id.`,
        ],
        advanced: [
            `Kafka transactions let a producer write to **several partitions/topics atomically** and, in the consume-process-produce loop, commit the **consumed offsets in the same transaction**:

1. Set a stable §transactional.id§ (and §enable.idempotence§, implied).
2. §initTransactions()§, then per batch: §beginTransaction()§ → §send()§ results → §sendOffsetsToTransaction(offsets, groupMetadata)§ → §commitTransaction()§ (or §abortTransaction()§ on failure).
3. A **transaction coordinator** tracks state in a transaction log; the producer's PID + sequence numbers (idempotence) prevent duplicate writes on retry, and the **epoch** fences off "zombie" producers with the same transactional.id.
4. Consumers set **§isolation.level=read_committed§** so they only see records from committed transactions.

Limits: the guarantee covers **Kafka-to-Kafka** processing only. Side effects outside Kafka (DB writes, HTTP calls) are not part of the transaction; make them idempotent. There is also some throughput/latency overhead.`,
            `Producers and consumers deploy independently, so a schema change must be **compatible**. Use a **Schema Registry** with Avro, Protobuf or JSON Schema, which enforces a **compatibility mode** on every new schema version:

- **BACKWARD** (the default): consumers on the **new** schema can read **old** data. Allowed: add a field **with a default**, delete a field. Upgrade **consumers first**.
- **FORWARD:** old consumers can read new data. Upgrade producers first.
- **FULL:** both directions.

Safe rules: **add optional fields with defaults**; never remove or rename required fields, change a field type, or reuse a field number/name with a new meaning; write **tolerant readers** that ignore unknown fields. For a genuinely breaking change, publish to a **new topic/version** and migrate consumers gradually (or dual-write). Add compatibility checks to CI.`,
        ],
        scenario: [
            `Duplicate emails are the classic sign of **at-least-once delivery with a non-idempotent side effect**. How it likely happened:

1. The consumer **sent the email**, then **crashed, was rebalanced or timed out before committing the offset** → Kafka re-delivered the record → the email was sent again.
2. Or the **producer retried** a timed-out send and created a **duplicate record** (no idempotence enabled), or an **outbox relay** published the event twice.
3. Or two consumer instances handled the same event during a rebalance.

**Fix:**
- Add an **idempotency check keyed by the event/order id**: insert a "confirmation sent" record with a **unique constraint** *before* (or atomically with) sending; skip if it exists.
- Pass an **idempotency key** to the email provider.
- Enable **producer idempotence** (§enable.idempotence=true§, §acks=all§), and commit offsets only after successful processing.
- Handle the "sent but not recorded" crash window by recording intent first (state machine: §PENDING → SENT§).

Add a metric for duplicate-skipped events, so you can see it working.`,
        ],
    }),

    "microservices-resilience": a({
        basic: [
            `- **Monolith:** one deployable unit. Simple to build, test, debug and deploy; in-process calls are fast and transactions are easy. Downsides: scales as a whole, a large codebase slows teams, one bug or deploy can affect everything.
- **Microservices:** many small services, each owning its **own data and deployment**, communicating over the network. Benefits: independent deploys and scaling, team autonomy, technology choice, fault isolation. Costs: **distributed-system complexity** (network failures, latency, eventual consistency, distributed transactions, observability, versioning, operational overhead).

Rule of thumb: start with a **well-structured (modular) monolith** and split along clear domain boundaries (bounded contexts) when team size or scaling needs justify it. Microservices are an organisational scaling tool as much as a technical one.`,
            `An **API gateway** is the **single entry point** between clients and the backend services. It handles **cross-cutting concerns** once instead of in every service:

- **Routing** and request composition/aggregation (fewer round trips for mobile clients).
- **Authentication/authorization** (validate JWTs), **TLS termination**.
- **Rate limiting**, quotas, throttling, **CORS**, request/response transformation.
- **Load balancing**, caching, retries/circuit breaking, logging and metrics, API versioning.

Examples: Spring Cloud Gateway, Kong, AWS API Gateway, NGINX. Risks: it can become a **bottleneck or single point of failure** (run it redundantly) and a place where business logic wrongly accumulates. Don't confuse it with a service mesh, which manages **service-to-service** traffic.`,
        ],
        intermediate: [
            `Both coordinate a **saga**: a sequence of local transactions, each with a **compensating action** to undo it, used instead of a distributed transaction.

- **Orchestration:** a central **orchestrator** (or saga coordinator) tells each service what to do and handles failures/compensation. Pros: the flow is explicit and in one place, easier to understand, monitor and change. Cons: the orchestrator is an extra component and may become a god-service.
- **Choreography:** services **react to events** published by others (OrderCreated → Inventory reserves → emits InventoryReserved → Payment charges...). No central controller. Pros: loose coupling, simple for small flows. Cons: the overall flow is **implicit and scattered**, hard to follow and debug, with a risk of cyclic dependencies.

Use choreography for **short, simple** flows and orchestration for **longer, branching** flows with complex compensation. Either way, use an **outbox** and **idempotent** handlers.`,
            `A **circuit breaker** wraps calls to a remote dependency and **stops calling it when it is clearly failing**, so you fail fast instead of piling up slow, doomed requests.

**States:**
- **Closed:** calls flow normally; failures/slow calls are counted over a sliding window.
- **Open:** once the failure rate (or slow-call rate) crosses a **threshold**, calls are **rejected immediately** (or routed to a **fallback**) for a wait period.
- **Half-open:** after the wait, a few **trial calls** are allowed; success → closed, failure → open again.

It protects the **caller** (threads and connections are not tied up) and gives the **callee** room to recover. Resilience4j is the standard Java library; combine with **timeouts, bulkheads and bounded retries**. Always define a meaningful fallback (cached data, default, "try later") and monitor state changes.`,
        ],
        advanced: [
            `Avoid two-phase commit across services (it is blocking, slow and poorly supported). Use a **saga**:

1. **Order** creates the order as §PENDING§ and emits/starts the saga.
2. **Inventory** reserves stock (local transaction).
3. **Payment** charges the customer.
4. **Order** moves to §CONFIRMED§.

On failure, run **compensations in reverse**: if payment fails → release the inventory reservation → mark the order §CANCELLED§. Each step must be **idempotent** and compensations must be safe to retry.

Implementation points: use an **orchestrator** (a state machine persisted in the DB) or events; publish events through an **outbox** so state change and message are atomic; handle **timeouts** (a reservation expires if payment never arrives); accept **eventual consistency** (the user sees "processing"); use semantic locks (reserved vs available) to prevent anomalies; and expose order state to the client. Note that compensation is *business-level* undo, not a rollback (a refund, not "the charge never happened").`,
            `**gRPC** uses **HTTP/2** and **Protocol Buffers** (binary, schema-first). Compared to REST/JSON:

| | gRPC | REST |
|---|---|---|
| Payload | Compact binary protobuf | Verbose JSON text |
| Contract | Strict §.proto§, generated typed clients | OpenAPI (optional), looser |
| Streaming | Built-in (client, server, bidirectional) | Awkward (SSE/WebSocket) |
| Performance | Lower latency, higher throughput | Slower, text parsing |
| Browser/curl/human friendly | Poor (needs gRPC-Web) | **Excellent** |

Choose **gRPC** for **internal, high-throughput, low-latency service-to-service** calls, polyglot teams that want generated clients, and streaming. Choose **REST** for **public APIs**, browser clients, easy debugging, caching with HTTP semantics and broad partner adoption. Many systems use REST at the edge and gRPC inside.`,
        ],
        scenario: [
            `A slow dependency is making the caller **run out of threads/connections** while waiting, and the failure spreads: a **cascading failure**. Design changes:

1. **Timeouts** on every remote call (short, with a total budget) so threads are never held indefinitely.
2. **Circuit breaker** around the payment client with a **fallback**, so checkout stops waiting on a service that is clearly down.
3. **Bulkheads:** separate thread pools/connection pools per dependency, so payment problems cannot starve the rest of checkout.
4. **Bounded retries with exponential backoff and jitter** (only for idempotent calls); unbounded retries create a retry storm.
5. **Make checkout asynchronous:** accept the order as §PENDING§ and process payment via a **queue**, telling the user "payment processing"; confirm later by notification.
6. **Load shedding / rate limiting** and queue back-pressure to protect the slow service.
7. **Idempotency keys** so retries never double-charge.
8. **Observability:** latency percentiles, breaker state, saturation alerts; and run chaos/load tests of this failure.`,
        ],
    }),

    "design-patterns": a({
        basic: [
            `Structurally they look the same (an object **delegates to an interface**), but the **intent** differs.

- **Strategy:** the **client chooses** an interchangeable **algorithm** (payment method, sorting, discount rule). Strategies **don't know about each other**; the choice normally stays fixed or is changed from outside.
- **State:** an object's **behaviour changes as its internal state changes** (an order moving PLACED → PAID → SHIPPED). The **states themselves know the transitions** and switch the context to the next state.

Test: "is the variation chosen *from outside* to configure how work is done?" → Strategy. "does the object change behaviour *by itself* as its lifecycle progresses?" → State. State replaces big §switch(status)§ blocks; Strategy replaces §if/else§ on type.`,
            `Singleton ("one instance, global access") is often called an **anti-pattern** because:

- It is **global mutable state** in disguise, so any code can change it and it creates hidden dependencies.
- It is **hard to test** (can't replace it with a mock, state leaks between tests).
- **Tight coupling** to a concrete class and a violation of the Single Responsibility Principle (it manages its own lifecycle).
- **Thread-safety pitfalls** in lazy initialisation (double-checked locking needs §volatile§), plus multiple instances with multiple classloaders.

Better: let a **DI container** manage a singleton **scope** (Spring beans are singletons by default, but injected as dependencies and so mockable). If you must hand-roll one, use an **enum** singleton or the initialisation-on-demand holder idiom.`,
        ],
        intermediate: [
            `All three **wrap** another object, but for different reasons:

- **Adapter:** **converts one interface into another** that the client expects, so incompatible classes work together (wrapping a legacy or third-party API: §StripeAdapter implements PaymentGateway§). The interface **changes**.
- **Decorator:** **same interface**, adds **behaviour** dynamically, and can be **stacked** (§new BufferedInputStream(new GZIPInputStream(...))§, adding caching/logging/compression).
- **Proxy:** **same interface**, **controls access** to the real object: lazy loading, access control, caching, remote calls, transactions (Spring's §@Transactional§ proxy). It usually manages the real object's lifecycle itself.

Memory aid: Adapter = *different interface*; Decorator = *add features*; Proxy = *control access*.`,
            `Use **Builder** when constructing an object is complicated:

- A class has **many parameters, most optional**: avoids "telescoping constructors" and unreadable calls like §new User("a", null, null, true, 0)§.
- You want **immutable** objects with readable, **named** construction, with **validation in §build()§** so an invalid object can never exist.
- Construction involves several **steps** (a SQL query, an HTTP request, a configuration).

~~~java
Order order = Order.builder()
    .customerId(42).item("sku-1", 2).coupon("NY10")
    .build();            // validates and returns an immutable Order
~~~

Examples: §StringBuilder§, Lombok §@Builder§, §HttpRequest.newBuilder()§, §Stream.builder()§. For two or three required fields a plain constructor or a Java **record** is simpler; don't add a builder to everything.`,
        ],
        advanced: [
            `Spring is built from classic patterns:

- **Proxy:** AOP, §@Transactional§, §@Async§, §@Cacheable§ and method security wrap beans in JDK/CGLIB proxies.
- **Factory / Abstract Factory:** §BeanFactory§ / §ApplicationContext§ create beans; §FactoryBean§ for custom creation.
- **Singleton (scope):** default bean scope managed by the container.
- **Template Method:** §JdbcTemplate§, §RestTemplate§, §TransactionTemplate§: fixed skeleton, you supply the varying callback (resource handling stays in the template).
- **Observer:** §ApplicationEvent§ and §@EventListener§.
- **Strategy:** §PasswordEncoder§, §HandlerMapping§, §ViewResolver§, §Resource§ implementations.
- **Front Controller:** §DispatcherServlet§ routes all MVC requests.
- **Adapter:** §HandlerAdapter§, Spring Data repositories adapting store APIs.
- **Decorator / wrappers:** §BeanPostProcessor§-wrapped beans, request wrappers.
- **Dependency Injection** itself (IoC).

Knowing *where* each is used shows you understand why the framework behaves as it does (e.g. the proxy explains the self-invocation issue).`,
            `This is the **Open/Closed Principle** with **Strategy + a registry** (all wired by DI). Define the abstraction once; each payment method is a **new class**, so nothing existing is edited.

~~~java
interface PaymentMethod {
    PaymentType type();
    Receipt pay(Money amount, PaymentDetails details);
}

@Component class CardPayment implements PaymentMethod { /* ... */ }
@Component class UpiPayment  implements PaymentMethod { /* ... */ }   // the "new" method

@Service
class PaymentService {
    private final Map<PaymentType, PaymentMethod> methods;
    PaymentService(List<PaymentMethod> all) {
        this.methods = all.stream().collect(toMap(PaymentMethod::type, m -> m));
    }
    Receipt pay(PaymentType t, Money a, PaymentDetails d) {
        return Optional.ofNullable(methods.get(t))
                       .orElseThrow(() -> new UnsupportedPaymentException(t))
                       .pay(a, d);
    }
}
~~~

Spring collects every §PaymentMethod§ bean automatically, so adding §UpiPayment§ requires **zero changes** to §PaymentService§ or any existing method.`,
        ],
        scenario: [
            `Scattered §if/else§ transition checks are a sign you need an explicit **state model**. Two good options:

**1. Enum-based state machine (simple and often enough):** one place owns the legal transitions.

~~~java
enum OrderStatus {
    PLACED, PAID, PACKED, SHIPPED, DELIVERED, CANCELLED;

    private static final Map<OrderStatus, Set<OrderStatus>> ALLOWED = Map.of(
        PLACED,  Set.of(PAID, CANCELLED),
        PAID,    Set.of(PACKED, CANCELLED),
        PACKED,  Set.of(SHIPPED),
        SHIPPED, Set.of(DELIVERED),
        DELIVERED, Set.of(), CANCELLED, Set.of());

    OrderStatus to(OrderStatus next) {
        if (!ALLOWED.get(this).contains(next))
            throw new IllegalStateException(this + " -> " + next + " not allowed");
        return next;
    }
}
~~~

**2. State pattern:** each state is a class (§PaidState§, §ShippedState§) implementing §pay()§, §ship()§, §cancel()§, rejecting illegal ones, so behaviour that differs by state lives with the state. For complex flows with guards/actions, use **Spring Statemachine**.

Either way: validate transitions in **one place** (the domain), persist the status, record transition history/events, and unit-test every allowed and forbidden transition.`,
        ],
    }),

    "lld-machine-coding": a({
        basic: [
            `A repeatable method:

1. **Clarify requirements** and list the use cases (park, unpark, pay, find nearest free slot).
2. **Underline the nouns**: candidate **entities/classes** (§ParkingLot§, §Floor§, §ParkingSlot§, §Vehicle§, §Ticket§, §Payment§). Discard nouns that are just attributes.
3. **Underline the verbs**: **behaviours/methods**, and decide *who* owns each (put behaviour next to the data it uses).
4. Identify **relationships**: has-a (a lot has floors, a floor has slots), is-a (Car/Bike are §Vehicle§ types), uses.
5. Extract **enums** (§VehicleType§, §SlotType§, §TicketStatus§) and **variation points** that deserve an interface (pricing, slot-assignment strategy, payment method).
6. Apply **SRP**: entities hold state, **services** hold workflows (§ParkingService§, §PricingService§), and repositories hide storage.
7. Sketch the classes, then code one happy path end to end.`,
            `- **Inheritance** ("is-a"): a subclass *is* a kind of the parent and inherits its behaviour. Use only for **stable, genuine** specialisations (§Car§, §Bike§ are §Vehicle§s) where the subclass honours the parent contract (Liskov).
- **Composition** ("has-a"): an object **holds** other objects and delegates to them. More flexible: behaviour can be swapped at runtime and tested in isolation.

In the parking lot: a §ParkingLot§ **has** §Floor§s; a §Floor§ **has** §ParkingSlot§s; a §Ticket§ **has** a §Vehicle§ and a §ParkingSlot§; and the lot **has a** §PricingStrategy§ (composition) rather than having §HourlyParkingLot§ / §FlatRateParkingLot§ subclasses. Rule: **favour composition**; reach for inheritance only when the hierarchy is shallow and truly is-a.`,
        ],
        intermediate: [
            `The danger is **check-then-act**: two threads both see slot 5 as free and both assign it. Make the claim **atomic**.

~~~java
class ParkingSlot {
    private final AtomicBoolean occupied = new AtomicBoolean(false);
    boolean tryAcquire() { return occupied.compareAndSet(false, true); } // atomic claim
    void release()       { occupied.set(false); }
}

Optional<ParkingSlot> allocate(VehicleType type) {
    for (ParkingSlot s : freeSlotsFor(type)) {
        if (s.tryAcquire()) return Optional.of(s);   // only one thread wins a slot
    }
    return Optional.empty();
}
~~~

Options: per-slot CAS (above), a lock per floor/slot type (**lock striping**) instead of one global lock, or a concurrent queue of free slots (§ConcurrentLinkedQueue§; §poll§ is atomic). Generate ticket ids with §AtomicLong§ or UUIDs; make release idempotent; keep critical sections short; and avoid holding two locks. **Across multiple servers** the guarantee must move into the database (conditional update or a row lock), because in-memory locks only cover one JVM.`,
            `Design for it up front with the **Strategy pattern** so a new rule is a **new class**, not an edit to existing code (Open/Closed).

~~~java
interface PricingStrategy { Money price(Ticket t, Duration parked); }

class HourlyPricing implements PricingStrategy { /* rate per hour */ }
class FlatDailyPricing implements PricingStrategy { /* capped at a daily rate */ }

// a surcharge as a decorator that wraps any strategy
class WeekendSurcharge implements PricingStrategy {
    private final PricingStrategy inner;
    public Money price(Ticket t, Duration d) { return inner.price(t, d).multiply(1.2); }
}
~~~

Pick the strategy through configuration or a small factory (by vehicle type or time), and combine rules by composition (**Decorator** or a chain). Unit-test each strategy independently. Mention that rules like "first 30 minutes free" are easy to add the same way.`,
        ],
        advanced: [
            `In-memory objects must become **persistent, stateless, shared** components:

1. **Persistence:** map entities to tables (§parking_lot§, §floor§, §slot§, §ticket§, §payment§); hide storage behind **repository interfaces** (a good design already has them), so swapping an in-memory repo for JPA doesn't touch business logic.
2. **Stateless services:** no state in fields; any server can handle any request, so scale **horizontally** behind a load balancer.
3. **Concurrency across servers:** slot allocation via a **conditional update** (§UPDATE slot SET status='OCCUPIED' WHERE id=? AND status='FREE'§) or §SELECT ... FOR UPDATE SKIP LOCKED§; a **unique constraint** on (slot, active ticket).
4. **Performance:** cache availability counts in Redis (eventually consistent), index slot lookups, and **shard by lot/city** if needed.
5. **Reliability:** idempotent APIs (idempotency key on "park"), events via outbox for notifications/billing, and monitoring.`,
            `Make the design **testable by construction**: dependencies injected through interfaces, no static singletons, and **time injected** via §Clock§.

- **Unit tests** for pure logic: each **pricing strategy** (parameterised tests with boundaries such as 59/60/61 minutes, overnight, daily caps), state transitions of §Ticket§.
- **Service tests** with a **fake in-memory repository** (or mocks for payment): park → allocate nearest slot → unpark → fee calculated; full lot, wrong vehicle type, invalid or already-used ticket, double exit.
- **Concurrency test:** many threads (§ExecutorService§ + §CountDownLatch§) request a slot at once, then assert **no slot is assigned twice** and the total equals capacity.
- **Integration test** of the real repository with Testcontainers if persisted.

Explaining which tests you'd write also shows you considered edge cases and failure modes.`,
        ],
        scenario: [
            `A requirement change is the real test of the design. Because pricing and entry/exit are separated behind abstractions, the change is mostly **additive**:

1. Add a §MonthlyPass§ entity (vehicle, validity range, status) and a §PassRepository§.
2. Add a **§PassPricingStrategy§** (price = 0 if a valid pass exists) and a small §PricingStrategySelector§ that picks the pass strategy when the vehicle holds a valid pass, otherwise the hourly rule: no edit to existing strategies.
3. In the entry/exit workflow add one step: "is there a valid pass?" (an extension point, e.g. a §AccessPolicy§ interface). Slot allocation, tickets and gates stay untouched.
4. Handle edge cases aloud: expired pass → fall back to normal pricing, one pass per vehicle, a pass that expires during a stay.
5. Add tests for the new strategy and policy.

If the design had hard-coded §if (vehicleType == ...)§ pricing inside §ParkingLot§, this would require invasive edits. Say that explicitly: it demonstrates **why** you used Strategy and keep behaviour behind interfaces.`,
        ],
    }),
};
