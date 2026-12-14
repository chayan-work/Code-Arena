import { sheet } from "./util";

// Cheat sheet 2 of 2 for "Core Java: Multithreading & Concurrency".
// § = backtick, ~~~ = code fence. Facts are for Java 8+ unless a version is named.
export const javaConcurrencyUtils = sheet({
    id: "java-concurrency-utilities",
    module: "Core Java · Multithreading & Concurrency (2 of 2)",
    title: "Concurrency Utilities: Executors, CompletableFuture, Locks & Virtual Threads",
    blurb: "ThreadPoolExecutor and sizing, Future/CompletableFuture, ReentrantLock and friends, atomics, CountDownLatch/Semaphore, ForkJoin, and Java 21 virtual threads.",
    minutes: 55,

    sections: [
        {
            no: 1, id: "overview", title: "Module overview", view: "full", type: "md",
            body: `**What it is:** §java.util.concurrent§ is the toolbox that replaces hand-written §wait/notify§ and raw threads: thread pools, futures, locks, atomics, synchronisers, concurrent collections and (Java 21) virtual threads.

**Why it exists:** correct low-level concurrency is hard. These utilities give tested building blocks with clear guarantees (including happens-before edges).

**Where it's used:** every server: request-handling pools, parallel downstream calls, background jobs, rate limiting, schedulers, caches, work queues, batch pipelines.

**Why interviewers care:** thread-pool configuration and failure modes (queue growth, starvation, rejected tasks) are the most common source of production incidents and design questions.

**What a 3-5 year developer must know:** how §ThreadPoolExecutor§ really admits tasks, how to size pools, §Future§ vs §CompletableFuture§ and their traps, §ReentrantLock§ vs §synchronized§, atomics/CAS, latch vs barrier vs semaphore, and what virtual threads change.

### Subtopic map (study in this order)

| # | Subtopic | Priority |
|---|---|---|
| A | ExecutorService, ThreadPoolExecutor, queues, rejection, sizing | 🔴 P0 |
| B | Future and CompletableFuture | 🔴 P0 |
| C | Locks: ReentrantLock, ReadWriteLock, Condition, StampedLock | 🟡 P1 |
| D | Atomics, CAS, LongAdder | 🟡 P1 |
| E | Synchronisers: CountDownLatch, CyclicBarrier, Semaphore, Phaser | 🟡 P1 |
| F | ForkJoinPool and parallel streams | 🟡 P1 |
| G | Virtual threads (Java 21), structured concurrency | 🟡 P1 |
| H | Patterns: producer-consumer, back-pressure, timeouts, graceful shutdown | 🔴 P0 |

> Sheet 1, **Threads, Synchronization & JMM**, covers the fundamentals these tools build on.`
        },
        {
            no: 2, id: "concepts", title: "Fundamental concepts", view: "full", type: "md",
            body: `| Concept | Simple definition | Why it matters | Key detail | 💡 Example |
|---|---|---|---|---|
| 🔴 **Thread pool** | Reusable worker threads pulling tasks from a queue | Avoids per-task thread cost and unbounded threads | core/max/queue/handler decide behaviour | §ThreadPoolExecutor§ |
| 🔴 **Work queue** | Buffer of waiting tasks | Absorbs bursts; can hide overload | Bounded vs unbounded is critical | §ArrayBlockingQueue§ |
| 🔴 **Rejection policy** | What happens when pool and queue are full | Back-pressure vs data loss | Abort, CallerRuns, Discard, DiscardOldest | §CallerRunsPolicy§ |
| 🔴 **Future** | Handle to a result computed later | Get result/exception, cancel | §get()§ blocks | §executor.submit(callable)§ |
| 🔴 **CompletableFuture** | Composable async pipeline | Non-blocking chains, combine results | Defaults to the common pool | §supplyAsync(...).thenApply(...)§ |
| 🟡 **ReentrantLock** | Explicit lock with extra features | tryLock, timeout, fairness, conditions | unlock in §finally§ | §lock.tryLock(1, SECONDS)§ |
| 🟡 **CAS** | compare-and-set atomic CPU operation | Basis of lock-free code | May retry under contention; ABA | §AtomicInteger.compareAndSet§ |
| 🟡 **CountDownLatch** | One-shot gate released when count hits 0 | Wait for N events | Not reusable | wait for N services to start |
| 🟡 **Semaphore** | Counter of permits | Limit concurrent access | acquire/release | cap 10 concurrent calls |
| 🟡 **Fork/Join** | Work-stealing divide-and-conquer pool | CPU-bound splittable tasks | common pool = cores-1 | parallel streams |
| 🟡 **Virtual thread** | JVM-managed lightweight thread (Java 21) | Cheap blocking, thread-per-request | Don't pool them; not for CPU-bound | §Executors.newVirtualThreadPerTaskExecutor()§ |
| 🟢 **Back-pressure** | Slowing producers when consumers can't keep up | Prevents OOM and collapse | bounded queues, §CallerRuns§, semaphores | |`
        },
        {
            no: 3, id: "core", title: "Core knowledge", view: "full", type: "md",
            body: `### ThreadPoolExecutor 🔴
Constructor: §corePoolSize§, §maximumPoolSize§, §keepAliveTime§, §workQueue§, §threadFactory§, §handler§.

**Admission order for each new task**
1. fewer than **core** threads running → start a new thread (even if others are idle);
2. else try to **enqueue**;
3. queue **full** and fewer than **max** threads → start an extra thread;
4. else apply the **rejection policy**.

⚠️ With an **unbounded queue** step 3 never happens, so §maximumPoolSize§ is ignored and the queue can grow until OOM.

### Executors factory methods 🔴
| Factory | Behaviour | Danger |
|---|---|---|
| §newFixedThreadPool(n)§ | n threads, **unbounded** §LinkedBlockingQueue§ | tasks pile up → OOM |
| §newCachedThreadPool()§ | no queue (§SynchronousQueue§), threads up to §Integer.MAX_VALUE§ | thread explosion |
| §newSingleThreadExecutor()§ | 1 thread, unbounded queue | same queue risk; serial ordering |
| §newScheduledThreadPool(n)§ | delayed/periodic tasks | exceptions silently cancel a periodic task |
| §newWorkStealingPool()§ | ForkJoinPool | for CPU-bound subtasks |
| §newVirtualThreadPerTaskExecutor()§ (21) | one virtual thread per task | limit concurrency yourself |
**Production advice:** create §ThreadPoolExecutor§ directly with a **bounded queue**, a named §ThreadFactory§ and an explicit rejection policy.

### Rejection policies 🔴
§AbortPolicy§ (default, throws §RejectedExecutionException§) · §CallerRunsPolicy§ (submitter runs the task: natural back-pressure) · §DiscardPolicy§ (silent drop) · §DiscardOldestPolicy§ · custom handler (log, metric, 429/503).

### execute vs submit 🔴
- §execute(Runnable)§: exceptions reach the thread's uncaught-exception handler (the worker dies and is replaced).
- §submit(...)§ returns a §Future§: exceptions are **captured** and only surface on §get()§: forget to call it and the error vanishes.

### Shutdown 🔴
§shutdown()§ stops accepting, finishes queued tasks. §shutdownNow()§ interrupts workers and returns the unstarted tasks. Follow with §awaitTermination§. Since Java 19 §ExecutorService§ is §AutoCloseable§ (try-with-resources).

### Pool sizing 🔴
- **CPU-bound:** ≈ cores (+1).
- **I/O-bound:** ≈ cores × (1 + wait / compute); equivalently **Little's law**: threads ≈ throughput × latency.
- Never exceed what downstream can take (DB connections, rate limits). Use **separate pools per dependency (bulkheads)**. Measure queue depth, active threads, rejections.

### Future and CompletableFuture 🔴
- §Future.get()§ **blocks**; §get(timeout)§ throws §TimeoutException§; §cancel(true)§ interrupts.
- §CompletableFuture§: §supplyAsync§/§runAsync§ **use the common ForkJoinPool unless you pass an executor**. Pass a dedicated executor for blocking work.
- Compose: §thenApply§ (map), §thenCompose§ (flatMap), §thenCombine§ (join two), §allOf§/§anyOf§.
- Errors: §exceptionally§, §handle§, §whenComplete§; failures are wrapped in §CompletionException§ (§join()§ unchecked, §get()§ checked §ExecutionException§).
- Timeouts (Java 9): §orTimeout§, §completeOnTimeout§.
- §…Async§ variants hop to another thread; without them the callback runs on the completing (or caller) thread.

### Locks 🟡
- **ReentrantLock:** §lock()§/§unlock()§ **in finally**, §tryLock()§, §tryLock(timeout)§, §lockInterruptibly()§, optional fairness, many §Condition§s.
- **ReentrantReadWriteLock:** many readers or one writer; **no upgrade** from read to write (deadlock), downgrade allowed; writer starvation possible.
- **StampedLock:** optimistic reads (validate afterwards), not reentrant, no conditions.

### Atomics 🟡
§AtomicInteger/Long/Boolean/Reference§ use **CAS** (compare-and-set): lock-free, may retry. **ABA problem:** value changes A→B→A unnoticed; use §AtomicStampedReference§. §LongAdder§ keeps striped cells so hot counters scale; §sum()§ is not an atomic snapshot.

### Synchronisers 🟡
| Tool | Purpose | Reusable |
|---|---|---|
| §CountDownLatch§ | wait until N events happened | ❌ one-shot |
| §CyclicBarrier§ | N threads wait for each other, optional barrier action | ✅ |
| §Semaphore§ | limit concurrent access with permits | ✅ |
| §Phaser§ | dynamic parties, multiple phases | ✅ |
| §Exchanger§ | two threads swap objects | ✅ |

### ForkJoin / parallel streams 🟡
Work-stealing pool; tasks split recursively (§RecursiveTask§). Parallel streams use the **common pool** (parallelism = cores − 1). Good for large, CPU-bound, stateless, splittable work; bad for blocking I/O, small data, ordered/stateful lambdas.

### Virtual threads (Java 21) 🟡
Lightweight threads scheduled by the JVM on a small pool of carrier (platform) threads. Cheap to create (**don't pool them**), ideal for **blocking I/O**, thread-per-request style. Not faster for CPU-bound work. Blocking inside §synchronized§ can **pin** the carrier in Java 21 (improved in later releases); limit concurrency with a §Semaphore§ or connection pool, not with pool size.`
        },
        {
            no: 4, id: "internals", title: "Internal working (under the hood)", view: "full", type: "md",
            body: `### ThreadPoolExecutor task flow 🔴
~~~
 submit(task)
    |
    v
 running < core ? ---yes--> start new worker thread (runs task first)
    | no
    v
 queue.offer(task) ok? ---yes--> a worker will poll it later
    | no (queue full)
    v
 running < max ? ---yes--> start extra worker thread
    | no
    v
 RejectedExecutionHandler (abort / caller-runs / discard / custom)
~~~
Workers loop on §queue.take()§; threads above core exit after §keepAliveTime§ idle.

### Why newFixedThreadPool can OOM 🔴
~~~
 traffic spike -> tasks > threads -> LinkedBlockingQueue (capacity Integer.MAX_VALUE) keeps accepting
 -> millions of queued tasks (and captured objects) -> heap exhausted; latency grows unbounded
~~~
A **bounded queue + rejection** turns overload into visible, controllable back-pressure.

### Thread-starvation deadlock 🔴
~~~
 pool(size=2): task A submits subtask A1 to the SAME pool and calls A1.get()
               task B submits subtask B1 to the SAME pool and calls B1.get()
 both threads are blocked waiting for subtasks that can never start -> hang
~~~
Fix: separate pools, async composition (§thenCompose§), or never block on work submitted to your own pool.

### CAS and atomics 🟡
~~~java
int prev, next;
do { prev = value.get(); next = prev + 1; }
while (!value.compareAndSet(prev, next));       // retry if another thread changed it
~~~
§compareAndSet§ maps to a CPU instruction (§lock cmpxchg§ on x86). Under heavy contention many threads retry; §LongAdder§ spreads updates over cells and sums on read.

### AQS (AbstractQueuedSynchronizer) 🟢
§ReentrantLock§, §Semaphore§, §CountDownLatch§, §ReentrantReadWriteLock§ are built on AQS: an atomic **state** int plus a FIFO queue of waiting threads; threads park (§LockSupport.park§) and are unparked by the releaser. Fair locks hand off in queue order; non-fair locks may barge for throughput.

### CompletableFuture mechanics 🟡
~~~
 supplyAsync(task, executor) -> runs task on executor, completes future
 thenApply(fn)               -> registered as a dependent stage; runs when upstream completes
                                (on the completing thread unless *Async is used)
 thenCompose(fn)             -> fn returns a CompletableFuture, flattened (no nesting)
 allOf(a, b, c)              -> completes when all complete (join each to get values)
~~~
Callbacks run on whichever thread completes the stage: a blocking callback on a common-pool thread can starve **all** async work in the JVM.

### ForkJoin work stealing 🟡
Each worker has a deque of tasks. It pushes/pops its own tasks from one end (LIFO, cache friendly); idle workers **steal from the other end** of busy workers. Efficient for recursive splits (§fork()§ subtasks, §join()§ results).

### Virtual thread scheduling 🟡
~~~
 virtual thread runs on a carrier thread (ForkJoinPool, ~cores threads)
 blocks on I/O  -> JVM unmounts it (stack copied to heap), carrier runs another virtual thread
 I/O ready      -> remounted on any free carrier
 pinned (blocking inside synchronized / native frame) -> carrier stays blocked
~~~
Millions of virtual threads are possible because their stacks live on the heap and grow dynamically.

### Happens-before in the library 🟡
Actions before §submit§ happen-before the task; the task happens-before §Future.get§ returns; §countDown§ happens-before the matching §await§ return; putting into a concurrent queue happens-before taking. That's why handing data through these utilities is safe without extra synchronisation.`
        },
        {
            no: 5, id: "comparisons", title: "Comparison tables", view: "full", type: "md",
            body: `### Executor factories 🔴
| Pool | Threads | Queue | Failure mode | **When to choose** |
|---|---|---|---|---|
| §newFixedThreadPool§ | fixed | unbounded | OOM from backlog | prototypes only; prefer bounded §ThreadPoolExecutor§ |
| §newCachedThreadPool§ | 0 → unbounded | hand-off | thread explosion | short, bursty, trusted workloads |
| §newSingleThreadExecutor§ | 1 | unbounded | backlog; one slow task blocks | serial ordering |
| §ScheduledThreadPool§ | fixed | delay queue | one exception stops a periodic task | timers |
| Virtual-thread-per-task | unbounded virtual | none | downstream overload | blocking I/O, Java 21+ |

### Future vs CompletableFuture 🔴
| Feature | §Future§ | §CompletableFuture§ |
|---|---|---|
| Non-blocking chaining | ❌ | ✅ |
| Combine results | ❌ | §thenCombine§, §allOf§ |
| Error handling | catch around §get()§ | §exceptionally§/§handle§ |
| Manual completion | ❌ | ✅ §complete()§ |
| Timeouts | §get(timeout)§ | §orTimeout§ (9+) |
| **When to choose** | simple wait for one result | pipelines, parallel fan-out |

### Locks 🔴
| Feature | §synchronized§ | §ReentrantLock§ | §ReadWriteLock§ | §StampedLock§ |
|---|---|---|---|---|
| Multiple readers | ❌ | ❌ | ✅ | ✅ (optimistic) |
| tryLock/timeout | ❌ | ✅ | ✅ | ✅ |
| Reentrant | ✅ | ✅ | ✅ | ❌ |
| Conditions | 1 | many | write lock only | ❌ |
| **When to choose** | default | need features | read-heavy | very read-heavy, careful use |

### Latch vs barrier vs semaphore vs phaser 🔴
| Feature | CountDownLatch | CyclicBarrier | Semaphore | Phaser |
|---|---|---|---|---|
| Waiters | wait for **events** | wait for **each other** | wait for a **permit** | wait per phase |
| Reusable | ❌ | ✅ | ✅ | ✅ |
| Parties fixed | count | N | permits | dynamic |
| **Use** | start/finish signals | phased parallel compute | rate/connection limiting | complex phased tasks |

### Atomic vs LongAdder vs lock 🟡
| | §AtomicLong§ | §LongAdder§ | §synchronized§ counter |
|---|---|---|---|
| Contention scaling | retries pile up | **best** | threads block |
| Exact current value | ✅ | sum is approximate while writing | ✅ |
| Compare-and-set | ✅ | ❌ | n/a |
| **Choose** | CAS logic, IDs | metrics, hit counters | invariants over several fields |

### Platform vs virtual threads 🟡
| Feature | Platform thread | Virtual thread |
|---|---|---|
| Cost | ~1 MB stack, OS thread | KBs on heap, JVM-managed |
| Count | thousands | millions |
| Pooling | yes | **no** (create per task) |
| Blocking I/O | ties up an OS thread | cheap (unmounts) |
| CPU-bound | ✅ | no benefit |
| Limit concurrency by | pool size | semaphore / connection pool |

### parallelStream vs executor vs CompletableFuture 🟡
| | Parallel stream | Executor | CompletableFuture |
|---|---|---|---|
| Pool | common ForkJoin | yours | common unless given |
| Best for | CPU-bound data parallelism | controlled task execution | async I/O pipelines |
| Blocking I/O | ❌ starves common pool | ✅ sized pool | ✅ with own executor |`
        },
        {
            no: 6, id: "rules", title: "Rules and facts to memorise", view: "full", type: "md",
            body: `### Critical 🔴
- **Task admission order:** core threads → queue → extra threads up to max → reject.
- **Unbounded queue ⇒ max threads never used and OOM risk.** §newFixedThreadPool§ has an unbounded queue; §newCachedThreadPool§ has unbounded threads.
- **Bound queues; choose a rejection policy; name threads; monitor queue depth.**
- **§submit()§ swallows exceptions until §get()§.** Check futures or use §execute§ with a handler.
- **Don't block on futures submitted to the same pool** (starvation deadlock).
- **Don't run blocking calls on the common ForkJoinPool** (parallel streams, default §CompletableFuture§).
- **Always §unlock()§ in §finally§.**
- **§ReadWriteLock§ cannot upgrade read → write** (self-deadlock).
- **Set timeouts on every remote call and on §Future.get§.**
- **Shut executors down** (§shutdown§ + §awaitTermination§); a leaked non-daemon pool keeps the JVM alive.
- **Virtual threads: never pool them; limit concurrency with semaphores/connection pools.**

### Important 🟡
- §CountDownLatch§ is one-shot; §CyclicBarrier§ resets.
- §Semaphore§ with 1 permit ≈ a non-reentrant mutex (can be released by another thread).
- §ScheduledExecutorService§: an uncaught exception **cancels subsequent runs**; §scheduleAtFixedRate§ keeps a fixed period (tasks may bunch up), §scheduleWithFixedDelay§ waits after each completion.
- §CompletableFuture§: §join()§ throws unchecked §CompletionException§, §get()§ throws checked §ExecutionException§.
- §thenApply§ callbacks run on the completing thread; use §…Async§ with your executor to control where.
- §LongAdder§ beats §AtomicLong§ under contention but §sum()§ isn't atomic.
- Interrupted tasks only stop if they check/handle interruption.
- Spring §@Async§: needs §@EnableAsync§, runs on an executor (Boot configures a §ThreadPoolTaskExecutor§), **doesn't propagate** transaction or security context automatically, and self-invocation bypasses the proxy.

### Good to know 🟢
- Parallelism of the common pool = **cores − 1**; tune with §-Djava.util.concurrent.ForkJoinPool.common.parallelism§.
- §ThreadPoolExecutor.allowCoreThreadTimeOut(true)§ lets core threads expire.
- §invokeAll§ waits for all tasks; §invokeAny§ returns the first successful result.
- Structured concurrency (§StructuredTaskScope§) and §ScopedValue§ are **preview** features in Java 21.`
        },
        {
            no: 7, id: "complexity", title: "Complexity and performance", view: "full", type: "md",
            body: `### Cost model 🔴
| Cost | Order of magnitude | Implication |
|---|---|---|
| Submit to pool + wake worker | ~µs | batch tiny tasks; don't parallelise microsecond work |
| Thread creation (platform) | tens of µs + ~1 MB | pool them |
| Virtual thread creation | ~µs, KBs | one per task is fine |
| Queue hand-off between threads | ~µs (park/unpark) | latency floor for pipelines |
| Contended lock | µs + context switch | shrink critical sections |
| CAS uncontended / contended | ns / retries | §LongAdder§ for hot counters |

### Pool sizing worked example 🔴
- 8 cores, each request: **10 ms CPU + 90 ms waiting on DB**.
- Threads ≈ 8 × (1 + 90/10) = **80**.
- Check with **Little's law**: 800 req/s × 0.1 s = **80 in flight**.
- Then cap by the DB pool (e.g. 20 connections) → **20-30 threads** is the real limit. Past that you just queue.

### Backend view 🟡
| Dimension | Drivers |
|---|---|
| **CPU** | context switches, spinning, parallel overhead on small data |
| **Memory** | thread stacks, queued tasks (each holds its captured objects), ThreadLocals |
| **Latency** | queue wait + service time; tail latency grows sharply near saturation |
| **Throughput** | cores, blocking ratio, lock contention, downstream capacity |
| **Failure** | unbounded queues, thread starvation, retry storms |

### Amdahl's law 🟡
Speed-up ≤ 1 / (S + (1−S)/N). With 10% serial work, even infinite cores give at most **10×**. Measure before parallelising.

### Tuning checklist 🟡
Bounded queues · right pool per workload (CPU vs I/O) · timeouts and cancellation · batch small tasks · avoid shared hot counters · use §LongAdder§/striping · profile lock contention (JFR) · expose pool metrics (active, queue size, rejected).`
        },
        {
            no: 8, id: "code", title: "Code cheat sheet", view: "full", type: "md",
            body: `### 1. A production-style pool 🔴
~~~java
ThreadPoolExecutor pool = new ThreadPoolExecutor(
    8, 16,                                   // core, max
    60, TimeUnit.SECONDS,
    new ArrayBlockingQueue<>(200),           // BOUNDED queue
    new ThreadFactoryBuilder().setNameFormat("orders-%d").build(),   // Guava; or write a small factory
    new ThreadPoolExecutor.CallerRunsPolicy());                      // back-pressure on overload
~~~
Name threads (readable dumps), bound the queue, pick a rejection policy, export metrics.

### 2. Submit, timeout, cancel 🔴
~~~java
Future<Result> f = pool.submit(() -> client.call());
try {
    Result r = f.get(2, TimeUnit.SECONDS);
} catch (TimeoutException e) {
    f.cancel(true);                          // interrupts the worker if it cooperates
} catch (ExecutionException e) {
    throw new RuntimeException(e.getCause());   // the task's real exception
} catch (InterruptedException e) {
    Thread.currentThread().interrupt();
}
~~~

### 3. CompletableFuture fan-out and combine 🔴
~~~java
ExecutorService io = Executors.newFixedThreadPool(20);          // own pool for blocking calls
CompletableFuture<User>   u = CompletableFuture.supplyAsync(() -> userSvc.get(id), io);
CompletableFuture<Orders> o = CompletableFuture.supplyAsync(() -> orderSvc.get(id), io);
CompletableFuture<View> view = u.thenCombine(o, View::new)
        .orTimeout(1, TimeUnit.SECONDS)                         // Java 9+
        .exceptionally(ex -> View.degraded());                  // fallback
View v = view.join();
~~~
Use §thenCompose§ when the next step itself returns a future; §allOf(...)§ then §join§ each for a list of calls.

### 4. ReentrantLock with timeout 🟡
~~~java
if (lock.tryLock(500, TimeUnit.MILLISECONDS)) {
    try { critical(); }
    finally { lock.unlock(); }               // ALWAYS in finally
} else {
    // could not get the lock: fail fast / retry / degrade
}
~~~

### 5. Read-write lock 🟡
~~~java
ReadWriteLock rw = new ReentrantReadWriteLock();
String read() { rw.readLock().lock();  try { return data; } finally { rw.readLock().unlock(); } }
void write(String v) { rw.writeLock().lock(); try { data = v; } finally { rw.writeLock().unlock(); } }
~~~
Don't try to take the write lock while holding the read lock.

### 6. Atomics 🟡
~~~java
AtomicInteger seq = new AtomicInteger();
int id = seq.incrementAndGet();
seq.updateAndGet(x -> Math.min(x + 1, MAX));      // CAS loop for you
LongAdder hits = new LongAdder(); hits.increment(); long total = hits.sum();
~~~

### 7. Latch and semaphore 🟡
~~~java
CountDownLatch ready = new CountDownLatch(3);       // 3 services must start
// each service: ready.countDown();
ready.await(30, TimeUnit.SECONDS);

Semaphore permits = new Semaphore(10);              // at most 10 concurrent calls
permits.acquire();
try { callDownstream(); } finally { permits.release(); }
~~~

### 8. Producer-consumer with back-pressure 🔴
~~~java
BlockingQueue<Job> q = new ArrayBlockingQueue<>(1_000);
// producer: if (!q.offer(job, 100, TimeUnit.MILLISECONDS)) reject(job);   // or put() to block
// consumer: Job j = q.take(); process(j);
~~~

### 9. Virtual threads (Java 21) 🟡
~~~java
try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {      // closes and waits
    List<Future<String>> fs = urls.stream().map(u -> executor.submit(() -> fetch(u))).toList();
    for (var f : fs) results.add(f.get());
}
Semaphore limit = new Semaphore(50);     // protect the downstream, not the thread count
~~~
No pooling, one virtual thread per task; blocking code stays simple.

### 10. Graceful shutdown 🔴
~~~java
pool.shutdown();                                         // stop accepting, finish queued work
if (!pool.awaitTermination(30, TimeUnit.SECONDS)) {
    pool.shutdownNow();                                  // interrupt workers
    pool.awaitTermination(10, TimeUnit.SECONDS);
}
~~~

### 11. Parallel stream, used carefully ⚠️
~~~java
long n = bigList.parallelStream().filter(this::cpuHeavyPredicate).count();   // CPU-bound, stateless, large data
// NOT for blocking I/O, NOT with shared mutable state
~~~`
        },
        {
            no: 9, id: "questions", title: "Common interview questions", view: "full", type: "qa",
            groups: [
                {
                    title: "Level 1: Fundamentals",
                    items: [
                        { q: "Why use a thread pool instead of creating threads per task?", a: "Thread creation is expensive (stack, OS thread) and unbounded threads can exhaust memory and CPU. A pool reuses threads, bounds concurrency, queues bursts, and offers lifecycle control (shutdown, rejection, naming).", follow: ["What are the downsides of pools?", "How many threads?"] },
                        { q: "Runnable vs Callable? Future?", a: "§Runnable§ returns nothing and can't throw checked exceptions; §Callable<V>§ returns a value and may throw. §Future§ is the handle: §get()§ (blocking), §cancel§, §isDone§.", follow: ["What does get() throw?", "How do you cancel?"] },
                        { q: "Future vs CompletableFuture?", a: "Future only supports blocking §get()§. CompletableFuture adds non-blocking composition (§thenApply/thenCompose/thenCombine/allOf§), error handling (§exceptionally/handle§), manual completion and timeouts.", follow: ["thenApply vs thenCompose?"] },
                        { q: "synchronized vs ReentrantLock?", a: "§synchronized§ is simpler and auto-releases; §ReentrantLock§ adds tryLock/timeouts, interruptible acquire, fairness and multiple Conditions, but needs §unlock()§ in finally. Use synchronized by default, ReentrantLock when you need those features.", follow: ["What is a fair lock?"] },
                        { q: "CountDownLatch vs CyclicBarrier?", a: "A latch lets threads wait until N events occur and is one-shot. A barrier makes N threads wait for each other at a point and is reusable (optional barrier action).", follow: ["Semaphore vs both?"] },
                        { q: "What is a Semaphore used for?", a: "Limiting concurrent access with permits: rate-limiting calls to a downstream, a pool of resources, or protecting something finite. Permits can be released by any thread.", follow: ["Semaphore(1) vs lock?"] }
                    ]
                },
                {
                    title: "Level 2: Intermediate",
                    items: [
                        { q: "Explain how ThreadPoolExecutor decides to create threads.", a: "Fewer than core threads → start a new one. Otherwise offer to the queue. If the queue is full and threads < max → start another. If still full → rejection policy. So with an unbounded queue extra threads beyond core are never created.", follow: ["What does keepAliveTime control?", "What does the default rejection do?"] },
                        { q: "What are the rejection policies?", a: "Abort (throws RejectedExecutionException, default), CallerRuns (submitter executes: back-pressure), Discard (silent drop), DiscardOldest (drop head of queue and retry), or a custom handler that logs/meters or returns 429/503.", follow: ["Which gives back-pressure?"] },
                        { q: "How do you size a thread pool?", a: "CPU-bound ≈ cores (+1). I/O-bound ≈ cores × (1 + wait/compute), cross-checked with Little's law (threads ≈ throughput × latency). Cap by downstream limits (DB pool), use separate pools per dependency, then load-test and monitor queue/active/rejected.", follow: ["Why not just 200 threads?"] },
                        { q: "execute() vs submit()?", a: "§execute§ runs a Runnable and sends uncaught exceptions to the thread's handler. §submit§ returns a Future that captures exceptions, so they're silent unless you call §get()§.", follow: ["How do you log failures from submit?"] },
                        { q: "thenApply vs thenCompose vs thenCombine?", a: "§thenApply§ maps the result (like map). §thenCompose§ chains a function that returns another CompletableFuture and flattens it (flatMap). §thenCombine§ combines two independent futures when both complete.", follow: ["What is the *Async variant?"] },
                        { q: "Why is the common ForkJoinPool dangerous for blocking calls?", a: "It's sized to cores−1 and shared JVM-wide (parallel streams, default CompletableFuture). Blocking tasks occupy its few threads and stall all other async work. Pass a dedicated executor for blocking I/O.", follow: ["How is it tuned?"] }
                    ]
                },
                {
                    title: "Level 3: Advanced",
                    items: [
                        { q: "How does CAS work and what is the ABA problem?", a: "compareAndSet(expected, new) atomically writes only if the current value equals expected (single CPU instruction); callers retry in a loop on failure. ABA: the value changes A→B→A so CAS succeeds although state changed in between; fix with versioned/stamped references (§AtomicStampedReference§).", follow: ["When is CAS worse than a lock?", "Why LongAdder?"] },
                        { q: "How do ReentrantLock and the other synchronisers work internally?", a: "They're built on AbstractQueuedSynchronizer: an atomic state int manipulated with CAS plus a FIFO queue of waiting threads that park and are unparked on release. Fair vs non-fair differs in whether newcomers may barge ahead of queued threads.", follow: ["What does tryLock do?"] },
                        { q: "What is a thread-starvation deadlock in pools?", a: "Tasks running in a pool block waiting for subtasks submitted to the same pool; if all workers are such parents, no worker can run the children and everything hangs. Fix with separate pools, async composition, larger pool, or avoid blocking waits.", follow: ["How would a thread dump show it?"] },
                        { q: "When should you use ReadWriteLock or StampedLock?", a: "When reads dominate and are non-trivial in cost, and writes are rare: many readers proceed in parallel. ReadWriteLock can't upgrade read→write and can starve writers; StampedLock offers optimistic reads (validate after) but isn't reentrant. Often a copy-on-write structure or ConcurrentHashMap is simpler.", follow: ["Why can lock downgrade work but upgrade not?"] },
                        { q: "What are virtual threads and what are their limits?", a: "JVM-scheduled lightweight threads (Java 21) mounted on a few carrier threads; blocking I/O unmounts them so millions can exist. Great for thread-per-request blocking code; no benefit for CPU-bound work. Don't pool them; limit concurrency with semaphores/connection pools; beware pinning when blocking inside §synchronized§ and ThreadLocal-heavy designs.", follow: ["Why don't they speed up CPU work?", "How do you limit them?"] },
                        { q: "How does ForkJoinPool differ from ThreadPoolExecutor?", a: "Each worker has its own deque; idle workers steal tasks from others (work stealing), which suits many small recursive subtasks (§fork/join§). ThreadPoolExecutor uses a shared queue and is better for independent, possibly blocking tasks.", follow: ["Common pool parallelism?"] }
                    ]
                },
                {
                    title: "Level 4: Scenario-based",
                    items: [
                        { q: "During a traffic spike every request hangs and the thread dump shows all pool threads WAITING.", a: "Either starvation deadlock (tasks waiting on subtasks in the same pool) or all threads blocked on a slow/dead dependency without timeouts. Add timeouts, separate pools (bulkheads), async composition, bounded queues + back-pressure, and circuit breakers; confirm with dumps and queue metrics.", follow: ["How do you prevent it?"] },
                        { q: "Memory grows and latency explodes under load with newFixedThreadPool.", a: "The default unbounded LinkedBlockingQueue accepts unlimited tasks. Use a bounded queue with rejection/CallerRuns, shed load, and size the pool to downstream capacity; monitor queue depth.", follow: ["What will CallerRuns do to latency?"] },
                        { q: "Your CompletableFuture pipeline is slow although the services are fast.", a: "Likely blocking calls on the common ForkJoinPool (or a callback doing I/O on a completing thread), causing starvation. Provide a dedicated executor, use *Async variants where needed, add timeouts and verify with thread dumps.", follow: ["How do you propagate MDC/security context?"] },
                        { q: "An @Async method seems to run synchronously or loses the transaction.", a: "Self-invocation bypasses the proxy; or @EnableAsync is missing. Transaction/security/MDC context is thread-bound and not propagated to the executor thread: pass data explicitly or use a TaskDecorator/delegating executor.", follow: ["Which executor does Boot configure?"] }
                    ]
                }
            ]
        },
        {
            no: 10, id: "scenarios", title: "Scenario-based engineering problems", view: "full", type: "scenarios",
            items: [
                {
                    title: "Traffic spike: every request hangs, pool threads all WAITING",
                    body: `**Problem:** latency goes to infinity, then timeouts; CPU low; thread dump shows pool threads parked.

**Possible causes**
- Thread-starvation deadlock (parent tasks waiting for children in the same pool).
- Every thread blocked on a slow or dead downstream with no timeout.
- Pool too small for blocking work, or shared by unrelated workloads.

**Investigation**
- Several thread dumps: stack frames in §Future.get§, §CompletableFuture.join§, socket reads, §LinkedBlockingQueue.take§.
- Metrics: pool active/queue size, downstream latency, connection pool wait.

**Solutions**
- Timeouts on every remote call and §Future.get§.
- Separate pools per dependency; never block on your own pool.
- Circuit breaker + fallback; load shedding.

**Trade-offs:** separate pools use more threads and need tuning; timeouts introduce error handling and retries (watch retry storms).`
                },
                {
                    title: "Memory climbs and latency explodes: unbounded executor queue",
                    body: `**Problem:** heap grows during peaks; GC thrashes; response times keep rising even after load drops.

**Possible causes**
- §newFixedThreadPool§/§newSingleThreadExecutor§ with unbounded §LinkedBlockingQueue§.
- Producer faster than consumers with no back-pressure.

**Investigation**
- Heap dump: huge number of queued §Runnable§/§FutureTask§; pool queue-size metric.

**Solutions**
- Bounded queue + §CallerRunsPolicy§ or reject with 429/503.
- Scale consumers within downstream limits; shed or drop low-value work; use a durable queue (Kafka/SQS) for large backlogs.

**Trade-offs:** rejecting means clients must retry or degrade; CallerRuns slows the submitting thread (good back-pressure, but can stall request threads).`
                },
                {
                    title: "Async pipeline is slow although every service responds fast",
                    body: `**Problem:** parallel fan-out via §CompletableFuture§ (or parallel streams) shows serial-like latency.

**Possible causes**
- Blocking I/O on the common ForkJoinPool (only cores−1 threads, shared).
- Callbacks (§thenApply§) doing blocking work on the completing thread.
- Pool saturation from other async code in the JVM.

**Investigation**
- Thread dump: §ForkJoinPool.commonPool-worker-*§ threads blocked in sockets/JDBC.
- Trace spans showing queueing before the call starts.

**Solutions**
- Pass a dedicated, sized executor to §supplyAsync§/§…Async§.
- Avoid parallel streams for I/O; use virtual threads (Java 21) for blocking fan-out.
- Add timeouts and fallbacks.

**Trade-offs:** more pools to size/monitor; virtual threads simplify but still need downstream limiting.`
                },
                {
                    title: "Exceptions disappear: background tasks fail silently",
                    body: `**Problem:** jobs stop working, no stack traces in logs.

**Possible causes**
- §submit()§ captured the exception in a §Future§ nobody reads.
- A periodic task on a §ScheduledExecutorService§ threw once and was cancelled.
- Exceptions in §CompletableFuture§ stages with no §exceptionally§/§handle§.

**Investigation**
- Check whether futures are consumed; look at the task's exception handling; look for missing scheduled runs.

**Solutions**
- Wrap tasks in try/catch with logging; use §execute§ with an uncaught-exception handler.
- Always add §whenComplete§/§exceptionally§ to async chains.
- Catch inside periodic tasks so they keep running; add heartbeat metrics.

**Trade-offs:** catch-all handlers must not hide fatal errors; define what should retry vs alert.`
                },
                {
                    title: "Hot counter limits throughput: contention on a shared metric",
                    body: `**Problem:** adding threads doesn't increase throughput; profiler shows time in §AtomicLong§/lock.

**Possible causes**
- All threads CAS-ing or locking the same variable (cache-line ping-pong).
- Coarse §synchronized§ around a counter map.

**Investigation**
- JFR lock-contention events; async-profiler showing §Unsafe.compareAndSwap§/monitor enter hot spots.

**Solutions**
- §LongAdder§ (or per-thread counters aggregated periodically).
- §ConcurrentHashMap<String, LongAdder>§ for keyed counters.
- Sample or batch metric updates.

**Trade-offs:** LongAdder's §sum()§ is not an atomic snapshot; per-thread aggregation delays visibility.`
                },
                {
                    title: "Migrating to virtual threads makes the database fall over",
                    body: `**Problem:** after switching to virtual-thread-per-request, DB errors and timeouts rise.

**Possible causes**
- Concurrency is no longer limited by pool size, so thousands of requests hit the DB at once.
- Blocking inside §synchronized§ pins carrier threads (Java 21), reducing throughput.
- ThreadLocal-heavy libraries multiply memory.

**Investigation**
- DB active-connection metrics and wait times; JFR §jdk.VirtualThreadPinned§ events; heap size.

**Solutions**
- Limit concurrency explicitly (§Semaphore§, connection pool limits, bulkheads).
- Replace §synchronized§ around blocking calls with §ReentrantLock§ (or upgrade JDK).
- Review ThreadLocal usage; consider scoped values (preview).

**Trade-offs:** virtual threads simplify code but move capacity control from "pool size" to explicit limits you must design.`
                }
            ]
        },
        {
            no: 11, id: "mistakes", title: "Common mistakes and misconceptions", view: "full", type: "md",
            body: `| ⚠️ Mistake / misconception | ✅ Correct understanding |
|---|---|
| "§maximumPoolSize§ gives me elasticity." | Not with an unbounded queue: extra threads only start when the queue is full. |
| "§newFixedThreadPool§ is safe." | Its queue is unbounded; overload becomes OOM. |
| "§submit()§ will log my exception." | It's captured in the Future and silent until §get()§. |
| "A periodic task just retries after failure." | An uncaught exception cancels all future runs. |
| "§supplyAsync§ uses its own threads." | It uses the common ForkJoinPool unless you pass an executor. |
| "Parallel streams make anything faster." | Only large, CPU-bound, stateless work; blocking I/O starves the common pool. |
| "§get()§ without a timeout is fine." | It can hang forever; always use timeouts. |
| "Wait on subtasks inside the same pool." | Starvation deadlock risk. |
| "Forget §unlock()§ on some paths." | Always release in §finally§. |
| "Upgrade a read lock to a write lock." | Self-deadlock; release first. |
| "CountDownLatch can be reused." | It's one-shot; use CyclicBarrier/Phaser. |
| "Pool virtual threads like platform threads." | They're cheap; create per task and limit concurrency separately. |
| "Virtual threads make CPU work faster." | They only help blocking I/O concurrency. |
| "§@Async§ keeps my transaction/security context." | Context is thread-bound and not propagated by default. |
| "Thread pool size = number of tasks." | Size by workload (CPU vs I/O) and downstream limits. |
| "Interview mistake: reciting classes." | Explain the failure mode each choice prevents (queue growth, starvation, lost errors). |`
        },
        {
            no: 12, id: "framework", title: "Interview answer framework", view: "full", type: "md",
            body: `### Structure
**Need → Choice → How it behaves → Failure mode → Safer configuration**

For utilities, tie every choice to the **production failure it prevents** or causes.

### Example: "How would you configure a thread pool for an API calling a database?"
**⛔ Weak answer**
> "I'd use Executors.newFixedThreadPool with some number of threads, maybe 100."

Why weak: arbitrary number, unbounded queue, no reasoning, no failure handling.

**✅ Strong answer**
> "I'd create a ThreadPoolExecutor directly. The work is I/O-bound, so I estimate threads as cores × (1 + wait/compute): with 8 cores and about 90 ms waiting per 10 ms of CPU that's roughly 80, but the DB connection pool of 20 is the real limit, so I'd use around 20-30 threads. I'd use a bounded ArrayBlockingQueue, say 200, and CallerRunsPolicy (or reject with 503) so overload becomes back-pressure rather than an OOM. I'd name the threads, put timeouts on every DB call, and export queue depth, active count and rejections as metrics. On Java 21 I might use virtual threads but still cap concurrency with a semaphore tied to the DB pool."

### Drills
- **Always give numbers** (cores, wait ratio, queue size) and the cap that actually binds.
- **Mention timeouts and metrics**: interviewers listen for operational maturity.
- **Compare with the alternative** in one sentence: "ReentrantLock only if I need tryLock/timeouts."
- **Scenario answers:** *symptom → evidence (thread dump, metrics) → cause → fix → trade-off*.`
        },
        {
            no: 13, id: "usecases", title: "Real-world engineering use cases", view: "full", type: "md",
            body: `### Backend use cases 🔴
- **Parallel downstream calls:** CompletableFuture fan-out with timeouts and fallbacks to build one response.
- **Bulk processing:** bounded worker pool consuming a queue (imports, emails, image processing).
- **Scheduled jobs:** §ScheduledExecutorService§/Spring §@Scheduled§ with exception handling.
- **Rate/concurrency limiting:** §Semaphore§ around downstream or expensive resources.

### Production use cases 🟡
- **Bulkheads:** separate pools per dependency so one slow service can't exhaust all threads.
- **Back-pressure:** bounded queues + CallerRuns/503 to protect the service.
- **Graceful shutdown:** drain in-flight work on deploy (SIGTERM).
- **Observability:** pool metrics (active, queue, rejected), thread dumps in incidents.

### Architectural use cases 🟡
- The same ideas at system scale: queues (Kafka/SQS) ↔ BlockingQueue, bulkheads/circuit breakers, rate limiters, work stealing ↔ consumer groups.
- Thread-per-request (virtual threads) vs reactive: simpler code vs explicit async pipelines.

### Performance use cases 🟡
- Parallel CPU-bound batch computation (ForkJoin/parallel streams); striped counters (§LongAdder§); read-mostly caches with read-write locks or copy-on-write.

### Failure scenarios ⚠️
- Unbounded queues (OOM), thread starvation deadlocks, silent task failures, common-pool starvation, thread leaks from unshut executors, retry storms after timeouts.`
        },
        {
            no: 14, id: "quick", title: "Quick revision (5-10 minutes)", view: "quick", type: "md",
            body: `### ⚡ ThreadPoolExecutor
core → queue → extra threads to max → reject. **Unbounded queue ⇒ max unused + OOM.** Bound queue, name threads, pick a rejection policy (CallerRuns = back-pressure), monitor queue/active/rejected.

### ⚡ Factories
fixed = unbounded queue · cached = unbounded threads · single = unbounded queue · scheduled = exception cancels periodic · virtual-per-task = Java 21.

### ⚡ Futures
§submit§ swallows exceptions until §get()§. §get(timeout)§ always. CompletableFuture: §thenApply§ (map), §thenCompose§ (flatMap), §thenCombine§, §allOf§; **default executor = common ForkJoinPool** → pass your own for blocking work; §exceptionally/handle§; §orTimeout§ (9+).

### ⚡ Locks / atomics
ReentrantLock: tryLock, timeout, fairness, conditions, **unlock in finally**. RWLock: no upgrade. CAS loop; ABA → stamped; **LongAdder** for hot counters.

### ⚡ Synchronisers
Latch (one-shot, events) · Barrier (reusable, parties wait for each other) · Semaphore (permits, limits) · Phaser (phases).

### ⚡ Sizing
CPU ≈ cores(+1); I/O ≈ cores × (1 + wait/compute); Little: threads ≈ throughput × latency; cap by DB pool.

### ⚡ Virtual threads (21)
Cheap, don't pool, great for blocking I/O, not CPU; limit with semaphores; pinning in synchronized.

### ⚡ Traps
unbounded queue · same-pool blocking (starvation) · blocking on common pool · swallowed exceptions · read→write upgrade · get() with no timeout · unshut executor · @Async context loss.

### 🎯 Critical questions
1. How does ThreadPoolExecutor admit tasks? 2. How do you size a pool? 3. thenApply vs thenCompose. 4. Why avoid the common pool for I/O? 5. Latch vs barrier vs semaphore. 6. CAS and ABA. 7. What do virtual threads change?`
        },
        {
            no: 15, id: "onepage", title: "One-page ultra-quick revision", view: "quick", type: "md",
            body: `~~~
CONCURRENCY UTILITIES: ONE-PAGE SHEET
==============================================================================
THREADPOOLEXECUTOR   core -> queue -> extra threads (<= max) -> reject
                     unbounded queue => max ignored + OOM | bounded queue + CallerRuns = back-pressure
FACTORIES            fixed: unbounded queue | cached: unbounded threads | single | scheduled | virtual-per-task
SIZING               CPU ~ cores(+1) | I/O ~ cores*(1+wait/compute) | Little: threads = rate*latency
                     cap by DB pool / downstream; separate pools (bulkheads)
FUTURE               submit() swallows exceptions until get() | get(timeout) | cancel(true) interrupts
COMPLETABLEFUTURE    supplyAsync(task, EXECUTOR) | thenApply(map) thenCompose(flatMap) thenCombine allOf
                     exceptionally/handle | orTimeout | default pool = common ForkJoinPool (cores-1)
LOCKS                ReentrantLock: tryLock/timeout/fair/conditions, unlock in finally
                     RWLock: many readers, NO read->write upgrade | StampedLock optimistic, not reentrant
ATOMICS              CAS loop; ABA -> AtomicStampedReference; LongAdder for hot counters (sum not atomic)
SYNCHRONISERS        CountDownLatch one-shot | CyclicBarrier reusable | Semaphore permits | Phaser phases
FORK/JOIN            work stealing; parallel streams use common pool; CPU-bound only
VIRTUAL THREADS 21   cheap, per-task, never pool; blocking I/O yes, CPU no; limit with Semaphore; pinning in synchronized
SHUTDOWN             shutdown -> awaitTermination -> shutdownNow
HAPPENS-BEFORE       submit -> task -> Future.get | countDown -> await | queue put -> take

CRITICAL MISTAKES
  - unbounded queue / thread explosion        - blocking on same pool (starvation)
  - blocking on common pool                   - swallowed submit() exceptions
  - get() without timeout                     - read->write lock upgrade
  - unshut executor                           - @Async context loss, no timeouts anywhere
~~~`
        },
        {
            no: 18, id: "priority", title: "Topic priority", view: "full", type: "md",
            body: `### 🔴 P0: Must know
- ThreadPoolExecutor parameters and admission order; queue types; rejection policies.
- Executors factory pitfalls (unbounded queue / threads).
- Pool sizing for CPU vs I/O; downstream limits.
- Future vs CompletableFuture, basic composition, error handling.
- Timeouts, graceful shutdown, back-pressure.

### 🟡 P1: Strongly recommended
- ReentrantLock features, ReadWriteLock rules.
- Atomics, CAS, ABA, LongAdder.
- CountDownLatch / CyclicBarrier / Semaphore use cases.
- ForkJoinPool basics and parallel-stream pitfalls.
- Virtual threads: what they are, limits, pinning.
- Thread-starvation deadlock and bulkheads.

### 🟢 P2: Advanced differentiators
- AQS internals, fair vs non-fair locks.
- CompletableFuture threading semantics (*Async variants, completing thread).
- StampedLock, Phaser, structured concurrency (preview in 21).
- Context propagation (MDC, security, transactions) across threads.

### ⚪ P3: Specialised
- Reactive vs thread-per-request trade-offs (Project Reactor/WebFlux).
- LMAX Disruptor and lock-free queues, false sharing.
- Custom ThreadPoolExecutor hooks (beforeExecute/afterExecute), JFR profiling of contention.`
        }
    ],

    flashcards: [
        { q: "ThreadPoolExecutor admission order?", a: "Fewer than core threads → start thread; else enqueue; if queue full and threads < max → start thread; else reject." },
        { q: "Why is maximumPoolSize ignored with an unbounded queue?", a: "Extra threads are only created when the queue is full, which never happens." },
        { q: "What queue does newFixedThreadPool use?", a: "An unbounded LinkedBlockingQueue: tasks can pile up until OOM." },
        { q: "What queue does newCachedThreadPool use?", a: "SynchronousQueue (no capacity) with unbounded max threads: it can create too many threads." },
        { q: "Name the four rejection policies.", a: "AbortPolicy (default), CallerRunsPolicy, DiscardPolicy, DiscardOldestPolicy." },
        { q: "Which policy gives natural back-pressure?", a: "CallerRunsPolicy: the submitting thread runs the task, slowing the producer." },
        { q: "execute() vs submit()?", a: "execute: uncaught exceptions go to the thread handler. submit: returns Future, exceptions are captured until get()." },
        { q: "How do you size a pool for I/O-bound work?", a: "cores × (1 + wait/compute), checked with Little's law and capped by downstream limits like the DB pool." },
        { q: "What does Future.cancel(true) do?", a: "Marks cancelled and interrupts the running thread; the task must respond to interruption to stop." },
        { q: "thenApply vs thenCompose?", a: "thenApply maps the result; thenCompose chains a function returning a CompletableFuture and flattens it." },
        { q: "Which executor does supplyAsync use by default?", a: "The common ForkJoinPool (parallelism cores − 1). Pass your own executor for blocking work." },
        { q: "join() vs get() on CompletableFuture?", a: "join throws unchecked CompletionException; get throws checked ExecutionException/InterruptedException." },
        { q: "How do you add a timeout to a CompletableFuture?", a: "orTimeout(...) or completeOnTimeout(...) (Java 9+); also get(timeout) on the final future." },
        { q: "What must you remember when using ReentrantLock?", a: "Call unlock() in a finally block." },
        { q: "Can you upgrade a read lock to a write lock?", a: "No: it deadlocks. Release the read lock first; downgrading write→read is allowed." },
        { q: "What is the ABA problem?", a: "The value changes A→B→A so a CAS succeeds even though state changed; use AtomicStampedReference." },
        { q: "LongAdder vs AtomicLong?", a: "LongAdder stripes updates across cells for better throughput under contention; sum() is not an atomic snapshot. AtomicLong supports CAS." },
        { q: "CountDownLatch vs CyclicBarrier?", a: "Latch: one-shot, threads wait for N events. Barrier: reusable, N threads wait for each other." },
        { q: "What is Semaphore used for?", a: "Limiting concurrent access with permits (rate limiting, resource pools); any thread can release." },
        { q: "What is work stealing?", a: "Idle ForkJoin workers take tasks from the tail of busy workers' deques, balancing load for recursive tasks." },
        { q: "When are parallel streams a bad idea?", a: "Blocking I/O, small data, stateful/ordered lambdas: they use the shared common pool and can starve other work." },
        { q: "What is a thread-starvation deadlock?", a: "Tasks in a pool wait on subtasks submitted to the same pool; with all workers waiting, no subtask runs." },
        { q: "What are virtual threads?", a: "JVM-scheduled lightweight threads (Java 21) that unmount from carrier threads when blocking, so millions are possible. Don't pool them." },
        { q: "How do you limit concurrency with virtual threads?", a: "Semaphores, bulkheads or connection pool limits; the thread count no longer limits load." },
        { q: "What is thread pinning?", a: "A virtual thread blocks while holding its carrier (e.g. inside synchronized or native frames in Java 21), reducing throughput." },
        { q: "Proper executor shutdown sequence?", a: "shutdown(), awaitTermination(timeout), then shutdownNow() if needed (and await again)." },
        { q: "What happens to a periodic ScheduledExecutor task that throws?", a: "Subsequent executions are suppressed; catch exceptions inside the task." }
    ],

    checklist: {
        Beginner: [
            "I can explain why thread pools exist and create one with Executors.",
            "I can submit a Callable and get a result from a Future.",
            "I know synchronized vs ReentrantLock at a high level.",
            "I know what CountDownLatch and Semaphore are for."
        ],
        Intermediate: [
            "I can explain ThreadPoolExecutor's admission order and rejection policies.",
            "I know why newFixedThreadPool/newCachedThreadPool are risky.",
            "I can chain and combine CompletableFutures and handle errors.",
            "I can size a pool for CPU-bound vs I/O-bound work.",
            "I use timeouts and shut executors down gracefully."
        ],
        "Interview-ready": [
            "I can explain starvation deadlocks and bulkheads with an example.",
            "I can explain CAS, ABA and when LongAdder wins.",
            "I can explain the common-pool pitfall for blocking work.",
            "I can compare latch/barrier/semaphore/phaser and choose correctly.",
            "I can explain what virtual threads change and their limits."
        ],
        Strong: [
            "I can design and justify a pool/queue/back-pressure setup from measurements.",
            "I can diagnose a production hang or OOM from thread dumps and pool metrics.",
            "I can propagate context (MDC, security, transactions) safely across async boundaries.",
            "I can decide between thread pools, virtual threads and reactive designs for a service."
        ]
    }
});
