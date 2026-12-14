import { sheet } from "./util";

// Cheat sheet 2 of 3 for "Hibernate / JPA". Facts are for Hibernate 6 / JPA 3.1 / Spring Data JPA 3.x
// (Spring Boot 3) unless a version is named. § = backtick, ~~~ = code fence.
export const jpaQuerying = sheet({
    id: "jpa-querying-spring-data",
    module: "Hibernate / JPA (2 of 3)",
    title: "JPA Querying & Spring Data JPA: JPQL, Projections, Pagination & Fetching",
    blurb: "JPQL vs native vs Criteria, derived queries and @Query, DTO/interface projections, Page vs Slice, fetch joins and entity graphs, pagination traps, bulk updates, specifications and the exceptions you will meet.",
    minutes: 50,

    sections: [
        {
            no: 1, id: "overview", title: "Module overview", view: "full", type: "md",
            body: `**What it is:** the ways to **read data** with JPA/Spring Data: JPQL/HQL (queries over entities), native SQL, the Criteria API/Specifications, Spring Data derived queries, projections (DTOs), pagination, and fetch plans (fetch joins, entity graphs).

**Why it matters:** the query you write decides the **SQL, the number of round trips and the memory** used. Most JPA performance problems are *query-shape* problems, not mapping problems.

**Where it's used:** every list/detail endpoint, search screens, reports, exports.

**Why interviewers care:** they test whether you can **fetch the right data in the right number of queries**: derived queries vs §@Query§, projections vs entities, §Page§ vs §Slice§, pagination with collection fetch joins, bulk updates and stale entities.

**What a 3-5 year developer must know:** JPQL basics and parameters, Spring Data derived queries and their limits, DTO/interface projections, §Pageable§ (§Page§ vs §Slice§, count queries, keyset scrolling), §JOIN FETCH§ and §@EntityGraph§, the pagination-with-collection-fetch trap, bulk §@Modifying§ queries, specifications for dynamic filters, and common exceptions.

### Subtopic map (study in this order)

| # | Subtopic | Priority |
|---|---|---|
| A | JPQL vs native vs Criteria; parameters | 🔴 P0 |
| B | Spring Data derived queries and §@Query§ | 🔴 P0 |
| C | Projections: interface, DTO, entity | 🔴 P0 |
| D | Pagination and sorting: §Page§, §Slice§, keyset | 🔴 P0 |
| E | Fetch plans: §JOIN FETCH§, §@EntityGraph§, the pagination trap | 🔴 P0 |
| F | Bulk update/delete, §@Modifying§ and stale context | 🟡 P1 |
| G | Dynamic queries: Specifications, Querydsl; common exceptions | 🟡 P1 |

> Sheet 1 covers **entities and the persistence context**; sheet 3 covers **performance, caching and locking** (N+1 in depth).`
        },
        {
            no: 2, id: "concepts", title: "Fundamental concepts", view: "full", type: "md",
            body: `| Concept | Simple definition | Why it matters | Key detail | 💡 Example |
|---|---|---|---|---|
| 🔴 **JPQL / HQL** | Object-oriented query language over **entities** | Portable, type-aware | uses entity/field names, not tables | §select o from Order o where o.status = :s§ |
| 🔴 **Native query** | Plain SQL | DB-specific features, tuning | results may need mapping | §@Query(nativeQuery = true)§ |
| 🔴 **Derived query** | Query generated from a method name | Zero code for simple filters | grows unreadable quickly | §findByStatusAndCreatedAtAfter§ |
| 🔴 **Projection** | Return only selected columns | Less data, no managed entities | interface, DTO/record, tuple | §select new OrderDto(o.id, o.total)§ |
| 🔴 **Fetch join** | Load an association in the same query | Avoids N+1 | §join fetch§ | §select o from Order o join fetch o.items§ |
| 🔴 **Entity graph** | Declarative fetch plan | Reusable, no JPQL change | §@EntityGraph§ | §attributePaths = "items"§ |
| 🔴 **Pageable / Page / Slice** | Paging abstraction | List endpoints | Page runs a **count** query | §PageRequest.of(0, 20)§ |
| 🟡 **@Modifying** | Marks a bulk update/delete query | Set-based writes | bypasses persistence context | §update … set …§ |
| 🟡 **Specification** | Composable predicate objects | Dynamic filters | built on Criteria API | §where(hasStatus(s).and(...))§ |
| 🟡 **Named parameters** | §:name§ placeholders | Safe against SQL injection | bound as JDBC parameters | §@Param("id")§ |
| 🟢 **Tuple / constructor expression** | Row-to-object mapping in JPQL | Flexible reads | needs matching constructor | §select new …§ |`
        },
        {
            no: 3, id: "core", title: "Core knowledge", view: "full", type: "md",
            body: `### Query options 🔴
| Option | Use when |
|---|---|
| **Derived query method** | 1-3 simple conditions |
| **§@Query§ (JPQL)** | clearer/explicit queries, joins, projections |
| **§@Query(nativeQuery = true)§** | DB-specific SQL, window functions, hints, performance |
| **Specifications / Criteria / Querydsl** | **dynamic** filters (optional search criteria) |
| **Named queries** | rarely; centralised definitions |
- Always use **bind parameters** (§:name§, §?1§), never string concatenation (SQL/JPQL injection).
- JPQL references **entities and attributes** (§Order o§, §o.customer.name§), not tables/columns.

### Spring Data derived queries 🔴
- Keywords: §findBy§, §existsBy§, §countBy§, §deleteBy§, §And§/§Or§, §Between§, §In§, §Like§, §IsNull§, §OrderBy…§, §Top3§, §First§.
- Return types: entity, §Optional<T>§, §List<T>§, §Page<T>§, §Slice<T>§, §Stream<T>§ (inside a transaction), projections.
- Typos in property names fail at startup (§PropertyReferenceException§ / "No property … found").
- §deleteBy…§ derived deletes **load entities first** and remove them one by one: use a bulk §@Modifying§ query for large deletes.
- §existsBy§ / §count§ are cheaper than loading entities.

### Repository basics 🔴
- §JpaRepository<T, ID>§: §findById§ (SELECT or L1 hit), §getReferenceById§ (lazy proxy), §save§, §saveAll§, §deleteById§ (loads then deletes), §findAll§ (**unbounded**: avoid on big tables).
- Repository methods are transactional by default (§SimpleJpaRepository§: reads §readOnly§; writes §@Transactional§).
- §@Param§ links named parameters; §@Query§ with SpEL (§:#{#entity.id}§) is available.

### Projections 🔴
| Type | Example | Notes |
|---|---|---|
| **Interface (closed)** | §interface OrderSummary { Long getId(); BigDecimal getTotal(); }§ | selects **only** the declared properties (optimised SELECT) |
| **Interface (open)** | uses §@Value("#{…}")§ | loads the **whole entity** (no optimisation) |
| **Class/record DTO** | §new com.app.OrderDto(o.id, o.total)§ (JPQL constructor expression) or a record | explicit and fast |
| **Tuple / Object[]** | §select o.id, o.total§ | untyped; avoid |
| **Dynamic** | §<T> List<T> findByStatus(Status s, Class<T> type)§ | choose projection at call site |
Projections avoid managed entities (no snapshots, no dirty checking, no lazy surprises) and read fewer columns.

### Pagination and sorting 🔴
- **§Page<T>§:** content + **total count** (an extra §COUNT§ query). **§Slice<T>§:** only "has next" (fetches size+1): cheaper, no total. **§List<T>§ with §Pageable§:** no metadata.
- §Pageable§ with a **join fetch of a collection** triggers in-memory pagination (see below).
- Always have a **deterministic sort** (add the id as tie-breaker) and an index matching it.
- **OFFSET pagination** gets slow on deep pages; Spring Data 3.1+ offers **keyset scrolling** (§Window<T>§, §ScrollPosition§).
- Provide a custom **§countQuery§** when the main query has joins/grouping: the derived count can be expensive.

### Fetching associations 🔴
- **§JOIN FETCH§:** loads the association with the parent in one SQL (inner/left join). Hibernate 6 de-duplicates parent entities automatically (no need for §DISTINCT§ just for that).
- **§@EntityGraph(attributePaths = {"items"})§** on a repository method: same effect declaratively (fetch graph; load graph variants exist).
- ⚠️ **Pagination + collection fetch join:** SQL §LIMIT§ would cut rows of the joined result incorrectly, so Hibernate fetches **everything and paginates in memory** (warning "firstResult/maxResults specified with collection fetch; applying in memory"; it can be configured to fail instead via §hibernate.query.fail_on_pagination_over_collection_fetch§). Fix: **two queries** (page the parent ids, then fetch with §IN§), or batch fetching (§@BatchSize§/§hibernate.default_batch_fetch_size§), or a DTO query.
- ⚠️ **Two collection fetches (Lists) in one query:** §MultipleBagFetchException§: use Sets, or fetch one collection per query / batch fetch.
- To-one joins (§@ManyToOne§) are safe to fetch join together with pagination.

### Bulk operations 🟡
~~~java
@Modifying(clearAutomatically = true, flushAutomatically = true)
@Query("update Order o set o.status = :s where o.createdAt < :cutoff")
int expire(@Param("s") Status s, @Param("cutoff") Instant cutoff);
~~~
- Executes **one SQL statement**; it **bypasses the persistence context**: managed entities become stale, lifecycle callbacks/cascades/§@Version§ increments don't run (unless you update the version yourself).
- Use §clearAutomatically§ (and §flushAutomatically§) to avoid stale state.

### Dynamic queries 🟡
- **Specifications** (§JpaSpecificationExecutor§): compose predicates (§and/or§) for optional filters; keep them reusable.
- **Querydsl/jOOQ** give type-safe SQL-like DSLs; **Query by Example** for simple cases.
- For complex reports prefer **native SQL/jOOQ** with projections over contorting JPQL.

### Common exceptions 🟡
| Exception | Typical cause |
|---|---|
| §PropertyReferenceException§ | typo in derived query property |
| §IncorrectResultSizeDataAccessException§ / §NonUniqueResultException§ | single-result query returned several rows |
| §LazyInitializationException§ | lazy access outside the session |
| §MultipleBagFetchException§ | two List collections fetched together |
| §QueryException§ / §SemanticException§ | invalid JPQL (wrong attribute/entity name) |
| §TransientPropertyValueException§ | referencing an unsaved entity |
| §InvalidDataAccessApiUsageException§ | e.g. modifying query without §@Modifying§/transaction |`
        },
        {
            no: 4, id: "internals", title: "Internal working (under the hood)", view: "full", type: "md",
            body: `### From JPQL to SQL 🔴
~~~
 "select o from Order o join fetch o.items where o.status = :s"
   -> parse (HQL/JPQL -> semantic query model, Hibernate 6 SQM)
   -> translate to SQL for the dialect (joins, aliases, columns)
   -> bind parameters (JDBC PreparedStatement)
   -> execute -> ResultSet -> hydrate entities into the persistence context -> return managed entities
~~~
Hydrated entities are **managed** (snapshots kept, dirty-checked). Projections skip hydration of entities.

### How derived queries are built 🟡
~~~
 findByStatusAndCreatedAtAfter(Status s, Instant t)
   -> PartTree parses: By + [Status] And [CreatedAt After]
   -> builds a JPQL/Criteria query at startup (validated: bad property => startup failure)
~~~

### Projection execution 🔴
~~~
 interface projection (closed): SELECT o.id, o.total  -> proxy implementing the interface (no entity)
 DTO constructor expression:    SELECT new OrderDto(o.id, o.total) -> constructor called per row
 open projection (@Value SpEL): SELECT * (loads full entity) -> expression evaluated -> no column saving
~~~

### Page vs Slice SQL 🔴
~~~
 Page<Order>  : SELECT ... LIMIT 20 OFFSET 40        +  SELECT COUNT(*) ...     (two queries)
 Slice<Order> : SELECT ... LIMIT 21 OFFSET 40        (21 rows: the extra row only signals "has next")
~~~
The count query can be the slowest part of a Page on big tables (joins, filters): use a lighter §countQuery§, cache counts, or switch to Slice/keyset.

### Why collection fetch + pagination breaks 🔴
~~~
 select o from Order o join fetch o.items  (LIMIT 10)
 SQL result: one row PER ITEM:  order1,itemA / order1,itemB / order1,itemC / order2,itemA ...
 LIMIT 10 would count item ROWS, not orders -> wrong page
 Hibernate: loads ALL rows, groups by order in memory, then slices -> huge memory, warning in logs
 correct: query 1 = page of order ids (LIMIT 10); query 2 = fetch those orders with items WHERE id IN (...)
~~~

### Entity graph vs join fetch 🟡
~~~
 JOIN FETCH     : part of the JPQL text; explicit; works with any query
 @EntityGraph   : applied to a repository method at runtime via query hint (fetchgraph/loadgraph)
 both end up as joins/selects loading the association with the parent
~~~

### Bulk update and the persistence context 🔴
~~~
 em.find(Order, 1) -> managed, status=NEW (snapshot in memory)
 bulk: UPDATE orders SET status='X' WHERE ...     (DB now has X; context still thinks NEW)
 em.find(Order, 1)  -> returns the CACHED stale instance (no SQL)
 fix: @Modifying(clearAutomatically = true) or em.refresh()/em.clear()
~~~

### Auto-flush before queries 🟡
~~~
 order.setStatus(PAID);                 // pending change in the context
 em.createQuery("select o from Order o where o.status = 'PAID'")...   // AUTO flush: UPDATE runs first so the query sees it
~~~
Native queries flush too (Hibernate flushes for native queries when needed); this is why queries can trigger unexpected UPDATEs and constraint errors.

### Streaming and large results 🟡
~~~
 Stream<Order> in repository (inside @Transactional): rows fetched in chunks (fetchSize), but entities stay MANAGED
 -> context grows: clear() periodically or stream projections/DTOs; close the stream
~~~`
        },
        {
            no: 5, id: "comparisons", title: "Comparison tables", view: "full", type: "md",
            body: `### Query approaches 🔴
| Approach | Type safety | Dynamic | SQL control | **When to choose** |
|---|---|---|---|---|
| Derived query | name-checked at startup | ❌ | none | simple filters |
| §@Query§ JPQL | checked at startup | ❌ | medium | clear explicit queries, projections |
| Native query | ❌ | ❌ | **full** | DB-specific/perf-critical |
| Specification/Criteria | compile-time-ish | ✅ | medium | optional search filters |
| Querydsl / jOOQ | ✅ | ✅ | high | complex type-safe queries |

### Projection types 🔴
| | Interface (closed) | Interface (open) | DTO/record | Entity |
|---|---|---|---|---|
| Selects only needed columns | ✅ | ❌ | ✅ | ❌ |
| Managed/dirty-checked | ❌ | ✅ (loads entity) | ❌ | ✅ |
| Lazy-loading risk | none | yes | none | yes |
| Boilerplate | low | low | medium | none |
| **Choose** | read APIs | rarely | **explicit read models** | writes |

### Page vs Slice vs List vs keyset 🔴
| | Page | Slice | List + Pageable | Keyset (Window) |
|---|---|---|---|---|
| Total count | ✅ extra query | ❌ | ❌ | ❌ |
| Has next | ✅ | ✅ | ❌ | ✅ |
| Deep-page cost | grows | grows | grows | **constant** |
| **Use** | UI needing page numbers | infinite scroll | simple | large feeds/APIs |

### JOIN FETCH vs @EntityGraph vs @BatchSize vs projection 🔴
| | Join fetch | Entity graph | @BatchSize / batch fetch | DTO projection |
|---|---|---|---|---|
| Queries | 1 | 1 | 1 + ⌈N/batch⌉ | 1 |
| Works with pagination on collections | ❌ (in memory) | ❌ | ✅ | n/a (join rows) |
| Loads managed entities | ✅ | ✅ | ✅ | ❌ |
| Reusable | per query | per method | global setting/annotation | per query |

### JPQL vs native vs Criteria 🟡
| | JPQL | Native | Criteria |
|---|---|---|---|
| Portable | ✅ | ❌ | ✅ |
| Works on entities | ✅ | needs mapping | ✅ |
| Verbose | low | low | high |
| DB features (windows, CTEs) | limited (HQL 6 has some) | ✅ | limited |

### save vs saveAll vs bulk update 🟡
| | §save§ per entity | §saveAll§ | bulk §@Modifying§ |
|---|---|---|---|
| SQL | per-entity statements (batched if configured) | batched with config | **one statement** |
| Persistence context | managed | managed | bypassed |
| Lifecycle callbacks | ✅ | ✅ | ❌ |
| **Use** | normal writes | many inserts | set-based changes |

### getReferenceById vs findById 🟡
| | §findById§ | §getReferenceById§ |
|---|---|---|
| SQL | SELECT now (or L1 hit) | none (proxy) |
| Missing row | §Optional.empty§ | exception on first access |
| **Use** | need the data | only need an FK reference |`
        },
        {
            no: 6, id: "rules", title: "Rules and facts to memorise", view: "full", type: "md",
            body: `### Critical 🔴
- **JPQL queries entities and attributes, not tables/columns.**
- **Bind parameters; never concatenate input** into queries.
- **Never use §findAll()§ without a limit on large tables;** paginate.
- **§Page§ = extra §COUNT§ query;** use §Slice§/keyset when you don't need totals.
- **Never paginate a collection §JOIN FETCH§** (in-memory paging). Page the parent ids first or use batch fetching/projections.
- **Fetching two §List§ collections in one query ⇒ §MultipleBagFetchException§.**
- **Use projections/DTOs for read-only lists;** entities for writes.
- **Bulk §@Modifying§ queries bypass the persistence context:** use §clearAutomatically§ and remember versions/callbacks don't run.
- **Always sort deterministically** (add id) for pagination.
- **Derived §deleteBy§ loads then deletes row by row:** use a bulk query for large deletes.
- **Open projections (§@Value§ SpEL) load the whole entity.**
- **Return DTOs from services;** don't leak entities.

### Important 🟡
- Derived query property typos fail at **startup** (good).
- §@Query§ JPQL is validated at startup; native queries are not.
- §Stream<T>§ results must be consumed **inside the transaction** and closed.
- A custom §countQuery§ can drastically speed up a Page query with joins.
- Hibernate 6 removes the need for §DISTINCT§ to de-duplicate join-fetched parents.
- Use §existsBy§/§count§ instead of loading entities to test presence.
- Entity graphs (fetch vs load semantics) apply per repository method; keep them minimal.
- §Pageable§ sort properties are **entity attributes** (not columns) and can be injection-prone if accepted from clients unchecked: whitelist sortable fields.
- Spring Data repositories are transactional by default for their own methods; your service transaction wraps them.
- Native queries needing entity results require §@Query(nativeQuery = true)§ with the entity return type or a result mapping.

### Good to know 🟢
- §@NamedEntityGraph§ on the entity + §@EntityGraph(value = "name")§.
- §Specification§ + §Pageable§ works with §JpaSpecificationExecutor§.
- Spring Data 3.x supports **keyset scrolling** (§Window<T>§, §ScrollPosition.keyset()§).
- §QueryHints§ (§HINT_FETCH_SIZE§, §HINT_READONLY§) tune streaming and read-only entities.
- §hibernate.default_batch_fetch_size§ globally batches lazy loads (e.g. 16-64).`
        },
        {
            no: 7, id: "complexity", title: "Complexity and performance", view: "full", type: "md",
            body: `### Cost model 🔴
| Pattern | SQL statements | Cost driver |
|---|---|---|
| Load N parents then touch lazy child per parent | 1 + N | round trips (N+1) |
| Fetch join of collection | 1 | row multiplication (parent × children) |
| Page + count | 2 | count over joins/filters |
| Page with collection fetch join | 1 + in-memory | loads all rows into memory |
| Batch fetch (§@BatchSize 50§) | 1 + ⌈N/50⌉ | extra round trips but small |
| DTO projection | 1 | only selected columns |
| Bulk update | 1 | locks/rows touched, redo/WAL |

### Backend view 🟡
| Dimension | What drives it |
|---|---|
| **Latency** | number of queries, row count, joins, COUNT queries, network payload |
| **CPU** | entity hydration, dirty-check snapshots, Cartesian products |
| **Memory** | managed entities (+ snapshots), in-memory pagination |
| **DB load** | missing indexes, unbounded scans, offset pagination |
| **Failure modes** | OOM on §findAll§/exports, timeouts on deep pages, MultipleBag/pagination warnings |

### Rules of thumb 🟡
- Decide the **fetch plan per use case**: detail view (fetch graph), list view (projection), report (native/jOOQ).
- For lists: **projection + Slice/keyset + index** on the sort key.
- For detail with collections: **entity graph/fetch join without pagination**.
- Count SQL statements in tests (§assertSelectCount§-style) so N+1 can't return.
- Avoid joining multiple collections: fetch one per query (use IDs) or batch fetch.
- Beware Cartesian products: 10 items × 20 tags = 200 rows per parent.`
        },
        {
            no: 8, id: "code", title: "Code cheat sheet", view: "full", type: "md",
            body: `### 1. Derived query and @Query 🔴
~~~java
public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByStatusAndCreatedAtAfter(OrderStatus status, Instant after);
    boolean existsByCustomerIdAndStatus(Long customerId, OrderStatus status);

    @Query("select o from Order o where o.customer.id = :cid and o.total >= :min order by o.createdAt desc")
    List<Order> findBigOrders(@Param("cid") Long customerId, @Param("min") BigDecimal min);
}
~~~

### 2. Interface projection (closed) 🔴
~~~java
public interface OrderSummary { Long getId(); BigDecimal getTotal(); OrderStatus getStatus(); }
List<OrderSummary> findByCustomerId(Long customerId);       // selects only id, total, status
~~~

### 3. DTO constructor expression 🔴
~~~java
public record OrderRow(Long id, BigDecimal total, String customerName) { }

@Query("select new com.app.OrderRow(o.id, o.total, c.name) from Order o join o.customer c where o.status = :s")
List<OrderRow> findRows(@Param("s") OrderStatus status);
~~~

### 4. Page vs Slice with a cheap count 🔴
~~~java
@Query(value = "select o from Order o join o.customer c where c.country = :country",
       countQuery = "select count(o) from Order o where o.customer.country = :country")      // avoids the extra join
Page<Order> byCountry(@Param("country") String country, Pageable pageable);

Slice<OrderRow> recent(Pageable pageable);                    // no count query; hasNext() via size+1
Page<OrderRow> page = repo.findRows(PageRequest.of(0, 20, Sort.by("createdAt").descending().and(Sort.by("id"))));
~~~

### 5. Fetch join and entity graph (no pagination) 🔴
~~~java
@Query("select o from Order o join fetch o.items where o.id = :id")
Optional<Order> findWithItems(@Param("id") Long id);

@EntityGraph(attributePaths = {"items", "customer"})
Optional<Order> findDetailById(Long id);
~~~

### 6. Paging a parent with its collection: two queries 🔴
~~~java
@Query("select o.id from Order o where o.status = :s order by o.createdAt desc, o.id desc")
Page<Long> pageIds(@Param("s") OrderStatus s, Pageable p);                         // 1) page the ids (SQL LIMIT works)

@Query("select o from Order o left join fetch o.items where o.id in :ids")        // Hibernate 6: no DISTINCT needed
List<Order> fetchWithItems(@Param("ids") Collection<Long> ids);                    // 2) fetch the children for just those ids
~~~

### 7. Bulk update safely 🔴
~~~java
@Modifying(clearAutomatically = true, flushAutomatically = true)
@Query("update Order o set o.status = 'EXPIRED' where o.status = 'NEW' and o.createdAt < :cutoff")
int expireOld(@Param("cutoff") Instant cutoff);        // returns affected rows; calling code must be @Transactional
~~~

### 8. Specification for optional filters 🟡
~~~java
static Specification<Order> hasStatus(OrderStatus s) { return (r, q, cb) -> s == null ? null : cb.equal(r.get("status"), s); }
static Specification<Order> totalAtLeast(BigDecimal min) { return (r, q, cb) -> min == null ? null : cb.ge(r.get("total"), min); }

Page<Order> result = repo.findAll(where(hasStatus(status)).and(totalAtLeast(min)), pageable);   // repo extends JpaSpecificationExecutor
~~~

### 9. Native query with projection 🟡
~~~java
@Query(value = "select customer_id as customerId, sum(total) as revenue from orders group by customer_id", nativeQuery = true)
List<RevenueRow> revenuePerCustomer();                    // interface projection with matching aliases
~~~

### 10. Keyset scrolling (Spring Data 3.1+) 🟡
~~~java
Window<Order> firstPage = repo.findFirst20ByStatusOrderByCreatedAtAscIdAsc(NEW, ScrollPosition.keyset());
Window<Order> next = repo.findFirst20ByStatusOrderByCreatedAtAscIdAsc(NEW, firstPage.positionAt(firstPage.size() - 1));
~~~

### 11. See the SQL and count it 🔴
~~~yaml
logging.level.org.hibernate.SQL: DEBUG
logging.level.org.hibernate.orm.jdbc.bind: TRACE          # bound parameter values (Hibernate 6)
spring.jpa.properties.hibernate.generate_statistics: true   # query counts and timings
~~~`
        },
        {
            no: 9, id: "questions", title: "Common interview questions", view: "full", type: "qa",
            groups: [
                {
                    title: "Level 1: Fundamentals",
                    items: [
                        { q: "JPQL vs native SQL?", a: "JPQL is object-oriented, written over entities and attributes and translated to the dialect's SQL, so it's portable. Native SQL is database-specific, gives full control (windows, CTEs, hints) and needs result mapping. Use JPQL by default, native for DB features or performance-critical reports.", follow: ["How do you map native results?"] },
                        { q: "How do Spring Data derived queries work?", a: "The method name is parsed (§findBy§ + properties + keywords like And/Between/OrderBy) into a JPQL/Criteria query at startup, so typos fail fast. They suit simple filters but become unreadable when long; switch to §@Query§.", follow: ["How do you limit results?"] },
                        { q: "Why use bind parameters?", a: "They separate data from query text, preventing injection and enabling statement/plan caching. Use §:name§ with §@Param§, never string concatenation.", follow: ["Can sort fields be injected?"] },
                        { q: "What is a projection and why use it?", a: "Returning only selected fields (interface, DTO/record, tuple) instead of entities. It reads fewer columns, avoids managed entities (no snapshots/dirty checking) and prevents lazy-loading surprises; ideal for read APIs.", follow: ["Open vs closed interface projection?"] },
                        { q: "Page vs Slice?", a: "§Page§ includes the total count (extra COUNT query); §Slice§ only knows whether there's a next page (fetches size+1) and is cheaper. Use Slice for infinite scroll, Page when the UI needs total pages.", follow: ["How do you optimise the count?"] },
                        { q: "What does JOIN FETCH do?", a: "It loads an association together with the parent in a single SQL join, avoiding lazy N+1 selects. Entity graphs do the same declaratively.", follow: ["Risks of fetch joins?"] }
                    ]
                },
                {
                    title: "Level 2: Intermediate",
                    items: [
                        { q: "Why is pagination with a collection fetch join dangerous?", a: "The SQL result has one row per child, so LIMIT would cut rows of the join, not parents. Hibernate therefore loads all rows and paginates in memory (warning HHH000104), causing memory blow-ups. Fix: page parent ids first then fetch children with IN, use batch fetching, or a DTO projection.", follow: ["Can you make it fail instead of warn?"] },
                        { q: "What is MultipleBagFetchException and how do you fix it?", a: "Hibernate can't fetch two List (bag) collections in one query because the Cartesian product makes row identity ambiguous. Use Set for the collections, fetch each collection in a separate query (by IDs), or use batch fetching.", follow: ["What about Set Cartesian explosion?"] },
                        { q: "How do bulk @Modifying queries interact with the persistence context?", a: "They execute directly in SQL and bypass the context, lifecycle callbacks, cascades and (usually) version increments, leaving managed entities stale. Use clearAutomatically/flushAutomatically or refresh, and include version updates manually if needed.", follow: ["Why flushAutomatically?"] },
                        { q: "How do you build a dynamic search with optional filters?", a: "Specifications (Criteria-based predicates composed with and/or, null-returning for absent filters), or Querydsl/jOOQ. Combine with Pageable and a whitelist of sortable fields.", follow: ["Pitfalls of Specifications?"] },
                        { q: "findById vs getReferenceById?", a: "§findById§ hits the DB (or the first-level cache) and returns an Optional; §getReferenceById§ returns a lazy proxy without SQL, useful for setting a foreign key; accessing a missing row later throws.", follow: ["When is the proxy initialised?"] },
                        { q: "How do you stream large results?", a: "Return §Stream<T>§ from a repository inside a transaction with a fetch size hint, consume and close it; but entities stay managed, so clear periodically or stream projections/DTOs. For exports prefer keyset batches or projections.", follow: ["Memory trade-offs?"] }
                    ]
                },
                {
                    title: "Level 3: Advanced",
                    items: [
                        { q: "Explain open vs closed interface projections.", a: "Closed projections declare getters that map 1:1 to entity attributes; Spring Data selects only those columns. Open projections use SpEL (§@Value§) over the target, so Spring must load the whole entity and evaluate expressions, losing the column optimisation. Prefer closed or DTOs.", follow: ["How do nested projections behave?"] },
                        { q: "How would you design pagination for a feed of millions of rows?", a: "Keyset pagination: sort by an indexed unique key (created_at, id), pass the last key as a cursor (Spring Data's Window/ScrollPosition or a custom query), avoid OFFSET and total counts, use a projection/Slice, and index to match the order.", follow: ["How do you support filters?"] },
                        { q: "Entity graph vs fetch join?", a: "Both load associations with the parent. Fetch join is part of the query text; an entity graph is attached declaratively to a repository method (fetch vs load graph semantics) and can be reused without editing JPQL. Both suffer from collection-fetch pagination and Cartesian products.", follow: ["What is the load graph?"] },
                        { q: "Why does a JPQL query sometimes trigger an UPDATE first?", a: "FlushMode AUTO flushes pending changes before executing a query that may be affected, so the query sees them. That can surface constraint errors earlier and cause unexpected UPDATEs; use readOnly transactions or FlushMode.COMMIT carefully.", follow: ["Does this apply to native queries?"] },
                        { q: "How would you count rows cheaply for a Page?", a: "Provide a custom countQuery without unnecessary joins/fetches, cache or approximate counts for huge tables, drop totals (Slice/keyset), or compute counts asynchronously. The default derived count can be as expensive as the main query.", follow: ["Does count honour filters?"] },
                        { q: "When would you drop to native SQL or jOOQ?", a: "Window functions, CTEs, DB hints, complex reports, bulk set-based updates, upserts, or when the generated JPQL SQL is suboptimal. Map to DTO/interface projections and keep write logic in entities.", follow: ["How do you keep the persistence context consistent?"] },
                        { q: "How do you stop N+1 in a list endpoint using Spring Data?", a: "Return a projection/DTO for list views; for entity needs use entity graph/fetch join without pagination on collections, or batch fetching (§default_batch_fetch_size§) with Slice pagination. Assert statement counts in tests.", follow: ["How do you detect it?"] }
                    ]
                },
                {
                    title: "Level 4: Scenario-based",
                    items: [
                        { q: "The 'orders with items' endpoint is slow and logs HHH000104.", a: "A pageable join fetch of a collection is paginating in memory. Query ids with Pageable first, then fetch orders with items for those ids (or use batch fetching) and map to DTOs; add an index on the sort key and test the SQL count.", follow: ["Which index would you add?"] },
                        { q: "After a bulk status update, the API still returns the old status.", a: "The bulk query bypassed the persistence context and a stale managed entity was returned from the first-level cache. Use @Modifying(clearAutomatically = true) or clear/refresh, and avoid mixing bulk updates and entity reads in one transaction.", follow: ["What about second-level cache?"] },
                        { q: "A search endpoint with ten optional filters has 400 lines of repository methods.", a: "Replace derived/@Query permutations with Specifications (or Querydsl/jOOQ), return a projection, whitelist sort fields and add indexes for the common filter combinations.", follow: ["How do you test it?"] },
                        { q: "Total count on the admin list takes 8 seconds.", a: "The count query includes the same joins/filters as the data query. Provide a lean countQuery, remove joins not needed for counting, index filter columns, cache approximate totals, or switch to Slice/keyset.", follow: ["When is an estimated count acceptable?"] }
                    ]
                }
            ]
        },
        {
            no: 10, id: "scenarios", title: "Scenario-based engineering problems", view: "full", type: "scenarios",
            items: [
                {
                    title: "List endpoint warns 'applying in memory' and uses lots of heap",
                    body: `**Problem:** paging an entity with a fetch-joined collection is slow and memory hungry (HHH000104).

**Possible causes**
- §Pageable§ combined with §JOIN FETCH§/§@EntityGraph§ on a collection.

**Investigation**
- Log shows the warning; SQL has no §LIMIT§; heap grows with page size × children.

**Solutions**
- Two-step fetch (page ids, then fetch with §IN§), batch fetching (§@BatchSize§/§default_batch_fetch_size§), or a DTO query that aggregates children separately.
- Optionally set §hibernate.query.fail_on_pagination_over_collection_fetch§ to fail fast.

**Trade-offs:** two queries add a round trip but are bounded; batch fetching spreads lazy loads but may issue several selects.`
                },
                {
                    title: "MultipleBagFetchException when adding another fetch join",
                    body: `**Problem:** startup/query fails with "cannot simultaneously fetch multiple bags".

**Possible causes**
- Two §List§ collections fetched in one query.

**Investigation**
- Check the entity graph/JPQL for multiple collection fetches and their collection types.

**Solutions**
- Switch to §Set§ (with correct equals/hashCode), fetch one collection per query, or rely on batch fetching for the second collection.

**Trade-offs:** Sets avoid the exception but can still create a Cartesian product (rows = children1 × children2); separate queries avoid it.`
                },
                {
                    title: "Stale data after a bulk update",
                    body: `**Problem:** entities read after §@Modifying§ show old values; versions didn't change.

**Possible causes**
- The bulk query bypassed the persistence context (no callbacks/version bump), and the cached entity remained.

**Investigation**
- Compare DB rows vs entity values; check whether the bulk query ran in the same transaction before reads.

**Solutions**
- §clearAutomatically = true§ (and §flushAutomatically = true§), or §em.refresh§; increment §version§ in the update statement if optimistic locking is used.

**Trade-offs:** clearing the context detaches everything (later lazy access fails): re-load what you need.`
                },
                {
                    title: "Admin list is slow because of the COUNT query",
                    body: `**Problem:** page 1 takes seconds; the count dominates.

**Possible causes**
- Count query repeats complex joins/filters; missing indexes; huge tables.

**Investigation**
- Enable SQL logging and run both statements with §EXPLAIN§; compare timings.

**Solutions**
- Custom §countQuery§ without needless joins; index filter columns; Slice/keyset instead of Page; cached/approximate totals.

**Trade-offs:** approximate counts can confuse users; Slice removes "jump to page".`
                },
                {
                    title: "Derived query method fails at startup",
                    body: `**Problem:** application won't start: "No property 'statuss' found for type Order" (§PropertyReferenceException§).

**Possible causes**
- Typo or renamed field; wrong nested path; ambiguous underscore/camelCase traversal.

**Investigation**
- Check the entity attribute names; use explicit §_§ for nested paths (§findByCustomer_Name§).

**Solutions**
- Fix the name, or switch to §@Query§ for clarity.

**Trade-offs:** none; startup validation is a feature.`
                },
                {
                    title: "Projection returns nulls or fails to map",
                    body: `**Problem:** DTO/interface fields are null or mapping throws.

**Possible causes**
- Interface getter names don't match aliases (native queries); constructor expression signature mismatch (types/order); missing §new§ package name.

**Investigation**
- Log the SQL and aliases; compare to getter names (§getTotal§ ↔ §total§) and constructor parameter types.

**Solutions**
- Alias native columns to the getter property names; match constructor types exactly; prefer records with a matching canonical constructor.

**Trade-offs:** DTO constructors are explicit and refactor-safe; interface projections are shorter but rely on naming.`
                }
            ]
        },
        {
            no: 11, id: "mistakes", title: "Common mistakes and misconceptions", view: "full", type: "md",
            body: `| ⚠️ Mistake / misconception | ✅ Correct understanding |
|---|---|
| "JPQL uses table and column names." | It uses entity and attribute names. |
| "Concatenate the filter into the query string." | Always bind parameters. |
| "§findAll()§ is fine." | Unbounded; paginate or stream projections. |
| "Page and Slice cost the same." | Page runs an extra COUNT query. |
| "Join fetch + Pageable is a nice combo." | Collection fetch with pagination happens in memory. |
| "Fetch all collections in one query." | Two Lists ⇒ MultipleBagFetchException; Sets ⇒ Cartesian product. |
| "Bulk update keeps my entities in sync." | It bypasses the persistence context: stale entities. |
| "Open projections are as fast as closed ones." | They load the full entity. |
| "§deleteBy§ is a single DELETE." | It loads entities and deletes them one by one. |
| "Entities are the best return type for lists." | Projections are leaner and safer. |
| "§Sort§ from the client is safe." | Whitelist sortable properties. |
| "Native queries are always faster." | Only if the SQL/indexes are better; they lose portability and entity management. |
| "Lazy loading fixes performance." | It defers cost and creates N+1 unless you control fetching. |
| "DISTINCT is needed with every fetch join." | Hibernate 6 de-duplicates parents automatically. |
| "Interview mistake: naming annotations only." | Explain the SQL, the count of queries and the memory behaviour. |`
        },
        {
            no: 12, id: "framework", title: "Interview answer framework", view: "full", type: "md",
            body: `### Structure
**Use case → Query shape → SQL/round trips → Pitfall → Alternative**

State the **use case** first (list vs detail vs report), then the fetch strategy.

### Example: "How would you fetch orders with their items for a paginated list?"
**⛔ Weak answer**
> "Use a join fetch on items with a Pageable."

Why weak: that paginates in memory and loads everything; no mention of the trap.

**✅ Strong answer**
> "For a list view I wouldn't return entities with collections at all: I'd use a DTO/interface projection with the order columns and, if needed, item counts or a second query for item summaries, plus Slice or keyset pagination on an indexed sort key. If I truly need entities with items, a collection fetch join combined with Pageable makes Hibernate paginate in memory (HHH000104), so I'd first page the order ids, then fetch those orders with their items using IN (or use batch fetching), and add a deterministic sort with the id as tie-breaker. I'd log the SQL and assert statement counts in a test so N+1 can't creep back."

### Drills
- **Always say how many queries** your approach runs.
- **Name the trap** (in-memory pagination, MultipleBagFetchException, stale bulk updates).
- **Choose by use case:** detail → graph, list → projection, report → native/jOOQ.
- **Mention indexes** for the sort/filter columns.`
        },
        {
            no: 13, id: "usecases", title: "Real-world engineering use cases", view: "full", type: "md",
            body: `### Backend use cases 🔴
- **List/search endpoints:** projections, Specifications, Slice/keyset pagination.
- **Detail endpoints:** entity graph/fetch join for one aggregate.
- **Existence/count checks:** §existsBy§/§count§ instead of loading.
- **Status transitions at scale:** bulk updates with versions and cleared context.

### Production use cases 🟡
- **Exports/reports:** keyset batches or native/jOOQ queries with streaming and projections.
- **Housekeeping jobs:** bulk delete/archive in chunks to limit locks.
- **Diagnostics:** SQL logs, statistics, statement-count assertions in tests.

### Architectural use cases 🟡
- CQRS-lite: write side with entities, read side with query projections/views.
- Search infrastructure: Specifications for filters; Elasticsearch for text search beyond SQL.
- Read replicas: route read-only transactions.

### Performance use cases 🟡
- Cheap counts or no counts, indexed sort keys, batch fetch size tuning, avoiding Cartesian products.

### Failure scenarios ⚠️
- In-memory pagination OOM, slow count queries, N+1 in list endpoints, stale entities after bulk updates, injection via unvalidated sort fields, huge exports crashing the service.`
        },
        {
            no: 14, id: "quick", title: "Quick revision (5-10 minutes)", view: "quick", type: "md",
            body: `### ⚡ Query options
Derived (simple) · §@Query§ JPQL (explicit, entities not tables) · native (DB features) · Specifications/Querydsl (dynamic). Bind parameters always.

### ⚡ Projections
Closed interface (selects only declared columns) · DTO/record via §select new …§ · open (@Value) = loads entity. Use for reads; entities for writes.

### ⚡ Pagination
**Page = extra COUNT**; Slice = size+1; keyset for deep/huge. Deterministic sort (+id) + index. Custom §countQuery§. Whitelist sort fields.

### ⚡ Fetching
§JOIN FETCH§ / §@EntityGraph§ = 1 query. **Collection fetch + Pageable = in-memory paging (HHH000104)** → page ids then fetch, or batch fetch/DTO. Two Lists ⇒ MultipleBagFetchException. Hibernate 6 de-dupes parents.

### ⚡ Bulk
§@Modifying(clearAutomatically)§: one statement, bypasses context/callbacks/versions. Derived §deleteBy§ = load + delete each.

### ⚡ Other
§getReferenceById§ (proxy, no SQL) vs §findById§. Auto-flush before queries. §Stream<T>§ only inside tx and close; entities stay managed. Exceptions: PropertyReference, NonUniqueResult, LazyInit, MultipleBag.

### ⚡ Traps
findAll on big tables · pagination + collection fetch · open projection · stale bulk updates · unbounded sort input · count query cost.

### 🎯 Critical questions
1. Page vs Slice. 2. Why is collection fetch + Pageable bad? 3. Projection types. 4. @Modifying side effects. 5. Entity graph vs fetch join. 6. Dynamic search design. 7. Keyset pagination.`
        },
        {
            no: 15, id: "onepage", title: "One-page ultra-quick revision", view: "quick", type: "md",
            body: `~~~
JPA QUERYING & SPRING DATA: ONE-PAGE SHEET
==============================================================================
QUERIES      derived (simple) | @Query JPQL (entity/attribute names) | native (DB-specific, mapping)
             Specification/Querydsl for dynamic filters | ALWAYS bind parameters
PROJECTIONS  closed interface = only declared columns | DTO/record: select new X(..) | open @Value = loads entity
             lists/reads -> projection | writes -> entity
PAGINATION   Page = rows + COUNT query | Slice = size+1, no count | keyset (Window/ScrollPosition) for huge feeds
             deterministic sort (+id), index it, whitelist sort fields, custom countQuery
FETCHING     JOIN FETCH / @EntityGraph = one query
             collection fetch + Pageable => IN-MEMORY paging (HHH000104): page ids first, then fetch, or batch fetch/DTO
             two List fetches => MultipleBagFetchException (use Set / separate queries)
             Hibernate 6 de-duplicates parents (DISTINCT not needed)
BULK         @Modifying(clearAutomatically,flushAutomatically): one SQL, bypasses context/callbacks/@Version
             derived deleteBy = load + delete one by one
REFS         findById (SELECT/L1) vs getReferenceById (proxy, no SQL)
FLUSH        AUTO flush before queries -> unexpected UPDATE / constraint errors earlier
STREAMS      Stream<T> inside tx, close it; entities stay managed (clear) -> prefer projections/keyset
DEBUG        org.hibernate.SQL=DEBUG | orm.jdbc.bind=TRACE | generate_statistics | assert statement counts in tests
EXCEPTIONS   PropertyReference | NonUniqueResult | LazyInitialization | MultipleBagFetch | TransientPropertyValue

CRITICAL MISTAKES
  - findAll on big tables              - pagination with collection fetch join
  - stale entities after bulk update   - count query cost ignored
  - entity returned for list view      - unvalidated client sort fields
~~~`
        },
        {
            no: 18, id: "priority", title: "Topic priority", view: "full", type: "md",
            body: `### 🔴 P0: Must know
- JPQL vs native; parameters; derived queries and §@Query§.
- Projections (interface/DTO) vs entities.
- Page vs Slice; deterministic sorting; count cost.
- §JOIN FETCH§/§@EntityGraph§ and the pagination-with-collection-fetch trap.
- Bulk §@Modifying§ side effects.

### 🟡 P1: Strongly recommended
- MultipleBagFetchException and batch fetching.
- Specifications for dynamic search; keyset scrolling.
- §getReferenceById§ vs §findById§; existence/count queries.
- Streaming large results; exceptions catalogue.
- Statement-count assertions and SQL logging.

### 🟢 P2: Advanced differentiators
- Auto-flush semantics and query-triggered UPDATEs.
- Open vs closed projections internals; nested projections.
- Querydsl/jOOQ integration; native result mapping.
- Hibernate 6 SQM features and fail-on-pagination setting.

### ⚪ P3: Specialised
- Criteria API internals, custom dialect functions.
- StatelessSession for bulk reads, ScrollableResults.
- Multi-tenant/filtered queries (@Filter), query plan cache tuning.`
        }
    ],

    flashcards: [
        { q: "What does JPQL query?", a: "Entities and their attributes (not tables/columns); it's translated to dialect SQL." },
        { q: "Why use bind parameters?", a: "Prevent injection and enable plan/statement reuse." },
        { q: "How are derived queries validated?", a: "The method name is parsed at startup; wrong property names fail the application start." },
        { q: "What is a projection?", a: "Selecting only needed fields into an interface/DTO instead of entities." },
        { q: "Closed vs open interface projection?", a: "Closed: selects only declared columns. Open (@Value SpEL): loads the whole entity." },
        { q: "How do you map JPQL to a DTO?", a: "select new com.app.Dto(o.id, o.total) ... with a matching constructor/record." },
        { q: "Page vs Slice?", a: "Page runs an extra COUNT query for totals; Slice fetches size+1 to know if there's a next page." },
        { q: "How do you speed up Page counts?", a: "Custom countQuery without unnecessary joins, indexes, cached/approximate totals, or Slice/keyset." },
        { q: "What does JOIN FETCH do?", a: "Loads an association in the same SQL join as the parent, avoiding lazy selects." },
        { q: "Why is Pageable with a collection fetch join bad?", a: "Rows multiply per child so LIMIT can't apply; Hibernate paginates in memory (HHH000104)." },
        { q: "Fix for pagination with collections?", a: "Page parent ids first, then fetch with IN; or batch fetching or DTO queries." },
        { q: "What causes MultipleBagFetchException?", a: "Fetching two List (bag) collections in one query." },
        { q: "@EntityGraph vs JOIN FETCH?", a: "Both fetch associations together; entity graph is declarative per repository method, join fetch is in the query text." },
        { q: "What does @Modifying do?", a: "Marks an update/delete query; executes set-based SQL bypassing the persistence context." },
        { q: "Why use clearAutomatically on @Modifying?", a: "To drop stale managed entities after the bulk change." },
        { q: "Why is deleteBy derived method slow for many rows?", a: "It loads entities and deletes them one by one; use a bulk delete query." },
        { q: "findById vs getReferenceById?", a: "findById queries (or L1 hit); getReferenceById returns a lazy proxy without SQL." },
        { q: "How do you do dynamic filters?", a: "Specifications (JpaSpecificationExecutor), Querydsl or jOOQ." },
        { q: "What is keyset pagination?", a: "Filter by the last seen sort key (e.g. created_at, id) with an index instead of OFFSET; constant cost." },
        { q: "Why add the id to the sort?", a: "To make ordering deterministic so pages don't skip or repeat rows." },
        { q: "Why can a query trigger an UPDATE?", a: "AUTO flush writes pending changes before running a query that may be affected." },
        { q: "How do you consume Stream<T> from a repository?", a: "Inside a transaction, close it, and be aware entities remain managed (clear or use projections)." },
        { q: "What replaces DISTINCT with join fetch in Hibernate 6?", a: "Hibernate 6 de-duplicates parent entities automatically." },
        { q: "How can you count queries in tests?", a: "Datasource-proxy/Hibernate statistics assertions (assert select count) to catch N+1." },
        { q: "Why whitelist sort properties?", a: "Client-provided sort fields can expose internals or cause errors/injection-like problems." }
    ],

    checklist: {
        Beginner: [
            "I can write a derived query and a simple @Query.",
            "I know JPQL uses entities and bind parameters.",
            "I can return a List and an Optional from a repository.",
            "I know what Pageable does."
        ],
        Intermediate: [
            "I can use interface and DTO projections.",
            "I can explain Page vs Slice and the count query.",
            "I can fetch associations with JOIN FETCH or an entity graph.",
            "I can write a safe bulk @Modifying query.",
            "I can build optional filters with Specifications."
        ],
        "Interview-ready": [
            "I can explain why collection fetch + pagination is in-memory and fix it.",
            "I can explain MultipleBagFetchException and batch fetching.",
            "I can design keyset pagination with a supporting index.",
            "I can explain auto-flush and stale-entity effects of bulk updates.",
            "I can choose between derived, JPQL, native and Specifications for a case."
        ],
        Strong: [
            "I can inspect generated SQL, count statements and prove N+1 is gone with tests.",
            "I can design read models/projections separate from write entities.",
            "I can build exports and batch jobs that stay memory-safe.",
            "I can decide when JPA isn't the right tool and use jOOQ/native SQL."
        ]
    }
});
