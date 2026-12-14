import { sheet } from "./util";

// Cheat sheet 3 of 3 for "Hibernate / JPA". Facts are for Hibernate 6 / JPA 3.1 / Spring Boot 3
// unless a version is named. § = backtick, ~~~ = code fence.
export const jpaPerformanceLocking = sheet({
    id: "jpa-performance-caching-locking",
    module: "Hibernate / JPA (3 of 3)",
    title: "JPA Performance, Caching & Locking: N+1, Batching, L1/L2 Cache, @Version",
    blurb: "Finding and fixing N+1, fetch strategies, JDBC batching and ID strategy impact, first/second-level and query caches, optimistic and pessimistic locking, memory control, OSIV and a production tuning checklist.",
    minutes: 55,

    sections: [
        {
            no: 1, id: "overview", title: "Module overview", view: "full", type: "md",
            body: `**What it is:** how to make JPA/Hibernate **fast, memory-safe and correct under concurrency**: spotting N+1 and fixing it, batching writes, caches (first-level, second-level, query), locking (optimistic §@Version§, pessimistic), and the operational settings around them (open-in-view, pools, statistics).

**Why it exists:** an ORM hides SQL, so inefficiency hides too. Most JPA incidents (slow endpoints, OOM, deadlocks, lost updates) are **query count, memory or locking** problems.

**Where it's used:** any JPA service under real load: list endpoints, imports, concurrent updates (inventory, balances), reference-data caching.

**Why interviewers care:** "Why is this endpoint slow?", "how do you handle concurrent updates?", "what's the second-level cache?" separate people who can *operate* JPA from people who can only *write* it.

**What a 3-5 year developer must know:** N+1 detection and the fix options (fetch join, entity graph, batch size, projections), JDBC batching prerequisites (SEQUENCE ids, §batch_size§, driver flags), L1 vs L2 cache and when L2 is wrong, §@Version§ optimistic locking and handling conflicts, pessimistic lock modes, bulk/large-data patterns, and open-in-view trade-offs.

### Subtopic map (study in this order)

| # | Subtopic | Priority |
|---|---|---|
| A | N+1: detection and fixes | 🔴 P0 |
| B | Fetch strategies and §open-in-view§ | 🔴 P0 |
| C | Write performance: JDBC batching, ID strategy, flush/clear | 🔴 P0 |
| D | Optimistic locking (§@Version§) and retry | 🔴 P0 |
| E | Pessimistic locking and lock timeouts | 🟡 P1 |
| F | Caching: first-level, second-level, query cache | 🟡 P1 |
| G | Memory, large reads, monitoring and tuning checklist | 🟡 P1 |

> Sheet 1 covers **entities and the persistence context**; sheet 2 covers **querying and Spring Data JPA**.`
        },
        {
            no: 2, id: "concepts", title: "Fundamental concepts", view: "full", type: "md",
            body: `| Concept | Simple definition | Why it matters | Key detail | 💡 Example |
|---|---|---|---|---|
| 🔴 **N+1 problem** | 1 query for parents + N queries for lazy children | Latency grows with N | usually hidden in loops/serialisation | list orders then touch §order.getItems()§ |
| 🔴 **Batch fetching** | Load lazy associations in groups of ids | Turns N into N/batch | §@BatchSize§, §default_batch_fetch_size§ | §where order_id in (?,?,…)§ |
| 🔴 **JDBC batching** | Send many INSERT/UPDATEs in one round trip | Write throughput | §hibernate.jdbc.batch_size§ | 50 inserts per batch |
| 🔴 **Optimistic locking** | Detect concurrent change via a version column | Lost-update protection without locks | §@Version§ → §OptimisticLockException§ | version = 7 |
| 🔴 **Pessimistic locking** | Lock rows in the DB (§FOR UPDATE§) | Serialises hot rows | §LockModeType.PESSIMISTIC_WRITE§ | |
| 🔴 **First-level cache** | Per-persistence-context identity map | Always on | repeated §find§ = 1 SQL | |
| 🟡 **Second-level cache** | SessionFactory-wide entity cache | Cuts DB reads for read-mostly data | opt-in, provider needed | §@Cache§ + Ehcache/Caffeine |
| 🟡 **Query cache** | Caches query result ids | Rarely worth it | invalidated on any table change | §setCacheable(true)§ |
| 🟡 **Open-in-view (OSIV)** | Keeps the session open for the whole web request | Convenience vs connection hold | default **true** in Boot | §spring.jpa.open-in-view§ |
| 🟡 **Flush/clear batching** | Periodically write and detach entities | Memory control | for bulk loops | §em.flush(); em.clear()§ |
| 🟢 **Hibernate statistics** | Counters for queries/cache | Diagnosis | §generate_statistics§ | |
| 🟢 **StatelessSession** | Session without a persistence context | Fast bulk reads/writes | no cache/dirty checking | |`
        },
        {
            no: 3, id: "core", title: "Core knowledge", view: "full", type: "md",
            body: `### N+1 problem 🔴
- **Cause:** a query loads N parents; accessing a **lazy** association per parent issues one SELECT each (or an EAGER to-one association does the same per row for JPQL queries).
- **Detect:** SQL logging (§org.hibernate.SQL§), Hibernate **statistics**, a datasource proxy, **statement-count assertions in tests**, APM traces showing repeated identical SELECTs.
- **Fixes (choose by use case):**
  1. **DTO projection** (best for read endpoints).
  2. **§JOIN FETCH§ / §@EntityGraph§** for to-one or a single collection (no pagination on collections).
  3. **Batch fetching:** §@BatchSize(size = 50)§ or §hibernate.default_batch_fetch_size§ → N+1 becomes 1 + ⌈N/50⌉.
  4. **Subselect fetch** (§@Fetch(FetchMode.SUBSELECT)§) for collections of an already-loaded parent set.
  5. Make associations **LAZY** and avoid touching them in serialisation/loops.

### Open-in-view (OSIV) 🔴
Boot enables it by default (§spring.jpa.open-in-view=true§, with a startup warning). The session stays open through view/JSON rendering, so lazy loads "just work": at the cost of **holding a DB connection for the whole request**, hiding N+1 and lazy loads in the controller layer. Production recommendation: **disable it** and fetch explicitly in the service layer with DTOs.

### Write performance: JDBC batching 🔴
Prerequisites for real batching:
1. **ID strategy allows queued inserts:** use **SEQUENCE** (pooled, allocationSize matches DB), **not IDENTITY**.
2. §hibernate.jdbc.batch_size=50§ (and §order_inserts=true§, §order_updates=true§ to group by entity).
3. **Driver flags:** MySQL Connector/J §rewriteBatchedStatements=true§; PostgreSQL §reWriteBatchedInserts=true§.
4. §hibernate.jdbc.batch_versioned_data=true§ (default) for versioned entities.
5. **Flush + clear** periodically so the persistence context doesn't grow.
- Verify with statistics/driver logs: the number of **statements per batch**, not per row.
- For huge loads consider **JDBC/jOOQ batch**, native bulk SQL, or §StatelessSession§.

### Bulk and large reads 🔴
- Don't §findAll()§ millions of rows: use **keyset batches**, **projections**, or §Stream§ with §clear()§.
- **Read-only** work: §@Transactional(readOnly = true)§ (no dirty checking), §QueryHints.HINT_READONLY§, §@Immutable§ entities, or projections.
- **Bulk updates/deletes** run set-based SQL (bypass the context): see sheet 2.
- Avoid huge to-many collections on entities (§@OneToMany§ with thousands of elements): query the child side with paging instead.

### Optimistic locking (@Version) 🔴
- Add §@Version§ (int/long/timestamp). Hibernate adds §WHERE id = ? AND version = ?§ to UPDATEs and increments the version. **0 rows updated ⇒ conflict**: §OptimisticLockException§ (Spring: §ObjectOptimisticLockingFailureException§).
- **No DB locks held;** best when conflicts are rare. Handle by **retry** (reload, reapply) or by telling the user.
- Works across requests if you carry the version (ETag/If-Match): detects "stale form" edits.
- Lock modes: §OPTIMISTIC§ (verify version at commit even if only read), §OPTIMISTIC_FORCE_INCREMENT§ (bump version to guard an aggregate when only children changed).
- ⚠️ Bulk JPQL/native updates **don't bump the version** unless you do it in the statement.
- **Retry outside the transaction** (a new transaction per attempt).

### Pessimistic locking 🟡
- §LockModeType.PESSIMISTIC_WRITE§ → §SELECT … FOR UPDATE§; §PESSIMISTIC_READ§ → shared lock (§FOR SHARE§); §PESSIMISTIC_FORCE_INCREMENT§.
- Use for **hot rows with high contention** and short critical sections; set a **lock timeout** (§jakarta.persistence.lock.timeout§, e.g. 3000 ms; §0§ = no wait/NOWAIT where supported; §-2§ = SKIP LOCKED in Hibernate).
- Spring Data: §@Lock(LockModeType.PESSIMISTIC_WRITE)§ on a repository query.
- Risks: deadlocks (acquire in a consistent order), long-held locks (keep transactions short).
- For counters/stock prefer an **atomic UPDATE** (§SET qty = qty - ? WHERE qty >= ?§).

### Caching 🟡
| Cache | Scope | Default | Use |
|---|---|---|---|
| **First-level (L1)** | one persistence context/transaction | always on | automatic identity map; not shared |
| **Second-level (L2)** | SessionFactory (JVM/cluster) | **off** | read-mostly reference data (countries, config, product catalog) |
| **Query cache** | result id lists | **off** | rarely; invalidated on **any** change to involved tables |
- **L2 setup:** enable (§hibernate.cache.use_second_level_cache§), choose a JCache provider (Ehcache, Caffeine, Infinispan, Redis-based), annotate entities (§@Cacheable§ / §@Cache(usage = READ_WRITE)§). Concurrency strategies: **READ_ONLY**, **NONSTRICT_READ_WRITE**, **READ_WRITE**, **TRANSACTIONAL**.
- **When L2 is wrong:** frequently updated entities, multi-node deployments without cluster invalidation (stale reads), data needing strict consistency, large mutable graphs. Often an **application cache (Caffeine/Redis)** with explicit keys/TTL is clearer.
- L2 caches **entity state by id** (not query results) and only helps §find§/lazy loads, not arbitrary queries.

### Memory control and monitoring 🟡
- Large persistence contexts hold entities **and snapshots**: bound them with §clear()§, projections, read-only entities.
- **Monitor:** §hibernate.generate_statistics§, §org.hibernate.SQL§/§orm.jdbc.bind§ logs, datasource-proxy/p6spy, Micrometer §hibernate.*§ metrics, slow query log, Hikari metrics.
- **Test:** assert statement counts for key endpoints so regressions fail CI.

### Connection management 🟡
- A transaction/session holds a **pooled connection** (Hikari default size 10). Long transactions + OSIV exhaust the pool.
- Fetch → close → then do slow work (remote calls, rendering) **outside** transactions.
- Set timeouts: statement/lock timeouts, Hikari §connection-timeout§ and §max-lifetime§.

### Schema-related performance 🟡
- Index foreign keys and sort/filter columns; make the schema match entity expectations (§ddl-auto=validate§ + Flyway).
- Prefer sequential/time-ordered ids; avoid random UUID PKs on InnoDB.
- Avoid entity inheritance strategies that cause wide sparse tables or heavy unions on hot paths.`
        },
        {
            no: 4, id: "internals", title: "Internal working (under the hood)", view: "full", type: "md",
            body: `### N+1 in action 🔴
~~~
 List<Order> orders = repo.findAll();                       -- 1: select * from orders
 for (Order o : orders)  o.getItems().size();               -- N: select * from order_items where order_id = ?   (x N)
 JSON serialisation of the entities does the same silently.
~~~

### Batch fetching 🔴
~~~
 @BatchSize(size = 50) on the collection (or default_batch_fetch_size=50)
 first lazy access:  select ... from order_items where order_id in (?,?,?,...,?)   -- up to 50 parent ids at once
 N=200 orders  -> 1 + 4 queries instead of 1 + 200
~~~

### JDBC batching vs IDENTITY 🔴
~~~
 SEQUENCE:  persist x50 -> ids from the in-memory block -> 50 INSERTs queued -> flush -> ONE JDBC batch (1 round trip)
 IDENTITY:  persist -> INSERT executes NOW (id needed) -> 50 round trips; batching impossible
 with order_inserts=true Hibernate sorts queued inserts by entity so batches contain the same statement
~~~
Driver flags (§rewriteBatchedStatements§, §reWriteBatchedInserts§) turn many INSERTs into a multi-row statement.

### Optimistic locking mechanics 🔴
~~~
 T1: load Product (version=7)             T2: load Product (version=7)
 T1: price=10 -> UPDATE ... SET price=10, version=8 WHERE id=1 AND version=7   (1 row)  OK
                                          T2: price=12 -> UPDATE ... SET price=12, version=8 WHERE id=1 AND version=7   (0 rows!)
                                          -> OptimisticLockException (StaleObjectStateException) -> reload + retry / report conflict
~~~

### OPTIMISTIC_FORCE_INCREMENT use 🟡
~~~
 Order aggregate: children (items) change but the Order row doesn't -> its @Version wouldn't move
 em.lock(order, OPTIMISTIC_FORCE_INCREMENT) -> version bump on the root -> concurrent edits to the same aggregate conflict
~~~

### Pessimistic lock flow 🔴
~~~
 BEGIN
 em.find(Account, id, PESSIMISTIC_WRITE)  -> SELECT ... FOR UPDATE      (others block here, with lock.timeout)
 modify -> flush UPDATE
 COMMIT (lock released)        keep the critical section SHORT
~~~

### Second-level cache flow 🟡
~~~
 em.find(Country, "IN")
   L1 (persistence context)?  yes -> return
   L2 (shared region)?        yes -> hydrate from cached "disassembled" state (no SQL)
   no -> SELECT -> store in L2 -> return
 write: with READ_WRITE the entry is locked/invalidated at commit; cluster nodes need invalidation messages
~~~
L2 stores **disassembled entity state by id**; association ids are cached separately only if the collection is cached.

### Query cache gotcha 🟡
~~~
 cached query -> list of IDS; entities come from L1/L2/DB
 any INSERT/UPDATE/DELETE on a table in the query -> the cached result is invalidated (per table timestamp)
 -> on write-heavy tables it is constantly invalidated and adds overhead
~~~

### OSIV timeline 🔴
~~~
 request starts  -> session opened (connection acquired lazily on first use, held until request end with OSIV)
 controller -> service (tx) -> returns entity
 JSON serialisation -> lazy loads still work (session open)  <- hidden N+1 + connection held during rendering
 request ends   -> session closed
~~~

### Flush/clear in batches 🟡
~~~
 for each chunk of 50: persist/update ... em.flush() (JDBC batch) ... em.clear() (detach, free memory)
 without clear(): context + snapshots grow linearly -> OOM and slower flush (dirty check O(n))
~~~`
        },
        {
            no: 5, id: "comparisons", title: "Comparison tables", view: "full", type: "md",
            body: `### N+1 fixes 🔴
| Fix | Queries | Works with pagination | Loads entities | Best for |
|---|---|---|---|---|
| DTO projection | 1 | ✅ | ❌ | read lists |
| JOIN FETCH / EntityGraph | 1 | ❌ for collections | ✅ | detail view, to-one |
| @BatchSize / batch fetch | 1 + N/batch | ✅ | ✅ | lists of entities, lazy collections |
| SUBSELECT fetch | 2 | ✅ | ✅ | collections of a loaded set |
| EAGER mapping | N+1 anyway | n/a | ✅ | **avoid** |

### Optimistic vs pessimistic locking 🔴
| Feature | Optimistic (§@Version§) | Pessimistic (§FOR UPDATE§) |
|---|---|---|
| DB locks | none | held until commit |
| Conflict result | exception at update/commit | waiters block/timeout |
| Throughput | high at low contention | lower, serialises |
| Deadlock risk | none | yes |
| Works across HTTP requests | ✅ (carry version) | ❌ (tx scoped) |
| **Choose** | typical business entities | hot rows, short critical sections |

### L1 vs L2 vs query cache vs app cache 🔴
| | L1 | L2 | Query cache | App cache (Caffeine/Redis) |
|---|---|---|---|---|
| Scope | persistence context | JVM/cluster | JVM/cluster | you decide |
| Default | on | off | off | n/a |
| Caches | entities by id | entity state by id | result id lists | anything |
| Invalidation | context end | by provider/commit | any table write | explicit TTL/events |
| **Choose** | automatic | read-mostly reference data | rarely | most caching needs |

### IDENTITY vs SEQUENCE for writes 🔴
| | IDENTITY | SEQUENCE |
|---|---|---|
| Insert batching | ❌ | ✅ |
| Round trips for ids | per insert | per block of ids |
| DB support | MySQL/SQL Server | PostgreSQL/Oracle/others |
| **Choose** | MySQL without batching needs | default |

### Lock modes 🟡
| Mode | Effect |
|---|---|
| §OPTIMISTIC§ | verify version unchanged at commit |
| §OPTIMISTIC_FORCE_INCREMENT§ | bump version on commit |
| §PESSIMISTIC_READ§ | shared DB lock (§FOR SHARE§) |
| §PESSIMISTIC_WRITE§ | exclusive DB lock (§FOR UPDATE§) |
| §PESSIMISTIC_FORCE_INCREMENT§ | exclusive lock + version bump |

### OSIV on vs off 🔴
| | On (Boot default) | Off |
|---|---|---|
| Lazy loading in controllers | works | §LazyInitializationException§ |
| Connection held | whole request | only during transactions |
| Hidden N+1 | likely | surfaces early |
| **Choose** | quick prototypes | production |

### EntityManager vs StatelessSession vs JDBC batch 🟢
| | EntityManager | StatelessSession | JDBC/jOOQ batch |
|---|---|---|---|
| Persistence context | ✅ | ❌ | ❌ |
| Dirty checking/caches | ✅ | ❌ | ❌ |
| Memory | grows | flat | flat |
| **Use** | normal work | bulk ETL via Hibernate | maximum throughput |`
        },
        {
            no: 6, id: "rules", title: "Rules and facts to memorise", view: "full", type: "md",
            body: `### Critical 🔴
- **Always know the SQL statement count of an endpoint.** Log SQL and assert counts in tests.
- **N+1 fixes:** projection, fetch join/entity graph (no collection pagination), batch fetching, subselect.
- **Make associations LAZY; avoid EAGER.**
- **Disable §open-in-view§ in production** and fetch in the service layer.
- **IDENTITY disables insert batching;** use SEQUENCE + §batch_size§ + §order_inserts§ (+ driver flags).
- **Flush + clear in chunks** for bulk work; never load unbounded result sets.
- **Use §@Version§ for concurrent entity edits;** retry on §OptimisticLockException§ in a **new transaction**.
- **Prefer atomic UPDATEs for counters/stock** over read-modify-write.
- **Bulk updates don't increment §@Version§** unless you do it in the statement.
- **Pessimistic locks need short transactions, consistent order and timeouts.**
- **L2 cache is opt-in and only for read-mostly data;** consider an application cache instead.
- **Query cache is rarely useful** (invalidated by any table write).
- **Never keep transactions open across remote calls.**

### Important 🟡
- §@BatchSize§ / §default_batch_fetch_size§ (e.g. 16-64) is the lowest-effort N+1 mitigation.
- Hibernate JDBC batching sizes: 20-100 are typical; measure.
- MySQL needs §rewriteBatchedStatements=true§ for rewritten multi-row inserts; PostgreSQL §reWriteBatchedInserts=true§.
- §@Transactional(readOnly = true)§ avoids dirty checking and may route to replicas.
- §OPTIMISTIC_FORCE_INCREMENT§ protects aggregates whose root row doesn't change.
- Lock timeout hint: §jakarta.persistence.lock.timeout§ (ms).
- L2 cache strategies: READ_ONLY (immutable), NONSTRICT_READ_WRITE (eventual), READ_WRITE (soft locks), TRANSACTIONAL (JTA).
- Entities in L2 should be small and immutable-ish; collections must be cached explicitly.
- Hikari default pool size is **10**: transactions held by OSIV or slow work starve it.

### Good to know 🟢
- Hibernate §@Immutable§ entities skip dirty checking.
- §StatelessSession§ for ETL; §ScrollableResults§/§Stream§ with §fetchSize§ for reads.
- §hibernate.order_updates§ groups updates to reduce deadlocks and improve batching.
- §hibernate.jdbc.fetch_size§ controls rows per network trip for reads.
- Envers adds audit tables but adds write cost.`
        },
        {
            no: 7, id: "complexity", title: "Complexity and performance", view: "full", type: "md",
            body: `### Cost model 🔴
| Pattern | Cost | Notes |
|---|---|---|
| N+1 over N parents | N+1 round trips (~0.5-2 ms each on a LAN) | 1,000 parents ≈ seconds |
| Batch fetch (50) | 1 + ⌈N/50⌉ | ~20 queries for 1,000 |
| Projection query | 1 | smallest payload |
| JDBC batch of 50 inserts | 1 round trip | vs 50 without batching |
| IDENTITY inserts | 1 per row | slow imports |
| Dirty check at flush | O(managed entities) | big contexts slow every flush |
| Optimistic conflict | wasted work + retry | cheap if rare |
| Pessimistic lock wait | blocks a thread/connection | hot-row throughput ceiling |

### Backend view 🟡
| Dimension | What drives it |
|---|---|
| **Latency** | statements per request × round-trip time, row counts |
| **CPU** | hydration, dirty-check snapshots, Cartesian products |
| **Memory** | persistence context size, in-memory pagination, L2 cache regions |
| **Throughput** | connection pool, lock contention, batch size |
| **Failure modes** | OOM on exports, pool exhaustion (OSIV), stale L2 data, deadlocks, retry storms |

### Tuning checklist 🔴
1. **Measure:** SQL logging/statistics; count statements per endpoint.
2. **Kill N+1:** projections for lists; batch fetching globally (§default_batch_fetch_size§); fetch graphs for details.
3. **Disable OSIV;** keep transactions short; no remote calls inside.
4. **Index** FK/sort/filter columns; check plans of hot queries.
5. **Batch writes:** SEQUENCE ids, §batch_size§, §order_inserts§, driver flags, flush+clear.
6. **Concurrency:** §@Version§ + retry for entities; atomic updates for counters; pessimistic only for hot rows.
7. **Cache** reference data (L2 or app cache) with explicit invalidation.
8. **Size pools** from DB capacity; set timeouts; monitor pool wait.
9. **Guard with tests:** statement-count assertions on key endpoints.`
        },
        {
            no: 8, id: "code", title: "Code cheat sheet", view: "full", type: "md",
            body: `### 1. Detect N+1: log and count SQL 🔴
~~~yaml
logging.level.org.hibernate.SQL: DEBUG
spring.jpa.properties.hibernate.generate_statistics: true
~~~
~~~java
// in a test (datasource-proxy / Hypersistence Utils style)
SQLStatementCountValidator.reset();
service.listOrders();
assertSelectCount(2);               // fails if someone reintroduces N+1
~~~

### 2. Global batch fetching 🔴
~~~yaml
spring.jpa.properties.hibernate.default_batch_fetch_size: 50
~~~
~~~java
@OneToMany(mappedBy = "order") @BatchSize(size = 50) private Set<OrderItem> items;    // per association alternative
~~~

### 3. Read endpoint with a projection (no N+1 at all) 🔴
~~~java
@Query("select new com.app.OrderRow(o.id, o.total, c.name) from Order o join o.customer c where o.status = :s")
Slice<OrderRow> list(@Param("s") OrderStatus s, Pageable p);
~~~

### 4. JDBC batching configuration 🔴
~~~yaml
spring:
  jpa:
    properties:
      hibernate:
        jdbc.batch_size: 50
        order_inserts: true
        order_updates: true
  datasource:
    url: jdbc:mysql://host/db?rewriteBatchedStatements=true      # PostgreSQL: ?reWriteBatchedInserts=true
~~~
~~~java
@Id @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "item_seq")
@SequenceGenerator(name = "item_seq", sequenceName = "item_seq", allocationSize = 50)    // = DB INCREMENT BY 50
private Long id;
~~~

### 5. Bulk insert loop with flush/clear 🔴
~~~java
@Transactional
public void importAll(List<Row> rows) {
    int i = 0;
    for (Row r : rows) {
        em.persist(toEntity(r));
        if (++i % 50 == 0) { em.flush(); em.clear(); }      // one JDBC batch, then release memory
    }
}
~~~

### 6. Optimistic locking and retry 🔴
~~~java
@Entity class Product { @Id Long id; @Version long version; BigDecimal price; }

@Retryable(retryFor = ObjectOptimisticLockingFailureException.class, maxAttempts = 3, backoff = @Backoff(delay = 50))
public void changePrice(long id, BigDecimal p) { service.changePriceInTx(id, p); }       // retry OUTSIDE the @Transactional method

@Transactional public void changePriceInTx(long id, BigDecimal p) { repo.findById(id).orElseThrow().setPrice(p); }
~~~
Expose the version to clients (ETag / §If-Match§) to detect stale edits across requests.

### 7. Force-increment on aggregate roots 🟡
~~~java
@Transactional
public void addItem(long orderId, Item item) {
    Order o = em.find(Order.class, orderId, LockModeType.OPTIMISTIC_FORCE_INCREMENT);   // bumps Order.version
    o.addItem(item);
}
~~~

### 8. Pessimistic lock with timeout 🟡
~~~java
public interface AccountRepository extends JpaRepository<Account, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "3000"))
    @Query("select a from Account a where a.id = :id")
    Optional<Account> findForUpdate(@Param("id") Long id);
}
~~~

### 9. Atomic update instead of locking 🔴
~~~java
@Modifying(clearAutomatically = true)
@Query("update Inventory i set i.qty = i.qty - :n, i.version = i.version + 1 where i.sku = :sku and i.qty >= :n")
int reserve(@Param("sku") String sku, @Param("n") int n);          // 0 rows = out of stock; bump version manually
~~~

### 10. Second-level cache for reference data 🟡
~~~java
@Entity
@Cacheable
@org.hibernate.annotations.Cache(usage = CacheConcurrencyStrategy.READ_ONLY)     // immutable reference data
public class Country { @Id String code; String name; }
// properties: hibernate.cache.use_second_level_cache=true, hibernate.cache.region.factory_class=jcache (+ provider config)
~~~

### 11. Streaming reads with bounded memory 🟡
~~~java
@QueryHints(@QueryHint(name = HibernateHints.HINT_FETCH_SIZE, value = "500"))
@Query("select new com.app.OrderRow(o.id, o.total, c.name) from Order o join o.customer c")
Stream<OrderRow> streamRows();                     // consume inside @Transactional(readOnly = true) and close the stream
~~~

### 12. Turn off OSIV 🔴
~~~yaml
spring.jpa.open-in-view: false
~~~`
        },
        {
            no: 9, id: "questions", title: "Common interview questions", view: "full", type: "qa",
            groups: [
                {
                    title: "Level 1: Fundamentals",
                    items: [
                        { q: "What is the N+1 problem and how do you fix it?", a: "One query loads N parents and then each lazy association access triggers one more query (N), so latency grows with N. Fix with DTO projections, fetch join/entity graph, batch fetching (§@BatchSize§/§default_batch_fetch_size§) or subselect fetching, and detect it via SQL logs/statistics and statement-count tests.", follow: ["Why is EAGER not a fix?", "How do you detect it in CI?"] },
                        { q: "Optimistic vs pessimistic locking?", a: "Optimistic uses a §@Version§ column: the UPDATE includes the expected version and fails (OptimisticLockException) if another transaction changed it; no DB locks, retry on conflict. Pessimistic takes DB row locks (§FOR UPDATE§) so others wait; good for hot rows with short critical sections but risks deadlocks.", follow: ["Which for inventory?"] },
                        { q: "What are the first- and second-level caches?", a: "First-level is the per-persistence-context identity map (always on, not shared). Second-level is a SessionFactory-wide cache of entity state by id (opt-in, needs a provider), useful for read-mostly reference data. The query cache stores result id lists and is rarely worth it.", follow: ["When is L2 dangerous?"] },
                        { q: "What is open-in-view?", a: "A Spring Boot default (true) that keeps the JPA session open for the whole web request so lazy loading works in controllers/serialisation. It holds a DB connection longer and hides N+1; disable it in production and fetch explicitly in services.", follow: ["What breaks when you disable it?"] },
                        { q: "Why does IDENTITY hurt batch inserts?", a: "Hibernate must run the INSERT immediately to obtain the generated id, so inserts can't be queued and sent as a JDBC batch. SEQUENCE allocates ids in blocks in memory, enabling batching.", follow: ["What about MySQL?"] },
                        { q: "How do you process a million rows with JPA?", a: "Don't load them at once: use keyset batches or streaming with a fetch size, persist/update in chunks with flush() + clear(), enable JDBC batching (SEQUENCE ids, batch_size, driver flags), or use set-based/native SQL or StatelessSession.", follow: ["How do you avoid OOM?"] }
                    ]
                },
                {
                    title: "Level 2: Intermediate",
                    items: [
                        { q: "How does @Version optimistic locking work internally?", a: "Hibernate appends §AND version = ?§ to UPDATE/DELETE and increments the version. If zero rows are affected another transaction changed the row, so it throws §StaleObjectStateException§ wrapped as §OptimisticLockException§. Handle with retry in a new transaction or conflict feedback; carry the version to clients for cross-request protection.", follow: ["Does a bulk update bump the version?"] },
                        { q: "What is batch fetching and when do you use it?", a: "It loads lazy associations for several already-loaded parents with one §IN (…)§ query (up to the batch size) instead of one per parent: N+1 becomes 1 + ⌈N/size⌉. Set globally with §hibernate.default_batch_fetch_size§ or per association with §@BatchSize§. It works with pagination, unlike collection fetch joins.", follow: ["How do you choose the size?"] },
                        { q: "What do you need for JDBC batching to actually work?", a: "SEQUENCE (not IDENTITY) ids, §hibernate.jdbc.batch_size§, ideally §order_inserts§/§order_updates§, flush+clear in chunks, and driver flags (MySQL §rewriteBatchedStatements§, PostgreSQL §reWriteBatchedInserts§). Verify with logs/statistics.", follow: ["What about versioned entities?"] },
                        { q: "When would you use pessimistic locking in JPA?", a: "For hot rows with high conflict probability and short read-then-write sections (balances, inventory when logic needs the row), using §PESSIMISTIC_WRITE§ with a timeout and consistent lock order. Prefer atomic UPDATEs for simple counters and optimistic locking elsewhere.", follow: ["How do you avoid deadlocks?"] },
                        { q: "When is the second-level cache a bad idea?", a: "For frequently updated or strictly consistent data, in multi-node setups without cluster invalidation (stale reads), and large mutable graphs. It only helps lookups by id, not general queries. An application cache (Caffeine/Redis) with explicit TTL is often clearer.", follow: ["Which concurrency strategy for immutable data?"] },
                        { q: "How do you keep memory bounded in long JPA jobs?", a: "Flush and clear periodically, use projections or read-only entities, avoid loading collections, stream with fetch size and close the stream, and consider StatelessSession. Large persistence contexts also slow every flush because of dirty checking.", follow: ["What does clear() do to managed entities?"] }
                    ]
                },
                {
                    title: "Level 3: Advanced",
                    items: [
                        { q: "How would you find and eliminate N+1 across a big codebase?", a: "Turn on SQL logging/statistics, add datasource-proxy statement-count assertions to integration tests for key endpoints, review mappings (all LAZY), set a global batch fetch size as a safety net, convert list endpoints to projections, and use entity graphs for detail views. Add APM alerts for repeated identical queries.", follow: ["What do you do for third-party serialisers?"] },
                        { q: "Explain OPTIMISTIC_FORCE_INCREMENT.", a: "It forces the root entity's version to increment even when only its children changed, so concurrent modifications to the aggregate conflict. Useful when the invariant spans an aggregate but the root row isn't updated.", follow: ["Alternative approach?"] },
                        { q: "How does the second-level cache keep data consistent?", a: "On commit, a concurrency strategy handles updates: READ_ONLY never changes, NONSTRICT_READ_WRITE invalidates after commit (brief staleness window), READ_WRITE uses soft locks, TRANSACTIONAL integrates with JTA. In clusters the provider must replicate/invalidate entries. External writers (SQL, other apps) bypass it and cause staleness.", follow: ["How do bulk updates interact with L2?"] },
                        { q: "Optimistic locking vs atomic update for a stock counter?", a: "Atomic conditional UPDATE (§SET qty = qty - n WHERE qty >= n§) is simplest, scales and needs no retries; optimistic locking works but conflicts under contention and needs retries; pessimistic serialises. Use optimistic when you need to validate complex invariants on the loaded entity.", follow: ["Does the atomic update need a @Version bump?"] },
                        { q: "What problems does open-in-view cause under load?", a: "It holds a database connection for the whole request, including JSON rendering and slow clients, exhausting the pool (default 10), and it hides lazy loading and N+1 in the web layer. Disable it, return DTOs and fetch what you need in the transaction.", follow: ["How would you detect pool starvation?"] },
                        { q: "How would you make a bulk import fast and safe?", a: "Chunked processing (flush+clear), SEQUENCE ids with batching enabled, minimal indexes during load if feasible, idempotent upserts or staging tables, a single or limited transaction per chunk, error handling per chunk, and metrics. For maximum throughput use JDBC/jOOQ batch or database bulk loaders.", follow: ["How do you handle failures midway?"] },
                        { q: "How do you handle OptimisticLockException in an API?", a: "Return 409 (or 412 with If-Match) and let the client refetch, or auto-retry server-side for safe commutative operations in a new transaction with backoff and a cap. Never swallow it inside the transaction.", follow: ["Which operations are safe to auto-retry?"] }
                    ]
                },
                {
                    title: "Level 4: Scenario-based",
                    items: [
                        { q: "An orders list API takes 6 seconds for 200 rows.", a: "Log SQL: likely N+1 (items/customer/product) or EAGER associations, maybe heavy serialisation of entities. Switch to a DTO projection for the list, batch fetch or entity graph for needed associations, disable OSIV, add FK/sort indexes, and assert statement counts in tests.", follow: ["How would you prove the fix?"] },
                        { q: "Two admins edit the same product and one silently overwrites the other.", a: "No concurrency control. Add §@Version§, return the version to the client (ETag), reject stale updates with 409/412, and let the client merge or reload. Retry only automated commutative operations.", follow: ["How do you test it?"] },
                        { q: "Importing 500k rows takes 40 minutes and uses 6 GB.", a: "Probably IDENTITY ids (no batching) and a never-cleared persistence context. Use SEQUENCE + batch_size + driver rewrite flag, flush+clear every 50-100 rows, simplify indexes during load, or use JDBC batch/native bulk loading.", follow: ["How do you verify batching?"] },
                        { q: "After enabling the second-level cache, users see old prices.", a: "Entities updated by other writers/nodes aren't invalidated, or a wrong concurrency strategy/region TTL. Cache only read-mostly data, use cluster invalidation, evict on external changes, or replace with an application cache with TTL; keep prices out of L2.", follow: ["How do you detect staleness?"] }
                    ]
                }
            ]
        },
        {
            no: 10, id: "scenarios", title: "Scenario-based engineering problems", view: "full", type: "scenarios",
            items: [
                {
                    title: "A list endpoint is slow: hundreds of repeated SELECTs",
                    body: `**Problem:** latency scales with the number of rows; logs show the same SELECT with different ids.

**Possible causes**
- Lazy associations touched per row (mapping, serialisation, §toString§).
- EAGER associations in JPQL results.
- Open-in-view hiding lazy loads in the controller.

**Investigation**
- Enable §org.hibernate.SQL§ and statistics; count statements per request; APM trace shows repeated queries.

**Solutions**
- DTO projection for the list; batch fetching (§default_batch_fetch_size§) as a safety net; entity graph for details; disable OSIV; add statement-count tests.

**Trade-offs:** projections add DTO code; batch fetching still issues several queries but bounds them.`
                },
                {
                    title: "Bulk import is slow and the JVM runs out of memory",
                    body: `**Problem:** a CSV/API import of hundreds of thousands of rows takes forever and the heap fills.

**Possible causes**
- IDENTITY ids prevent batching; no flush/clear so the persistence context grows; a single huge transaction.

**Investigation**
- Check statements per row in logs; heap dump shows millions of managed entities; GC pressure.

**Solutions**
- SEQUENCE ids with allocationSize matching the DB; §batch_size§, §order_inserts§, driver rewrite flags; flush+clear per chunk; commit per chunk; or JDBC/jOOQ batch/bulk loader.

**Trade-offs:** chunked commits need idempotency/restart logic; skipping the ORM loses cascades and callbacks.`
                },
                {
                    title: "Frequent OptimisticLockException in production",
                    body: `**Problem:** users see "was updated by another transaction"; background jobs fail intermittently.

**Possible causes**
- Real concurrent edits on hot rows; long-lived forms with stale versions; jobs and users updating the same entity; bulk updates not bumping versions causing confusion.

**Investigation**
- Log which entities conflict; measure conflict rate; see transaction duration and who else writes the entity.

**Solutions**
- Retry commutative jobs in new transactions with backoff; reduce transaction time; split entities to lower contention; use atomic updates for counters; show conflict feedback to users.

**Trade-offs:** retries add latency under contention; pessimistic locks reduce conflicts but cut throughput.`
                },
                {
                    title: "Connection pool exhausted while CPU is idle",
                    body: `**Problem:** requests wait for a connection ("Connection is not available, request timed out").

**Possible causes**
- Open-in-view holding connections during serialisation/slow clients; long transactions with remote calls; leaks; too small a pool for concurrent load.

**Investigation**
- Hikari metrics (active/pending), thread dumps in §HikariPool.getConnection§, transaction duration; check §spring.jpa.open-in-view§.

**Solutions**
- Disable OSIV; shorten transactions (no remote calls inside); return DTOs; fix leaks; size the pool from DB capacity; add timeouts.

**Trade-offs:** bigger pools can overload the DB; stricter transaction scopes need explicit fetching.`
                },
                {
                    title: "Second-level cache returns stale data",
                    body: `**Problem:** reads show outdated values after updates from another service or node.

**Possible causes**
- External writes bypass Hibernate; no cluster invalidation; NONSTRICT_READ_WRITE staleness window; query cache invalidation gaps.

**Investigation**
- Compare DB vs cached values; review cache provider config and concurrency strategy; list all writers.

**Solutions**
- Restrict L2 to immutable/read-mostly data; use READ_ONLY or short TTLs; evict on external changes; prefer an application cache with explicit invalidation (events/TTL).

**Trade-offs:** fewer cached entities means more DB reads; explicit caches need ownership of invalidation.`
                },
                {
                    title: "Inventory goes negative under concurrent checkouts",
                    body: `**Problem:** stock oversold when two requests update the same SKU.

**Possible causes**
- Read-modify-write with no locking/version; JVM locks that don't span instances.

**Investigation**
- Review the update path (find, check, set); reproduce with parallel requests.

**Solutions**
- Atomic conditional UPDATE (§qty >= n§, check rows affected); or §@Version§ with retry; or §PESSIMISTIC_WRITE§ for short sections; add a DB §CHECK (qty >= 0)§.

**Trade-offs:** atomic update is simplest; optimistic needs retries under contention; pessimistic reduces throughput.`
                }
            ]
        },
        {
            no: 11, id: "mistakes", title: "Common mistakes and misconceptions", view: "full", type: "md",
            body: `| ⚠️ Mistake / misconception | ✅ Correct understanding |
|---|---|
| "EAGER fixes lazy problems and N+1." | EAGER hides N+1 and can't be tuned per query; fetch explicitly. |
| "Hibernate batches inserts automatically." | Needs SEQUENCE ids, §batch_size§, ordering and driver flags. |
| "IDENTITY is fine for imports." | It blocks JDBC batching. |
| "Second-level cache speeds everything up." | Only id lookups of read-mostly data; adds staleness risk. |
| "Query cache is a free win." | Invalidated by any table write; usually a net loss. |
| "OSIV is harmless." | Holds connections and hides N+1/lazy loads. |
| "Optimistic locking blocks other users." | It never locks; conflicts fail at update time. |
| "Catch OptimisticLockException inside the transaction and continue." | The transaction is doomed; retry in a new one. |
| "Bulk updates update @Version." | They don't unless you set it in the statement. |
| "Pessimistic locking is safer, so use it everywhere." | It serialises, risks deadlocks and holds connections. |
| "A big persistence context is faster (cache)." | It slows flush and eats memory; clear in batches. |
| "findAll() then filter in Java." | Pushes the work to memory; filter in SQL. |
| "More Hikari connections = faster." | Can overload the DB; fix transaction length first. |
| "JPA can't do bulk efficiently." | It can with batching/flush-clear/StatelessSession, or drop to JDBC/jOOQ. |
| "Interview mistake: 'use cache'." | Say which cache, what data, invalidation and consistency trade-offs. |`
        },
        {
            no: 12, id: "framework", title: "Interview answer framework", view: "full", type: "md",
            body: `### Structure
**Symptom → Measure → Cause → Fix → Guard (test/metric) → Trade-off**

Performance and concurrency answers are strongest when you **measure first** and end with a **guard** that keeps it fixed.

### Example: "An endpoint became slow after adding a new field. How do you debug JPA performance?"
**⛔ Weak answer**
> "I'd add caching or maybe an index."

Why weak: guessing; no measurement; caching may hide the real issue.

**✅ Strong answer**
> "I'd start by measuring: turn on SQL logging or Hibernate statistics and count the statements for that request. If I see the same SELECT repeated per row, it's N+1 from a lazy or eager association touched in a loop or serialiser. For a list I'd switch to a DTO projection; for entities I'd set a batch fetch size or use an entity graph without paginating a collection fetch. I'd also check open-in-view and transaction scope so connections aren't held too long, and verify the plans and indexes of the remaining queries. Then I'd add a statement-count assertion to the integration test so the regression can't come back. Caching comes last, and only for read-mostly data with a clear invalidation story."

### Concurrency answers
**Race → mechanism → guarantee → retry/failure handling.** "Two admins edit a product: add §@Version§, return it as an ETag, reject stale updates with 412/409, and retry only commutative background jobs in a new transaction."

### Avoid rambling
One measurement, one cause, one fix, one trade-off.`
        },
        {
            no: 13, id: "usecases", title: "Real-world engineering use cases", view: "full", type: "md",
            body: `### Backend use cases 🔴
- **List/detail APIs:** projections for lists, graphs for details, statement-count tests.
- **Concurrent edits:** optimistic locking with ETags; atomic updates for counters; pessimistic locks for hot balances.
- **Bulk operations:** imports, migrations, archival with batching and chunked commits.

### Production use cases 🟡
- **Observability:** Hibernate statistics → Micrometer, SQL logs in staging, slow query dashboards.
- **Capacity:** pool sizing, transaction time budgets, OSIV off.
- **Caching:** reference data in L2 or Caffeine/Redis with TTL and invalidation.

### Architectural use cases 🟡
- CQRS-lite: write model with entities and versions; read models as projections/views.
- Outbox pattern: persist business change and event row in the same JPA transaction.
- Read replicas for readOnly transactions; stale-read tolerance.

### Performance use cases 🟡
- Batch fetch size tuning, JDBC batching, keyset pagination, avoiding giant aggregates, StatelessSession/jOOQ for hot bulk paths.

### Failure scenarios ⚠️
- N+1 storms, pool exhaustion from OSIV, OOM from unbounded reads/contexts, stale L2 data, lost updates without versions, optimistic conflict storms, deadlocks from pessimistic locks.`
        },
        {
            no: 14, id: "quick", title: "Quick revision (5-10 minutes)", view: "quick", type: "md",
            body: `### ⚡ N+1
Lazy access per parent = 1 + N queries. Detect: SQL log/statistics/statement-count tests. Fix: **projection**, fetch join/entity graph (no collection pagination), **batch fetch** (§default_batch_fetch_size§/§@BatchSize§), subselect. EAGER isn't a fix.

### ⚡ OSIV
Default true: connection held per request, hides N+1/lazy. **Turn off** in prod; DTOs; short transactions.

### ⚡ Write performance
**SEQUENCE** (not IDENTITY) + §batch_size§ + §order_inserts§ + driver flags (§rewriteBatchedStatements§/§reWriteBatchedInserts§); **flush+clear** chunks; set-based SQL/JDBC for huge loads.

### ⚡ Optimistic locking
§@Version§ → UPDATE ... WHERE version=? → 0 rows ⇒ §OptimisticLockException§. Retry in new tx; ETag/If-Match across requests; bulk updates don't bump version; FORCE_INCREMENT for aggregate roots.

### ⚡ Pessimistic
§PESSIMISTIC_WRITE§ = FOR UPDATE; timeout hint; consistent order; short tx; prefer atomic UPDATE for counters.

### ⚡ Caching
L1 per context (always). L2 opt-in, read-mostly by id, provider + strategy (READ_ONLY/NONSTRICT/READ_WRITE/TRANSACTIONAL). Query cache rarely. App cache often better.

### ⚡ Memory & ops
Clear contexts; projections/read-only; stream with fetch size; pool size 10 default; statement-count asserts; statistics.

### ⚡ Traps
IDENTITY batching · OSIV connection hold · stale L2 · swallowed OptimisticLockException · unbounded findAll · giant @OneToMany.

### 🎯 Critical questions
1. N+1 detect/fix. 2. IDENTITY vs SEQUENCE batching. 3. Optimistic vs pessimistic. 4. L1 vs L2 vs query cache. 5. OSIV. 6. Bulk import design. 7. Handling OptimisticLockException.`
        },
        {
            no: 15, id: "onepage", title: "One-page ultra-quick revision", view: "quick", type: "md",
            body: `~~~
JPA PERFORMANCE, CACHING & LOCKING: ONE-PAGE SHEET
==============================================================================
N+1          lazy per parent = 1+N | detect: org.hibernate.SQL, statistics, statement-count tests
             fix: DTO projection | fetch join / EntityGraph (no collection paging) | @BatchSize / default_batch_fetch_size
                  | SUBSELECT fetch | EAGER is NOT a fix
OSIV         spring.jpa.open-in-view default TRUE -> connection held per request, hides N+1 -> set FALSE, DTOs
WRITES       SEQUENCE (allocationSize = DB increment), NOT IDENTITY | jdbc.batch_size | order_inserts/updates
             MySQL rewriteBatchedStatements=true | PG reWriteBatchedInserts=true | flush()+clear() per chunk
BULK         keyset batches / Stream + fetchSize | projections / readOnly | StatelessSession | JDBC/jOOQ batch
OPTIMISTIC   @Version: UPDATE .. WHERE version=? -> 0 rows -> OptimisticLockException -> retry in NEW tx / 409
             ETag + If-Match across requests | bulk update must bump version itself | OPTIMISTIC_FORCE_INCREMENT for roots
PESSIMISTIC  PESSIMISTIC_WRITE = FOR UPDATE | lock.timeout hint | consistent order | short tx
             counters/stock: atomic UPDATE ... WHERE qty >= n
CACHES       L1: per context, always on | L2: opt-in, by id, read-mostly (READ_ONLY/NONSTRICT/READ_WRITE/TRANSACTIONAL)
             query cache: invalidated by ANY table write -> rarely | external writers bypass L2 -> staleness
MEMORY       persistence context + snapshots grow -> clear() | big @OneToMany -> query the child side
OPS          Hikari default pool 10 | no remote calls in transactions | statistics/Micrometer | assert statement counts

CRITICAL MISTAKES
  - EAGER "to fix lazy errors"       - IDENTITY on bulk inserts
  - OSIV left on in production       - L2 cache for mutable/shared-write data
  - swallowing OptimisticLockException inside the tx   - unbounded findAll / giant collections
~~~`
        },
        {
            no: 18, id: "priority", title: "Topic priority", view: "full", type: "md",
            body: `### 🔴 P0: Must know
- N+1: cause, detection, fixes (projection, fetch plans, batch fetch).
- Optimistic locking with §@Version§ and handling conflicts.
- IDENTITY vs SEQUENCE and JDBC batching prerequisites.
- Open-in-view and connection holding.
- Atomic updates vs locking for counters.

### 🟡 P1: Strongly recommended
- Pessimistic lock modes, timeouts, deadlock avoidance.
- L1 vs L2 vs query cache; when L2 is wrong.
- Flush/clear batching; streaming large reads; readOnly transactions.
- Monitoring: SQL logging, statistics, statement-count tests.
- Pool sizing and transaction scope.

### 🟢 P2: Advanced differentiators
- §OPTIMISTIC_FORCE_INCREMENT§ and aggregate versioning.
- L2 concurrency strategies and cluster invalidation.
- StatelessSession, §@Immutable§, §order_updates§.
- Diagnosing with APM traces and Hibernate metrics.

### ⚪ P3: Specialised
- Custom cache providers/regions, multi-tenancy and caching.
- Bytecode enhancement for lazy attributes and dirty tracking.
- Distributed locking alternatives and event-sourced persistence.`
        }
    ],

    flashcards: [
        { q: "What is the N+1 problem?", a: "One query loads N parents, then each lazy association access runs one more query, giving N+1 queries." },
        { q: "Name four ways to fix N+1.", a: "DTO projection, fetch join/entity graph, batch fetching (@BatchSize/default_batch_fetch_size), subselect fetch." },
        { q: "Why isn't EAGER a fix for N+1?", a: "It still issues N queries (or huge joins) and can't be tuned per use case." },
        { q: "How do you detect N+1?", a: "SQL logging, Hibernate statistics, datasource-proxy and statement-count assertions in tests." },
        { q: "What does default_batch_fetch_size do?", a: "Loads lazy associations for several parents with one IN query, turning N into N/size." },
        { q: "What is open-in-view and its default?", a: "Keeps the session open through the web request; default true in Spring Boot. Disable in production." },
        { q: "Why does IDENTITY block insert batching?", a: "The INSERT must run immediately to get the id, so statements can't be queued." },
        { q: "Prerequisites for JDBC batching?", a: "SEQUENCE ids, hibernate.jdbc.batch_size, order_inserts/updates, driver flags (rewriteBatchedStatements / reWriteBatchedInserts)." },
        { q: "allocationSize rule?", a: "It must equal the database sequence's INCREMENT BY." },
        { q: "Why flush() and clear() in bulk loops?", a: "To send the JDBC batch and release managed entities so memory and dirty checking don't grow." },
        { q: "How does @Version work?", a: "UPDATE includes WHERE version = ? and increments it; zero rows updated means a conflict (OptimisticLockException)." },
        { q: "How do you handle OptimisticLockException?", a: "Retry in a new transaction (safe operations) or return 409/412 so the client reloads; never swallow it inside the transaction." },
        { q: "Does a bulk JPQL update bump @Version?", a: "No; include version = version + 1 in the statement." },
        { q: "What is OPTIMISTIC_FORCE_INCREMENT for?", a: "Bumping an aggregate root's version when only its children changed." },
        { q: "PESSIMISTIC_WRITE translates to?", a: "SELECT ... FOR UPDATE: an exclusive DB row lock until the transaction ends." },
        { q: "How do you prevent hanging pessimistic locks?", a: "Set jakarta.persistence.lock.timeout, keep transactions short and lock in a consistent order." },
        { q: "Best way to decrement stock concurrently?", a: "Atomic UPDATE ... SET qty = qty - n WHERE qty >= n and check rows affected." },
        { q: "What is the first-level cache?", a: "The persistence context's identity map: per transaction, always on, not shared." },
        { q: "What is the second-level cache?", a: "An opt-in SessionFactory-wide cache of entity state by id, via a provider; for read-mostly data." },
        { q: "Why is the query cache rarely useful?", a: "It's invalidated whenever any involved table changes, and it caches only id lists." },
        { q: "When is L2 dangerous?", a: "Frequently updated data, multi-node without invalidation, or external writers: stale reads." },
        { q: "What does readOnly=true give you?", a: "Skips dirty checking (flush mode manual), saving CPU/memory; may route to replicas." },
        { q: "How do you read millions of rows safely?", a: "Keyset batches or streaming with fetch size, projections, and clearing the context; never findAll()." },
        { q: "Why shouldn't remote calls happen inside transactions?", a: "They hold connections/locks, exhaust the pool and extend lock times." }
    ],

    checklist: {
        Beginner: [
            "I can explain what N+1 is.",
            "I know optimistic vs pessimistic locking at a high level.",
            "I know what the first-level cache is.",
            "I can enable SQL logging to inspect queries."
        ],
        Intermediate: [
            "I can fix N+1 with projections, fetch joins/entity graphs and batch fetching.",
            "I can add @Version locking and handle conflicts.",
            "I know why IDENTITY blocks batching and configure SEQUENCE batching.",
            "I know what open-in-view does and why to disable it.",
            "I can write an atomic update for counters."
        ],
        "Interview-ready": [
            "I can explain JDBC batching prerequisites and verify them.",
            "I can design retry behaviour for OptimisticLockException.",
            "I can explain L2 cache strategies and when not to use L2.",
            "I can explain pessimistic lock modes, timeouts and deadlock avoidance.",
            "I can design memory-safe bulk imports and exports."
        ],
        Strong: [
            "I can run a performance investigation with statistics, logs and APM and add regression tests.",
            "I can budget transaction time and pool sizing for a service under load.",
            "I can choose between JPA, jOOQ/JDBC and application caches per workload.",
            "I can design aggregate versioning and concurrency control across a domain."
        ]
    }
});
