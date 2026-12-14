import { sheet } from "./util";

// Cheat sheet 3 of 3 for "SQL & Indexing". PostgreSQL and MySQL (InnoDB) behaviour noted where it differs.
// § = backtick, ~~~ = code fence.
export const sqlTransactions = sheet({
    id: "sql-transactions-locking",
    module: "SQL & Indexing (3 of 3)",
    title: "Transactions, Isolation Levels & Locking",
    blurb: "ACID, isolation anomalies and levels (and how PostgreSQL and MySQL really behave), MVCC, row/gap locks, deadlocks, optimistic vs pessimistic locking, SKIP LOCKED queues and durability.",
    minutes: 55,

    sections: [
        {
            no: 1, id: "overview", title: "Module overview", view: "full", type: "md",
            body: `**What it is:** a **transaction** groups statements into one unit that succeeds or fails together. **Isolation** and **locking** define what concurrent transactions can see and when they must wait.

**Why it exists:** without them, concurrent updates corrupt data (lost updates, oversold stock, half-applied transfers) and crashes leave inconsistent state.

**Where it's used:** every write path in a backend: payments, orders, inventory, bookings, counters, job queues, migrations.

**Why interviewers care:** it's the core of backend correctness. "Two requests buy the last item", "explain isolation levels", "why did we get a deadlock?" appear in almost every senior-ish round. Real engines differ from the textbook, which interviewers like to probe.

**What a 3-5 year developer must know:** ACID, the anomalies (dirty read, non-repeatable read, phantom, lost update, write skew), the isolation levels and the PostgreSQL/MySQL defaults, MVCC vs locking, row/gap locks, §SELECT … FOR UPDATE§, deadlock causes and fixes, optimistic vs pessimistic strategies, WAL/durability, and why long transactions hurt.

### Subtopic map (study in this order)

| # | Subtopic | Priority |
|---|---|---|
| A | ACID, transaction basics, autocommit, savepoints | 🔴 P0 |
| B | Anomalies and isolation levels | 🔴 P0 |
| C | MVCC and how PostgreSQL/InnoDB implement isolation | 🔴 P0 |
| D | Locks: row/table/gap, §FOR UPDATE§, §SKIP LOCKED§ | 🔴 P0 |
| E | Deadlocks and lock waits | 🔴 P0 |
| F | Concurrency patterns: optimistic/pessimistic, atomic updates, idempotency | 🔴 P0 |
| G | Durability (WAL), replication lag, long transactions | 🟡 P1 |

> Sheet 1 covers **SQL querying**; sheet 2 covers **indexing and performance**. See also the Spring **AOP & Transactions** sheet for application-level @Transactional.`
        },
        {
            no: 2, id: "concepts", title: "Fundamental concepts", view: "full", type: "md",
            body: `| Concept | Simple definition | Why it matters | Key detail | 💡 Example |
|---|---|---|---|---|
| 🔴 **Transaction** | Atomic unit of work | All-or-nothing | §BEGIN … COMMIT/ROLLBACK§ | transfer money |
| 🔴 **Atomicity** | All statements apply or none | No partial updates | undo/rollback | debit + credit |
| 🔴 **Consistency** | Valid state → valid state | Constraints hold | enforced by constraints + app | balance ≥ 0 |
| 🔴 **Isolation** | Concurrent transactions don't interfere (to a degree) | Correctness vs concurrency | configurable levels | |
| 🔴 **Durability** | Committed data survives crashes | Trust | write-ahead log (WAL/redo) + fsync | |
| 🔴 **Dirty read** | Reading uncommitted data | Phantom values | READ UNCOMMITTED only | |
| 🔴 **Non-repeatable read** | Same row read twice differs | Inconsistent logic | another tx committed update | |
| 🔴 **Phantom read** | Same range query returns new rows | Range invariants | another tx inserted | |
| 🔴 **Lost update** | Two read-modify-write cycles overwrite each other | Data loss | classic counter bug | |
| 🔴 **Write skew** | Two transactions each valid alone, invalid together | Subtle invariant breaks | on-call doctors | |
| 🔴 **MVCC** | Multiple row versions give each tx a snapshot | Readers don't block writers | snapshot per statement or transaction | |
| 🔴 **Deadlock** | Circular lock wait | Aborted transaction | DB picks a victim | |
| 🟡 **Optimistic locking** | Detect conflict at write time (version) | High throughput | retry on conflict | §WHERE version = ?§ |
| 🟡 **Pessimistic locking** | Lock first (§FOR UPDATE§) | Serialises hot rows | deadlock risk | |
| 🟡 **Savepoint** | Partial rollback point inside a tx | Recover from a failed step | §SAVEPOINT x§ | |`
        },
        {
            no: 3, id: "core", title: "Core knowledge", view: "full", type: "md",
            body: `### ACID in practice 🔴
- **Atomicity:** failure rolls back everything (via undo information).
- **Consistency:** constraints (§NOT NULL§, §UNIQUE§, §FK§, §CHECK§) keep data valid; business invariants beyond them are your responsibility.
- **Isolation:** how much concurrent transactions see of each other (levels below).
- **Durability:** a commit is acknowledged only after the **write-ahead log** reaches stable storage (fsync); data pages can be flushed later. Crash recovery replays (redo) committed work and undoes uncommitted work.

### Transaction basics 🔴
- **Autocommit** (default in most clients) wraps each statement in its own transaction; use explicit §BEGIN§/§COMMIT§ for multi-statement units.
- **Savepoints** allow partial rollback inside a transaction.
- PostgreSQL DDL is **transactional**; in MySQL DDL causes an **implicit commit**.
- Keep transactions **short**: they hold locks and snapshots.

### Anomalies and isolation levels (SQL standard) 🔴
| Level | Dirty read | Non-repeatable read | Phantom |
|---|---|---|---|
| READ UNCOMMITTED | possible | possible | possible |
| READ COMMITTED | ❌ | possible | possible |
| REPEATABLE READ | ❌ | ❌ | possible (per standard) |
| SERIALIZABLE | ❌ | ❌ | ❌ |
The standard describes **minimum** guarantees; engines implement them differently.

### Real behaviour (very commonly asked) 🔴
| | PostgreSQL | MySQL InnoDB |
|---|---|---|
| Default | **READ COMMITTED** | **REPEATABLE READ** |
| READ COMMITTED | snapshot **per statement** | snapshot per statement |
| REPEATABLE READ | **snapshot isolation**: one snapshot per transaction; no dirty/non-repeatable/**phantom**; conflicting updates fail with a **serialization error** (retry); **write skew still possible** | snapshot for plain reads; locking reads/updates use **latest committed + next-key locks** (prevents phantoms for locked ranges); a read-modify-write done as SELECT then UPDATE with a computed value can still lose updates |
| SERIALIZABLE | **SSI**: detects dangerous dependency patterns, aborts with serialization failure (retry) | plain SELECTs become locking reads (shared locks) |
| Dirty reads | never (READ UNCOMMITTED behaves as READ COMMITTED) | possible at READ UNCOMMITTED |
Oracle and SQL Server default to READ COMMITTED (SQL Server optionally uses row versioning, RCSI).

### MVCC 🔴
Each write creates a **new row version**; readers use a **snapshot** of committed versions, so **readers don't block writers and writers don't block readers**; writers still conflict with writers on the same row.
- **PostgreSQL:** old versions stay in the table (§xmin/xmax§) until **VACUUM** removes them (bloat if long transactions block cleanup).
- **InnoDB:** old versions live in the **undo log**; long transactions grow the history list and slow purge.

### Locks 🔴
- **Modes:** shared (S, read) and exclusive (X, write); intent locks at table level.
- **Granularity:** row (normal), table, and in InnoDB **gap/next-key locks** under REPEATABLE READ to block phantoms.
- **Explicit locking reads:** §SELECT … FOR UPDATE§ (exclusive), §FOR SHARE§ / §LOCK IN SHARE MODE§ (shared), with §NOWAIT§ (fail immediately) or §SKIP LOCKED§ (skip locked rows; PG 9.5+, MySQL 8.0+).
- **Lock waits** time out (§innodb_lock_wait_timeout§ default 50 s; PG §lock_timeout§ configurable).
- **Locks without an index:** InnoDB locks every row it scans, so an unindexed predicate can lock far more rows (even the whole table) than intended.

### Deadlocks 🔴
Two or more transactions wait on each other in a cycle. The database **detects** it and **aborts one victim** (MySQL error 1213; PostgreSQL SQLSTATE 40P01). Prevention: **consistent lock/update order** (e.g. by id), **short transactions**, **proper indexes** (fewer locks), lower isolation where safe, **retry** on deadlock.

### Concurrency control patterns 🔴
| Problem | Preferred fix |
|---|---|
| Counter / stock decrement | **atomic update**: §UPDATE … SET qty = qty - 1 WHERE id = ? AND qty >= 1§ (check rows affected) |
| Lost update on entities | **optimistic version** column §WHERE id=? AND version=?§ + retry |
| Hot row contention / need to read-then-decide | **pessimistic** §SELECT … FOR UPDATE§ in a short transaction |
| Uniqueness / "check then insert" | **unique constraint** + upsert/handle violation |
| Invariant across rows (write skew) | **SERIALIZABLE** (with retry) or lock the guarding row / constraint |
| Job queue with many workers | §SELECT … FOR UPDATE SKIP LOCKED§ |
| Retried requests | **idempotency key** with a unique constraint |

### Durability, replication, long transactions 🟡
- **WAL/redo log** is written sequentially and flushed at commit; **group commit** batches fsyncs. Settings like PostgreSQL §synchronous_commit=off§ or InnoDB §innodb_flush_log_at_trx_commit≠1§ trade durability for speed.
- **Replication:** async replicas lag (stale reads, read-your-writes issues); sync replication waits for acknowledgement (latency, availability cost).
- **Long transactions are harmful:** hold locks, hold old snapshots (bloat/undo growth), block DDL, exhaust connections.

### Distributed concerns 🟡
Across services use **sagas/outbox**, not distributed ACID; within a database use constraints and idempotency to make retries safe.`
        },
        {
            no: 4, id: "internals", title: "Internal working (under the hood)", view: "full", type: "md",
            body: `### How a commit becomes durable (WAL) 🔴
~~~
 UPDATE -> modify page in memory (buffer pool) + append log record to WAL/redo log (sequential)
 COMMIT -> flush WAL to disk (fsync)  -> acknowledge client          <- durability point
 later  -> checkpoint writes dirty data pages to disk in the background
 crash  -> recovery: REDO committed changes from the log, UNDO uncommitted ones
~~~
The log is sequential (fast); data pages are written lazily. That's why commits are cheap but fsync latency matters.

### MVCC snapshot visibility 🔴
~~~
 row versions:   v1 (created by tx 10, deleted by tx 20)   v2 (created by tx 20)
 reader with snapshot taken after tx 15 committed but before tx 20 committed:
      sees v1  (created before snapshot, delete not yet visible)
 reader with a later snapshot: sees v2
 READ COMMITTED: new snapshot for EVERY statement
 REPEATABLE READ (PG/InnoDB): one snapshot for the WHOLE transaction (taken at first statement)
~~~

### PostgreSQL vs InnoDB version storage 🟡
~~~
 PostgreSQL: UPDATE writes a NEW tuple in the heap; old tuple stays (dead) until VACUUM
 InnoDB:     UPDATE changes the row in place; previous version kept in the UNDO log for readers/rollback
~~~

### The lost update 🔴
~~~
 T1: SELECT qty (=5)                T2: SELECT qty (=5)
 T1: UPDATE qty = 5 - 1 (=4)
                                    T2: UPDATE qty = 5 - 1 (=4)     <- should be 3
 fix: UPDATE stock SET qty = qty - 1 WHERE id=1 AND qty >= 1       (atomic, evaluated on the current row)
      or SELECT ... FOR UPDATE, or version check, or REPEATABLE READ in PG (second UPDATE fails -> retry)
~~~

### Write skew 🔴
~~~
 rule: at least one doctor must remain on call.  Alice and Bob both on call.
 T1: SELECT count(on_call)=2 -> OK to leave          T2: SELECT count(on_call)=2 -> OK to leave
 T1: UPDATE alice off                                T2: UPDATE bob off        -> 0 doctors on call!
 snapshot isolation allows it (different rows updated). Fix: SERIALIZABLE (SSI) with retry, or lock the guard row / use a constraint.
~~~

### InnoDB next-key (gap) locks 🟡
~~~
 index values: 10, 20, 30      REPEATABLE READ: SELECT * FROM t WHERE k BETWEEN 15 AND 25 FOR UPDATE
 locks the records AND the GAPS around them (10-20, 20-30) -> blocks concurrent INSERT of 18 or 22  (prevents phantoms)
 side effect: unexpected lock waits/deadlocks between inserts into the same gap
~~~

### A classic deadlock 🔴
~~~
 T1: UPDATE accounts SET ... WHERE id = 1;       T2: UPDATE accounts SET ... WHERE id = 2;
 T1: UPDATE accounts SET ... WHERE id = 2;  (waits for T2)
                                                 T2: UPDATE accounts SET ... WHERE id = 1;  (waits for T1)  -> cycle
 DB detects the cycle -> aborts one (victim) with a deadlock error -> application must retry the whole transaction
 fix: always update in the same order (e.g. ascending id)
~~~

### SKIP LOCKED queue 🟡
~~~sql
 BEGIN;
 SELECT id, payload FROM jobs WHERE status='READY' ORDER BY id LIMIT 10 FOR UPDATE SKIP LOCKED;
 -- process; UPDATE jobs SET status='DONE' ...; COMMIT;
~~~
Workers each lock different rows; locked rows are skipped instead of waited on, so no double processing and no contention queue.

### Serializable (SSI) in PostgreSQL 🟢
Tracks read-write dependencies between concurrent transactions; if it finds a dangerous cycle (the pattern behind write skew) it aborts one with SQLSTATE 40001 ("could not serialize access"). Applications must **retry**.

### Snapshot timing gotchas 🟡
- PG REPEATABLE READ takes the snapshot at the **first statement**, not at §BEGIN§.
- InnoDB consistent reads use the snapshot, but §UPDATE§/§DELETE§/§SELECT … FOR UPDATE§ see the **latest committed** data (hence its distinctive lost-update/phantom-like behaviours).`
        },
        {
            no: 5, id: "comparisons", title: "Comparison tables", view: "full", type: "md",
            body: `### Isolation levels 🔴
| Level | Prevents | Typical cost | **Use** |
|---|---|---|---|
| READ UNCOMMITTED | nothing | lowest | almost never |
| READ COMMITTED | dirty reads | low | default for many OLTP apps (PG) |
| REPEATABLE READ | + non-repeatable reads (PG: + phantoms) | medium | consistent multi-statement reads, reports |
| SERIALIZABLE | all anomalies incl. write skew | highest (aborts/locks) | strict invariants; always retry |

### PostgreSQL vs MySQL InnoDB 🔴
| | PostgreSQL | MySQL InnoDB |
|---|---|---|
| Default | READ COMMITTED | REPEATABLE READ |
| RR phantoms | prevented (snapshot) | prevented for locking reads via next-key locks |
| Conflict on concurrent update at RR | **error 40001: retry** | waits for lock, then updates latest row |
| SERIALIZABLE | SSI (aborts) | locking reads |
| Old versions | dead tuples + VACUUM | undo log + purge |
| Gap locks | no | yes (RR) |

### Optimistic vs pessimistic locking 🔴
| | Optimistic (version column) | Pessimistic (§FOR UPDATE§) |
|---|---|---|
| Locks held | none until write | during the transaction |
| Conflict | detected at update → retry | others **wait** |
| Throughput | high when conflicts rare | lower, serialises hot rows |
| Deadlock risk | none | yes |
| **Choose** | most entities, low contention | hot rows, short critical sections |

### FOR UPDATE vs FOR SHARE vs NOWAIT vs SKIP LOCKED 🔴
| Clause | Behaviour |
|---|---|
| §FOR UPDATE§ | exclusive lock; blocks other writers/lockers |
| §FOR SHARE§ | shared lock; blocks writers, allows other sharers |
| §NOWAIT§ | error immediately if a row is locked |
| §SKIP LOCKED§ | silently skip locked rows (queues) |

### Atomic update vs read-modify-write 🔴
| | §UPDATE … SET qty = qty - 1 WHERE qty >= 1§ | SELECT then UPDATE with computed value |
|---|---|---|
| Atomic | ✅ | ❌ (race) |
| Needs explicit lock | no | yes (§FOR UPDATE§) |
| Result check | rows affected | n/a |
| **Choose** | counters/stock | complex logic needing the row |

### Row-level vs table-level locks 🟡
| | Row | Table |
|---|---|---|
| Concurrency | high | low |
| Overhead | more lock memory | cheap |
| Used for | DML | DDL, explicit §LOCK TABLE§, lock escalation (SQL Server) |

### Synchronous vs asynchronous replication 🟡
| | Sync | Async |
|---|---|---|
| Data loss on failover | none (acked) | possible (lag) |
| Write latency | higher | low |
| Replica reads | fresh | may be stale |
| **Use** | critical data | read scaling, DR |

### Sagas vs distributed (2PC) transactions 🟢
| | Saga / outbox | 2PC |
|---|---|---|
| Atomicity | eventual via compensation | atomic |
| Availability | high | blocked by coordinator/participant failure |
| Complexity | compensation logic | XA infrastructure |`
        },
        {
            no: 6, id: "rules", title: "Rules and facts to memorise", view: "full", type: "md",
            body: `### Critical 🔴
- **ACID:** atomic, consistent, isolated, durable. Durability = WAL flushed at commit.
- **Defaults:** PostgreSQL **READ COMMITTED**, MySQL InnoDB **REPEATABLE READ**, Oracle/SQL Server READ COMMITTED.
- **PostgreSQL REPEATABLE READ = snapshot isolation:** no phantoms, but **write skew** is possible; conflicts raise a **serialization error to retry**.
- **PostgreSQL SERIALIZABLE = SSI;** always retry on SQLSTATE §40001§.
- **READ UNCOMMITTED in PostgreSQL behaves as READ COMMITTED** (no dirty reads).
- **MVCC: readers don't block writers; writers don't block readers.**
- **Lost update fix:** atomic §UPDATE … SET x = x + ?§, optimistic version, or §FOR UPDATE§.
- **Deadlock handling:** the DB aborts a victim: **retry the whole transaction**; prevent with consistent ordering and short transactions.
- **Unique constraints, not check-then-insert,** guarantee uniqueness.
- **Keep transactions short;** no network calls or user think-time inside.
- **Index your predicates:** unindexed updates/locking reads lock far more rows in InnoDB.
- **Never assume the textbook:** check the actual engine behaviour for the isolation level.
- **DDL: transactional in PostgreSQL, implicit commit in MySQL.**

### Important 🟡
- §SKIP LOCKED§ (PG 9.5+, MySQL 8.0+) for work queues; §NOWAIT§ to fail fast.
- InnoDB lock wait timeout default **50 s**; deadlock detection is on by default.
- InnoDB gap locks exist only at REPEATABLE READ (and some SERIALIZABLE cases); READ COMMITTED mostly avoids them.
- Long transactions cause **bloat** (PostgreSQL), **undo growth** (InnoDB), blocked DDL, and pool exhaustion.
- §COMMIT§ on a failed transaction in PostgreSQL silently becomes §ROLLBACK§ once an error occurred in it.
- Replication lag breaks read-your-writes: route recent writers to the primary.
- §SELECT … FOR UPDATE§ outside a transaction (autocommit) releases the lock immediately: pointless.
- Isolation level is per transaction/session, set before the first statement.
- Counters hot-spotting on one row: shard counters or batch.

### Good to know 🟢
- Two-phase locking (2PL) engines (SQL Server default, MySQL SERIALIZABLE) block readers; MVCC engines don't.
- Snapshot Isolation anomalies: write skew, read-only transaction anomaly.
- Advisory locks (PostgreSQL §pg_advisory_lock§, MySQL §GET_LOCK§) for application-level mutual exclusion.
- Savepoints let you retry a failed step without aborting the whole transaction (PostgreSQL requires a savepoint to continue after an error).`
        },
        {
            no: 7, id: "complexity", title: "Complexity and performance", view: "full", type: "md",
            body: `### Cost model 🔴
| Cost | Driver | Implication |
|---|---|---|
| Commit latency | WAL fsync | dominates tiny transactions; group commit helps |
| Lock wait time | contention on hot rows/gaps | latency spikes, timeouts |
| Retry cost | serialization/deadlock aborts | wasted work; need idempotent retry |
| MVCC overhead | version storage, vacuum/purge | long transactions inflate it |
| Higher isolation | more locks/aborts/tracking | lower throughput |
| Connection held | transaction duration | pool exhaustion |

### Backend view 🟡
| Dimension | What drives it |
|---|---|
| **Latency** | commit fsync, lock waits, lock-holding I/O inside transactions |
| **Throughput** | contention on hot rows, isolation level, number of locks |
| **Memory/disk** | undo/dead tuples from long transactions, WAL volume |
| **Availability** | deadlocks, lock timeouts, blocking DDL, replication lag |
| **Correctness** | anomalies from too-low isolation; rarely needed high isolation costs more |

### Tuning rules 🟡
- Do the minimum inside a transaction; read/prepare outside, write inside.
- Prefer **atomic statements** over read-modify-write loops.
- Use the **lowest isolation that is correct**; add targeted locks/constraints instead of blanket SERIALIZABLE.
- Order updates consistently; batch carefully (large batches hold locks long).
- Index to narrow locked ranges; avoid scanning updates.
- Retry deadlocks/serialization failures with backoff.
- Split hot counters; use queues for contention-heavy workloads.
- Monitor lock waits, long-running transactions, replication lag, deadlock logs.`
        },
        {
            no: 8, id: "code", title: "Code cheat sheet", view: "full", type: "md",
            body: `### 1. Transaction with rollback 🔴
~~~sql
BEGIN;
UPDATE accounts SET balance = balance - 100 WHERE id = 1 AND balance >= 100;   -- check rows affected = 1
UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;                                                                         -- or ROLLBACK on any failure
~~~

### 2. Atomic stock decrement (no race) 🔴
~~~sql
UPDATE inventory SET qty = qty - :n WHERE sku = :sku AND qty >= :n;
-- rows affected = 0  ->  out of stock (no oversell, no explicit lock needed)
-- safety net:  ALTER TABLE inventory ADD CONSTRAINT qty_nonneg CHECK (qty >= 0);
~~~

### 3. Pessimistic lock (read then decide) 🔴
~~~sql
BEGIN;
SELECT * FROM accounts WHERE id = :id FOR UPDATE;      -- blocks other writers of this row
-- application logic using the locked row
UPDATE accounts SET balance = :new WHERE id = :id;
COMMIT;                                                -- keep this transaction SHORT
~~~

### 4. Optimistic locking 🔴
~~~sql
UPDATE products SET price = :p, version = version + 1
WHERE id = :id AND version = :expected_version;        -- 0 rows affected => someone else changed it: retry/refuse
~~~
~~~java
@Version private long version;       // JPA does the same check and throws OptimisticLockException
~~~

### 5. Setting the isolation level 🟡
~~~sql
BEGIN ISOLATION LEVEL SERIALIZABLE;                    -- PostgreSQL: handle SQLSTATE 40001 with retry
-- MySQL: SET TRANSACTION ISOLATION LEVEL REPEATABLE READ;  (before the transaction starts)
~~~

### 6. Retry loop for deadlocks / serialization failures 🔴
~~~java
for (int attempt = 1; ; attempt++) {
    try { return tx.execute(this::doWork); }                       // whole transaction, from the start
    catch (DeadlockLoserDataAccessException | CannotSerializeTransactionException e) {
        if (attempt >= 3) throw e;
        Thread.sleep(backoffWithJitter(attempt));
    }
}
~~~
Retry the **entire transaction**, and make the work idempotent.

### 7. Consistent ordering to avoid deadlocks 🔴
~~~sql
-- transfer between a and b: always touch the lower id first
SELECT id FROM accounts WHERE id IN (:a, :b) ORDER BY id FOR UPDATE;
~~~

### 8. Job queue with SKIP LOCKED 🟡
~~~sql
BEGIN;
SELECT id, payload FROM jobs WHERE status = 'READY' ORDER BY id LIMIT 10 FOR UPDATE SKIP LOCKED;
-- mark and process them, then:
UPDATE jobs SET status = 'DONE' WHERE id IN (...);
COMMIT;
~~~

### 9. Idempotent insert with a unique key 🔴
~~~sql
INSERT INTO payments (idempotency_key, order_id, amount) VALUES (:k, :o, :a)
ON CONFLICT (idempotency_key) DO NOTHING;               -- MySQL: INSERT IGNORE / ON DUPLICATE KEY UPDATE
-- 0 rows inserted => already processed: return the stored result
~~~

### 10. Savepoint to recover from a failed step 🟡
~~~sql
BEGIN;
SAVEPOINT s1;
INSERT INTO audit(...) VALUES (...);          -- may fail
ROLLBACK TO SAVEPOINT s1;                     -- continue the transaction without the audit row
COMMIT;
~~~

### 11. Diagnosing blocking 🔴
~~~sql
-- PostgreSQL: who is waiting and who blocks them
SELECT pid, state, wait_event_type, query_start, query FROM pg_stat_activity WHERE state <> 'idle';
SELECT pg_blocking_pids(:pid);
-- MySQL: SHOW ENGINE INNODB STATUS (LATEST DETECTED DEADLOCK);  SELECT * FROM sys.innodb_lock_waits;
~~~`
        },
        {
            no: 9, id: "questions", title: "Common interview questions", view: "full", type: "qa",
            groups: [
                {
                    title: "Level 1: Fundamentals",
                    items: [
                        { q: "Explain ACID.", a: "Atomicity: all or nothing. Consistency: transactions move the database between valid states (constraints). Isolation: concurrent transactions don't see each other's partial work, to a configurable degree. Durability: committed data survives crashes via the write-ahead log flushed at commit.", follow: ["Which property do isolation levels tune?", "How is durability implemented?"] },
                        { q: "What are dirty, non-repeatable and phantom reads?", a: "Dirty read: reading another transaction's uncommitted data. Non-repeatable read: re-reading a row gives a different value after another transaction committed. Phantom read: re-running a range query returns different rows because of committed inserts/deletes.", follow: ["Which levels prevent each?"] },
                        { q: "What are the isolation levels?", a: "READ UNCOMMITTED, READ COMMITTED, REPEATABLE READ, SERIALIZABLE, each preventing more anomalies at higher cost. Real engines implement them differently from the textbook table.", follow: ["Defaults in PostgreSQL and MySQL?"] },
                        { q: "What is a deadlock?", a: "Transactions waiting on each other's locks in a cycle. The database detects it and aborts one transaction (the victim) with a deadlock error; the application must retry. Prevent with consistent lock ordering and short transactions.", follow: ["How do you detect them?"] },
                        { q: "What is MVCC?", a: "Multi-version concurrency control: writes create new row versions and readers use a snapshot, so readers don't block writers and vice versa. Old versions are cleaned up later (PostgreSQL VACUUM, InnoDB undo purge).", follow: ["What problem do long transactions cause?"] },
                        { q: "Optimistic vs pessimistic locking?", a: "Optimistic: no locks; check a version column at update time and retry on conflict: good for low contention. Pessimistic: lock rows with §SELECT … FOR UPDATE§ so others wait: good for hot rows but reduces concurrency and risks deadlocks.", follow: ["Which would you use for inventory?"] }
                    ]
                },
                {
                    title: "Level 2: Intermediate",
                    items: [
                        { q: "What are the default isolation levels of PostgreSQL and MySQL and how do they differ in practice?", a: "PostgreSQL defaults to READ COMMITTED (new snapshot per statement); its REPEATABLE READ is snapshot isolation (no phantoms, write skew possible, conflicts error out for retry). MySQL InnoDB defaults to REPEATABLE READ: plain reads use a snapshot, while locking reads/updates see the latest data and use next-key locks.", follow: ["Does READ UNCOMMITTED exist in PG?"] },
                        { q: "How do you prevent two users buying the last item?", a: "Use an atomic conditional update (§UPDATE … SET qty = qty-1 WHERE sku=? AND qty>=1§, check rows affected) with a §CHECK (qty>=0)§ safety net; or lock the row (§FOR UPDATE§), or optimistic versioning. JVM locks don't work across servers, so enforce it in the database.", follow: ["How do you handle retries?"] },
                        { q: "What is a lost update and how do you prevent it?", a: "Two read-modify-write cycles overwrite each other (both read 5, both write 4). Prevent with atomic updates, optimistic version checks, pessimistic locks, or an isolation level that detects the conflict (PG REPEATABLE READ errors out).", follow: ["Why can InnoDB RR still lose updates?"] },
                        { q: "How do you avoid deadlocks?", a: "Acquire locks/update rows in a consistent order, keep transactions short, avoid user interaction inside them, use proper indexes so fewer rows are locked, avoid unnecessary locking reads, and retry deadlock victims.", follow: ["How do you find the cause after the fact?"] },
                        { q: "SELECT FOR UPDATE: what does it do and when would you use it?", a: "It locks the selected rows exclusively until the transaction ends, so others can't update/lock them. Use it for read-then-decide logic on hot rows in a short transaction. §NOWAIT§ fails fast; §SKIP LOCKED§ skips locked rows (queues).", follow: ["What happens without an index on the predicate?"] },
                        { q: "Why are long transactions bad?", a: "They hold locks (blocking others), keep old snapshots alive (bloat in PostgreSQL, undo growth in InnoDB), block DDL, tie up connections and increase deadlock/conflict probability. Keep them short and do slow work outside.", follow: ["How would you find them?"] }
                    ]
                },
                {
                    title: "Level 3: Advanced",
                    items: [
                        { q: "What is write skew and how do you prevent it?", a: "Two concurrent transactions read overlapping data, each updates a different row based on it, and the combination violates an invariant (both doctors go off call). Snapshot isolation allows it. Prevent with SERIALIZABLE (PostgreSQL SSI, with retry), explicit locking of the guarding rows, or constraints that encode the invariant.", follow: ["Does PG REPEATABLE READ prevent it?"] },
                        { q: "Explain how PostgreSQL and InnoDB implement MVCC differently.", a: "PostgreSQL appends new tuple versions to the heap (xmin/xmax) and relies on VACUUM to reclaim dead tuples; InnoDB updates in place and keeps previous versions in the undo log, purging them in the background. Consequences: PG bloat and vacuum tuning; InnoDB history list length and long-transaction undo growth.", follow: ["How does each handle rollback?"] },
                        { q: "What are gap locks and next-key locks?", a: "InnoDB at REPEATABLE READ locks index records plus the gaps between them during locking reads/range updates to prevent phantom inserts. Side effects: unexpected blocking of inserts and deadlocks between inserters. READ COMMITTED largely avoids gap locks.", follow: ["How does an unindexed predicate change locking?"] },
                        { q: "How does a database guarantee durability?", a: "Write-ahead logging: log records are appended sequentially and fsynced before acknowledging the commit; data pages are flushed lazily at checkpoints. After a crash, recovery redoes committed changes and undoes uncommitted ones. Relaxing flush settings trades durability for speed.", follow: ["What is group commit?"] },
                        { q: "How do you implement a safe job queue in SQL?", a: "Workers run §SELECT … FOR UPDATE SKIP LOCKED LIMIT n§ in a transaction, process or mark the rows, and commit; locked rows are skipped, so no double processing and no waiting. Add status/attempt columns, visibility timeouts and a dead-letter state.", follow: ["How do you handle worker crashes?"] },
                        { q: "How should the application handle serialization failures and deadlocks?", a: "Treat them as expected: catch the specific SQLSTATE/exception (PG 40001/40P01, MySQL 1213), retry the entire transaction with backoff and jitter, keep the work idempotent, and cap attempts. Never retry only the failed statement.", follow: ["Where should retries live relative to @Transactional?"] },
                        { q: "REPEATABLE READ in MySQL vs PostgreSQL for a read-modify-write.", a: "In PostgreSQL the second concurrent updater of the same row fails with a serialization error (retry). In InnoDB, UPDATE reads the latest committed row, so an atomic §SET x = x + 1§ works, but SELECT-then-UPDATE with a computed value can overwrite another's change. Use atomic updates or explicit locks.", follow: ["How would you test this?"] }
                    ]
                },
                {
                    title: "Level 4: Scenario-based",
                    items: [
                        { q: "Two orders both pass the stock check and oversell.", a: "Check-then-act race. Replace with an atomic conditional update (check rows affected), or lock the row with FOR UPDATE, or use optimistic versioning; add a CHECK (qty >= 0) constraint. Return a clean 'sold out' to the loser and make requests idempotent.", follow: ["Which would you choose and why?"] },
                        { q: "Production shows frequent deadlock errors.", a: "Get the deadlock report (InnoDB status/PG log). Typically two code paths update the same rows in different orders or gap locks collide on inserts. Standardise ordering, shorten transactions, index the predicates, consider READ COMMITTED, and add retries.", follow: ["How do you prove the fix?"] },
                        { q: "A report running for 40 minutes slows the whole database.", a: "Long snapshots prevent cleanup (bloat/undo), long scans compete for I/O and locks. Run reports on a replica or warehouse, use shorter queries/materialised views, or set statement/transaction timeouts.", follow: ["What about replication lag?"] },
                        { q: "After a write, the next page load shows old data.", a: "Reading from an async replica that lags. Use read-your-writes routing (read from the primary for a short window or by session/token), or wait for the replica LSN/GTID.", follow: ["What are the trade-offs?"] }
                    ]
                }
            ]
        },
        {
            no: 10, id: "scenarios", title: "Scenario-based engineering problems", view: "full", type: "scenarios",
            items: [
                {
                    title: "Oversold inventory under concurrent checkouts",
                    body: `**Problem:** stock goes negative or more orders are confirmed than units exist.

**Possible causes**
- Read stock, check in application, then update (check-then-act race).
- JVM-level locks across multiple instances; no database constraint.

**Investigation**
- Reproduce with parallel requests; inspect SQL (SELECT then UPDATE); verify there is no §CHECK§ or atomic condition.

**Solutions**
- §UPDATE … SET qty = qty - n WHERE qty >= n§ and check rows affected; §FOR UPDATE§ if you must read first; optimistic versioning; a §CHECK (qty >= 0)§ guard; idempotency keys for retries.

**Trade-offs:** atomic update is simplest but limited to single-row logic; pessimistic locks serialise hot SKUs; optimistic needs retries.`
                },
                {
                    title: "Intermittent deadlock errors in production",
                    body: `**Problem:** requests fail with deadlock errors (MySQL 1213 / PostgreSQL 40P01), mostly under load.

**Possible causes**
- Inconsistent update order across code paths.
- Gap locks from range updates/inserts at REPEATABLE READ (InnoDB).
- Missing indexes causing many rows to be locked.
- Long transactions holding locks.

**Investigation**
- §SHOW ENGINE INNODB STATUS§ (LATEST DETECTED DEADLOCK) or the PostgreSQL log; map the two statements to code paths.

**Solutions**
- Consistent ordering (sort ids), index the predicates, shorten/split transactions, use READ COMMITTED where safe, retry victims with backoff.

**Trade-offs:** lower isolation relaxes guarantees; retries need idempotent logic.`
                },
                {
                    title: "A long-running transaction is blocking everything",
                    body: `**Problem:** writes queue up; connection pool exhausted; DDL hangs.

**Possible causes**
- Transaction left open (application bug, slow external call, debugger session); idle in transaction.
- Large batch holding locks; report on the primary.

**Investigation**
- §pg_stat_activity§ (state = 'idle in transaction', old §xact_start§) or §information_schema.innodb_trx§; find blockers (§pg_blocking_pids§).

**Solutions**
- Terminate the offender; fix the code path (no remote calls inside transactions, always commit/rollback); set §idle_in_transaction_session_timeout§ / statement timeouts; batch in small chunks.

**Trade-offs:** timeouts can kill legitimate long work; design long jobs as chunked idempotent steps.`
                },
                {
                    title: "Duplicate rows despite 'check before insert'",
                    body: `**Problem:** duplicate payments/users appear under concurrency or retries.

**Possible causes**
- SELECT-then-INSERT race; retries without idempotency; missing unique constraint.

**Investigation**
- Find duplicates by key; correlate request logs for concurrent/retried calls.

**Solutions**
- Unique constraint on the business key or idempotency key; atomic upsert/§ON CONFLICT DO NOTHING§; return the previous result on conflict.

**Trade-offs:** constraints require data cleanup first; handling conflicts adds code paths, but they are the only reliable guarantee.`
                },
                {
                    title: "Stale reads right after a write",
                    body: `**Problem:** user updates profile; the next request shows old data.

**Possible causes**
- Reads routed to an asynchronous replica with lag; cache not invalidated.
- READ COMMITTED vs expectation across multiple statements/connections.

**Investigation**
- Compare primary and replica data/LSN; check replication lag metrics and routing rules.

**Solutions**
- Read-your-writes: route recent writers/the same session to the primary for a window, or require replica to reach the write's LSN/GTID; invalidate caches after commit.

**Trade-offs:** more load on the primary; session stickiness complexity.`
                },
                {
                    title: "Multiple workers process the same queue item",
                    body: `**Problem:** duplicate processing of jobs stored in a table.

**Possible causes**
- Workers select 'READY' rows without locking, then mark them later; or a crashed worker leaves rows stuck.

**Investigation**
- Check the claim query and status transitions; look for rows claimed by multiple workers.

**Solutions**
- Claim atomically with §FOR UPDATE SKIP LOCKED§ (or a conditional update returning claimed ids); add attempt counters, visibility timeouts and dead-letter handling; make processing idempotent.

**Trade-offs:** a DB queue is simple but limited in throughput versus a message broker; SKIP LOCKED doesn't guarantee ordering.`
                }
            ]
        },
        {
            no: 11, id: "mistakes", title: "Common mistakes and misconceptions", view: "full", type: "md",
            body: `| ⚠️ Mistake / misconception | ✅ Correct understanding |
|---|---|
| "REPEATABLE READ means the same everywhere." | PG = snapshot isolation (no phantoms, write skew possible); InnoDB mixes snapshot reads with latest-row locking reads. |
| "SERIALIZABLE is the safe default." | It costs throughput and requires retries; use targeted fixes first. |
| "Readers block writers." | Not under MVCC; they don't. |
| "Higher isolation prevents lost updates automatically." | Depends on the engine; use atomic updates/locks/versions explicitly. |
| "Check stock then update is fine inside a transaction." | Still racy at READ COMMITTED; use atomic update or locks. |
| "Application locks (synchronized) protect the database." | They don't span servers. |
| "A deadlock means a bug in the database." | It's expected under contention: retry the transaction. |
| "Retry only the failing statement." | Retry the entire transaction. |
| "FOR UPDATE in autocommit works." | The lock is released immediately; you need a transaction. |
| "Indexes don't affect locking." | In InnoDB unindexed predicates lock many more rows. |
| "Long transactions are harmless if they are read-only." | They hold snapshots (bloat/undo) and block cleanup. |
| "READ UNCOMMITTED in PostgreSQL allows dirty reads." | It behaves as READ COMMITTED. |
| "DDL can always be rolled back." | PostgreSQL yes; MySQL implicit commit. |
| "Replicas are always up to date." | Async replicas lag; reads can be stale. |
| "Interview mistake: reciting the isolation table only." | Describe real engine behaviour and a concrete race with its fix. |`
        },
        {
            no: 12, id: "framework", title: "Interview answer framework", view: "full", type: "md",
            body: `### Structure for concurrency questions
**Show the race → Name the guarantee needed → Pick the cheapest mechanism → Handle failure/retry → Trade-offs**

Always show the **interleaving** (two transactions, step by step) before the fix.

### Example: "Two users try to buy the last item. How do you prevent overselling?"
**⛔ Weak answer**
> "I'd use a transaction and maybe SERIALIZABLE isolation."

Why weak: a transaction alone doesn't prevent it at READ COMMITTED; no concrete mechanism or retry/failure story.

**✅ Strong answer**
> "The bug is check-then-act: both read quantity 1, both decide to sell, both decrement. Wrapping it in a transaction at READ COMMITTED doesn't fix that. The simplest correct fix is an atomic conditional update: §UPDATE inventory SET qty = qty - 1 WHERE sku = ? AND qty >= 1§ and check that one row was affected; a zero means sold out. I'd add a §CHECK (qty >= 0)§ as a safety net. If I must read the row and apply complex logic, I'd use §SELECT … FOR UPDATE§ in a short transaction, or optimistic versioning with retry. A JVM lock won't work across multiple servers, so the guarantee must live in the database. I'd also make the order creation idempotent with a unique key so retries can't double-sell."

### Concept answers
**Definition → mechanism (MVCC/locks) → anomaly it prevents → engine difference → cost.** Mention PostgreSQL vs MySQL where the answer differs.

### Avoid rambling
One concrete race, one fix, one trade-off, then stop.`
        },
        {
            no: 13, id: "usecases", title: "Real-world engineering use cases", view: "full", type: "md",
            body: `### Backend use cases 🔴
- **Payments/transfers:** atomic multi-row updates with ordering and idempotency keys.
- **Inventory and bookings:** atomic conditional updates, reservation rows with TTL, unique constraints.
- **Counters/quotas:** atomic increments, sharded counters for hot rows.
- **Idempotent APIs:** unique keys + upserts so retries are safe.

### Production use cases 🟡
- **Job queues** with §SKIP LOCKED§; leader election/locks via advisory locks.
- **Safe migrations:** short lock times, online DDL, avoiding long transactions.
- **Incident response:** find blockers, deadlock graphs, long transactions, replication lag.

### Architectural use cases 🟡
- Outbox pattern: write business row and event in one transaction; relay asynchronously.
- Read replicas with read-your-writes routing; CQRS read models.
- Sagas instead of distributed transactions across services.

### Performance use cases 🟡
- Short transactions, batching in chunks, right isolation level, indexes to narrow locks, splitting hot rows.

### Failure scenarios ⚠️
- Lost updates, write skew breaking invariants, deadlock storms, bloat from long transactions, stale reads from replicas, duplicate processing in queues, blocking DDL during peak traffic.`
        },
        {
            no: 14, id: "quick", title: "Quick revision (5-10 minutes)", view: "quick", type: "md",
            body: `### ⚡ ACID
Atomic (rollback), Consistent (constraints), Isolated (levels), Durable (WAL fsync at commit; redo/undo recovery).

### ⚡ Anomalies
Dirty read · non-repeatable read · phantom · **lost update** · **write skew**.

### ⚡ Levels and defaults
RU < RC < RR < SERIALIZABLE. **PG default RC; MySQL default RR.** PG RR = snapshot isolation (no phantoms; write skew possible; conflicts → 40001 retry). PG SERIALIZABLE = SSI (retry). InnoDB RR: snapshot reads + latest-row locking reads + next-key locks. PG "READ UNCOMMITTED" = RC.

### ⚡ MVCC
Versions + snapshots; readers/writers don't block each other. PG: dead tuples + VACUUM. InnoDB: undo log + purge. Long transactions = bloat/undo growth.

### ⚡ Locks
Row S/X locks; gap/next-key (InnoDB RR); §FOR UPDATE§ / §FOR SHARE§ / §NOWAIT§ / §SKIP LOCKED§. Unindexed predicates lock more.

### ⚡ Deadlocks
Cycle of waits → DB aborts a victim → **retry whole transaction**. Prevent: consistent order, short transactions, indexes.

### ⚡ Patterns
Atomic conditional update (counters/stock) · optimistic version + retry · pessimistic FOR UPDATE for hot rows · unique constraint/upsert for uniqueness · SERIALIZABLE/lock guard for write skew · SKIP LOCKED queues · idempotency keys.

### ⚡ Operations
Keep transactions short · read-your-writes with replicas · online DDL · monitor long transactions, lock waits, replication lag.

### ⚡ Traps
check-then-act · JVM locks across servers · retrying a statement not the transaction · FOR UPDATE outside a transaction · assuming RR is the same everywhere · long transactions.

### 🎯 Critical questions
1. Explain isolation levels and defaults. 2. Prevent overselling. 3. Lost update vs write skew. 4. How does MVCC work? 5. Avoid deadlocks. 6. Optimistic vs pessimistic. 7. SKIP LOCKED queue.`
        },
        {
            no: 15, id: "onepage", title: "One-page ultra-quick revision", view: "quick", type: "md",
            body: `~~~
TRANSACTIONS, ISOLATION & LOCKING: ONE-PAGE SHEET
==============================================================================
ACID        Atomic (undo) | Consistent (constraints) | Isolated (levels) | Durable (WAL fsync at commit)
ANOMALIES   dirty read | non-repeatable read | phantom | lost update | write skew
LEVELS      RU / RC / RR / SERIALIZABLE (standard = minimum guarantees; engines differ)
            PostgreSQL: default RC | RR = snapshot isolation (no phantoms, write skew possible, conflict -> 40001 retry)
                        SERIALIZABLE = SSI (retry) | READ UNCOMMITTED behaves as RC
            MySQL InnoDB: default RR | snapshot for plain reads, latest row + next-key locks for locking reads/DML
MVCC        versions + snapshots | readers/writers don't block each other
            PG: dead tuples + VACUUM | InnoDB: undo log + purge | long transactions -> bloat/undo growth
LOCKS       row S/X | gap/next-key (InnoDB RR) | FOR UPDATE / FOR SHARE / NOWAIT / SKIP LOCKED
            unindexed predicate -> many more rows locked | lock wait timeout (InnoDB 50s)
DEADLOCK    cycle of waits -> DB aborts victim -> RETRY WHOLE TRANSACTION (1213 / 40P01)
            prevent: consistent order, short tx, indexes, lower isolation where safe

PATTERNS    stock/counter: UPDATE ... SET qty=qty-1 WHERE qty>=1 (check rows affected) + CHECK (qty>=0)
            entity edits: optimistic version (WHERE version=?) + retry
            hot row read-then-decide: SELECT FOR UPDATE, short tx
            uniqueness: UNIQUE constraint + upsert | write skew: SERIALIZABLE or lock guard row
            job queue: FOR UPDATE SKIP LOCKED | retries: idempotency key
DURABILITY  WAL sequential + fsync, checkpoint later, crash = redo committed / undo uncommitted
OPS         async replica lag -> read-your-writes | DDL: PG transactional, MySQL implicit commit

CRITICAL MISTAKES
  - check-then-act                  - JVM lock for a multi-server system
  - retry statement not transaction - FOR UPDATE outside a transaction
  - assuming RR identical in PG/MySQL - long/idle-in-transaction sessions
~~~`
        },
        {
            no: 18, id: "priority", title: "Topic priority", view: "full", type: "md",
            body: `### 🔴 P0: Must know
- ACID; anomalies; isolation levels and PG/MySQL defaults.
- Lost update and how to prevent it (atomic update, locks, versions).
- Optimistic vs pessimistic locking; §SELECT … FOR UPDATE§.
- Deadlocks: cause, prevention, retry.
- MVCC basics.

### 🟡 P1: Strongly recommended
- PG snapshot isolation vs InnoDB behaviour; write skew and SERIALIZABLE/SSI.
- §SKIP LOCKED§ queues, §NOWAIT§.
- Gap/next-key locks and index impact on locking.
- WAL/durability; replication lag and read-your-writes.
- Long transactions, idempotency and unique constraints.

### 🟢 P2: Advanced differentiators
- PG xmin/xmax/VACUUM vs InnoDB undo/purge internals.
- Two-phase locking vs MVCC engines; SSI internals.
- Advisory locks; lock-timeout/statement-timeout configuration.
- Sagas/outbox vs 2PC.

### ⚪ P3: Specialised
- Distributed SQL consistency (Spanner/CockroachDB), hybrid logical clocks.
- Isolation theory (Adya, anomalies catalogue), formal verification tools.
- Engine-specific tuning (flush settings, innodb_deadlock_detect, fillfactor).`
        }
    ],

    flashcards: [
        { q: "Explain ACID in one line each.", a: "Atomic: all or nothing. Consistent: valid state to valid state. Isolated: concurrent transactions don't interfere (per level). Durable: committed data survives crashes." },
        { q: "How is durability implemented?", a: "Write-ahead log appended and fsynced at commit; data pages flushed later; recovery redoes committed and undoes uncommitted work." },
        { q: "What is a dirty read?", a: "Reading data from another transaction that hasn't committed." },
        { q: "Non-repeatable read vs phantom read?", a: "Non-repeatable: same row changes between reads. Phantom: a range query returns different rows because of inserts/deletes." },
        { q: "What is a lost update?", a: "Two read-modify-write cycles overwrite each other, losing one change." },
        { q: "What is write skew?", a: "Two transactions read overlapping data and update different rows, jointly violating an invariant; allowed by snapshot isolation." },
        { q: "Default isolation levels of PostgreSQL and MySQL InnoDB?", a: "PostgreSQL READ COMMITTED; MySQL InnoDB REPEATABLE READ." },
        { q: "What is PostgreSQL REPEATABLE READ really?", a: "Snapshot isolation: one snapshot per transaction, no dirty/non-repeatable/phantom reads, write skew possible, conflicts raise serialization errors." },
        { q: "How does PostgreSQL SERIALIZABLE work?", a: "SSI: tracks dependencies and aborts transactions in dangerous cycles with SQLSTATE 40001; the app must retry." },
        { q: "Does READ UNCOMMITTED allow dirty reads in PostgreSQL?", a: "No. It behaves like READ COMMITTED." },
        { q: "What is MVCC?", a: "Multiple row versions and snapshots so readers and writers don't block each other." },
        { q: "How do PostgreSQL and InnoDB store old versions?", a: "PostgreSQL: dead tuples in the heap cleaned by VACUUM. InnoDB: undo log, purged in the background." },
        { q: "What do long transactions cause?", a: "Held locks, blocked cleanup (bloat/undo growth), blocked DDL and exhausted connections." },
        { q: "What does SELECT ... FOR UPDATE do?", a: "Locks the selected rows exclusively until the transaction ends." },
        { q: "NOWAIT vs SKIP LOCKED?", a: "NOWAIT errors immediately if a row is locked; SKIP LOCKED skips locked rows (work queues)." },
        { q: "What is a gap lock?", a: "An InnoDB lock on the space between index records (REPEATABLE READ) to block phantom inserts." },
        { q: "Why can an unindexed UPDATE be dangerous in InnoDB?", a: "It scans and locks many rows (potentially the whole table), increasing blocking and deadlocks." },
        { q: "How does a database handle a deadlock?", a: "It detects the cycle and aborts one transaction (victim); the application must retry the whole transaction." },
        { q: "How do you prevent deadlocks?", a: "Consistent lock/update order, short transactions, proper indexes, avoid unnecessary locking reads, retry." },
        { q: "How do you decrement stock safely?", a: "UPDATE ... SET qty = qty - n WHERE sku = ? AND qty >= n and check rows affected; add CHECK (qty >= 0)." },
        { q: "Optimistic locking in SQL?", a: "UPDATE ... WHERE id = ? AND version = ? (increment version); zero rows means a conflict: retry." },
        { q: "How do you make retried requests safe?", a: "Idempotency keys with a unique constraint and upsert; return the stored result on conflict." },
        { q: "How do you build a queue in SQL?", a: "SELECT ... FOR UPDATE SKIP LOCKED LIMIT n in a transaction, process, commit." },
        { q: "Why do replica reads break read-your-writes?", a: "Async replication lag: the replica may not yet have the write. Route recent writers to the primary." },
        { q: "Is DDL transactional?", a: "PostgreSQL: yes. MySQL: DDL causes an implicit commit." }
    ],

    checklist: {
        Beginner: [
            "I can explain ACID and what a transaction is.",
            "I know BEGIN/COMMIT/ROLLBACK and autocommit.",
            "I can name the isolation levels and the three classic anomalies.",
            "I know what a deadlock is."
        ],
        Intermediate: [
            "I can explain defaults for PostgreSQL and MySQL and how RR differs.",
            "I can prevent lost updates with atomic updates, versions or FOR UPDATE.",
            "I can explain MVCC and why readers don't block writers.",
            "I can design a retry strategy for deadlocks and serialization failures.",
            "I understand optimistic vs pessimistic locking trade-offs."
        ],
        "Interview-ready": [
            "I can explain write skew and fix it (SERIALIZABLE, lock, constraint).",
            "I can explain gap/next-key locks and how indexes affect locking.",
            "I can explain WAL, checkpointing and crash recovery at a high level.",
            "I can implement a SKIP LOCKED queue and idempotent writes.",
            "I can diagnose blocking and deadlocks from engine diagnostics."
        ],
        Strong: [
            "I can choose the minimal correct isolation/locking approach for a feature and justify it.",
            "I can design transaction boundaries and retries across an application stack.",
            "I can reason about replication lag, long transactions and bloat in production.",
            "I can compare database-level guarantees with distributed alternatives (outbox, sagas)."
        ]
    }
});
