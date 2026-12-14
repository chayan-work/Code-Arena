import { sheet } from "./util";

// Cheat sheet 1 of 3 for "SQL & Indexing". Standard SQL with PostgreSQL / MySQL 8 notes where they differ.
// § = backtick, ~~~ = code fence.
export const sqlQuerying = sheet({
    id: "sql-querying",
    module: "SQL & Indexing (1 of 3)",
    title: "SQL Querying: Joins, Aggregation, Window Functions & Classic Queries",
    blurb: "Logical execution order, joins and their traps, NULL semantics, GROUP BY/HAVING, subqueries and CTEs, window functions, data modeling basics and the interview queries you must be able to write.",
    minutes: 55,

    sections: [
        {
            no: 1, id: "overview", title: "Module overview", view: "full", type: "md",
            body: `**What it is:** SQL is the declarative language for querying and changing relational data. You describe **what** you want; the database's optimiser decides **how** to get it.

**Why it exists:** relational databases give you integrity (keys, constraints), transactions and powerful set-based operations. Almost every backend stores its source of truth in one.

**Where it's used:** every service with a database: reports, search, joins across entities, batch updates, analytics, migrations, debugging production data.

**Why it matters for interviews:** SQL is tested directly (write a query on a whiteboard/online editor) and indirectly (ORMs, N+1, slow endpoints). Wrong joins and NULL handling cause real production bugs.

**What a 3-5 year developer must know:** the logical execution order, all join types and fan-out/NULL traps, aggregation and §HAVING§, subqueries vs CTEs vs joins, window functions (ranking, running totals, §LAG/LEAD§), constraints and normalisation, upserts, and the standard "Nth highest / top N per group / duplicates / gaps and islands" problems.

### Subtopic map (study in this order)

| # | Subtopic | Priority |
|---|---|---|
| A | Execution order, filtering, sorting, §NULL§ semantics | 🔴 P0 |
| B | Joins (inner/outer/self/semi/anti) and fan-out | 🔴 P0 |
| C | Aggregation: §GROUP BY§, §HAVING§, conditional aggregation | 🔴 P0 |
| D | Subqueries, §EXISTS§, CTEs, recursive CTEs, set operators | 🟡 P1 |
| E | Window functions | 🔴 P0 |
| F | Data modeling: keys, constraints, normalisation | 🔴 P0 |
| G | DML: upsert, delete vs truncate, pagination | 🟡 P1 |

> Sheet 2 covers **indexing and query performance**; sheet 3 covers **transactions, isolation and locking**.`
        },
        {
            no: 2, id: "concepts", title: "Fundamental concepts", view: "full", type: "md",
            body: `| Concept | Simple definition | Why it matters | Key detail | 💡 Example |
|---|---|---|---|---|
| 🔴 **Relation / table** | Set of rows with the same columns | The core structure | rows are unordered unless §ORDER BY§ | §orders§ |
| 🔴 **Primary key** | Unique, non-null row identifier | Identity and joins | one per table | §id BIGINT§ |
| 🔴 **Foreign key** | Column referencing another table's key | Referential integrity | §ON DELETE§ actions | §orders.customer_id§ |
| 🔴 **JOIN** | Combine rows from tables by a condition | Relationships | type decides unmatched rows | §INNER§, §LEFT§ |
| 🔴 **NULL** | "Unknown/absent" value | Three-valued logic traps | §= NULL§ is never true | §IS NULL§ |
| 🔴 **GROUP BY** | Collapse rows into groups for aggregates | Reporting | non-aggregated columns must be grouped | §GROUP BY customer_id§ |
| 🔴 **HAVING** | Filter on groups | Filter by aggregate | runs after grouping | §HAVING COUNT(*) > 5§ |
| 🔴 **Window function** | Computation across related rows **without collapsing** | Ranking, running totals | §OVER (PARTITION BY … ORDER BY …)§ | §ROW_NUMBER()§ |
| 🟡 **Subquery / CTE** | Query inside a query / named temporary result | Readability, step-by-step logic | CTE = §WITH§ | §WITH t AS (…)§ |
| 🟡 **Normalisation** | Organising data to remove redundancy | Integrity | 1NF → 3NF/BCNF | split customer data out |
| 🟡 **Constraint** | Rule enforced by the DB | Last line of defence | §UNIQUE§, §CHECK§, §NOT NULL§ | unique email |
| 🟡 **Upsert** | Insert or update if exists | Idempotent writes | dialect-specific | §ON CONFLICT§ |
| 🟢 **Set operators** | Combine result sets | Merging queries | §UNION ALL§ is cheaper than §UNION§ | |`
        },
        {
            no: 3, id: "core", title: "Core knowledge", view: "full", type: "md",
            body: `### Logical execution order 🔴
Written order ≠ evaluated order:
1. **FROM / JOIN** (build rows) → 2. **WHERE** (filter rows) → 3. **GROUP BY** → 4. **HAVING** (filter groups) → 5. **window functions** → 6. **SELECT** (expressions, aliases) → 7. **DISTINCT** → 8. **ORDER BY** → 9. **LIMIT/OFFSET**.
Consequences: a §SELECT§ alias can't be used in §WHERE§ (but can in §ORDER BY§); window functions can't be filtered in §WHERE§ (wrap in a subquery/CTE); filter early in §WHERE§ to shrink data before grouping.

### NULL semantics 🔴
- Comparisons with §NULL§ yield **UNKNOWN**: §x = NULL§ and §x <> NULL§ are never true. Use §IS NULL§ / §IS NOT NULL§ (or §IS DISTINCT FROM§).
- Aggregates **ignore NULLs**: §COUNT(col)§ counts non-NULL; §COUNT(*)§ counts rows; §AVG§ divides by non-NULL count.
- §NOT IN (subquery)§ returns **no rows** if the subquery contains a NULL. Prefer §NOT EXISTS§.
- §NULL + 1§, §'a' || NULL§ → NULL (Oracle treats empty string as NULL). §COALESCE(a, b)§ gives the first non-NULL.
- Sorting: PostgreSQL puts NULLs **last** for ASC, MySQL **first**. §UNIQUE§ allows multiple NULLs in most engines.

### Joins 🔴
| Join | Returns |
|---|---|
| §INNER JOIN§ | rows matching in **both** |
| §LEFT JOIN§ | all left rows; right columns NULL when no match |
| §RIGHT JOIN§ | mirror of left |
| §FULL OUTER JOIN§ | all rows from both (MySQL lacks it: emulate with §UNION§ of left and right) |
| §CROSS JOIN§ | Cartesian product |
| Self join | table joined to itself (employee → manager) |
| Semi-join (§EXISTS§) | left rows that **have** a match, no duplication |
| Anti-join (§NOT EXISTS§ / §LEFT … IS NULL§) | left rows with **no** match |
- ⚠️ **Filtering the right table in §WHERE§ turns a §LEFT JOIN§ into an inner join.** Put that condition in §ON§.
- ⚠️ **Fan-out:** joining one-to-many multiplies parent rows; aggregating afterwards double-counts parent measures.

### Aggregation 🔴
- Aggregates: §COUNT§, §SUM§, §AVG§, §MIN§, §MAX§ (§COUNT(DISTINCT x)§).
- Every non-aggregated column in §SELECT§ must be in §GROUP BY§ (MySQL enforces via §ONLY_FULL_GROUP_BY§ by default since 5.7).
- **§WHERE§ filters rows before grouping; §HAVING§ filters groups after.**
- **Conditional aggregation:** §SUM(CASE WHEN status = 'PAID' THEN amount ELSE 0 END)§ to pivot or compute several metrics in one pass.

### Subqueries, CTEs, set operators 🟡
- **Scalar**, **correlated** (references the outer row: can be slow on big sets), **derived table** (§FROM (…) t§), **§IN§ vs §EXISTS§** (modern optimisers often rewrite them equivalently; §EXISTS§ is NULL-safe).
- **CTE** (§WITH§): named, readable steps; **recursive CTEs** walk hierarchies. PostgreSQL 12+ inlines simple CTEs unless §MATERIALIZED§.
- **§UNION§** removes duplicates (extra sort/hash); **§UNION ALL§** doesn't: use it unless you need dedupe. §INTERSECT§, §EXCEPT§ (Oracle: §MINUS§).

### Window functions 🔴
~~~sql
function() OVER (PARTITION BY group_cols ORDER BY sort_cols [ROWS|RANGE frame])
~~~
- **Ranking:** §ROW_NUMBER()§ (unique, no ties), §RANK()§ (ties share rank, gaps after), §DENSE_RANK()§ (ties share, no gaps), §NTILE(n)§.
- **Navigation:** §LAG(col, n)§ / §LEAD(col, n)§, §FIRST_VALUE§, §LAST_VALUE§.
- **Aggregates over a window:** running total §SUM(x) OVER (PARTITION BY … ORDER BY …)§, moving averages with frames.
- ⚠️ With §ORDER BY§ the **default frame** is §RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW§, so §LAST_VALUE§ returns the current row unless you extend the frame.
- Window functions are available in MySQL 8.0+ and PostgreSQL.

### Data modeling 🔴
- **Keys:** primary, foreign, unique, composite. **Surrogate** keys (identity/UUID) are stable; **natural** keys carry meaning but can change.
- **Constraints:** §NOT NULL§, §UNIQUE§, §CHECK§, §FOREIGN KEY ... ON DELETE CASCADE | SET NULL | RESTRICT§. Enforce invariants in the database, not only in code.
- **Relationships:** 1-N via FK on the "many" side; N-N via a **junction table** with a composite key.
- **Normalisation:** **1NF** atomic values; **2NF** no partial dependency on part of a composite key; **3NF** no transitive dependency (non-key depends only on the key); **BCNF** every determinant is a candidate key. **Denormalise deliberately** for read speed (with a plan to keep copies consistent).
- **Types:** §DECIMAL/NUMERIC§ for money (never §FLOAT§); store UTC timestamps (§TIMESTAMPTZ§ in PostgreSQL); pick the smallest suitable type.

### DML essentials 🟡
- **§DELETE§** (row by row, logged, §WHERE§, triggers) vs **§TRUNCATE§** (fast, no §WHERE§, resets identity, DDL-like; implicit commit in MySQL) vs **§DROP§** (removes the table).
- **Upsert:** PostgreSQL §INSERT … ON CONFLICT (key) DO UPDATE§; MySQL §INSERT … ON DUPLICATE KEY UPDATE§; standard §MERGE§.
- **Pagination:** §LIMIT/OFFSET§ is O(offset); **keyset pagination** (§WHERE (created_at, id) < (:c, :i) ORDER BY … LIMIT n§) is stable and fast.
- **Views** store a query; **materialised views** store results (refresh needed).`
        },
        {
            no: 4, id: "internals", title: "Internal working (under the hood)", view: "full", type: "md",
            body: `### From SQL text to rows 🔴
~~~
 SQL text
   -> parser (syntax)         -> parse tree
   -> analyser/rewriter       (resolve names, expand views)
   -> optimiser (cost-based)  statistics + indexes -> choose scan types, join order, join algorithms
   -> executor                runs the plan, streaming rows between operators
~~~
You write *what*; the optimiser picks *how*. The same query can use an index scan today and a sequential scan tomorrow if statistics change (see sheet 2).

### Join algorithms 🔴
| Algorithm | How it works | Best when |
|---|---|---|
| **Nested loop** | for each outer row, look up matches (ideally via an index) | small outer set + indexed inner |
| **Hash join** | build a hash table on the smaller input, probe with the other | large, unsorted, equality joins |
| **Merge join** | sort both (or use sorted inputs), then merge | both inputs already sorted/indexed |

### Window function evaluation 🟡
~~~
 rows after WHERE/GROUP BY/HAVING
   -> sort by (PARTITION BY, ORDER BY)
   -> for each row compute the function over its frame, keeping the row
 (so a running total keeps every row; GROUP BY would collapse them)
~~~

### Fan-out illustrated 🔴
~~~
 orders: (1, total 100)            order_items: (1,A)(1,B)(1,C)
 SELECT SUM(o.total) FROM orders o JOIN order_items i ON i.order_id = o.id;
 -> the order row appears 3 times -> SUM = 300, not 100
 fix: aggregate children first (subquery/CTE) and join the pre-aggregated result,
      or aggregate on the child table's own measure
~~~

### NOT IN with a NULL 🔴
~~~
 x NOT IN (1, 2, NULL)  ==  x<>1 AND x<>2 AND x<>NULL   -> UNKNOWN for every x -> zero rows
 NOT EXISTS (SELECT 1 FROM t WHERE t.k = x)             -> NULL-safe
~~~

### Recursive CTE 🟡
~~~
 WITH RECURSIVE tree AS (
   SELECT id, manager_id, name, 1 AS depth FROM employees WHERE manager_id IS NULL     -- anchor
   UNION ALL
   SELECT e.id, e.manager_id, e.name, t.depth + 1 FROM employees e JOIN tree t ON e.manager_id = t.id   -- recursive step
 ) SELECT * FROM tree;
~~~
Repeats the recursive step on the previous iteration's rows until none are produced; guard against cycles (depth limit/visited set).

### Why GROUP BY vs window differ 🟡
§GROUP BY§ reduces rows (one per group); a window function annotates each row with group-wide values. Use windows for "top N per group", running totals and row-to-row comparisons.

### Keyset pagination mechanics 🟡
~~~
 OFFSET 100000 LIMIT 20 -> DB must produce and discard 100,000 rows (O(offset))
 WHERE (created_at, id) < (:last_created_at, :last_id) ORDER BY created_at DESC, id DESC LIMIT 20
   -> index seek to the cursor, read 20 rows (O(log n + 20)); stable under concurrent inserts
~~~`
        },
        {
            no: 5, id: "comparisons", title: "Comparison tables", view: "full", type: "md",
            body: `### Join types 🔴
| Join | Unmatched left rows | Unmatched right rows | **Use when** |
|---|---|---|---|
| INNER | dropped | dropped | only related data matters |
| LEFT | kept (NULLs) | dropped | all parents, optional children |
| RIGHT | dropped | kept | rarely: swap to LEFT |
| FULL OUTER | kept | kept | reconcile two sources |
| CROSS | n/a | n/a | generate combinations |

### WHERE vs HAVING vs ON 🔴
| | §ON§ | §WHERE§ | §HAVING§ |
|---|---|---|---|
| Applies to | join matching | rows after joins | groups after §GROUP BY§ |
| Aggregates allowed | ❌ | ❌ | ✅ |
| Effect on LEFT JOIN | keeps unmatched rows | can remove them | n/a |

### ROW_NUMBER vs RANK vs DENSE_RANK 🔴
| score | ROW_NUMBER | RANK | DENSE_RANK |
|---|---|---|---|
| 100 | 1 | 1 | 1 |
| 100 | 2 | 1 | 1 |
| 90 | 3 | **3** | **2** |
| 80 | 4 | 4 | 3 |
**Use:** ROW_NUMBER for dedupe/top-1; DENSE_RANK for "Nth highest value"; RANK when gaps are meaningful.

### IN vs EXISTS vs JOIN 🔴
| | §IN§ | §EXISTS§ | §JOIN§ |
|---|---|---|---|
| NULL-safe (negated) | ❌ (§NOT IN§ trap) | ✅ | n/a |
| Duplicates from matches | no | no | **yes** (fan-out) |
| Needs columns from other table | no | no | yes |
| **Choose** | small static lists | existence checks | need data from both |

### UNION vs UNION ALL 🟡
| | §UNION§ | §UNION ALL§ |
|---|---|---|
| Duplicates | removed | kept |
| Cost | sort/hash dedupe | none |
| **Use** | need distinct rows | default |

### DELETE vs TRUNCATE vs DROP 🔴
| | DELETE | TRUNCATE | DROP |
|---|---|---|---|
| WHERE clause | ✅ | ❌ | ❌ |
| Speed on large tables | slow | fast | fast |
| Resets identity | ❌ | ✅ | n/a |
| Removes structure | ❌ | ❌ | ✅ |
| Transactional | ✅ | PostgreSQL ✅, MySQL ❌ (implicit commit) | varies |

### Subquery vs CTE vs temp table vs view 🟡
| | Subquery | CTE | Temp table | View |
|---|---|---|---|---|
| Reusable in query | ❌ | ✅ | ✅ (and across statements) | ✅ (stored) |
| Materialised | optimiser decides | optimiser decides (PG12+) | yes | no (materialised view yes) |
| **Use** | simple inline | readability, recursion | reuse + indexing intermediate | shared logic |

### Surrogate vs natural key 🟡
| | Surrogate | Natural |
|---|---|---|
| Stability | stable | may change |
| Size | small | can be wide |
| Meaning | none | business meaning |
| **Choose** | default PK | keep natural as a UNIQUE constraint |

### OFFSET vs keyset pagination 🔴
| | OFFSET/LIMIT | Keyset |
|---|---|---|
| Deep pages | slow (O(offset)) | constant |
| Concurrent inserts | skips/duplicates | stable |
| Jump to page N | ✅ | ❌ |
| **Choose** | small/admin lists | feeds, APIs, large tables |`
        },
        {
            no: 6, id: "rules", title: "Rules and facts to memorise", view: "full", type: "md",
            body: `### Critical 🔴
- **Execution order:** FROM/JOIN → WHERE → GROUP BY → HAVING → window → SELECT → DISTINCT → ORDER BY → LIMIT.
- **§= NULL§ is never true;** use §IS NULL§. Aggregates ignore NULLs; §COUNT(*)§ ≠ §COUNT(col)§.
- **§NOT IN§ + a NULL in the list ⇒ no rows.** Use §NOT EXISTS§.
- **LEFT JOIN + WHERE on the right table ⇒ becomes INNER JOIN.** Filter in §ON§.
- **One-to-many joins fan out** and break aggregates; pre-aggregate.
- **§WHERE§ before grouping, §HAVING§ after.**
- **§UNION ALL§ unless you need dedupe.**
- **§ORDER BY§ is required for a defined order;** never rely on insertion/PK order.
- **Money = §DECIMAL§.** Never §FLOAT§/§DOUBLE§.
- **Use §DENSE_RANK§ for "Nth highest value", §ROW_NUMBER§ for "one row per group".**
- **Don't use §SELECT *§ in production code** (breaks on schema change, reads unneeded columns, defeats covering indexes).
- **Enforce uniqueness and references with constraints,** not only application checks.

### Important 🟡
- §DISTINCT§ is not a fix for duplicates caused by a bad join; find the fan-out.
- §GROUP BY§ column list must cover non-aggregated select columns (MySQL §ONLY_FULL_GROUP_BY§).
- §LAST_VALUE§ default frame returns the current row; set §ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING§.
- §LIMIT§ without §ORDER BY§ returns arbitrary rows.
- Keyset pagination needs a **unique, indexed, deterministic** sort key (add the id as tie-breaker).
- Strings compare per **collation** (case sensitivity, accents); MySQL default is case-insensitive.
- Timezone: store UTC; convert at the edges.
- §TRUNCATE§ can't be rolled back in MySQL (implicit commit); in PostgreSQL it is transactional.
- §ON DELETE CASCADE§ deletes children automatically: powerful and dangerous.
- A §FULL OUTER JOIN§ doesn't exist in MySQL.

### Good to know 🟢
- §COUNT(1)§ and §COUNT(*)§ are equivalent.
- §IS DISTINCT FROM§ is NULL-safe inequality (PostgreSQL); MySQL has §<=>§ for NULL-safe equality.
- §FILTER (WHERE …)§ clause for aggregates in PostgreSQL (alternative to §CASE§).
- Oracle treats §''§ as NULL; SQL Server allows only one NULL in a §UNIQUE§ constraint.
- Row-value comparison §(a, b) < (x, y)§ works in PostgreSQL/MySQL for keyset pagination.`
        },
        {
            no: 7, id: "complexity", title: "Complexity and performance", view: "full", type: "md",
            body: `### Cost thinking 🔴
| Operation | Typical cost | Notes |
|---|---|---|
| Full table scan | O(n) rows read | fine for small tables or large result fractions |
| Index lookup | O(log n) | needs a usable index (sheet 2) |
| Nested-loop join | O(outer × index lookup) | great for small outer sets |
| Hash join | O(n + m) build+probe | needs memory; may spill |
| Sort (§ORDER BY§, §DISTINCT§, §UNION§) | O(n log n) | avoided by an index in matching order |
| §GROUP BY§ | hash or sort aggregate | memory / spill risk |
| Window function | sort per partition | can be heavy on huge partitions |
| §OFFSET k§ | O(k) | discards k rows |
| Correlated subquery | O(outer × inner) | rewrite as join/window if slow |

### Backend view 🟡
| Dimension | What drives it |
|---|---|
| **Latency** | rows scanned and returned, sorts, network payload |
| **CPU** | joins, sorts, aggregates, expression evaluation, function calls on columns |
| **Memory** | hash tables, sorts, temp tables (spill to disk when work memory is exceeded) |
| **Network** | selecting wide columns/rows you don't need (§SELECT *§) |
| **Concurrency** | long scans hold snapshots/locks; heavy reports affect OLTP |

### Practical tuning rules 🟡
- Filter early, return only needed columns and rows (paginate).
- Prefer **set-based** statements over row-by-row loops (including ORM loops: N+1).
- Pre-aggregate before joining; avoid joining large tables only to count.
- Use §UNION ALL§, §EXISTS§, keyset pagination.
- Move heavy analytics off the OLTP primary (replica, warehouse, materialised views).
- Confirm with §EXPLAIN (ANALYZE)§ instead of guessing (sheet 2).`
        },
        {
            no: 8, id: "code", title: "Code cheat sheet", view: "full", type: "md",
            body: `Sample tables: §employees(id, name, salary, dept_id, manager_id)§, §customers(id, name)§, §orders(id, customer_id, amount, status, created_at)§.

### 1. Nth highest salary 🔴
~~~sql
SELECT salary FROM (
  SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS rnk FROM employees
) t WHERE rnk = 2;          -- DENSE_RANK handles ties; returns no row if there is no 2nd value
~~~

### 2. Top N per group 🔴
~~~sql
SELECT * FROM (
  SELECT e.*, ROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rn FROM employees e
) t WHERE rn <= 3;           -- top 3 earners per department
~~~

### 3. Customers with no orders (anti-join) 🔴
~~~sql
SELECT c.* FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);   -- NULL-safe, never use NOT IN here
~~~

### 4. Running total and previous value 🔴
~~~sql
SELECT id, customer_id, amount,
       SUM(amount) OVER (PARTITION BY customer_id ORDER BY created_at, id) AS running_total,
       amount - LAG(amount) OVER (PARTITION BY customer_id ORDER BY created_at, id) AS change_from_prev
FROM orders;
~~~

### 5. Remove duplicates, keep one 🔴
~~~sql
-- PostgreSQL
DELETE FROM users u USING users d
WHERE u.email = d.email AND u.id > d.id;                  -- keeps the smallest id per email
-- portable: DELETE FROM users WHERE id NOT IN (SELECT MIN(id) FROM users GROUP BY email);
-- then ADD a UNIQUE constraint so it cannot happen again
~~~

### 6. Employees earning more than their manager (self join) 🟡
~~~sql
SELECT e.name FROM employees e
JOIN employees m ON e.manager_id = m.id
WHERE e.salary > m.salary;
~~~

### 7. Conditional aggregation (pivot) 🔴
~~~sql
SELECT customer_id,
       SUM(CASE WHEN status = 'PAID' THEN amount ELSE 0 END) AS paid,
       SUM(CASE WHEN status = 'REFUNDED' THEN amount ELSE 0 END) AS refunded,
       COUNT(*) AS orders
FROM orders GROUP BY customer_id;
~~~

### 8. Gaps and islands: consecutive-day streaks 🟡
~~~sql
-- PostgreSQL: rows with the same grp form a consecutive run
SELECT user_id, MIN(day) AS start_day, MAX(day) AS end_day, COUNT(*) AS days
FROM (
  SELECT user_id, day,
         day - (ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY day))::int AS grp
  FROM (SELECT DISTINCT user_id, login_date::date AS day FROM logins) d
) x
GROUP BY user_id, grp;
~~~
Idea: for consecutive dates, §date − row_number§ is constant.

### 9. Fan-out safe totals 🔴
~~~sql
SELECT o.customer_id, SUM(o.amount) AS total, COALESCE(i.item_count, 0) AS items
FROM orders o
LEFT JOIN (SELECT order_id, COUNT(*) AS item_count FROM order_items GROUP BY order_id) i ON i.order_id = o.id
GROUP BY o.customer_id, i.item_count;      -- aggregate the many-side BEFORE joining
~~~

### 10. Recursive hierarchy 🟡
~~~sql
WITH RECURSIVE chain AS (
  SELECT id, name, manager_id, 0 AS depth FROM employees WHERE id = :start
  UNION ALL
  SELECT e.id, e.name, e.manager_id, c.depth + 1 FROM employees e JOIN chain c ON e.id = c.manager_id
) SELECT * FROM chain;                      -- management chain upwards
~~~

### 11. Upsert 🟡
~~~sql
-- PostgreSQL
INSERT INTO stock (sku, qty) VALUES ('A1', 5)
ON CONFLICT (sku) DO UPDATE SET qty = stock.qty + EXCLUDED.qty;
-- MySQL: INSERT ... ON DUPLICATE KEY UPDATE qty = qty + VALUES(qty);
~~~

### 12. Keyset pagination 🔴
~~~sql
SELECT id, created_at, amount FROM orders
WHERE (created_at, id) < (:last_created_at, :last_id)
ORDER BY created_at DESC, id DESC
LIMIT 20;                                   -- needs index on (created_at, id)
~~~`
        },
        {
            no: 9, id: "questions", title: "Common interview questions", view: "full", type: "qa",
            groups: [
                {
                    title: "Level 1: Fundamentals",
                    items: [
                        { q: "INNER JOIN vs LEFT JOIN?", a: "§INNER JOIN§ returns only rows with a match on both sides. §LEFT JOIN§ returns every left row and fills right columns with NULL when there's no match. Use LEFT for 'all parents, optionally with children' and to find missing relations (§WHERE right.id IS NULL§).", follow: ["What happens if you filter the right table in WHERE?", "FULL OUTER JOIN in MySQL?"] },
                        { q: "WHERE vs HAVING?", a: "§WHERE§ filters rows before grouping and can't use aggregates; §HAVING§ filters groups after §GROUP BY§ and can. Put non-aggregate conditions in §WHERE§: they reduce work and can use indexes.", follow: ["Can you use an alias in HAVING?"] },
                        { q: "What is the difference between COUNT(*), COUNT(col) and COUNT(DISTINCT col)?", a: "§COUNT(*)§ counts rows; §COUNT(col)§ counts non-NULL values; §COUNT(DISTINCT col)§ counts distinct non-NULL values.", follow: ["How does AVG treat NULL?"] },
                        { q: "What is a primary key vs unique key vs foreign key?", a: "Primary key uniquely identifies a row (unique, not null, one per table). A unique key enforces uniqueness (may allow NULLs, many per table). A foreign key references another table's key and enforces referential integrity with §ON DELETE§ actions.", follow: ["Natural vs surrogate key?"] },
                        { q: "DELETE vs TRUNCATE vs DROP?", a: "§DELETE§ removes rows (with §WHERE§, logged, triggers). §TRUNCATE§ removes all rows quickly, no §WHERE§, resets identity, DDL-like (implicit commit in MySQL). §DROP§ removes the table itself.", follow: ["Can TRUNCATE be rolled back?"] },
                        { q: "What are the normal forms?", a: "1NF: atomic values; 2NF: no partial dependency on a composite key; 3NF: no transitive dependencies; BCNF: every determinant is a candidate key. Normalise for integrity, denormalise deliberately for read performance.", follow: ["When would you denormalise?"] }
                    ]
                },
                {
                    title: "Level 2: Intermediate",
                    items: [
                        { q: "Find the second highest salary.", a: "§SELECT salary FROM (SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) r FROM employees) t WHERE r = 2§. DENSE_RANK handles ties. Alternatives: §MAX(salary) WHERE salary < (SELECT MAX(salary)…)§ or §DISTINCT … ORDER BY … LIMIT 1 OFFSET 1§.", follow: ["What if there is no second value?", "Nth highest?"] },
                        { q: "ROW_NUMBER vs RANK vs DENSE_RANK?", a: "All number rows within an ordered partition. ROW_NUMBER is unique (arbitrary among ties), RANK gives ties the same rank and skips numbers, DENSE_RANK gives ties the same rank without gaps. Use ROW_NUMBER for dedupe/top-1, DENSE_RANK for Nth highest.", follow: ["How do you make ROW_NUMBER deterministic?"] },
                        { q: "How do you delete duplicate rows keeping one?", a: "Identify duplicates with §ROW_NUMBER() OVER (PARTITION BY key ORDER BY id)§ and delete where rn > 1 (or delete rows whose id isn't §MIN(id)§ per key). Then add a unique constraint. Test with a §SELECT§ first and run in a transaction.", follow: ["MySQL restriction on deleting from the same table?"] },
                        { q: "NOT IN vs NOT EXISTS?", a: "If the §NOT IN§ subquery returns any NULL the predicate is UNKNOWN for every row, so you get no rows. §NOT EXISTS§ is NULL-safe and usually optimises to an anti-join. Prefer NOT EXISTS.", follow: ["Does IN have the same problem?"] },
                        { q: "UNION vs UNION ALL?", a: "§UNION§ removes duplicates (needs sort/hash); §UNION ALL§ just concatenates. Use UNION ALL unless you require distinct results.", follow: ["INTERSECT / EXCEPT?"] },
                        { q: "What is a CTE and when do you use it?", a: "A named temporary result (§WITH§) that makes complex queries readable and enables recursion (hierarchies). In PostgreSQL 12+ non-recursive CTEs used once are inlined; before that they were optimisation fences. Use for clarity or recursion, not as a performance trick.", follow: ["CTE vs temp table?"] }
                    ]
                },
                {
                    title: "Level 3: Advanced",
                    items: [
                        { q: "Explain the logical order of query execution and its consequences.", a: "FROM/JOIN → WHERE → GROUP BY → HAVING → window functions → SELECT → DISTINCT → ORDER BY → LIMIT. So aliases from SELECT aren't visible in WHERE, window functions can't be filtered in WHERE (wrap in a subquery), and ORDER BY can use aliases. The physical plan may reorder work but must preserve these semantics.", follow: ["Where do window functions run?"] },
                        { q: "Why does a join sometimes inflate my totals?", a: "Joining a one-to-many relation repeats the parent row once per child, so summing a parent measure double-counts. Fix by aggregating the child table first (subquery/CTE) and joining the result, or compute the measure at the right grain. §DISTINCT§ only hides the symptom.", follow: ["How do you detect fan-out?"] },
                        { q: "Explain window functions and the frame clause.", a: "A window function computes over a set of rows related to the current row without collapsing them: §OVER (PARTITION BY … ORDER BY … frame)§. Frames (§ROWS§/§RANGE§ between …) define the sliding set; with ORDER BY the default frame is unbounded preceding to current row, so §LAST_VALUE§ and moving averages need explicit frames.", follow: ["ROWS vs RANGE?"] },
                        { q: "Solve consecutive-days streaks (gaps and islands).", a: "Deduplicate dates per user, compute §date − ROW_NUMBER()§ over the ordered dates: consecutive dates share a constant group key. Group by user and that key and take MIN/MAX/COUNT. Same pattern works for sequences of ids.", follow: ["What about gaps in ids?"] },
                        { q: "How do you paginate a large table correctly?", a: "Use keyset pagination: filter by the last seen sort key (§(created_at, id) < (:c, :i)§) with an index on those columns and a deterministic order. OFFSET scans and discards rows (O(offset)) and shifts under concurrent inserts.", follow: ["How do you support 'jump to page'?"] },
                        { q: "How do you implement an upsert safely under concurrency?", a: "Use the database's atomic upsert (§ON CONFLICT§/§ON DUPLICATE KEY§/§MERGE§) backed by a unique constraint instead of select-then-insert, which races. The unique constraint is what guarantees correctness.", follow: ["What does it do to sequences/locks?"] },
                        { q: "WITH RECURSIVE: how does it work and what are the risks?", a: "An anchor query seeds rows; the recursive part repeatedly joins the previous iteration's rows until none are produced, combined with §UNION ALL§. Risks: infinite loops on cyclic data (add depth limits/cycle detection) and large intermediate results.", follow: ["Example use cases?"] }
                    ]
                },
                {
                    title: "Level 4: Scenario-based",
                    items: [
                        { q: "A report shows more rows than expected after adding a join.", a: "Row multiplication from a one-to-many (or duplicate keys in the joined table). Compare §COUNT(*)§ with §COUNT(DISTINCT id)§, inspect join cardinality, pre-aggregate the many-side or join through a unique key, and check that a WHERE on a LEFT-joined table isn't changing the join type.", follow: ["How would you prevent it in code review?"] },
                        { q: "'Customers who never ordered' returns nothing.", a: "Probably §NOT IN§ with NULLs in the subquery (e.g. nullable customer_id). Use §NOT EXISTS§ or §LEFT JOIN … WHERE o.id IS NULL§ and make the FK column NOT NULL if appropriate.", follow: ["Which index helps?"] },
                        { q: "Two services insert the same user at the same time and you get duplicates.", a: "Check-then-insert race. Add a unique constraint on the natural key and use an atomic upsert / handle the unique violation; make requests idempotent.", follow: ["Why isn't application locking enough?"] },
                        { q: "Daily revenue per customer with a 7-day moving average, fast.", a: "Aggregate to daily revenue first (§GROUP BY customer, day§), then apply §AVG(revenue) OVER (PARTITION BY customer ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)§. Pre-aggregating reduces window input size; ensure supporting indexes.", follow: ["ROWS vs RANGE with missing days?"] }
                    ]
                }
            ]
        },
        {
            no: 10, id: "scenarios", title: "Scenario-based engineering problems", view: "full", type: "scenarios",
            items: [
                {
                    title: "Report totals are wrong after adding a join",
                    body: `**Problem:** revenue or counts are inflated after joining another table.

**Possible causes**
- Fan-out from a one-to-many join; duplicate rows in a lookup table.
- Aggregating a parent column after joining children.
- §DISTINCT§ hiding some but not all duplication.

**Investigation**
- Compare §COUNT(*)§ vs §COUNT(DISTINCT parent_id)§; run the join without aggregation for one parent; check uniqueness of join keys.

**Solutions**
- Pre-aggregate children in a subquery/CTE; join on unique keys; compute measures at the correct grain; add unique constraints on lookup keys.

**Trade-offs:** pre-aggregation adds a subquery but is faster and correct; deduping with §DISTINCT§ costs a sort and may hide bugs.`
                },
                {
                    title: "'Not in' query returns zero rows unexpectedly",
                    body: `**Problem:** anti-join logic returns an empty set although rows should qualify.

**Possible causes**
- §NOT IN§ against a subquery that returns a NULL.
- Type/collation mismatches in comparisons.

**Investigation**
- Check for NULLs: §SELECT COUNT(*) FROM orders WHERE customer_id IS NULL§; run the subquery alone.

**Solutions**
- Use §NOT EXISTS§ or a LEFT JOIN anti-join; filter NULLs in the subquery; add §NOT NULL§ where the model requires it.

**Trade-offs:** none significant; NOT EXISTS is the safer default and optimises well.`
                },
                {
                    title: "Duplicate rows keep appearing despite 'check before insert' code",
                    body: `**Problem:** duplicate emails/orders created under load.

**Possible causes**
- Select-then-insert race across threads/instances; retries without idempotency; no unique constraint.

**Investigation**
- Find duplicates with §GROUP BY key HAVING COUNT(*) > 1§; review request logs for concurrent/retried requests.

**Solutions**
- Add a unique index/constraint (after cleaning data), use atomic upsert or handle the violation; add idempotency keys.

**Trade-offs:** adding a constraint to a large table needs a backfill/cleanup and an online index build; application must handle conflicts gracefully.`
                },
                {
                    title: "Pagination shows duplicates or skips items",
                    body: `**Problem:** users see the same item on two pages or miss items.

**Possible causes**
- OFFSET pagination with concurrent inserts/deletes; non-deterministic ORDER BY (ties).

**Investigation**
- Check the ORDER BY for uniqueness; reproduce with an insert between page requests.

**Solutions**
- Keyset pagination with a unique tie-breaker (§created_at, id§) and a matching index; return an opaque cursor.

**Trade-offs:** no random page jumps; cursors must encode the sort key; ordering changes need care.`
                },
                {
                    title: "Slow aggregation over a huge table for a dashboard",
                    body: `**Problem:** a GROUP BY across hundreds of millions of rows takes minutes.

**Possible causes**
- Scanning all rows; window/aggregate spilling to disk; query runs on the OLTP primary.

**Investigation**
- §EXPLAIN (ANALYZE, BUFFERS)§: sequential scan, sort/hash spills, rows removed by filter.

**Solutions**
- Filter by a time range with an index; pre-aggregate into summary tables or materialised views (incremental refresh); partition by date; move analytics to a replica/warehouse.

**Trade-offs:** summaries add maintenance and staleness; partitioning adds operational complexity.`
                },
                {
                    title: "LEFT JOIN suddenly drops rows after a 'harmless' filter",
                    body: `**Problem:** parents without children disappear from results after adding a condition on the child table.

**Possible causes**
- The condition was added to §WHERE§, which eliminates the NULL-extended rows (effectively an inner join).

**Investigation**
- Compare row counts with and without the filter; inspect where the predicate lives.

**Solutions**
- Move the child-table condition into the §ON§ clause (§LEFT JOIN … ON c.parent_id = p.id AND c.status = 'ACTIVE'§), or test §OR c.id IS NULL§ when intended.

**Trade-offs:** semantics differ subtly (filter children vs filter parents); document the intent.`
                }
            ]
        },
        {
            no: 11, id: "mistakes", title: "Common mistakes and misconceptions", view: "full", type: "md",
            body: `| ⚠️ Mistake / misconception | ✅ Correct understanding |
|---|---|
| "§WHERE col = NULL§ finds nulls." | Use §IS NULL§; comparisons with NULL are UNKNOWN. |
| "§NOT IN§ and §NOT EXISTS§ are equivalent." | With NULLs in the list §NOT IN§ returns nothing. |
| "Filtering a LEFT JOIN in WHERE is fine." | It converts it to an inner join; use §ON§. |
| "Joining gives me more info with no side effects." | One-to-many joins multiply rows and distort aggregates. |
| "Use §DISTINCT§ to fix duplicates." | It masks a join/grain problem and adds a sort. |
| "Aliases work in WHERE." | §SELECT§ aliases aren't visible until after WHERE (but work in ORDER BY). |
| "§HAVING§ is just a slower WHERE." | It filters groups after aggregation; use WHERE for row filters. |
| "Rows come back in insertion order." | Without §ORDER BY§ order is undefined. |
| "§LIMIT§ is enough for deterministic results." | Needs a unique ORDER BY. |
| "§UNION§ and §UNION ALL§ are the same." | UNION dedupes (cost); ALL doesn't. |
| "Floating point is fine for money." | Use §DECIMAL§/§NUMERIC§. |
| "§OFFSET§ pagination scales." | Cost grows with the offset; use keyset. |
| "§COUNT(col)§ counts all rows." | It ignores NULLs. |
| "§LAST_VALUE§ returns the last row of the partition." | Default frame ends at the current row. |
| "§SELECT *§ is fine." | Wasteful, brittle and defeats covering indexes. |
| "Interview mistake: jumping to code." | State the grain, ties, NULL and empty-result assumptions first, then write the query. |`
        },
        {
            no: 12, id: "framework", title: "Interview answer framework", view: "full", type: "md",
            body: `### Structure for SQL problems
**Clarify → Grain & edge cases → Approach → Query → Verify → Performance note**

1. **Clarify:** tables, keys, nullable columns, expected output columns.
2. **State the grain:** "one row per customer per day".
3. **Edge cases:** ties, NULLs, empty groups, duplicates.
4. **Build incrementally:** subquery/CTE per step; mention alternatives.
5. **Verify** on a tiny example; mention the index that would support it.

### Example: "Find customers with no orders"
**⛔ Weak answer**
> "SELECT * FROM customers WHERE id NOT IN (SELECT customer_id FROM orders)."

Why weak: works only if §customer_id§ is never NULL; no mention of edge cases or performance.

**✅ Strong answer**
> "I'd use an anti-join: §SELECT c.* FROM customers c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)§. I avoid §NOT IN§ because a single NULL in the subquery makes it return nothing. A LEFT JOIN with §o.id IS NULL§ is equivalent. It's efficient with an index on §orders.customer_id§, which the optimiser uses as an anti-join. If I also needed customers with no *recent* orders I'd put the date condition inside the subquery."

### Concept answers
**Definition → how the engine evaluates it → a trap → example → trade-off.** E.g. window functions: "compute over a related set without collapsing rows; evaluated after GROUP BY/HAVING; trap: default frame in LAST_VALUE; example: top-3 per department."

### Avoid rambling
State the answer in one sentence, show the query, mention one pitfall, stop.`
        },
        {
            no: 13, id: "usecases", title: "Real-world engineering use cases", view: "full", type: "md",
            body: `### Backend use cases 🔴
- **CRUD + joins** behind REST endpoints; reporting endpoints with aggregates.
- **Deduplication, reconciliation and data fixes** with window functions and anti-joins.
- **Idempotent writes** with unique constraints + upserts.
- **Pagination** for feeds and admin lists (keyset).

### Production use cases 🟡
- **Debugging production data:** ad-hoc queries, counting anomalies, finding orphans (§LEFT JOIN … IS NULL§).
- **Schema migrations:** adding constraints, backfills, expand/contract.
- **Audit and history tables;** soft deletes and their interaction with uniqueness.

### Architectural use cases 🟡
- Read models and materialised views for dashboards; CQRS-style projections.
- OLTP vs OLAP separation: summaries and warehouses for heavy analytics.
- Multi-tenant schemas (tenant_id in keys and indexes).

### Performance use cases 🟡
- Pre-aggregation, set-based updates, avoiding N+1, projecting only needed columns, partitioning large time series.

### Failure scenarios ⚠️
- Wrong joins double-counting revenue, NULL traps hiding rows, race-created duplicates, offset pagination slowing to a crawl, cascading deletes removing more than intended, float rounding errors in money.`
        },
        {
            no: 14, id: "quick", title: "Quick revision (5-10 minutes)", view: "quick", type: "md",
            body: `### ⚡ Order of evaluation
FROM/JOIN → WHERE → GROUP BY → HAVING → window → SELECT → DISTINCT → ORDER BY → LIMIT.

### ⚡ NULL
§= NULL§ never true → §IS NULL§. Aggregates skip NULL; §COUNT(*)§ vs §COUNT(col)§. §NOT IN§ + NULL ⇒ no rows → §NOT EXISTS§. §COALESCE§.

### ⚡ Joins
INNER (both) · LEFT (all left) · FULL (MySQL: emulate) · CROSS · SELF · semi (§EXISTS§) · anti (§NOT EXISTS§). **WHERE on right table kills LEFT JOIN → use ON.** One-to-many **fans out**: pre-aggregate.

### ⚡ Aggregation
§WHERE§ rows, §HAVING§ groups. Conditional aggregation with §CASE§. Non-aggregated columns must be grouped.

### ⚡ Windows
§ROW_NUMBER§ (unique) · §RANK§ (gaps) · §DENSE_RANK§ (no gaps) · §LAG/LEAD§ · running §SUM() OVER§ · frame gotcha for §LAST_VALUE§. Top-N per group = ROW_NUMBER in subquery.

### ⚡ Modeling
PK/FK/UNIQUE/CHECK; 1NF/2NF/3NF/BCNF; junction table for N-N; DECIMAL for money; constraints in the DB.

### ⚡ DML / pagination
DELETE vs TRUNCATE vs DROP · upsert (§ON CONFLICT§ / §ON DUPLICATE KEY§) · keyset pagination (no OFFSET) · UNION ALL.

### ⚡ Traps
SELECT * · DISTINCT as a fix · float money · unordered LIMIT · select-then-insert races · alias in WHERE · FULL JOIN in MySQL.

### 🎯 Critical questions
1. INNER vs LEFT; 2. WHERE vs HAVING; 3. Nth highest; 4. Delete duplicates; 5. NOT IN vs NOT EXISTS; 6. ROW_NUMBER/RANK/DENSE_RANK; 7. Why does a join inflate sums?`
        },
        {
            no: 15, id: "onepage", title: "One-page ultra-quick revision", view: "quick", type: "md",
            body: `~~~
SQL QUERYING: ONE-PAGE SHEET
==============================================================================
ORDER        FROM/JOIN > WHERE > GROUP BY > HAVING > WINDOW > SELECT > DISTINCT > ORDER BY > LIMIT
NULL         = NULL never true (IS NULL) | aggregates ignore NULL | COUNT(*) vs COUNT(col)
             NOT IN + NULL = no rows -> NOT EXISTS | sort: PG NULLs last, MySQL first | COALESCE
JOINS        INNER both | LEFT all-left | FULL (not MySQL) | CROSS | SELF | semi EXISTS | anti NOT EXISTS
             LEFT JOIN + WHERE on right table = INNER JOIN -> put filter in ON
             1-to-N join FANS OUT -> pre-aggregate the many side (DISTINCT only hides it)
AGGREGATION  WHERE rows / HAVING groups | CASE-in-aggregate pivots | non-agg columns in GROUP BY
WINDOWS      ROW_NUMBER unique | RANK gaps | DENSE_RANK no gaps | LAG/LEAD | running SUM OVER
             LAST_VALUE default frame = to CURRENT ROW | top-N/group = ROW_NUMBER <= N
SET OPS      UNION ALL (default) vs UNION (dedupe) | INTERSECT | EXCEPT
MODELING     PK FK UNIQUE CHECK NOT NULL | 1NF atomic, 2NF no partial dep, 3NF no transitive dep
             N-N = junction table | DECIMAL for money | UTC timestamps
DML          DELETE (rows) / TRUNCATE (all, fast, identity reset) / DROP (table)
             upsert: ON CONFLICT (PG) | ON DUPLICATE KEY (MySQL) | MERGE
PAGINATION   keyset: WHERE (k,id) < (:k,:id) ORDER BY k DESC, id DESC LIMIT n  (OFFSET is O(offset))

CLASSICS     Nth highest (DENSE_RANK) | top N per group | dedupe (ROW_NUMBER) | anti-join
             running total | gaps & islands (date - row_number) | recursive hierarchy

CRITICAL MISTAKES
  - = NULL                     - NOT IN with nullable subquery
  - WHERE kills LEFT JOIN      - join fan-out in aggregates
  - SELECT * in code           - LIMIT without unique ORDER BY
  - float money                - select-then-insert instead of constraint + upsert
~~~`
        },
        {
            no: 18, id: "priority", title: "Topic priority", view: "full", type: "md",
            body: `### 🔴 P0: Must know
- Joins (all types) and the LEFT JOIN/WHERE trap; fan-out.
- NULL semantics, §NOT IN§ vs §NOT EXISTS§.
- §GROUP BY§/§HAVING§, conditional aggregation.
- Window functions: ranking, §LAG/LEAD§, running totals.
- Classic queries: Nth highest, top N per group, duplicates.
- Keys, constraints, normalisation basics.

### 🟡 P1: Strongly recommended
- Subqueries (correlated), §EXISTS§, CTEs, recursive CTEs.
- Set operators; upserts; delete vs truncate.
- Keyset vs offset pagination.
- Gaps and islands, pivoting, cumulative metrics.
- Execution order and its consequences.

### 🟢 P2: Advanced differentiators
- Window frames (§ROWS§/§RANGE§), moving averages.
- Join algorithm selection and plan implications.
- Materialised views, partitioning for reporting.
- Dialect differences (PG vs MySQL: FULL JOIN, NULL ordering, upsert, §ONLY_FULL_GROUP_BY§).

### ⚪ P3: Specialised
- Stored procedures/triggers, JSON/array querying, full-text search, temporal tables.
- Lateral joins, §GROUPING SETS§/§ROLLUP§/§CUBE§, statistical aggregates.
- Query hints, optimiser-specific syntax.`
        }
    ],

    flashcards: [
        { q: "Logical execution order of a SELECT?", a: "FROM/JOIN, WHERE, GROUP BY, HAVING, window functions, SELECT, DISTINCT, ORDER BY, LIMIT." },
        { q: "Why can't you use a SELECT alias in WHERE?", a: "WHERE runs before SELECT, so the alias doesn't exist yet. ORDER BY runs after and can use it." },
        { q: "How do you test for NULL?", a: "IS NULL / IS NOT NULL. = NULL and <> NULL are never true (UNKNOWN)." },
        { q: "COUNT(*) vs COUNT(col)?", a: "COUNT(*) counts rows; COUNT(col) counts non-NULL values." },
        { q: "Why does NOT IN return nothing sometimes?", a: "If the subquery returns a NULL the predicate is UNKNOWN for all rows. Use NOT EXISTS." },
        { q: "WHERE vs HAVING?", a: "WHERE filters rows before grouping; HAVING filters groups after aggregation." },
        { q: "What happens when you filter the right table of a LEFT JOIN in WHERE?", a: "NULL-extended rows are removed, so it behaves like an INNER JOIN. Put the condition in ON." },
        { q: "Why do sums inflate after a join?", a: "One-to-many fan-out repeats parent rows per child. Pre-aggregate the child side." },
        { q: "ROW_NUMBER vs RANK vs DENSE_RANK?", a: "Unique numbering; ties share rank with gaps; ties share rank without gaps." },
        { q: "How do you get the top N rows per group?", a: "ROW_NUMBER() OVER (PARTITION BY group ORDER BY metric DESC) in a subquery, filter rn <= N." },
        { q: "Why does LAST_VALUE often return the current row?", a: "The default frame ends at the current row; extend it to UNBOUNDED FOLLOWING." },
        { q: "UNION vs UNION ALL?", a: "UNION removes duplicates (sort/hash cost); UNION ALL keeps all rows and is cheaper." },
        { q: "How do you emulate FULL OUTER JOIN in MySQL?", a: "UNION of a LEFT JOIN and a RIGHT JOIN (or LEFT JOIN plus anti-join)." },
        { q: "DELETE vs TRUNCATE vs DROP?", a: "DELETE rows with WHERE; TRUNCATE all rows quickly and resets identity; DROP removes the table." },
        { q: "Which type for money?", a: "DECIMAL/NUMERIC, never FLOAT/DOUBLE." },
        { q: "What are 1NF, 2NF, 3NF?", a: "Atomic values; no partial dependency on part of a composite key; no transitive dependency on non-key columns." },
        { q: "How do you model a many-to-many relation?", a: "A junction table with FKs to both tables (composite primary key)." },
        { q: "How do you find duplicates?", a: "GROUP BY the key HAVING COUNT(*) > 1 (or ROW_NUMBER partitioned by key)." },
        { q: "Safe way to insert-or-update?", a: "Atomic upsert (ON CONFLICT / ON DUPLICATE KEY / MERGE) backed by a unique constraint." },
        { q: "Why is OFFSET pagination slow on deep pages?", a: "The database must produce and discard offset rows, O(offset); keyset pagination seeks directly." },
        { q: "What do you need for keyset pagination?", a: "A deterministic unique sort key (add id as tie-breaker) with a matching index and a cursor." },
        { q: "IN vs EXISTS?", a: "Both test membership; EXISTS is NULL-safe (esp. negated) and stops at the first match; modern optimisers often treat them similarly." },
        { q: "What is a recursive CTE?", a: "An anchor query plus a recursive step joined to the previous iteration, via UNION ALL, to walk hierarchies/graphs." },
        { q: "Why avoid SELECT * in applications?", a: "Reads unneeded columns, breaks on schema change, defeats covering indexes, wastes network." },
        { q: "How do you pivot rows into columns?", a: "Conditional aggregation: SUM(CASE WHEN ... THEN ... END) with GROUP BY." },
        { q: "What does ON DELETE CASCADE do?", a: "Automatically deletes child rows when the parent is deleted: convenient but dangerous." }
    ],

    checklist: {
        Beginner: [
            "I can write SELECT/WHERE/ORDER BY/LIMIT queries and basic joins.",
            "I understand PK, FK and UNIQUE constraints.",
            "I know INNER vs LEFT JOIN and WHERE vs HAVING.",
            "I know DELETE vs TRUNCATE vs DROP."
        ],
        Intermediate: [
            "I handle NULLs correctly and know the NOT IN trap.",
            "I can write GROUP BY queries with conditional aggregation.",
            "I can write subqueries, CTEs and use EXISTS.",
            "I can use ROW_NUMBER/RANK/DENSE_RANK for Nth-highest and top-N-per-group.",
            "I can model one-to-many and many-to-many relations and explain 1NF-3NF."
        ],
        "Interview-ready": [
            "I can explain the logical execution order and its consequences.",
            "I can detect and fix join fan-out.",
            "I can write running totals, LAG/LEAD comparisons and gaps-and-islands queries.",
            "I can implement safe upserts and keyset pagination.",
            "I can explain dialect differences (PG vs MySQL) in common interview queries."
        ],
        Strong: [
            "I can debug production data issues with set-based queries and verify with row-count checks.",
            "I can design schemas with constraints that make bad states impossible.",
            "I can reason about plans for the queries I write (see the indexing sheet).",
            "I can choose between OLTP queries, summary tables and materialised views for reporting needs."
        ]
    }
});
