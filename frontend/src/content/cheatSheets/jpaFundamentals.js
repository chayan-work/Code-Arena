import { sheet } from "./util";

// Cheat sheet 1 of 3 for "Hibernate / JPA". Facts are for Hibernate 6 / JPA 3.1 (jakarta.persistence)
// with Spring Boot 3 unless a version is named. § = backtick, ~~~ = code fence.
export const jpaFundamentals = sheet({
    id: "jpa-entities-persistence-context",
    module: "Hibernate / JPA (1 of 3)",
    title: "JPA & Hibernate: Entities, Persistence Context & Mappings",
    blurb: "JPA vs Hibernate vs Spring Data, the entity lifecycle, the persistence context and dirty checking, persist/merge, ID generation, relationship mapping, cascade, orphan removal, lazy loading and entity pitfalls.",
    minutes: 55,

    sections: [
        {
            no: 1, id: "overview", title: "Module overview", view: "full", type: "md",
            body: `**What it is:** **JPA** (Jakarta Persistence) is the Java **specification** for object-relational mapping. **Hibernate** is the most common **implementation** (and adds features beyond the spec). **Spring Data JPA** sits on top and generates repositories. An ORM maps classes to tables and objects to rows so you work with objects while the framework generates SQL.

**Why it exists:** hand-written JDBC means repetitive mapping code and manual change tracking. JPA gives a persistence context that tracks changes, relationship mapping, caching and portable queries.

**Where it's used:** most Java/Spring backends that talk to relational databases.

**Why interviewers care:** JPA is easy to use and easy to misuse. Interviews test whether you understand **what SQL it generates and when**: the persistence context, dirty checking, lazy loading, cascade, and the production bugs (§LazyInitializationException§, N+1, detached entities, broken §equals/hashCode§).

**What a 3-5 year developer must know:** entity lifecycle states, how the persistence context and flush work, §persist§ vs §merge§, ID generation strategies and their performance impact, owning vs inverse side, fetch types and lazy loading, cascade/orphanRemoval, and how to model entities safely.

### Subtopic map (study in this order)

| # | Subtopic | Priority |
|---|---|---|
| A | JPA vs Hibernate vs Spring Data; entity requirements | 🔴 P0 |
| B | Entity lifecycle and persistence context (first-level cache, dirty checking, flush) | 🔴 P0 |
| C | §persist§ / §merge§ / §remove§ / §save§ semantics | 🔴 P0 |
| D | ID generation (IDENTITY, SEQUENCE) | 🔴 P0 |
| E | Mapping basics: §@Column§, §@Enumerated§, §@Embedded§, inheritance | 🟡 P1 |
| F | Relationships: owning side, cascade, orphanRemoval, collections | 🔴 P0 |
| G | Lazy loading, proxies, §equals/hashCode§, §toString§ pitfalls | 🔴 P0 |

> Sheet 2 covers **querying and Spring Data JPA**; sheet 3 covers **performance, caching and locking**. See also the SQL and Spring Transactions sheets.`
        },
        {
            no: 2, id: "concepts", title: "Fundamental concepts", view: "full", type: "md",
            body: `| Concept | Simple definition | Why it matters | Key detail | 💡 Example |
|---|---|---|---|---|
| 🔴 **Entity** | Class mapped to a table | The persistent domain object | needs §@Entity§, §@Id§, no-arg constructor | §@Entity class Order§ |
| 🔴 **EntityManager / Session** | API to persist, find, query | Entry point to the persistence context | Hibernate's §Session§ is the native form | §em.find(Order.class, 1L)§ |
| 🔴 **Persistence context** | Set of managed entities within a transaction | First-level cache + change tracking | one instance per row per context | |
| 🔴 **Entity states** | Transient, managed, detached, removed | Decides what flush does | only **managed** entities are tracked | |
| 🔴 **Dirty checking** | Detect changed managed entities at flush | No explicit §update§ call needed | compares to a snapshot | §order.setStatus(PAID)§ |
| 🔴 **Flush** | Write pending changes to the DB (SQL) | When SQL actually runs | before queries (AUTO) and at commit | |
| 🔴 **Owning side** | The side with the foreign key | Only it persists the relationship | other side uses §mappedBy§ | §@ManyToOne§ side |
| 🔴 **Cascade** | Propagate operations to related entities | Saves boilerplate, risks accidents | §PERSIST§, §MERGE§, §REMOVE§, §ALL§ | §cascade = ALL§ |
| 🔴 **Lazy loading** | Load a relation on first access | Avoids loading object graphs | proxy/collection wrapper | §FetchType.LAZY§ |
| 🔴 **Proxy** | Hibernate-generated subclass standing in for an entity | Enables lazy loading | entity must not be final | §getReference()§ |
| 🟡 **ID generation** | How primary keys are assigned | Insert batching and portability | IDENTITY vs SEQUENCE | §@GeneratedValue§ |
| 🟡 **@Embeddable** | Value type embedded in an entity's table | Reuse (Address) | no identity | §@Embedded Address§ |
| 🟢 **Spring Data JPA** | Generated repository layer | Less boilerplate | still JPA underneath | §JpaRepository§ |`
        },
        {
            no: 3, id: "core", title: "Core knowledge", view: "full", type: "md",
            body: `### JPA vs Hibernate vs Spring Data JPA 🔴
- **JPA:** specification (§jakarta.persistence.*§): §@Entity§, §EntityManager§, JPQL.
- **Hibernate:** the implementation; adds §@BatchSize§, §@NaturalId§, §@Formula§, filters, richer caching, its own §Session§ API.
- **Spring Data JPA:** repository abstraction (derived queries, paging, §save§). Uses an §EntityManager§ underneath, so persistence-context rules still apply.

### Entity requirements 🔴
- §@Entity§ + §@Id§; a **no-arg constructor** (public or protected); a **non-final class** and non-final persistent methods (so Hibernate can create **proxies**); fields/getters not final.
- Prefer **field access** (annotations on fields), consistent across the entity.
- Don't expose entities directly through REST: use **DTOs**.

### Entity states and transitions 🔴
| State | Meaning | How you get there |
|---|---|---|
| **Transient (new)** | not associated with a context, no row | §new Order()§ |
| **Managed (persistent)** | tracked by the context; changes flushed | §persist§, §find§, query results, §merge§ result |
| **Detached** | was managed, context closed/cleared | after transaction ends, §detach§, §clear§ |
| **Removed** | scheduled for deletion | §remove§ |

### Persistence context 🔴
- **First-level cache / identity map:** within one context, loading the same id twice returns the **same instance** (second §find§ issues no SQL).
- **Dirty checking:** at **flush**, Hibernate compares each managed entity to its loaded snapshot and issues §UPDATE§ for changes. **No §save()§ needed** for managed entities.
- **Write-behind:** §persist/remove§ queue actions; SQL runs at flush (commit, explicit §flush()§, or **before a query** that could be affected under §FlushModeType.AUTO§). Order: inserts, updates, collection changes, deletes.
- **Scope:** normally the **transaction** (Spring: §@Transactional§). Changes to a detached entity are **not** saved unless re-attached (§merge§).
- Long loops over many entities grow the context: **§flush()§ + §clear()§** in batches.

### persist vs merge vs save 🔴
- **§persist(e)§:** makes a **transient** entity managed (same instance). Not for detached (→ "detached entity passed to persist").
- **§merge(e)§:** copies state of a **detached/transient** instance onto a managed instance (loading it first if needed) and **returns that managed copy**: always use the return value.
- **Spring Data §save()§:** calls §persist§ if the entity is **new** (null id/version), else §merge§ (extra SELECT). For managed entities inside a transaction it's unnecessary.
- **§remove(e)§:** schedules DELETE; entity must be managed.
- §getReference(id)§ returns a lazy **proxy** without SQL (good for setting a foreign key).

### ID generation 🔴
| Strategy | How | Notes |
|---|---|---|
| **IDENTITY** | DB auto-increment | Hibernate must INSERT immediately to learn the id ⇒ **disables JDBC insert batching** |
| **SEQUENCE** | DB sequence | **Preferred**: ids fetched in blocks (§allocationSize§ default 50 with the pooled optimiser) ⇒ batching works. Keep §allocationSize§ = sequence §INCREMENT BY§ |
| TABLE | id table | slow; avoid |
| AUTO | provider chooses (sequence for most in Hibernate 6) | be explicit |
| UUID | app-generated | no round trip; random UUIDs fragment indexes (prefer time-ordered) |

### Mapping basics 🟡
- §@Column(nullable, length, unique, updatable, insertable)§; §@Table(name, indexes)§; Spring Boot's naming strategy maps §camelCase§ → §snake_case§.
- **Enums:** §@Enumerated(EnumType.STRING)§ (never §ORDINAL§: reordering breaks data).
- **Java time types** (§LocalDate§, §Instant§…) map directly; don't use §java.util.Date§.
- §@Transient§ excludes a field. §@Lob§ for large objects. §@Convert§ + §AttributeConverter§ for custom types.
- **§@Embeddable/@Embedded§** for value objects; **§@MappedSuperclass§** for shared fields (id, audit columns).
- **Inheritance:** §SINGLE_TABLE§ (default; one table + discriminator, fast, nullable columns), §JOINED§ (normalised, joins), §TABLE_PER_CLASS§ (avoid).
- §@Version§ for optimistic locking (sheet 3). Don't use §ddl-auto=update§ in prod: use Flyway/Liquibase with §validate§/§none§.

### Relationships 🔴
| Annotation | Default fetch | Notes |
|---|---|---|
| §@ManyToOne§ | **EAGER** | set §LAZY§ explicitly |
| §@OneToOne§ | **EAGER** | set §LAZY§ (inverse side can't be truly lazy without tricks) |
| §@OneToMany§ | LAZY | prefer bidirectional with §mappedBy§ |
| §@ManyToMany§ | LAZY | prefer an explicit join entity |
- **Owning side = the side with the foreign key** (§@ManyToOne§ side, or the side without §mappedBy§). Only changes on the owning side are persisted; keep both sides in sync with **helper methods**.
- Use **§Set§** for to-many collections (a §List§ without order is a "bag": updates can delete and re-insert rows; two bags can't be fetched together: §MultipleBagFetchException§).
- A **unidirectional §@OneToMany§** without §@JoinColumn§ uses a join table and extra statements; prefer bidirectional §@OneToMany(mappedBy)§ or a §@JoinColumn§.

### Cascade and orphan removal 🔴
- **Cascade** propagates §PERSIST§, §MERGE§, §REMOVE§, §REFRESH§, §DETACH§ (§ALL§ = all). Use on **parent → child** aggregates (Order → OrderLine).
- **§orphanRemoval = true§:** removing a child from the parent's collection **deletes** it. Combine with a **helper method**.
- ⚠️ Never §CascadeType.REMOVE/ALL§ on §@ManyToOne§ or §@ManyToMany§ (deletes shared data).

### Lazy loading and proxies 🔴
- Lazy to-one = a **proxy** (generated subclass); lazy collection = a **PersistentCollection**. First access runs SQL, which needs an **open session**; otherwise **§LazyInitializationException§**.
- Fix by loading what you need **inside the transaction** (fetch join, entity graph, DTO projection), not by making everything EAGER (hidden N+1, can't be turned off per query).
- Proxies break §getClass()§ comparisons and §final§ classes; use §Hibernate.unproxy§ / §instanceof§ carefully.

### equals / hashCode / toString 🔴
- Don't blindly use the generated id in §hashCode§ (null before persist; changes after) and don't use Lombok §@Data§/§@EqualsAndHashCode§ on entities.
- Safe options: a **business/natural key** (immutable), or §equals§ on id (when non-null) with a **constant §hashCode§** (e.g. §getClass().hashCode()§).
- §toString§ must **not** touch lazy associations or bidirectional links (triggers loading / infinite recursion). Same for JSON serialisation: use DTOs.`
        },
        {
            no: 4, id: "internals", title: "Internal working (under the hood)", view: "full", type: "md",
            body: `### Entity lifecycle 🔴
~~~
                persist()                      find()/query
   TRANSIENT ------------> MANAGED <----------------------- (database row)
        ^                   |   |  ^
        |      remove()     |   |  | merge(detached) -> returns a MANAGED copy
   REMOVED <----------------'   |  |
        (DELETE at flush)       |  |
                        detach()/clear()/close
                                v  |
                             DETACHED
~~~

### Persistence context internals 🔴
~~~
 EntityManager (Session)
   |-- entities map:   (EntityType, id) -> managed instance          <- first-level cache / identity map
   |-- snapshots:      loaded state copy per entity                  <- used by dirty checking
   |-- action queue:   inserts, updates, collection changes, deletes <- write-behind, executed at flush
   '-- flush mode:     AUTO (before affected queries + commit)
~~~

### What flush does 🔴
~~~
 flush():
   1. cascade operations to related entities
   2. dirty check: for each managed entity compare current state vs snapshot -> schedule UPDATEs
   3. execute action queue in order: inserts -> updates -> collection updates -> deletes
   4. (JDBC) send statements; constraint violations surface HERE (often at commit)
 commit() = flush() + database commit
~~~
So an exception can appear **after your method body** (at commit), and a query can trigger a flush **before** it runs.

### Dirty checking cost 🟡
Every managed entity keeps a snapshot; each flush compares all of them: O(managed entities). Large contexts make commits slow and memory heavy. Use §@Transactional(readOnly = true)§ (flush mode manual, no dirty check), projections, and periodic §clear()§.

### merge in detail 🔴
~~~
 merge(detachedOrder):
   1. look in the context for a managed Order with that id; if absent, SELECT it
   2. copy state of detachedOrder onto the managed instance (and cascade MERGE)
   3. return the MANAGED instance      <- detachedOrder itself stays detached
 pitfall: overwrites with whatever the detached object holds (stale/null fields erase data)
~~~

### How IDENTITY blocks batching 🔴
~~~
 IDENTITY: persist(e) -> INSERT must run NOW to obtain the generated id -> statements cannot be queued/batched
 SEQUENCE: persist(e) -> id taken from an in-memory block (allocationSize=50) -> INSERTs queued -> JDBC batch at flush
~~~

### Lazy proxy mechanics 🔴
~~~
 order.getCustomer()       -> returns CustomerProxy (subclass; holds only the id)
 customerProxy.getName()   -> proxy.initialize(): session open? SELECT customer WHERE id=? : LazyInitializationException
 getReference(id)          -> proxy without SQL; ideal to set an FK: order.setCustomer(em.getReference(Customer.class, id))
~~~

### Cascade + orphanRemoval flow 🟡
~~~
 order.removeItem(item)  // helper: items.remove(item); item.setOrder(null)
 flush -> orphanRemoval detects item no longer referenced by the parent collection -> DELETE order_item
 cascade REMOVE: em.remove(order) -> DELETE of each child (loaded first) -> DELETE order
~~~
Removing a parent with thousands of children loads them all: prefer a bulk delete or DB-level §ON DELETE CASCADE§ for huge sets.

### The bidirectional sync problem 🔴
~~~
 order.getItems().add(item);          // inverse side only: item.order stays null -> FK not written!
 helper: void addItem(OrderItem i) { items.add(i); i.setOrder(this); }     // always update BOTH sides
~~~

### Bag semantics 🟡
~~~
 List without @OrderColumn ("bag"): Hibernate can't identify rows -> for to-many changes it may DELETE ALL + RE-INSERT
 Set / @OrderColumn: targeted inserts/deletes.   Two List fetches in one query -> MultipleBagFetchException
~~~`
        },
        {
            no: 5, id: "comparisons", title: "Comparison tables", view: "full", type: "md",
            body: `### persist vs merge vs save (Spring Data) 🔴
| Feature | §persist§ | §merge§ | Spring Data §save§ |
|---|---|---|---|
| Input | transient | detached/transient | any |
| Returns | void (same instance managed) | **managed copy** | persisted/merged entity |
| Extra SELECT | no | **yes** (if not in context) | for existing ids (merge) |
| Works on detached | ❌ exception | ✅ | ✅ (merge) |
| **Use** | new entities | re-attaching detached state | repositories; unnecessary for managed entities |

### Entity states 🔴
| State | Tracked | Has row | Flushed |
|---|---|---|---|
| Transient | ❌ | ❌ | no |
| Managed | ✅ | ✅/pending | yes |
| Detached | ❌ | ✅ | no |
| Removed | ✅ | to be deleted | DELETE |

### ID strategies 🔴
| Strategy | Batching | Portability | Round trips | **Use** |
|---|---|---|---|---|
| IDENTITY | ❌ blocked | MySQL/SQL Server | 1 per insert | simple apps / MySQL |
| SEQUENCE | ✅ | PostgreSQL/Oracle/… | 1 per 50 ids | **default choice** |
| TABLE | ❌ slow | all | extra locking | avoid |
| UUID | ✅ | all | none | distributed ids (prefer time-ordered) |

### Fetch types 🔴
| | LAZY | EAGER |
|---|---|---|
| Loads | on first access | with the owner |
| Risk | §LazyInitializationException§ | N+1, huge graphs, can't override per query |
| **Choose** | **default for all associations** | almost never |

### Inheritance strategies 🟡
| | SINGLE_TABLE | JOINED | TABLE_PER_CLASS |
|---|---|---|---|
| Tables | one | one per class | one per concrete class |
| Query speed | fastest (no joins) | joins | UNION for polymorphic |
| Nullable columns | many | none | none |
| Integrity (NOT NULL) | weak | strong | strong |
| **Choose** | few subclass fields | normalised data | rarely |

### @OneToMany: join table vs @JoinColumn vs mappedBy 🟡
| Mapping | SQL behaviour |
|---|---|
| bidirectional §mappedBy§ | FK on child, inserted with the child: **best** |
| unidirectional §@JoinColumn§ | child insert then extra §UPDATE§ to set FK |
| unidirectional (no join column) | **join table** + extra statements |

### List vs Set for collections 🟡
| | List (bag) | Set |
|---|---|---|
| Duplicates | allowed | no |
| Update efficiency | may delete/re-insert | targeted |
| Fetch two in one query | ❌ MultipleBagFetchException | ✅ (Cartesian product risk) |
| Needs good equals/hashCode | no | **yes** |

### Cascade options 🔴
| Cascade | Effect | Safe on |
|---|---|---|
| PERSIST | persist children with parent | parent → child |
| MERGE | merge children | parent → child |
| REMOVE | delete children with parent | owned children only |
| ALL | all of the above | aggregate roots |
| orphanRemoval | delete when removed from collection | owned children |

### Entity vs DTO 🟡
| | Entity | DTO/projection |
|---|---|---|
| Managed/tracked | ✅ | ❌ |
| Lazy-loading risk | ✅ | none |
| Use | writes, domain logic | reads, API responses |`
        },
        {
            no: 6, id: "rules", title: "Rules and facts to memorise", view: "full", type: "md",
            body: `### Critical 🔴
- **Only managed entities are tracked;** dirty checking updates them at flush, no §save()§ needed.
- **Flush happens before queries (AUTO) and at commit;** constraint errors can surface at commit.
- **Make every association §LAZY§** (§@ManyToOne§/§@OneToOne§ default to EAGER).
- **§LazyInitializationException§ = lazy access outside an open session:** fetch inside the transaction (fetch join, entity graph, DTO), don't switch to EAGER.
- **The owning side (FK) writes the relationship;** update **both sides** with helper methods.
- **§merge§ returns the managed copy;** the argument stays detached.
- **Don't use IDENTITY if you need insert batching;** use SEQUENCE and match §allocationSize§ with the DB sequence increment.
- **§@Enumerated(EnumType.STRING)§,** never ORDINAL.
- **Don't use Lombok §@Data§/§@EqualsAndHashCode§/§@ToString§ on entities** with associations.
- **Entities must have a no-arg constructor and be non-final** for proxying.
- **Never cascade REMOVE to shared entities** (§@ManyToOne§, §@ManyToMany§).
- **Don't expose entities in APIs;** use DTOs.
- **Never use §ddl-auto=update§ in production;** use Flyway/Liquibase.

### Important 🟡
- First-level cache is **per persistence context**; it is not shared across transactions/threads.
- §getReference§ returns a proxy without SQL; first access may throw §EntityNotFoundException§.
- Use **§Set§** for to-many; a §List§ bag can cause delete-and-reinsert and §MultipleBagFetchException§.
- §orphanRemoval§ only works when the child is removed from the **managed** parent's collection.
- §@Transactional(readOnly = true)§ skips dirty checking (flush mode manual).
- Bulk JPQL/native updates **bypass** the persistence context and lifecycle callbacks.
- §@PrePersist§, §@PostLoad§ etc. lifecycle callbacks run at the corresponding events (not for bulk operations).
- §open-in-view§ (default true in Boot) keeps the session open for the whole request: consider §false§.
- Spring Boot's default naming strategy converts camelCase to snake_case.
- Java records can't be entities (need a no-arg constructor and mutability), but are great for DTOs and §@Embeddable§ in recent versions.

### Good to know 🟢
- Hibernate-specific: §@NaturalId§, §@BatchSize§, §@DynamicUpdate§, §@Immutable§, §@Formula§, §@Filter§.
- §@DynamicUpdate§ updates only changed columns (more SQL variants, fewer columns written).
- §Persistable<ID>§ lets Spring Data know an entity is new (avoid merge on assigned ids).
- Hibernate 6 uses §jakarta.persistence§, a new query engine (SQM) and better SQL generation.
- §entityManager.unwrap(Session.class)§ gives the Hibernate API.`
        },
        {
            no: 7, id: "complexity", title: "Complexity and performance", view: "full", type: "md",
            body: `### Cost model 🔴
| Cost | Driver | Implication |
|---|---|---|
| **SQL count** | lazy loads, N+1, per-row inserts | usually dominates latency |
| **Flush/dirty check** | number of managed entities | O(entities) per flush; large contexts are slow |
| **Memory** | entities + snapshots in the context | batch with §clear()§, use projections |
| **Mapping overhead** | reflection, proxies, hydration | small compared with SQL cost |
| **Round trips** | one per statement without batching | use batching, set-based statements |

### Backend view 🟡
| Dimension | What drives it |
|---|---|
| **Latency** | number of queries per request, connection hold time |
| **CPU** | hydrating large result sets, dirty checking big contexts |
| **Memory** | persistence context size, loaded collections |
| **Throughput** | connection pool, batch size, lock contention |
| **Failure modes** | lazy exceptions, N+1 storms, OOM on exports, deadlocks from long transactions |

### Rules of thumb 🟡
- Judge by **SQL emitted per request** (log it, count it in tests), not by the code's elegance.
- Entities for **writes/domain logic**; **projections/DTOs for reads**.
- Keep transactions short; fetch what you need up front; avoid entity graphs spanning the whole domain.
- For bulk work: batch inserts (SEQUENCE), flush+clear in chunks, or use set-based SQL.
- Prefer **SEQUENCE**, **LAZY**, **Set**, **bidirectional mappedBy**, and explicit **fetch plans**.`
        },
        {
            no: 8, id: "code", title: "Code cheat sheet", view: "full", type: "md",
            body: `### 1. A well-formed aggregate 🔴
~~~java
@Entity
@Table(name = "orders")
public class Order {
    @Id @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "order_seq")
    @SequenceGenerator(name = "order_seq", sequenceName = "order_seq", allocationSize = 50)   // match DB INCREMENT BY 50
    private Long id;

    @Enumerated(EnumType.STRING)
    private OrderStatus status = OrderStatus.NEW;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customer_id")
    private Customer customer;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    private Set<OrderItem> items = new HashSet<>();

    @Version private long version;

    protected Order() { }                                    // required by JPA
    public Order(Customer customer) { this.customer = customer; }

    public void addItem(OrderItem item)    { items.add(item);    item.setOrder(this); }    // keep both sides in sync
    public void removeItem(OrderItem item) { items.remove(item); item.setOrder(null); }

    @Override public boolean equals(Object o) { return o instanceof Order other && id != null && id.equals(other.id); }
    @Override public int hashCode() { return getClass().hashCode(); }                    // stable across persist
}
~~~

### 2. Child side of the relationship 🔴
~~~java
@Entity
public class OrderItem {
    @Id @GeneratedValue(strategy = GenerationType.SEQUENCE) private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "order_id") private Order order;   // owning side
    private String sku;
    private int quantity;
}
~~~

### 3. Dirty checking: no save() needed 🔴
~~~java
@Transactional
public void markPaid(long orderId) {
    Order o = em.find(Order.class, orderId);       // managed
    o.setStatus(OrderStatus.PAID);                 // UPDATE is issued at flush/commit
}
~~~

### 4. persist vs merge 🔴
~~~java
em.persist(newOrder);                              // newOrder becomes managed
Order managed = em.merge(detachedOrder);           // USE 'managed'; detachedOrder stays detached
~~~

### 5. getReference to set a foreign key without a SELECT 🟡
~~~java
order.setCustomer(em.getReference(Customer.class, customerId));   // proxy only, no query
~~~

### 6. Embeddable value object 🟡
~~~java
@Embeddable
public record Address(String street, String city, String zip) { }     // records as embeddables need Hibernate 6.2+
@Entity class Customer { @Embedded private Address address; }
~~~

### 7. MappedSuperclass and auditing 🟡
~~~java
@MappedSuperclass
@EntityListeners(AuditingEntityListener.class)
public abstract class Auditable {
    @CreatedDate  @Column(updatable = false) private Instant createdAt;
    @LastModifiedDate private Instant updatedAt;
}
// enable with @EnableJpaAuditing
~~~

### 8. Batch processing without blowing memory 🔴
~~~java
for (int i = 0; i < rows.size(); i++) {
    em.persist(toEntity(rows.get(i)));
    if ((i + 1) % 50 == 0) { em.flush(); em.clear(); }       // write the batch, release managed entities
}
// requires: SEQUENCE ids, hibernate.jdbc.batch_size=50, order_inserts=true
~~~

### 9. Avoiding LazyInitializationException 🔴
~~~java
// load what the use case needs INSIDE the transaction, return a DTO
@Transactional(readOnly = true)
public OrderView view(long id) {
    Order o = repo.findWithItemsById(id).orElseThrow();      // @EntityGraph / join fetch (sheet 2)
    return new OrderView(o.getId(), o.getItems().stream().map(i -> i.getSku()).toList());
}
~~~

### 10. Useful settings 🟡
~~~yaml
spring:
  jpa:
    open-in-view: false
    hibernate.ddl-auto: validate           # schema owned by Flyway
    properties.hibernate:
      jdbc.batch_size: 50
      order_inserts: true
      order_updates: true
logging.level.org.hibernate.SQL: DEBUG     # see the SQL
~~~`
        },
        {
            no: 9, id: "questions", title: "Common interview questions", view: "full", type: "qa",
            groups: [
                {
                    title: "Level 1: Fundamentals",
                    items: [
                        { q: "JPA vs Hibernate vs Spring Data JPA?", a: "JPA is the specification (annotations, EntityManager, JPQL). Hibernate is the main implementation with extra features (batch fetching, natural ids, second-level cache integration). Spring Data JPA is a repository abstraction on top that generates queries and CRUD, still using an EntityManager and the persistence context.", follow: ["Can you switch Hibernate for another provider?"] },
                        { q: "What are the requirements for a JPA entity?", a: "§@Entity§, an §@Id§, a no-arg constructor (public/protected), a non-final class and non-final persistent members so Hibernate can create proxies, and mapped fields. Prefer field access and DTOs outside the persistence layer.", follow: ["Why can't an entity be final?"] },
                        { q: "Explain the entity lifecycle states.", a: "Transient (new, not tracked), managed (tracked in a persistence context; changes flushed), detached (was managed, context closed), removed (scheduled for deletion). Only managed entities are dirty-checked.", follow: ["How do you re-attach a detached entity?"] },
                        { q: "What is the persistence context?", a: "A first-level cache and unit of work: a map of managed entities per transaction. It guarantees one instance per row, tracks changes (dirty checking) and delays SQL until flush.", follow: ["Is it shared between threads?"] },
                        { q: "Lazy vs eager loading and the defaults?", a: "LAZY loads on first access (proxy/collection); EAGER loads with the owner. Defaults: §@ManyToOne§/§@OneToOne§ EAGER, §@OneToMany§/§@ManyToMany§ LAZY. Best practice: make everything LAZY and fetch explicitly per use case.", follow: ["What causes LazyInitializationException?"] },
                        { q: "What does cascade do?", a: "It propagates persistence operations (PERSIST, MERGE, REMOVE, REFRESH, DETACH) from a parent to related entities. Use it on parent → child aggregates; never cascade REMOVE to shared entities. §orphanRemoval§ deletes children removed from the collection.", follow: ["Difference between cascade REMOVE and orphanRemoval?"] }
                    ]
                },
                {
                    title: "Level 2: Intermediate",
                    items: [
                        { q: "What is dirty checking and when do updates run?", a: "At flush, Hibernate compares each managed entity with its snapshot and generates UPDATEs for changes, so you don't call save on managed entities. Flush happens at commit, explicit flush, and before queries that might be affected (FlushMode AUTO).", follow: ["What does readOnly=true change?", "What is @DynamicUpdate?"] },
                        { q: "persist vs merge?", a: "§persist§ makes a new entity managed (same instance) and fails for detached ones. §merge§ copies state of a detached/transient instance onto a managed instance (loading it if necessary) and returns that managed copy; the argument stays detached. Merge can overwrite with stale/null data.", follow: ["How does Spring Data's save decide?"] },
                        { q: "What is the owning side of a relationship and why does it matter?", a: "The side holding the foreign key (the §@ManyToOne§ side, or the side without §mappedBy§). Only changes on the owning side are written; updating just the inverse collection leaves the FK null. Use helper methods to update both sides.", follow: ["Where does mappedBy go?"] },
                        { q: "IDENTITY vs SEQUENCE?", a: "IDENTITY uses DB auto-increment, requiring an immediate INSERT to obtain the id, which disables JDBC insert batching. SEQUENCE fetches ids in blocks (allocationSize, default 50) so inserts can be batched. Prefer SEQUENCE and keep allocationSize equal to the DB sequence increment.", follow: ["What if they mismatch?"] },
                        { q: "Why shouldn't you use Lombok @Data on entities?", a: "Generated equals/hashCode on mutable/generated fields break Sets and Maps; toString and hashCode on bidirectional or lazy associations trigger lazy loading or infinite recursion. Write explicit equals/hashCode (business key or id-based with constant hashCode) and exclude associations from toString.", follow: ["What is a safe hashCode?"] },
                        { q: "Set vs List for @OneToMany?", a: "A List without order column is a 'bag': Hibernate may delete and re-insert rows on changes, and two bags can't be fetched in one query (§MultipleBagFetchException§). A Set (with proper equals/hashCode) allows targeted changes and multiple fetches (watch Cartesian products).", follow: ["When would you use @OrderColumn?"] }
                    ]
                },
                {
                    title: "Level 3: Advanced",
                    items: [
                        { q: "Explain what flush does and the order of SQL.", a: "Flush cascades operations, dirty-checks managed entities, then executes the action queue: inserts, updates, collection changes, deletes (this ordering can surprise unique constraints). Constraint violations appear at flush, often at commit. AUTO mode flushes before a JPQL/native query touching affected tables.", follow: ["Why might a unique constraint fail on replace-by-delete-then-insert?"] },
                        { q: "How do lazy proxies work and what are the pitfalls?", a: "Hibernate generates a subclass proxy holding only the id; the first method call initialises it with a SELECT, needing an open session. Pitfalls: LazyInitializationException, §getClass()§/§equals§ comparisons, final classes/methods, serialisation of uninitialised proxies, and N+1 when iterating.", follow: ["getReference vs find?"] },
                        { q: "How would you model many-to-many?", a: "Prefer an explicit join entity (e.g. Enrollment) with two §@ManyToOne§ so you can add attributes (date, role), control cascade and avoid ManyToMany bag/delete problems. If using §@ManyToMany§, use a Set, cascade only PERSIST/MERGE from the owning side, never REMOVE.", follow: ["Why is ALL dangerous on ManyToMany?"] },
                        { q: "SINGLE_TABLE vs JOINED inheritance?", a: "SINGLE_TABLE: one table with a discriminator, no joins (fast) but many nullable columns and weak constraints. JOINED: normalised tables with joins and proper NOT NULLs but slower polymorphic queries. TABLE_PER_CLASS needs UNIONs; avoid. Often composition beats inheritance in entities.", follow: ["How do you query a subclass?"] },
                        { q: "What happens on em.remove(parent) with cascade REMOVE?", a: "Hibernate loads the children (to cascade), schedules DELETEs for each child and then the parent, executed at flush in dependency order. With many children this is slow and memory heavy; use a bulk delete or DB ON DELETE CASCADE for large sets.", follow: ["How does orphanRemoval differ?"] },
                        { q: "How would you design equals/hashCode for entities?", a: "Use an immutable business key when available. Otherwise implement equals on the id (when non-null) and a constant hashCode (e.g. class hash) so entities in Sets keep working before and after persist. Avoid including mutable fields and lazy associations; be careful with proxies (use instanceof, not getClass).", follow: ["Why not hashCode from id?"] },
                        { q: "Why is ddl-auto=update dangerous?", a: "It makes unreviewed, unreversible schema changes, can't handle renames/drops safely, behaves differently across environments and hides drift. Use Flyway/Liquibase for versioned migrations with §validate§ or §none§ in production.", follow: ["How do you test migrations?"] }
                    ]
                },
                {
                    title: "Level 4: Scenario-based",
                    items: [
                        { q: "LazyInitializationException in your controller/JSON serializer.", a: "The lazy association is touched after the transaction/session ended. Load the data inside the service (join fetch, entity graph, or DTO projection) and return DTOs. Avoid switching to EAGER or relying on open-in-view.", follow: ["What are the downsides of open-in-view?"] },
                        { q: "You changed an entity field but nothing was saved.", a: "Likely the entity is detached (loaded outside the transaction/DTO copy), there's no active transaction, readOnly=true, the change was made on a copy, or an exception rolled back. Check §em.contains(entity)§, transaction boundaries and SQL logs; use merge or load inside the transaction.", follow: ["How does saveAndFlush help diagnose?"] },
                        { q: "'detached entity passed to persist' error.", a: "You called persist (or a cascade PERSIST) on an object with an existing id that isn't managed. Use merge/Spring Data save, or load the entity inside the transaction and modify it; check cascade settings on the parent.", follow: ["Why does assigning ids manually cause issues?"] },
                        { q: "Removing an item from the collection doesn't delete it.", a: "Without orphanRemoval (or explicit remove) the child just loses its link, or the owning side's FK isn't updated. Use orphanRemoval=true with helper methods that update both sides, and ensure the parent is managed.", follow: ["What about unidirectional mappings?"] }
                    ]
                }
            ]
        },
        {
            no: 10, id: "scenarios", title: "Scenario-based engineering problems", view: "full", type: "scenarios",
            items: [
                {
                    title: "LazyInitializationException appears after a refactor",
                    body: `**Problem:** accessing a collection or association throws "could not initialize proxy – no Session".

**Possible causes**
- Service returns entities and the transaction ended before the controller/mapper touched lazy fields.
- Open-in-view disabled or the work moved to another thread.
- Entities cached or stored beyond the transaction.

**Investigation**
- Stack trace shows which association; check where the transaction boundary is; enable SQL logging to see lazy selects.

**Solutions**
- Load needed data inside the transaction (join fetch, entity graph, DTO projection) and map to DTOs in the service.
- Keep entities out of controllers/JSON serialisers.

**Trade-offs:** fetch joins can multiply rows or break pagination; projections reduce flexibility but are fast and explicit.`
                },
                {
                    title: "An update is silently not saved",
                    body: `**Problem:** setters are called but the database isn't updated.

**Possible causes**
- No transaction or the entity is detached (loaded earlier, DTO copy, other session).
- §readOnly = true§ (no flush) or an earlier exception marked rollback-only.
- Persistence context not flushed because the method returned outside the transaction.

**Investigation**
- Log §TransactionSynchronizationManager.isActualTransactionActive()§; check §em.contains(entity)§; enable SQL and transaction logs.

**Solutions**
- Perform load-modify within one §@Transactional§ method; use §merge§ for deliberate re-attachment; remove accidental readOnly.

**Trade-offs:** merge can overwrite newer data; prefer reloading the entity and applying changes.`
                },
                {
                    title: "StackOverflowError or huge payloads when serialising entities",
                    body: `**Problem:** JSON serialisation or §toString§ recurses between parent and child, or loads the whole database.

**Possible causes**
- Bidirectional relationship (§Order.items§ ↔ §OrderItem.order§) serialised directly; Lombok §@ToString§/§@Data§ including associations; lazy collections triggered by serialisation.

**Investigation**
- Look at the repeating frames; check Lombok/Jackson annotations and the returned type.

**Solutions**
- Return DTOs; exclude associations from §toString§/§equals§; use §@JsonIgnore§/§@JsonManagedReference§ only as a stopgap.

**Trade-offs:** DTO mapping adds code (MapStruct helps) but decouples API from schema.`
                },
                {
                    title: "Set<Child> loses or duplicates elements after persist",
                    body: `**Problem:** items disappear from a Set or appear twice after saving.

**Possible causes**
- §hashCode§ based on the generated id (null before persist, changes after) or on mutable fields; Lombok-generated equals/hashCode.

**Investigation**
- Check equals/hashCode implementations; reproduce adding to a HashSet before and after persist.

**Solutions**
- Business-key equals/hashCode, or id-based equals with constant hashCode; avoid mutable fields; consider assigning ids up front.

**Trade-offs:** constant hashCode makes big Sets O(n) lookup: keep collections small or use business keys.`
                },
                {
                    title: "Deleting a parent is slow and loads thousands of children",
                    body: `**Problem:** removing one aggregate triggers thousands of SELECT/DELETE statements and memory growth.

**Possible causes**
- §CascadeType.REMOVE§ / §orphanRemoval§ loading each child, N DELETE statements.

**Investigation**
- SQL log shows select children then delete per row.

**Solutions**
- Bulk delete by FK (§@Modifying @Query("delete from OrderItem i where i.order.id = :id")§) then delete the parent; or DB-level §ON DELETE CASCADE§ with the entity mapped with §@OnDelete§.

**Trade-offs:** bulk deletes bypass lifecycle callbacks and the persistence context (clear it); DB cascades hide deletes from the application.`
                },
                {
                    title: "Foreign key is null after adding to the collection",
                    body: `**Problem:** child rows are inserted without a parent id, or FK constraint fails.

**Possible causes**
- Only the inverse side (§mappedBy§ collection) was updated; the owning §@ManyToOne§ side wasn't set.

**Investigation**
- Inspect the insert SQL; check which side owns the relationship.

**Solutions**
- Use helper methods (§addItem§) that set both sides; make the §@ManyToOne§ non-optional to fail fast.

**Trade-offs:** none; helper methods are the standard pattern.`
                }
            ]
        },
        {
            no: 11, id: "mistakes", title: "Common mistakes and misconceptions", view: "full", type: "md",
            body: `| ⚠️ Mistake / misconception | ✅ Correct understanding |
|---|---|
| "I must call §save()§ after changing an entity." | Managed entities are flushed by dirty checking; save is for new/detached entities. |
| "§merge§ updates my object." | It returns a managed copy; the argument stays detached. |
| "EAGER avoids lazy exceptions." | It causes N+1 and large graphs; fetch explicitly instead. |
| "§@ManyToOne§ is lazy by default." | It's EAGER by default; set LAZY. |
| "Updating the collection side saves the relation." | Only the owning (FK) side persists it; use helper methods. |
| "§CascadeType.ALL§ everywhere is convenient." | It can delete shared data; use only on owned children. |
| "IDENTITY and SEQUENCE are equivalent." | IDENTITY disables insert batching. |
| "Lombok §@Data§ on entities is fine." | Breaks Sets/Maps, recursion and lazy loading. |
| "§hashCode§ from the generated id works." | It changes after persist; use business key or constant hash. |
| "§EnumType.ORDINAL§ is compact and fine." | Reordering enums corrupts data; use STRING. |
| "ddl-auto=update in prod is okay." | Use migrations with validate/none. |
| "First-level cache is shared across requests." | It's per persistence context (per transaction/request). |
| "Entities are good API models." | They leak schema, trigger lazy loading and couple clients; use DTOs. |
| "A List collection is the same as Set." | Bags delete/re-insert and can't be fetched twice. |
| "Interview mistake: only naming annotations." | Explain the SQL generated and the lifecycle state behind each behaviour. |`
        },
        {
            no: 12, id: "framework", title: "Interview answer framework", view: "full", type: "md",
            body: `### Structure
**State/Mechanism → SQL produced → Pitfall → Fix → Trade-off**

JPA answers are strongest when you say **what SQL runs and when** and **which lifecycle state** the entity is in.

### Example: "What is the difference between persist and merge?"
**⛔ Weak answer**
> "Persist saves a new entity and merge updates an existing one."

Why weak: no lifecycle states, no return-value detail, no pitfalls.

**✅ Strong answer**
> "persist takes a transient entity and makes that same instance managed in the persistence context; the INSERT is queued until flush. It's not valid for detached entities. merge takes a detached (or transient) instance, loads the managed counterpart if it isn't in the context (an extra SELECT), copies the detached state onto it and returns the managed copy; the object you passed stays detached, so you must use the return value. The pitfall with merge is it can overwrite newer database values with stale or null fields from the detached object. For entities I load inside a transaction I don't need either: dirty checking flushes changes on commit."

### Drills
- Start with the **lifecycle state** (transient, managed, detached).
- Name the **flush point** ("at commit, or before a query").
- For lazy issues: "**the session closed**; fix by fetching in the transaction or projecting to a DTO".
- For mapping questions: "**owning side = FK**; update both sides via helper methods".
- Mention one **trade-off** (EAGER vs N+1, IDENTITY vs batching).`
        },
        {
            no: 13, id: "usecases", title: "Real-world engineering use cases", view: "full", type: "md",
            body: `### Backend use cases 🔴
- **Aggregate persistence:** Order with items (cascade + orphanRemoval, version column).
- **Reference data and associations:** customers, products via lazy §@ManyToOne§.
- **Auditing:** created/updated timestamps via a mapped superclass.
- **Value objects:** addresses/money as §@Embeddable§.

### Production use cases 🟡
- **Batch imports:** SEQUENCE ids, JDBC batching, flush+clear loops.
- **Schema evolution:** Flyway migrations with §ddl-auto=validate§.
- **Soft delete and multi-tenancy** via Hibernate filters/discriminators.
- **Diagnostics:** SQL logging, Hibernate statistics, query counts in tests.

### Architectural use cases 🟡
- Keep domain aggregates small; reference other aggregates by id to avoid giant graphs.
- Separate read models (projections/DTO queries) from write entities (CQRS-lite).
- Persistence behind repositories; entities not exposed beyond the service layer.

### Performance use cases 🟡
- LAZY everywhere + explicit fetch plans; projections for lists; batching; second-level cache for read-mostly reference data (sheet 3).

### Failure scenarios ⚠️
- Lazy exceptions, N+1 storms, lost changes on detached entities, broken §equals/hashCode§ in Sets, cascade REMOVE deleting shared rows, out-of-memory in large persistence contexts, schema drift from §ddl-auto§.`
        },
        {
            no: 14, id: "quick", title: "Quick revision (5-10 minutes)", view: "quick", type: "md",
            body: `### ⚡ Concepts
JPA = spec; Hibernate = implementation; Spring Data = repositories on top. Entity: §@Entity§, §@Id§, no-arg constructor, non-final.

### ⚡ Lifecycle & context
Transient → managed (persist/find) → detached (context closed) → removed. Persistence context = first-level cache + **dirty checking** + write-behind. Flush: before queries (AUTO) and at commit; errors can surface at commit.

### ⚡ persist/merge/save
persist: new, same instance. merge: detached → **returns managed copy** (extra SELECT, can overwrite). save = persist if new else merge. Managed entities need no save.

### ⚡ IDs
**SEQUENCE** (batching, allocationSize=50, match DB increment) > IDENTITY (blocks batching). UUID: prefer time-ordered. §EnumType.STRING§.

### ⚡ Relationships
Owning side = FK (§@ManyToOne§); inverse §mappedBy§; helper methods for both sides. Defaults: ManyToOne/OneToOne EAGER (set LAZY), OneToMany/ManyToMany LAZY. Use Set; bags delete+reinsert; MultipleBagFetchException.

### ⚡ Cascade
PERSIST/MERGE/REMOVE/ALL on parent→child only; §orphanRemoval§ deletes removed children; never REMOVE on shared (ManyToOne/ManyToMany).

### ⚡ Lazy
Proxy/collection; needs open session else **LazyInitializationException**: fix with fetch join/entity graph/DTO in the transaction, not EAGER.

### ⚡ Pitfalls
Lombok @Data on entities · id-based hashCode · exposing entities · ddl-auto=update · IDENTITY batching · detached changes lost · large contexts (flush+clear).

### 🎯 Critical questions
1. Lifecycle states. 2. persist vs merge. 3. Dirty checking & flush. 4. Owning side. 5. Lazy vs eager & the exception. 6. IDENTITY vs SEQUENCE. 7. equals/hashCode for entities.`
        },
        {
            no: 15, id: "onepage", title: "One-page ultra-quick revision", view: "quick", type: "md",
            body: `~~~
JPA / HIBERNATE FUNDAMENTALS: ONE-PAGE SHEET (Hibernate 6, jakarta.persistence)
==============================================================================
STACK        JPA spec | Hibernate impl (+extras) | Spring Data JPA = repositories over EntityManager
ENTITY       @Entity + @Id + no-arg ctor + NON-FINAL (proxies) | DTOs for APIs
STATES       transient -> persist -> MANAGED -> (close/clear/detach) -> DETACHED ; remove -> REMOVED
CONTEXT      first-level cache (1 instance per row) | dirty checking at flush | write-behind action queue
FLUSH        commit | before affected query (AUTO) | em.flush() | order: insert, update, collection, delete
             constraint errors surface at flush/commit | readOnly=true => no dirty check
PERSIST/MERGE   persist: new, same instance | merge: detached -> RETURNS managed copy (extra SELECT, can overwrite)
                Spring Data save: persist if new else merge | managed entities: no save needed
IDS          SEQUENCE (batching, allocationSize=50 = DB increment) | IDENTITY blocks batching | UUID time-ordered
MAPPING      @Enumerated(STRING) | @Embedded | @MappedSuperclass | inheritance SINGLE_TABLE/JOINED | @Version
RELATIONS    owning side = FK (@ManyToOne); mappedBy = inverse | sync both sides with helpers
             defaults: ManyToOne/OneToOne EAGER (set LAZY) | OneToMany/ManyToMany LAZY | prefer Set (bags: delete+reinsert)
CASCADE      PERSIST/MERGE/REMOVE/ALL parent->child | orphanRemoval | never REMOVE on shared
LAZY         proxy/collection needs open session -> LazyInitializationException -> fetch in tx / DTO (not EAGER)
EQUALS       business key, or id-equals + constant hashCode | no Lombok @Data on entities | toString w/o associations

CRITICAL MISTAKES
  - entities in API (lazy + recursion)     - IDENTITY when batching needed
  - hashCode from generated id             - cascade REMOVE to shared entities
  - ddl-auto=update in prod                - updating only the inverse side
  - detached entity changes expected to persist
~~~`
        },
        {
            no: 18, id: "priority", title: "Topic priority", view: "full", type: "md",
            body: `### 🔴 P0: Must know
- Entity lifecycle, persistence context, dirty checking, flush.
- persist vs merge vs save.
- Owning side, mappedBy, helper methods; cascade and orphanRemoval.
- Lazy vs eager; LazyInitializationException and the right fixes.
- ID strategies (SEQUENCE vs IDENTITY).
- equals/hashCode and Lombok pitfalls for entities.

### 🟡 P1: Strongly recommended
- Mapping details: enums, embeddables, inheritance strategies, converters.
- Set vs List (bags), MultipleBagFetchException.
- Proxies, §getReference§, entity vs DTO separation.
- Batch processing with flush+clear.
- Schema management with Flyway/Liquibase.

### 🟢 P2: Advanced differentiators
- Flush ordering and constraint timing surprises.
- Hibernate-specific features (@NaturalId, @BatchSize, filters, @Immutable).
- Auditing, lifecycle callbacks, multi-tenancy, soft delete.
- Hibernate 6 changes (SQM, records as embeddables).

### ⚪ P3: Specialised
- Custom types/UserType, interceptors and event listeners.
- Envers (audit history), bytecode enhancement, StatelessSession.
- Provider portability and JPA SPI details.`
        }
    ],

    flashcards: [
        { q: "JPA vs Hibernate?", a: "JPA is the specification; Hibernate is the most popular implementation with extra features." },
        { q: "What does an entity require?", a: "@Entity, @Id, a no-arg constructor, and a non-final class/members so proxies can be generated." },
        { q: "Name the entity states.", a: "Transient (new), managed (persistent), detached, removed." },
        { q: "What is the persistence context?", a: "A per-transaction first-level cache and change-tracking unit of work: one managed instance per row." },
        { q: "What is dirty checking?", a: "At flush Hibernate compares managed entities with their snapshots and issues UPDATEs, so no save() is needed." },
        { q: "When does flush happen?", a: "At commit, explicit flush(), and before queries that may be affected (FlushMode AUTO)." },
        { q: "persist vs merge?", a: "persist makes a transient entity managed; merge copies a detached state onto a managed instance and returns that managed copy." },
        { q: "What does Spring Data save() do?", a: "persist if the entity is new, otherwise merge (extra SELECT)." },
        { q: "Why prefer SEQUENCE over IDENTITY?", a: "IDENTITY needs an immediate insert to get the id, disabling JDBC insert batching; SEQUENCE allocates ids in blocks." },
        { q: "allocationSize pitfall?", a: "It must match the DB sequence INCREMENT BY, otherwise ids collide or are wasted." },
        { q: "Which enum mapping should you use?", a: "@Enumerated(EnumType.STRING); ORDINAL breaks when enum order changes." },
        { q: "What is the owning side?", a: "The side holding the foreign key (@ManyToOne). Only changes on it are persisted; mappedBy marks the inverse side." },
        { q: "Default fetch types?", a: "ManyToOne/OneToOne EAGER; OneToMany/ManyToMany LAZY. Set all to LAZY." },
        { q: "Cause of LazyInitializationException?", a: "Accessing a lazy association after the session/persistence context closed." },
        { q: "Right fix for LazyInitializationException?", a: "Fetch inside the transaction (join fetch, entity graph, DTO projection); don't make it EAGER." },
        { q: "What does orphanRemoval do?", a: "Deletes a child when it is removed from the parent's collection (or the reference is nulled)." },
        { q: "Which cascade is dangerous on @ManyToMany?", a: "REMOVE/ALL: it can delete shared rows." },
        { q: "Why use Set instead of List for @OneToMany?", a: "A bag may be deleted and re-inserted on changes and two bags can't be fetched together (MultipleBagFetchException)." },
        { q: "What is getReference()?", a: "Returns a lazy proxy without SQL, useful to set a foreign key." },
        { q: "Safe equals/hashCode for entities?", a: "Business key, or id-based equals with a constant hashCode; avoid generated-id hashCode and Lombok @Data." },
        { q: "Why not return entities from controllers?", a: "Leaks schema, triggers lazy loading/recursion, couples API to persistence; use DTOs." },
        { q: "What does readOnly=true do to the persistence context?", a: "Sets flush mode manual/skips dirty checking, saving CPU and memory for read-only work." },
        { q: "How do you process a million rows without OOM?", a: "Batch: persist in chunks, flush() and clear() periodically (with SEQUENCE ids and JDBC batching), or use set-based SQL." },
        { q: "Why not ddl-auto=update in production?", a: "Unreviewed, unsafe schema changes and drift; use Flyway/Liquibase with validate/none." },
        { q: "What do bulk JPQL updates do to the persistence context?", a: "They bypass it: managed entities become stale; clear/refresh them (and lifecycle callbacks don't run)." }
    ],

    checklist: {
        Beginner: [
            "I can map a simple entity with @Entity, @Id and @Column.",
            "I know what the EntityManager and Spring Data repositories do.",
            "I can name the entity lifecycle states.",
            "I know basic relationship annotations."
        ],
        Intermediate: [
            "I can explain the persistence context and dirty checking.",
            "I can explain persist vs merge and Spring Data save.",
            "I can explain the owning side and write helper methods.",
            "I use LAZY fetching and know why LazyInitializationException happens.",
            "I can choose ID strategies and explain batching impact."
        ],
        "Interview-ready": [
            "I can describe flush behaviour, ordering and when constraint errors appear.",
            "I can design aggregates with cascade/orphanRemoval safely.",
            "I can implement safe equals/hashCode and avoid Lombok pitfalls.",
            "I can explain proxies and getReference.",
            "I can explain inheritance strategies and trade-offs."
        ],
        Strong: [
            "I can predict the SQL a code path will emit and verify it in logs.",
            "I can design batch jobs that stay within memory and use JDBC batching.",
            "I can keep entities out of APIs with a clean DTO/projection strategy.",
            "I can manage schema evolution with migrations rather than Hibernate DDL."
        ]
    }
});
