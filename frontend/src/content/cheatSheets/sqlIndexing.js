import { sheet } from "./util";

// Cheat sheet 2 of 3 for "SQL & Indexing". PostgreSQL and MySQL (InnoDB) notes where they differ.
// § = backtick, ~~~ = code fence.
export const sqlIndexing = sheet({
    id: "sql-indexing-performance",
    module: "SQL & Indexing (2 of 3)",
    title: "Indexing & Query Performance",
    blurb: "How B-tree indexes work, composite and covering indexes, sargability, reading EXPLAIN plans, optimiser statistics, join algorithms and a systematic way to fix slow queries.",
    minutes: 55,

    sections: [
        {
            no: 1, id: "overview", title: "Module overview", view: "full", type: "md",
            body: `**What it is:** an **index** is a separate, ordered data structure (usually a **B-tree**) that lets the database find rows without scanning the whole table. **Query performance** is the discipline of making the optimiser choose cheap plans: right indexes, good statistics, queries it can optimise.

**Why it exists:** a table scan is O(n). With an index, lookups, range scans and ordered reads are O(log n) plus the rows returned.

**Where it's used:** every production database. Most "the API is slow" incidents end in a missing or unusable index, a bad plan, or a query that fetches far more than it needs.

**Why interviewers care:** it tests whether you can reason about cost: composite index column order, covering indexes, why an index isn't used, how to read §EXPLAIN§, and trade-offs (write cost, storage).

**What a 3-5 year developer must know:** how a B-tree works at a high level, clustered vs secondary indexes, the leftmost-prefix rule, selectivity, sargable predicates, covering indexes, index costs, reading a plan (scan types, join algorithms, estimated vs actual rows), and the standard fixes for a slow query.

### Subtopic map (study in this order)

| # | Subtopic | Priority |
|---|---|---|
| A | B-tree index basics, what an index can/can't accelerate | 🔴 P0 |
| B | Clustered vs secondary (heap) tables | 🔴 P0 |
| C | Composite indexes, leftmost prefix, column order | 🔴 P0 |
| D | Covering indexes, selectivity, partial/functional indexes | 🟡 P1 |
| E | Sargability: why an index isn't used | 🔴 P0 |
| F | EXPLAIN, statistics, join algorithms | 🔴 P0 |
| G | Index costs and maintenance; pagination, partitioning | 🟡 P1 |

> Sheet 1 covers **SQL querying**; sheet 3 covers **transactions, isolation and locking**.`
        },
        {
            no: 2, id: "concepts", title: "Fundamental concepts", view: "full", type: "md",
            body: `| Concept | Simple definition | Why it matters | Key detail | 💡 Example |
|---|---|---|---|---|
| 🔴 **Index** | Sorted structure pointing to rows | Fast lookup/range/order | speeds reads, slows writes | §CREATE INDEX idx_o_cust ON orders(customer_id)§ |
| 🔴 **B-tree** | Balanced tree with wide nodes (pages) | The default index type | height ~3-4 for billions of rows | |
| 🔴 **Clustered index** | Table rows stored in index order | One per table | InnoDB: primary key **is** the table | InnoDB PK |
| 🔴 **Secondary index** | Separate index pointing to rows | Extra access paths | InnoDB leaf stores the **PK**; PG stores a row pointer | |
| 🔴 **Composite index** | Index on several columns | Multi-column filters/sorts | usable from the **left** | §(customer_id, created_at)§ |
| 🔴 **Selectivity / cardinality** | How many distinct values / how few rows match | Whether an index helps | high = good | email vs boolean |
| 🔴 **Covering index** | Contains every column the query needs | Avoids touching the table | "index-only scan" | §INCLUDE (amount)§ |
| 🔴 **Sargable predicate** | Condition an index can be searched with | Decides index use | no function on the column | §created_at >= '2025-01-01'§ |
| 🔴 **Execution plan** | The optimiser's chosen steps | Diagnosis | §EXPLAIN§ / §EXPLAIN ANALYZE§ | |
| 🟡 **Statistics** | Data distribution summaries | Optimiser cost estimates | stale stats ⇒ bad plans | §ANALYZE§ |
| 🟡 **Partial / functional index** | Index on a subset / on an expression | Smaller, targeted | PG partial; MySQL 8.0.13+ functional | §WHERE status='OPEN'§ |
| 🟡 **Write amplification** | Each index adds work to every write | Cost of over-indexing | storage + latency | |
| 🟢 **Partition pruning** | Skipping irrelevant partitions | Large time-series tables | needs the partition key in the filter | |`
        },
        {
            no: 3, id: "core", title: "Core knowledge", view: "full", type: "md",
            body: `### What a B-tree index accelerates 🔴
- **Equality** (§=§, §IN§), **ranges** (§<§, §>§, §BETWEEN§), **ordering** (§ORDER BY§, §MIN/MAX§), **prefix** matches (§LIKE 'abc%'§), joins on the indexed column.
- **Not** helped: **suffix/infix** §LIKE '%abc'§ / §'%abc%'§, functions on the column (§WHERE LOWER(email) = …§ unless a functional index exists), most §<>§/§NOT§ conditions, low-selectivity columns, expressions like §col + 1 = 10§.
- Other types: **hash** (equality only), **GIN/GiST/BRIN** (PostgreSQL: arrays/JSONB/full-text/geometry/huge correlated tables), **full-text**, **spatial**.

### Clustered vs heap 🔴
- **InnoDB (MySQL):** the table **is** the primary-key B-tree (clustered). A **secondary index** leaf stores the **primary key**; finding a row = secondary lookup **then** PK lookup ("bookmark lookup"). Hence: keep PKs **short and monotonic**.
- **PostgreSQL:** table is a **heap**; every index (including PK) points to a heap tuple (TID). §CLUSTER§ reorders once but isn't maintained.
- Consequence: in InnoDB wide PKs bloat every secondary index; random UUID PKs cause page splits/fragmentation (prefer time-ordered ids: UUIDv7/ULID/auto-increment).

### Composite indexes 🔴
- Index on §(a, b, c)§ is sorted by a, then b within a, then c within b.
- **Leftmost prefix:** usable for §a§, §a,b§, §a,b,c§; **not** for §b§ or §c§ alone (some engines have limited "skip scan": don't rely on it).
- A **range** condition on a column stops later columns from being used for seeking.
- **Column order rule of thumb:** **equality columns first**, then the **range** column, then columns for **ORDER BY**; put the more selective equality column earlier when otherwise equal.
- §(a)§ is redundant if §(a,b)§ exists (drop it). Order of columns matters for §ORDER BY a, b§ and mixed §ASC/DESC§ (MySQL 8 supports descending index columns).

### Covering indexes 🔴
- If the index holds every column a query needs, the engine reads **only the index** (PostgreSQL "index-only scan", MySQL "Using index"): no table access.
- PostgreSQL 11+ / SQL Server: §CREATE INDEX … INCLUDE (col)§ adds payload columns without making them part of the key. InnoDB secondary indexes already contain the PK.
- PostgreSQL index-only scans also need an up-to-date **visibility map** (autovacuum).
- Trade-off: wider index = more storage, slower writes. Use for the few hot queries.

### Selectivity and cardinality 🔴
- A good index narrows to **a small fraction** of rows. A boolean/status column alone is poor; combine it in a composite or use a **partial index** (§WHERE status = 'PENDING'§).
- If a query returns a **large share** (~5-30%) of rows, a sequential scan can be **cheaper** than an index; the optimiser may rightly ignore the index.

### Sargability: why the index isn't used 🔴
| Pattern | Problem | Fix |
|---|---|---|
| §WHERE DATE(created_at) = '2025-01-01'§ | function on column | range: §created_at >= … AND < …§ |
| §WHERE LOWER(email) = 'a@x.com'§ | function on column | functional index or store normalised value |
| §WHERE name LIKE '%son'§ | leading wildcard | full-text/trigram index or redesign |
| §WHERE amount + 10 > 100§ | arithmetic on column | §amount > 90§ |
| §WHERE varchar_col = 123§ | implicit type cast | compare same types |
| §WHERE a = 1 OR b = 2§ | OR across columns | §UNION ALL§ or separate indexes (bitmap OR) |
| join on mismatched types/collations | cast per row | align types/collations |
- PostgreSQL: §LIKE 'abc%'§ needs §text_pattern_ops§ (or C collation) for a normal B-tree.

### Index costs and maintenance 🔴
- **Writes:** every §INSERT/UPDATE/DELETE§ updates each affected index (write amplification), plus locks and redo/WAL.
- **Space/memory:** indexes compete for the buffer cache.
- **Redundant / unused indexes:** find via §pg_stat_user_indexes§ (PG) or §sys.schema_unused_indexes§ (MySQL).
- **Bloat/fragmentation:** PostgreSQL (§VACUUM§, §REINDEX§), InnoDB page splits. Build online: §CREATE INDEX CONCURRENTLY§ (PG), online DDL (MySQL).
- PostgreSQL does **not** auto-index foreign keys; MySQL/InnoDB does. Index FK columns used in joins and cascades.

### Reading a plan 🔴
- **PostgreSQL:** §EXPLAIN§ (estimates), §EXPLAIN (ANALYZE, BUFFERS)§ (**executes** the query; wrap writes in a rolled-back transaction). Look at node types (§Seq Scan§, §Index Scan§, §Index Only Scan§, §Bitmap Heap Scan§), **estimated vs actual rows**, §loops§, §Rows Removed by Filter§, sort/hash **spills**.
- **MySQL:** §EXPLAIN§ columns: §type§ (best → worst: §system§, §const§, §eq_ref§, §ref§, §range§, §index§, §ALL§), §key§, §rows§, §Extra§ (§Using index§ good; §Using filesort§, §Using temporary§ costly). §EXPLAIN ANALYZE§ in 8.0.18+.
- **Join algorithms:** **nested loop** (small outer + indexed inner), **hash join** (large equality joins; MySQL 8.0.18+), **merge join** (sorted inputs; PostgreSQL).

### Statistics and the optimiser 🟡
Cost-based optimisers estimate row counts from **statistics** (histograms, distinct counts). Stale or missing stats (after bulk loads) ⇒ wrong estimates ⇒ bad join order/scan choice. Run §ANALYZE§ (PG autovacuum does it; MySQL §ANALYZE TABLE§). Correlated columns can fool estimates (extended statistics in PG).

### Pagination, partitioning, other techniques 🟡
- **Keyset pagination** with an index matching the order.
- **Top-N:** an index in §ORDER BY§ order lets §LIMIT§ stop early without a sort.
- **Partitioning** (range by date) enables **partition pruning** and cheap archival; not a substitute for indexes.
- **Read replicas, caching, materialised views, archiving** for load that indexes can't fix.`
        },
        {
            no: 4, id: "internals", title: "Internal working (under the hood)", view: "full", type: "md",
            body: `### B-tree structure 🔴
~~~
                    [ root page:  keys 40 | 80 ]
                   /             |             \\
        [ 10 20 30 ]       [ 50 60 70 ]       [ 90 100 110 ]      <- internal pages (hundreds of keys each)
         /  |  |  \\
   leaf pages: (10->row)(12->row)(15->row) <-> (20->row)(25->row) <-> ...   <- doubly linked leaves
~~~
- Pages are **8 KB (PostgreSQL)** or **16 KB (InnoDB)**; each holds hundreds of keys, so the tree is **very shallow** (3-4 levels for millions to billions of rows).
- A lookup descends root → leaf in a few page reads; a **range scan** finds the start leaf and follows the linked leaves.
- Inserts may **split** a full page (extra I/O, fragmentation, worse with random keys).

### InnoDB clustered and secondary access 🔴
~~~
 SELECT * FROM orders WHERE customer_id = 7;     (index on customer_id)
   secondary index (customer_id) -> leaf holds (customer_id=7, PK=1042)
   clustered index (PK)          -> lookup PK 1042 -> full row          <- second B-tree descent per row
 covering index (customer_id, amount) answers SELECT amount WHERE customer_id = 7 from the index alone
~~~

### PostgreSQL heap access 🟡
~~~
 index scan: B-tree -> TID (page, slot) -> fetch heap page -> check tuple visibility (MVCC)
 bitmap scan: collect many TIDs from the index into a bitmap -> read heap pages in physical order (good for many rows)
 index-only scan: skip the heap IF the visibility map says the page is all-visible
~~~

### How the optimiser chooses 🔴
~~~
 for each candidate plan:  cost = (page reads x page cost) + (rows x cpu cost) ...
   scan choices:  seq scan  vs  index scan  vs  bitmap/index-only
   join order and algorithm: nested loop | hash | merge
 pick the lowest ESTIMATED cost (based on statistics)
~~~
Bad estimates cause bad plans: that's why §EXPLAIN ANALYZE§ compares **estimated vs actual** rows.

### Seq scan vs index scan 🔴
~~~
 index scan = many random page reads (jumps between index and table)
 seq scan   = fewer, sequential page reads
 -> if the query touches a large fraction of the table, seq scan wins; SSDs shift the break-even point
~~~

### Join algorithms in a plan 🟡
~~~
 Nested Loop:  for row in outer: index lookup in inner     good: outer small, inner indexed
 Hash Join:    build hash(inner small), probe with outer   good: big equi-joins, needs memory
 Merge Join:   both inputs sorted on the join key          good: already sorted/indexed inputs
~~~

### Composite index in action 🔴
~~~
 index (customer_id, status, created_at)

 WHERE customer_id=7 AND status='PAID' ORDER BY created_at DESC LIMIT 10
   -> equality, equality, then rows already in created_at order -> reads ~10 entries, no sort

 WHERE customer_id=7 AND created_at > X AND status='PAID'
   -> seeks customer_id, scans the created_at range, status checked as a filter (range stops the key)
 WHERE status='PAID'  -> cannot seek (leftmost column missing)
~~~

### Write path cost 🟡
~~~
 INSERT -> table row + EVERY index entry (B-tree insert, possible page split) + redo/WAL
 UPDATE of an indexed column -> delete old entry + insert new entry in that index
 N indexes => roughly N+1 structures changed per write
~~~

### Statistics lifecycle 🟡
~~~
 bulk load / big delete -> stats stale -> optimiser mis-estimates -> wrong plan -> ANALYZE fixes
 PostgreSQL: autovacuum analyzes after ~10% change (default thresholds) | MySQL: persistent stats, ANALYZE TABLE
~~~`
        },
        {
            no: 5, id: "comparisons", title: "Comparison tables", view: "full", type: "md",
            body: `### Clustered vs non-clustered 🔴
| Feature | Clustered (InnoDB PK) | Secondary / non-clustered |
|---|---|---|
| Stores | the full rows | key + pointer (PK in InnoDB, TID in PG) |
| Count per table | one | many |
| Lookup cost | one descent | descent + row fetch (unless covering) |
| Range scan on key | very fast (rows adjacent) | extra lookups per row |
| **Design tip** | short, monotonic PK | index what queries filter/sort on |

### Index scan vs index-only vs seq scan 🔴
| | Seq scan | Index scan | Index-only scan |
|---|---|---|---|
| Reads table pages | all, sequentially | some, randomly | none (if visible) |
| Best when | most rows needed / small table | few rows | few rows + covered columns |
| Needs | nothing | usable index | covering index (+ visibility map in PG) |

### B-tree vs hash vs GIN vs full-text 🟡
| Index | Good for | Not for |
|---|---|---|
| B-tree | equality, range, order, prefix | substring search |
| Hash | equality only | ranges, order |
| GIN (PG) | arrays, JSONB, full-text | simple scalar ranges |
| BRIN (PG) | huge, naturally ordered tables (time series) | random data |
| Full-text | word search/ranking | exact structured lookups |

### Join algorithms 🔴
| Algorithm | Needs | Memory | **Best when** |
|---|---|---|---|
| Nested loop | index on inner join key | tiny | small outer, selective |
| Hash join | equality join | hash table | large unsorted inputs |
| Merge join | sorted inputs | low | already sorted / indexed |

### Composite order: (a,b) vs (b,a) 🔴
| Query | (a, b) | (b, a) |
|---|---|---|
| §WHERE a = ?§ | ✅ | ❌ |
| §WHERE b = ?§ | ❌ | ✅ |
| §WHERE a = ? AND b = ?§ | ✅ | ✅ |
| §WHERE a = ? AND b > ?§ | ✅ seek both | seek b range, filter a |
| §WHERE a = ? ORDER BY b§ | ✅ no sort | ❌ sort |

### OFFSET vs keyset 🔴
| | OFFSET/LIMIT | Keyset |
|---|---|---|
| Cost at depth | grows | constant |
| Index requirement | helps order | required for speed |
| Stability | shifts | stable |

### EXISTS/IN vs JOIN vs correlated subquery 🟡
| | Correlated subquery | JOIN / semi-join |
|---|---|---|
| Execution | per outer row (may be rewritten) | set-based |
| Risk | O(n×m) | fan-out (JOIN) |
| **Choose** | rewrite if slow | with indexed keys |

### Partitioning vs indexing 🟡
| | Index | Partitioning |
|---|---|---|
| Purpose | fast access paths | prune/manage large tables |
| Needs partition key in filter | no | yes (pruning) |
| Maintenance | per index | per partition (drop/archive fast) |
| Replace each other? | no | no: they combine |

### InnoDB vs PostgreSQL index/MVCC specifics 🟡
| | InnoDB | PostgreSQL |
|---|---|---|
| Table storage | clustered on PK | heap |
| Secondary leaf holds | PK | TID |
| Old versions | undo log | in-table dead tuples (VACUUM) |
| FK auto-index | yes | **no** |
| Partial indexes | no (use generated columns) | yes |`
        },
        {
            no: 6, id: "rules", title: "Rules and facts to memorise", view: "full", type: "md",
            body: `### Critical 🔴
- **Indexes speed reads and slow writes;** every extra index costs storage and write latency.
- **Leftmost-prefix rule:** index §(a,b,c)§ serves §a§, §a,b§, §a,b,c§, not §b§/§c§ alone.
- **Order columns: equality → range → sort.** A range stops later columns from seeking.
- **Don't wrap indexed columns in functions or arithmetic;** use ranges or functional indexes.
- **Leading-wildcard §LIKE '%x'§ can't use a B-tree.**
- **Implicit type conversions disable indexes** (compare like with like).
- **Low-selectivity columns alone rarely deserve an index;** the optimiser may prefer a seq scan when many rows match.
- **InnoDB: PK is the clustered index; secondary indexes store the PK.** Keep the PK short and monotonic.
- **PostgreSQL doesn't index foreign keys automatically;** add them.
- **Covering indexes avoid table access** (§INCLUDE§ / index-only scan).
- **§EXPLAIN ANALYZE§ runs the query** (and DML!).
- **Stale statistics ⇒ bad plans;** run §ANALYZE§ after bulk changes.
- **OFFSET pagination is O(offset);** use keyset with an index.
- **Verify with a plan, don't guess.**

### Important 🟡
- B-tree height is ~3-4 for millions to billions of rows (page 8 KB PG / 16 KB InnoDB).
- Random UUID primary keys fragment InnoDB; prefer time-ordered ids.
- An index on §(a)§ is redundant when §(a,b)§ exists.
- Functional indexes: PostgreSQL always; MySQL 8.0.13+. Partial indexes: PostgreSQL.
- §COUNT(*)§ on a large table is O(n) in MVCC engines (PostgreSQL/InnoDB).
- A sort without an index may spill to disk when it exceeds work memory.
- §ORDER BY … LIMIT§ can use an index to skip sorting.
- MySQL join and sort red flags: §type: ALL§, §Using filesort§, §Using temporary§.
- Create indexes **online** on busy tables (§CONCURRENTLY§, online DDL).
- Unused indexes can be found from usage statistics: drop them.

### Good to know 🟢
- PostgreSQL index-only scans depend on the visibility map (vacuum).
- Collation differences can make joins non-sargable.
- Descending composite indexes matter for mixed-direction sorts.
- Optimiser hints exist but treat them as a last resort.
- Partition pruning only works when the filter uses the partition key.`
        },
        {
            no: 7, id: "complexity", title: "Complexity and performance", view: "full", type: "md",
            body: `### Cost model 🔴
| Operation | Cost | Notes |
|---|---|---|
| B-tree point lookup | O(log n): ~3-4 page reads | pages usually cached in memory |
| B-tree range scan | O(log n + k) | k = rows returned |
| Full table scan | O(n) pages, sequential | best for large result fractions |
| Secondary lookup (InnoDB, non-covering) | + 1 PK descent per row | covering index removes it |
| Index insert | O(log n) per index (+ page splits) | write amplification |
| Sort | O(n log n), spills if big | avoid via index order |
| Hash join | O(n + m) + memory | spills if hash table too large |
| Nested loop with index | O(outer × log inner) | great when outer small |
| §OFFSET k§ | O(k) | discards k rows |

### Backend view 🟡
| Dimension | What drives it |
|---|---|
| **Latency** | pages touched (cache hits vs disk), sorts, rows returned, round trips |
| **CPU** | expression evaluation, hashing, sorting, JSON/regex functions |
| **Memory** | buffer cache hit ratio, sort/hash work memory |
| **Disk I/O** | random vs sequential reads, write amplification from indexes/WAL |
| **Throughput** | lock contention, connection pool, long queries holding resources |

### The fix-a-slow-query loop 🔴
1. **Measure:** slow query log / §pg_stat_statements§ / APM; find the worst by total time, not just single slowest.
2. **Get the plan** with real parameters: §EXPLAIN (ANALYZE, BUFFERS)§.
3. **Find the symptom:** seq scan with selective filter, big gap between estimated and actual rows, sort spill, nested loop over huge outer, many loops, §Rows Removed by Filter§.
4. **Fix cheapest first:** rewrite for sargability, return fewer rows/columns, add/adjust a composite or covering index, refresh statistics, batch/avoid N+1.
5. **Re-measure;** check write impact of the new index.
6. **If still slow:** keyset pagination, summary tables/materialised views, partitioning, caching, read replica.

### Rules of thumb 🟡
- Index columns used in **WHERE equality, JOIN keys, ORDER BY** for hot queries.
- Aim for **few, well-designed** indexes: one composite often replaces several singles.
- A query touching >~10-20% of a table is a scan problem, not an index problem.
- Tune with production-like data volume and distribution: plans on tiny dev tables lie.`
        },
        {
            no: 8, id: "code", title: "Code cheat sheet", view: "full", type: "md",
            body: `### 1. Creating indexes 🔴
~~~sql
CREATE INDEX idx_orders_customer_created ON orders (customer_id, created_at DESC);   -- composite for filter + sort
CREATE UNIQUE INDEX ux_users_email ON users (email);                                  -- uniqueness + lookup
CREATE INDEX CONCURRENTLY idx_orders_status ON orders (status);                       -- PostgreSQL: no write blocking
-- MySQL online: ALTER TABLE orders ADD INDEX idx_status (status), ALGORITHM=INPLACE, LOCK=NONE;
~~~

### 2. Covering and partial indexes 🔴
~~~sql
-- PostgreSQL 11+: covering index with payload column
CREATE INDEX idx_orders_cust_cover ON orders (customer_id) INCLUDE (amount, status);
-- PostgreSQL: partial index for a hot subset
CREATE INDEX idx_orders_open ON orders (created_at) WHERE status = 'OPEN';
~~~

### 3. Functional index (fix a function-on-column filter) 🟡
~~~sql
CREATE INDEX idx_users_lower_email ON users (LOWER(email));       -- PG; MySQL 8.0.13+: ((LOWER(email)))
SELECT * FROM users WHERE LOWER(email) = 'a@x.com';               -- now index-usable
~~~

### 4. Make the predicate sargable 🔴
~~~sql
-- BAD:  WHERE DATE(created_at) = '2025-03-01'
-- GOOD:
WHERE created_at >= '2025-03-01' AND created_at < '2025-03-02';
-- BAD:  WHERE amount + 10 > 100        GOOD: WHERE amount > 90
~~~

### 5. Reading an EXPLAIN (PostgreSQL) 🔴
~~~sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, amount FROM orders WHERE customer_id = 42 AND status = 'PAID' ORDER BY created_at DESC LIMIT 10;
~~~
~~~
Limit  (cost=0.43..8.9 rows=10) (actual time=0.05..0.07 rows=10 loops=1)
  -> Index Scan Backward using idx_orders_customer_created on orders
       Index Cond: (customer_id = 42)
       Filter: (status = 'PAID')            <- not part of the index: add status to it
       Rows Removed by Filter: 38
~~~
Check: actual vs estimated rows, scan type, filters applied after the index, sort nodes, buffer reads.

### 6. MySQL EXPLAIN quick read 🟡
~~~
type=ref  key=idx_cust  rows=120  Extra=Using where; Using filesort
-> index used, but sort not covered: use (customer_id, created_at) so ORDER BY follows index order
~~~

### 7. Keyset pagination with a supporting index 🔴
~~~sql
CREATE INDEX idx_orders_created_id ON orders (created_at DESC, id DESC);
SELECT id, created_at FROM orders
WHERE (created_at, id) < (:last_created_at, :last_id)
ORDER BY created_at DESC, id DESC LIMIT 20;
~~~

### 8. Replace OR with UNION ALL 🟡
~~~sql
SELECT id FROM orders WHERE customer_id = 7
UNION ALL
SELECT id FROM orders WHERE salesperson_id = 9 AND customer_id <> 7;   -- each branch uses its own index
~~~

### 9. Find unused or duplicate indexes 🟡
~~~sql
-- PostgreSQL: indexes never scanned since stats reset
SELECT relname, indexrelname, idx_scan FROM pg_stat_user_indexes WHERE idx_scan = 0;
-- MySQL: SELECT * FROM sys.schema_unused_indexes;   and sys.schema_redundant_indexes
~~~

### 10. Statistics and slow-query tooling 🔴
~~~sql
ANALYZE orders;                                        -- refresh statistics (MySQL: ANALYZE TABLE orders;)
SELECT query, calls, total_exec_time, mean_exec_time   -- PostgreSQL pg_stat_statements
FROM pg_stat_statements ORDER BY total_exec_time DESC LIMIT 10;
-- MySQL: enable slow_query_log, long_query_time; analyse with pt-query-digest / Performance Schema
~~~

### 11. EXPLAIN ANALYZE on writes: roll back 🟡
~~~sql
BEGIN;
EXPLAIN (ANALYZE) UPDATE orders SET status = 'X' WHERE id < 1000;   -- it really runs
ROLLBACK;
~~~`
        },
        {
            no: 9, id: "questions", title: "Common interview questions", view: "full", type: "qa",
            groups: [
                {
                    title: "Level 1: Fundamentals",
                    items: [
                        { q: "What is a database index and how does it help?", a: "A separate ordered structure (usually a B-tree) mapping column values to rows so the database can seek instead of scanning: lookups, ranges and ordered reads become O(log n) plus result size. The cost: extra storage and slower writes because every index must be maintained.", follow: ["Why slower writes?", "When is an index not worth it?"] },
                        { q: "Clustered vs non-clustered index?", a: "A clustered index defines the physical row order (InnoDB's primary key stores the whole row in its B-tree; one per table). Non-clustered/secondary indexes are separate structures pointing to rows (InnoDB leaf stores the PK; PostgreSQL stores a TID). Secondary lookups need an extra fetch unless covering.", follow: ["Why keep InnoDB PKs short?"] },
                        { q: "What is a composite index and the leftmost-prefix rule?", a: "An index on several columns sorted by the first, then the second, and so on. It can serve queries that use a leftmost prefix of its columns (§a§, §a,b§) but generally not later columns alone (§b§).", follow: ["How do you choose the column order?"] },
                        { q: "What is a covering index?", a: "An index containing all columns a query needs so the table isn't touched (index-only scan / 'Using index'). Add payload columns with §INCLUDE§ (PG 11+/SQL Server). Faster reads, bigger index, slower writes.", follow: ["What does PostgreSQL need for index-only scans?"] },
                        { q: "Which queries can't use a normal B-tree index?", a: "Functions or arithmetic on the indexed column, leading-wildcard §LIKE '%x'§, mismatched types causing implicit casts, most §<>§/§NOT§ conditions, and conditions where a huge fraction of rows match.", follow: ["How do you fix a function-on-column filter?"] },
                        { q: "What does EXPLAIN do?", a: "It shows the optimiser's plan: scan types, join algorithms, order and estimated cost/rows. §EXPLAIN ANALYZE§ also executes it and shows actual time and rows, which reveals estimation errors.", follow: ["Is EXPLAIN ANALYZE safe on an UPDATE?"] }
                    ]
                },
                {
                    title: "Level 2: Intermediate",
                    items: [
                        { q: "How do you choose the order of columns in a composite index?", a: "Equality columns first, then a range column, then columns that satisfy §ORDER BY§; among equality columns prefer the one used by most queries/more selective. A range condition stops later columns from seeking. Design the index around your real query set.", follow: ["What about (a,b) vs (b,a)?"] },
                        { q: "Why might the database ignore my index?", a: "Non-sargable predicate (function/arithmetic/implicit cast/leading wildcard), low selectivity (seq scan cheaper), stale statistics, small table, an OR across columns, a mismatch with the leftmost prefix, or the optimiser estimating it costs more.", follow: ["How do you verify?"] },
                        { q: "What is selectivity?", a: "The fraction of rows a predicate matches (or the number of distinct values). High selectivity (few matches, e.g. email) makes an index valuable; low selectivity (boolean) usually doesn't alone, but works in a composite or partial index.", follow: ["When does a seq scan beat an index scan?"] },
                        { q: "Why is OFFSET pagination slow and what's the alternative?", a: "The engine must produce and discard offset rows, O(offset). Keyset pagination filters by the last key (§WHERE (created_at,id) < (…)§) using an index, giving constant cost and stable results.", follow: ["How do you support page numbers?"] },
                        { q: "What are the costs of adding indexes?", a: "Every write updates all indexes (write amplification, page splits), storage and buffer-cache pressure, longer maintenance (vacuum, rebuilds, migrations), and more plan choices. Remove unused and redundant indexes.", follow: ["How do you find unused indexes?"] },
                        { q: "How do you read an EXPLAIN plan?", a: "Read from the innermost node outward: scan type, the index/condition used, estimated vs actual rows, loops, filters applied after the index, sorts/hashes and spills, join algorithm, and buffers. A big estimate/actual gap suggests stale statistics.", follow: ["What are MySQL's EXPLAIN type values?"] }
                    ]
                },
                {
                    title: "Level 3: Advanced",
                    items: [
                        { q: "How does a B-tree index work?", a: "A balanced tree of fixed-size pages (8 KB PG / 16 KB InnoDB) with hundreds of keys per page, so height is 3-4 even for billions of rows. Lookup descends from root to leaf; leaves are linked for range scans. Inserts split full pages, causing fragmentation especially with random keys.", follow: ["Why do random UUID keys hurt?"] },
                        { q: "Explain nested loop, hash and merge joins and when each wins.", a: "Nested loop: for each outer row, index lookup in the inner: best for small outer sets with an indexed inner. Hash join: build a hash table on the smaller input and probe: best for large unsorted equality joins (needs memory). Merge join: merge two sorted inputs: best when both are already sorted/indexed.", follow: ["What happens if the hash table doesn't fit memory?"] },
                        { q: "Why can statistics cause a sudden slowdown?", a: "The cost-based optimiser chooses plans from estimated row counts. After bulk loads/deletes or data skew, estimates become wrong, leading to bad join orders or scans. Refresh with §ANALYZE§, add extended statistics/histograms, and compare estimated vs actual rows.", follow: ["How does autovacuum relate?"] },
                        { q: "Clustered index design in InnoDB: what matters?", a: "The PK is the clustered key and is copied into every secondary index, so keep it narrow and monotonic (auto-increment/time-ordered) to avoid page splits and bloat. Random UUIDs fragment pages and enlarge secondary indexes. A natural wide key multiplies index size.", follow: ["How do UUIDv7/ULID help?"] },
                        { q: "How does index-only scan work in PostgreSQL?", a: "If the index contains all needed columns the executor can skip the heap, but only for pages marked all-visible in the visibility map (maintained by vacuum); otherwise it still visits the heap to check tuple visibility. So an index can be 'covering' yet not fast if vacuum is behind.", follow: ["What does INCLUDE add?"] },
                        { q: "How would you index a query with a range filter and ORDER BY?", a: "Put equality columns first, then the ORDER BY column to deliver sorted output, and be aware that a range on a middle column stops later columns from seeking. For §WHERE a=? AND b>? ORDER BY c§, either index §(a,c)§ (scan ordered by c, filter b) or §(a,b)§ (seek range, then sort) depending on selectivity and LIMIT.", follow: ["How would you decide using EXPLAIN?"] },
                        { q: "When would you use partitioning?", a: "Very large time-series/archival tables: range partition by date to prune scans (filter must include the key) and drop old partitions cheaply. It doesn't replace indexes and adds operational complexity (partition-key constraints on unique keys, maintenance).", follow: ["Partitioning vs sharding?"] }
                    ]
                },
                {
                    title: "Level 4: Scenario-based",
                    items: [
                        { q: "A query on a 50M-row table went from 20 ms to 8 s after a new filter.", a: "Get the plan with real parameters. Likely a non-sargable predicate or missing composite index causing a seq scan, or a stale-statistics plan flip. Rewrite the predicate, add an index matching equality→range→sort (build online), refresh statistics, verify estimated vs actual rows, check write impact.", follow: ["How do you create the index safely in production?"] },
                        { q: "Writes became slow after adding indexes for reporting.", a: "Write amplification: every insert/update maintains all indexes (and WAL). Remove redundant/unused indexes, consolidate into composites, move reporting to a replica/summary tables, consider partial indexes and batching writes.", follow: ["How do you quantify index benefit vs cost?"] },
                        { q: "Search with LIKE '%term%' is slow.", a: "A B-tree can't use a leading wildcard. Use full-text search or a trigram (§pg_trgm§) GIN index, or a dedicated search engine; or redesign to prefix search.", follow: ["Tradeoffs of Elasticsearch?"] },
                        { q: "Deep pages in an admin list take seconds.", a: "OFFSET cost grows with page depth. Switch to keyset pagination with an index on the sort key plus id; if page numbers are required, limit depth or cache counts.", follow: ["What about total counts?"] }
                    ]
                }
            ]
        },
        {
            no: 10, id: "scenarios", title: "Scenario-based engineering problems", view: "full", type: "scenarios",
            items: [
                {
                    title: "A query suddenly became 100x slower",
                    body: `**Problem:** an endpoint that took 20 ms now takes seconds; no code change in the query.

**Possible causes**
- Plan flip due to stale/changed statistics or data growth/skew.
- New filter/sort the existing index doesn't serve; dropped or invalid index.
- Parameter-sensitive plan (rare values vs common values).
- Lock waits or I/O saturation rather than the query itself.

**Investigation**
- §EXPLAIN (ANALYZE, BUFFERS)§ with the problematic parameters; compare with the old plan.
- Estimated vs actual rows; §pg_stat_statements§/slow log for mean vs total time; check locks and I/O.

**Solutions**
- §ANALYZE§ / extended statistics; add or fix the composite index (online build); rewrite non-sargable parts; plan hints only as a last resort.

**Trade-offs:** new indexes cost writes/storage; forcing plans can become wrong as data changes.`
                },
                {
                    title: "Index exists but is not used",
                    body: `**Problem:** EXPLAIN shows a sequential scan despite an index on the filtered column.

**Possible causes**
- Function/cast on the column; type or collation mismatch; leading wildcard.
- Low selectivity (large share of rows), small table, stale statistics.
- Composite index with the wrong leading column.

**Investigation**
- Check the predicate for functions/casts; compare column and literal types; look at estimated rows vs table size; test with a forced index (§SET enable_seqscan=off§ in PG for experiment only).

**Solutions**
- Make predicates sargable, align types, add a functional/composite/partial index, refresh statistics.

**Trade-offs:** a seq scan can be the right plan; don't force indexes without evidence.`
                },
                {
                    title: "Write latency grew after many indexes were added",
                    body: `**Problem:** inserts/updates slowed; replication lag and WAL volume increased.

**Possible causes**
- Too many/redundant indexes, wide indexes, updates touching indexed columns.
- Random-key page splits and bloat.

**Investigation**
- Count indexes per table; find unused/duplicate indexes; measure write latency vs index count; check bloat and fillfactor.

**Solutions**
- Drop unused/redundant indexes, merge into composites, partial indexes, avoid indexing frequently updated columns unnecessarily, use sequential keys, batch writes, offload reporting.

**Trade-offs:** fewer indexes slow some reads; mitigate with caching/replicas.`
                },
                {
                    title: "Deep pagination timing out",
                    body: `**Problem:** page 5,000 of a list endpoint takes many seconds.

**Possible causes**
- §OFFSET§ scanning and discarding rows; sort without index support; counting all rows for totals.

**Investigation**
- Plan shows large sort or index scan with huge row counts; compare latency vs page number.

**Solutions**
- Keyset pagination with an index on (sort key, id); cap page depth; approximate/cached counts; search for filters instead of paging.

**Trade-offs:** no random page jumps; cursor management adds API complexity.`
                },
                {
                    title: "Composite index doesn't help one of two similar queries",
                    body: `**Problem:** index §(created_at, customer_id)§ speeds up one report but not "orders for customer X, newest first".

**Possible causes**
- Leading column mismatch: filter on §customer_id§ can't seek; ordering needs the other key order.

**Investigation**
- Plans show seq scan/sort for the second query; examine WHERE/ORDER BY columns.

**Solutions**
- Create §(customer_id, created_at DESC)§ for the second pattern; keep or drop the first depending on traffic; avoid keeping redundant ones.

**Trade-offs:** two indexes cost more writes; choose by query frequency and importance.`
                },
                {
                    title: "Table with random UUID primary keys is slow and bloated",
                    body: `**Problem:** insert throughput falls as the table grows; the index is large and the buffer cache churns.

**Possible causes**
- Random inserts into the clustered/PK B-tree cause page splits and poor locality (InnoDB especially).
- Wide PK copied into every secondary index.

**Investigation**
- Check index size vs table size, page split/fragmentation metrics, cache hit ratio.

**Solutions**
- Use a time-ordered id (UUIDv7/ULID/auto-increment), or keep a short surrogate PK and a unique index on the external UUID; rebuild/reindex.

**Trade-offs:** sequential ids can leak counts/ordering and create insert hot spots on very high write rates; time-ordered UUIDs balance both.`
                }
            ]
        },
        {
            no: 11, id: "mistakes", title: "Common mistakes and misconceptions", view: "full", type: "md",
            body: `| ⚠️ Mistake / misconception | ✅ Correct understanding |
|---|---|
| "More indexes = faster." | Each index slows writes and uses memory; add only what queries need. |
| "An index on every column." | Multi-column queries need composites; singles rarely combine well. |
| "Composite index works for any column in it." | Only for a leftmost prefix. |
| "Index on a boolean/status helps." | Low selectivity; use a composite or partial index. |
| "The optimiser must use my index." | It chooses by cost; a seq scan can be cheaper. |
| "§WHERE UPPER(col) = …§ uses the index." | A function on the column breaks it; use a functional index. |
| "§LIKE '%abc'§ is indexable." | Not with a B-tree; use full-text/trigram. |
| "§SELECT *§ is harmless for indexing." | It prevents covering/index-only scans. |
| "Foreign keys are indexed automatically." | MySQL/InnoDB yes, PostgreSQL no. |
| "§EXPLAIN ANALYZE§ is read-only." | It executes the statement; wrap DML in a transaction and roll back. |
| "Statistics don't matter." | Stale stats cause bad plans after bulk changes. |
| "OFFSET pagination is fine." | O(offset) and unstable; use keyset. |
| "UUID primary keys are free." | Random UUIDs fragment indexes; prefer time-ordered ids. |
| "Partitioning replaces indexing." | They solve different problems. |
| "Interview mistake: 'just add an index'." | Show the query pattern, column order reasoning, expected plan and write trade-off. |`
        },
        {
            no: 12, id: "framework", title: "Interview answer framework", view: "full", type: "md",
            body: `### Structure for performance questions
**Measure → Plan → Cause → Fix → Verify → Trade-off**

Never answer a slow-query question with "add an index" alone.

### Example: "A query on a 50M-row orders table is slow. What do you do?"
**⛔ Weak answer**
> "I'd add an index on the column in the WHERE clause."

Why weak: no measurement, no column-order reasoning, no check for sargability or write impact.

**✅ Strong answer**
> "First I'd capture the query with real parameters and run §EXPLAIN (ANALYZE, BUFFERS)§ to see whether it's a sequential scan, a bad estimate, or a sort spill. If the filter is §customer_id = ? AND status = ? ORDER BY created_at DESC LIMIT 20§, I'd create a composite index §(customer_id, status, created_at DESC)§ so the engine seeks to the rows already in the right order and stops after 20, with no sort. I'd check the predicate is sargable (no function on the column), refresh statistics if estimates are off, and build the index online. Then I'd re-run the plan and measure write latency, since every index adds write cost, and drop any index it makes redundant."

### Concept answers
**Definition → how it works → when it helps → when it doesn't → cost.** E.g. covering index: "includes every needed column so the table isn't touched; great for hot read queries; costs space and write time; in PG needs a current visibility map."

### Avoid rambling
Lead with the plan symptom, then the single most likely cause and fix, then the trade-off.`
        },
        {
            no: 13, id: "usecases", title: "Real-world engineering use cases", view: "full", type: "md",
            body: `### Backend use cases 🔴
- **API list endpoints** filtered by tenant/user and sorted by time: composite §(tenant_id, created_at)§ + keyset pagination.
- **Lookup by business key** (email, order number): unique index.
- **Join-heavy endpoints:** indexes on foreign keys and join keys.
- **Search-ish features:** trigram/full-text instead of §LIKE '%x%'§.

### Production use cases 🟡
- **Incident response:** capture the worst queries (§pg_stat_statements§, slow log), inspect plans, add/adjust indexes online.
- **Schema migrations:** build indexes concurrently; avoid long locks; backfill then enforce.
- **Housekeeping:** drop unused indexes, reindex bloated ones, keep statistics fresh.

### Architectural use cases 🟡
- Separate OLTP and analytics (replicas, warehouse, summary tables).
- Partition time-series tables for retention and pruning.
- Multi-tenant designs with tenant_id leading in indexes.

### Performance use cases 🟡
- Covering indexes for hot reads; partial indexes for small hot subsets; caching and materialised views for aggregates.

### Failure scenarios ⚠️
- Plan regressions after data growth or stats changes; index builds locking writes; over-indexing hurting ingestion; wrong composite order; random-UUID fragmentation; N+1 queries hiding behind ORMs.`
        },
        {
            no: 14, id: "quick", title: "Quick revision (5-10 minutes)", view: "quick", type: "md",
            body: `### ⚡ B-tree
Balanced, wide pages (8 KB PG / 16 KB InnoDB), height 3-4 even for billions. Good for =, ranges, ORDER BY, prefix LIKE. Not for infix LIKE, functions on columns, low selectivity.

### ⚡ Clustered vs secondary
InnoDB: PK = table; secondary stores PK (extra lookup). PG: heap + TIDs. Keep InnoDB PK short, monotonic; avoid random UUIDs.

### ⚡ Composite
Leftmost prefix. Order: **equality → range → sort**. Range stops later columns. Drop redundant prefixes.

### ⚡ Covering / partial / functional
§INCLUDE§ / index-only scan (PG needs visibility map). Partial index (PG) for hot subsets. Functional index for function filters.

### ⚡ Sargability
No function/arithmetic/cast on the column; ranges for dates; no leading wildcard; match types/collations.

### ⚡ Plans
§EXPLAIN (ANALYZE, BUFFERS)§ (executes!). Look at scan type, estimated vs actual, filters, sorts/spills, loops. MySQL: type (const>eq_ref>ref>range>index>ALL), Extra (filesort/temporary bad).
Joins: nested loop (small outer + index), hash (big equi), merge (sorted).

### ⚡ Costs
Each index slows writes, uses memory; remove unused/redundant. PG doesn't index FKs. Stale stats → bad plans (§ANALYZE§). Build indexes online.

### ⚡ Fix loop
Measure → plan → symptom → cheapest fix (sargability, composite/covering index, stats, fewer columns/rows) → re-measure → then pagination/summary tables/partitioning/replicas.

### ⚡ Traps
SELECT * · function on column · OFFSET · index on boolean · wrong composite order · EXPLAIN ANALYZE on DML · UUID PK fragmentation.

### 🎯 Critical questions
1. How does a B-tree index work? 2. Composite order and leftmost prefix. 3. Why isn't my index used? 4. Covering index. 5. Read an EXPLAIN. 6. Clustered vs secondary. 7. Deep pagination fix.`
        },
        {
            no: 15, id: "onepage", title: "One-page ultra-quick revision", view: "quick", type: "md",
            body: `~~~
INDEXING & QUERY PERFORMANCE: ONE-PAGE SHEET
==============================================================================
B-TREE       balanced, pages 8KB(PG)/16KB(InnoDB), height ~3-4 for billions | leaves linked for ranges
             HELPS: = IN < > BETWEEN ORDER BY prefix-LIKE | NOT: infix LIKE, f(col), col+1, low selectivity
CLUSTERED    InnoDB: PK = table, secondary leaf = PK (double lookup) | PG: heap + TID, FK NOT auto-indexed
             short, monotonic PK; random UUID -> page splits
COMPOSITE    (a,b,c): leftmost prefix | order = EQUALITY -> RANGE -> SORT | range stops later columns
COVERING     all needed columns in index -> index-only scan | INCLUDE (PG11+) | PG needs visibility map
PARTIAL/FUNCTIONAL   PG partial WHERE ... | functional LOWER(email) (MySQL 8.0.13+)
SARGABLE     range not DATE(col) | no arithmetic on col | same types/collation | no leading %

PLAN         EXPLAIN (ANALYZE, BUFFERS) EXECUTES the query (rollback DML!)
             watch: seq scan on big table, est vs actual rows, Rows Removed by Filter, sort spills, loops
             MySQL type: const > eq_ref > ref > range > index > ALL | Extra: filesort/temporary = costly
JOINS        nested loop (small outer + indexed inner) | hash (big equi-join) | merge (sorted inputs)
STATISTICS   stale stats -> bad plans -> ANALYZE | autovacuum in PG

COSTS        every index slows INSERT/UPDATE/DELETE + memory | drop unused/redundant | build ONLINE
PAGINATION   OFFSET O(offset) -> keyset on (sort key, id) with matching index
FIX LOOP     measure -> plan -> cheapest fix -> re-measure -> summary tables / partitioning / replica / cache

CRITICAL MISTAKES
  - function on indexed column         - wrong composite order / redundant indexes
  - index on boolean                   - SELECT * defeating covering indexes
  - OFFSET deep paging                 - EXPLAIN ANALYZE on UPDATE without rollback
  - random UUID PK                     - "just add an index" without a plan
~~~`
        },
        {
            no: 18, id: "priority", title: "Topic priority", view: "full", type: "md",
            body: `### 🔴 P0: Must know
- B-tree index basics; what it can/can't speed up.
- Composite indexes and leftmost-prefix; column order.
- Clustered vs secondary indexes (InnoDB vs PostgreSQL).
- Sargability and why indexes aren't used.
- Reading §EXPLAIN§ basics; seq vs index scan.
- Index costs (writes/storage) and keyset pagination.

### 🟡 P1: Strongly recommended
- Covering indexes, selectivity, partial/functional indexes.
- Join algorithms and when each is chosen.
- Statistics and plan regressions.
- Online index creation; finding unused/duplicate indexes.
- Partitioning for large tables.

### 🟢 P2: Advanced differentiators
- Visibility map and index-only scans; bitmap scans.
- Page splits, fillfactor, bloat/reindex, UUID key design.
- Extended statistics, correlated columns, parameter-sensitive plans.
- InnoDB buffer pool vs PG shared buffers/OS cache.

### ⚪ P3: Specialised
- GIN/GiST/BRIN/hash index internals, full-text and trigram search.
- Optimiser hints and plan baselines, adaptive/histogram tuning.
- Columnar/OLAP indexing, LSM-tree vs B-tree storage engines.`
        }
    ],

    flashcards: [
        { q: "What data structure do most database indexes use?", a: "A B-tree (balanced tree of wide pages) with linked leaves for range scans." },
        { q: "How deep is a B-tree for a billion rows?", a: "About 3-4 levels, because each page holds hundreds of keys." },
        { q: "What queries can a B-tree index accelerate?", a: "Equality, ranges, ordering, MIN/MAX, prefix LIKE and join lookups on the indexed column." },
        { q: "State the leftmost-prefix rule.", a: "An index on (a,b,c) supports queries using a, a+b, or a+b+c; not b or c alone." },
        { q: "How do you order columns in a composite index?", a: "Equality columns, then the range column, then ORDER BY columns." },
        { q: "What is a covering index?", a: "An index that contains all columns a query needs so the table isn't read (index-only scan)." },
        { q: "How do you add payload columns to an index?", a: "INCLUDE (col) in PostgreSQL 11+/SQL Server, without making them part of the key." },
        { q: "Clustered index in InnoDB?", a: "The primary key B-tree stores the full rows; secondary indexes store the PK, causing a second lookup." },
        { q: "Why keep InnoDB primary keys short and monotonic?", a: "The PK is copied into every secondary index, and random keys cause page splits and fragmentation." },
        { q: "Does PostgreSQL index foreign keys automatically?", a: "No. MySQL/InnoDB does; in PostgreSQL add them for joins and cascades." },
        { q: "What makes a predicate non-sargable?", a: "Functions/arithmetic/casts on the column, leading wildcards, mismatched types or collations." },
        { q: "How do you filter a date column efficiently?", a: "Use a half-open range: created_at >= start AND created_at < next_start, not DATE(created_at) = ..." },
        { q: "Why can the optimiser ignore an index?", a: "Low selectivity (seq scan cheaper), stale statistics, non-sargable predicate, small table, or wrong leading column." },
        { q: "What does EXPLAIN ANALYZE do differently from EXPLAIN?", a: "It executes the query and reports actual times and row counts. Roll back DML." },
        { q: "What should you check first in a plan?", a: "Scan type on big tables, estimated vs actual rows, filters after the index, sorts/spills, join algorithm and loops." },
        { q: "MySQL EXPLAIN type values from best to worst?", a: "system, const, eq_ref, ref, range, index, ALL." },
        { q: "Which Extra values in MySQL EXPLAIN are red flags?", a: "Using filesort and Using temporary (Using index is good)." },
        { q: "Nested loop vs hash vs merge join?", a: "Nested loop: small outer + indexed inner. Hash: large unsorted equality joins. Merge: sorted inputs." },
        { q: "What are the costs of an index?", a: "Slower writes (write amplification), storage, buffer-cache pressure, maintenance/bloat." },
        { q: "How do you find unused indexes?", a: "PostgreSQL pg_stat_user_indexes (idx_scan = 0); MySQL sys.schema_unused_indexes." },
        { q: "What fixes stale statistics?", a: "ANALYZE (autovacuum in PG; ANALYZE TABLE in MySQL), plus extended stats for correlated columns." },
        { q: "How do you create an index without blocking writes?", a: "PostgreSQL CREATE INDEX CONCURRENTLY; MySQL online DDL (ALGORITHM=INPLACE, LOCK=NONE)." },
        { q: "Why is OFFSET pagination slow?", a: "It must read and discard offset rows (O(offset)); keyset pagination seeks via an index." },
        { q: "When is a partial index useful?", a: "When queries target a small, stable subset (e.g. status = 'OPEN'): smaller, cheaper to maintain." },
        { q: "Why is LIKE '%abc%' slow and what helps?", a: "A B-tree can't seek with a leading wildcard. Use full-text or trigram (pg_trgm) indexes, or a search engine." },
        { q: "Why can random UUID primary keys hurt?", a: "Random insert positions split pages, fragment the index and hurt cache locality. Use time-ordered ids." }
    ],

    checklist: {
        Beginner: [
            "I can explain what an index is and why it speeds up reads.",
            "I know indexes slow writes and use storage.",
            "I can create a simple index and a unique index.",
            "I know what EXPLAIN is for."
        ],
        Intermediate: [
            "I can explain clustered vs secondary indexes.",
            "I can design a composite index using the leftmost-prefix rule.",
            "I can recognise non-sargable predicates and rewrite them.",
            "I understand covering indexes and selectivity.",
            "I can read the basic parts of an EXPLAIN plan."
        ],
        "Interview-ready": [
            "I can explain how a B-tree works and why its height is small.",
            "I can choose column order for filters + sort and justify it.",
            "I can explain join algorithms and optimiser statistics.",
            "I can diagnose why an index isn't used and fix it.",
            "I can implement keyset pagination with a supporting index."
        ],
        Strong: [
            "I can run a full slow-query investigation from monitoring to verified fix.",
            "I can weigh index benefits against write cost and decide what to drop.",
            "I can design keys and indexes for InnoDB vs PostgreSQL specifics.",
            "I can plan online index builds and partitioning for large production tables."
        ]
    }
});
