import { a } from "../util";

// Model answers for the core Java / concurrency / SQL / Spring materials.
// Arrays line up by index with the questions in ../materialsCore.js.
// § = backtick, ~~~ = code fence.
export const answers = {
    "exceptions-generics": a({
        basic: [
            `- **Checked exceptions** extend §Exception§ (but not §RuntimeException§), e.g. §IOException§, §SQLException§. The compiler forces you to **catch or declare** them, so they model *recoverable, external* failures the caller should plan for.
- **Unchecked exceptions** are §RuntimeException§ and its subclasses (§NullPointerException§, §IllegalArgumentException§) plus §Error§ (§OutOfMemoryError§). No compiler enforcement; they usually indicate **programming errors** or unrecoverable states.

Modern practice (and Spring's) favours unchecked exceptions: checked ones leak implementation details through every signature and tempt people to write empty catch blocks. Use checked only when the caller can realistically recover. Whatever you choose, wrap with context (§new ServiceException("charge failed", cause)§) and never swallow an exception silently.`,
            `**try-with-resources** (Java 7) automatically closes any object implementing §AutoCloseable§ when the block exits, normally or by exception.

~~~java
try (var in = Files.newBufferedReader(path);
     var out = Files.newBufferedWriter(target)) {
    // use in / out
}   // closed in REVERSE order of declaration: out, then in
~~~

Benefits over try/finally: no forgotten §close()§, no nested finally clutter, and **suppressed exceptions** are handled correctly. If the body throws and §close()§ also throws, the body's exception is the one propagated and the close failure is attached via §getSuppressed()§ (in a hand-written finally the close exception would *replace* the original).`,
        ],
        intermediate: [
            `Generics exist **only at compile time**. The compiler checks types, then **erases** them: a type parameter becomes its bound (or §Object§) and casts are inserted where needed. At run time a §List<String>§ and a §List<Integer>§ are both just §List§.

Consequences:
- You cannot do §new T()§, §new T[10]§, or §instanceof List<String>§.
- §void f(List<String>)§ and §void f(List<Integer>)§ clash (same erasure).
- Generic type information is not available by reflection on instances (frameworks use "type tokens" such as §TypeReference§ to capture it).
- The compiler generates **bridge methods** to keep overriding working.
- Unchecked casts can cause *heap pollution* and a late §ClassCastException§.

It was chosen for backward compatibility with pre-Java-5 code.`,
            `**PECS: Producer Extends, Consumer Super.** It tells you which wildcard to use.

- If a collection only **produces** (you read from it): §List<? extends Number>§. You can read items as §Number§ but cannot add (the compiler does not know the exact subtype).
- If it only **consumes** (you write into it): §List<? super Integer>§. You can add §Integer§s, but reads come back as §Object§.

~~~java
static <T> void copy(List<? super T> dest, List<? extends T> src) {
    for (T item : src) dest.add(item);   // src produces, dest consumes
}
~~~

If you both read and write, use an exact type parameter. This is why §Collections.copy§ and §Comparator<? super T>§ look the way they do.`,
        ],
        advanced: [
            `Spring's default (inherited from EJB semantics) is to **roll back on unchecked exceptions (§RuntimeException§ and §Error§) only**. A checked exception is treated as an expected *business outcome*, so Spring **commits** the transaction.

This silently leaves partial data committed when a method throws, say, an §IOException§ after writing rows. Fix it explicitly:

~~~java
@Transactional(rollbackFor = Exception.class)
public void transfer(...) throws InsufficientFundsException { ... }
~~~

Related traps: catching the exception inside the method (so it never reaches the proxy) also prevents rollback, and throwing from an inner §REQUIRED§ method marks the shared transaction rollback-only even if the outer code catches it.`,
            `If the **finally block throws**, its exception **replaces** the one from the try block; the original is lost with no trace. The same happens if finally executes a §return§ (it also discards a thrown exception).

~~~java
try {
    throw new IllegalStateException("real problem");
} finally {
    throw new RuntimeException("cleanup failed");  // only this one is seen
}
~~~

Avoid by (1) not throwing or returning from finally, (2) preferring **try-with-resources**, which keeps the primary exception and attaches the close failure as a *suppressed* exception, or (3) wrapping cleanup in its own try/catch and using §addSuppressed§.`,
        ],
        scenario: [
            `A 500 with no logs means failures were **swallowed or logged without context**, or the error never reached a central handler. A good design:

1. **Do not swallow:** no empty §catch§ and no §catch (Exception e) {}§ around the gateway call.
2. **Translate at the boundary:** catch the provider's low-level exception once and rethrow a domain exception with the **cause** (§PaymentGatewayException("charge failed for order " + id, e)§).
3. **Log once, with context:** the global handler logs the stack trace, order id and a **correlation id**. Avoid "log and rethrow" at every layer (duplicate noise).
4. **Map to the right status** in a §@ControllerAdvice§: 402/422 for declined, 502/504 for downstream failure or timeout, not a blanket 500, and return a safe body (no stack trace).
5. **Timeouts and retries** on the call so it fails fast, plus a metric/alert on the failure rate.

Result: the on-call engineer can search one correlation id and see the real cause.`,
        ],
    }),

    "lambdas-streams": a({
        basic: [
            `- **map** transforms each element into **exactly one** result: §Stream<T>§ → §Stream<R>§.
- **flatMap** maps each element to a **stream** and then flattens all those streams into one: use it for one-to-many or nested structures.

~~~java
List<List<String>> nested = List.of(List.of("a","b"), List.of("c"));

nested.stream().map(List::stream);       // Stream<Stream<String>>: awkward
nested.stream().flatMap(List::stream)    // Stream<String>: a, b, c
              .toList();

orders.stream().flatMap(o -> o.getItems().stream());  // all items of all orders
~~~

The same idea applies to §Optional§: §flatMap§ avoids §Optional<Optional<T>>§.`,
            `Streams are **lazy**: **intermediate operations** (§filter§, §map§, §sorted§...) only *describe* the pipeline; nothing runs until a **terminal operation** (§collect§, §forEach§, §count§, §findFirst§) is invoked.

When it runs, each element flows through the whole pipeline one at a time (so there is no intermediate collection per stage), and **short-circuiting** terminals (§findFirst§, §anyMatch§, §limit§) can stop early. That is what makes infinite streams (§Stream.iterate§) usable.

Two gotchas: a stream can be consumed **only once** (reuse throws §IllegalStateException§), and side effects inside §peek§/§map§ may not run at all if there is no terminal operation or it short-circuits.`,
        ],
        intermediate: [
            `Both are collectors that split a stream into groups.

- **groupingBy(classifier)** → §Map<K, List<T>>§ with **any number of keys** (e.g. group orders by city). Supports downstream collectors (§counting§, §summingInt§, §mapping§).
- **partitioningBy(predicate)** → §Map<Boolean, List<T>>§ with **exactly two keys**, §true§ and §false§, and both keys are *always present* (an empty list if nothing matched).

~~~java
Map<String, List<Order>>  byCity = orders.stream().collect(groupingBy(Order::city));
Map<Boolean, List<Order>> bigOrSmall =
    orders.stream().collect(partitioningBy(o -> o.total() > 1000));
~~~

Use partitioningBy for a yes/no split where you need both sides.`,
            `The parallel stream runs on the **shared common ForkJoinPool**, sized for CPU-bound work (cores - 1). For DB or HTTP calls this is wrong:

- **Blocking I/O** ties up the few common-pool threads, so *every* parallel stream and §CompletableFuture§ in the JVM slows down or stalls.
- **Transactions and security context are thread-bound** in Spring (§ThreadLocal§), so worker threads run without the caller's transaction/connection, causing surprising behaviour.
- You can **exhaust the connection pool** or hammer the database with uncontrolled concurrency.
- Error handling and ordering are harder to reason about.

Better: batch the queries (§WHERE id IN (...)§), or use a **dedicated, bounded** executor (§CompletableFuture§ with your own pool, or virtual threads) where you control concurrency.`,
        ],
        advanced: [
            `Short-circuiting operations (§limit§, §findFirst§, §findAny§, §anyMatch§, §allMatch§, §noneMatch§) **stop pulling elements as soon as the result is known**.

This works because elements are processed **one at a time through the whole pipeline** (a "vertical" traversal), not stage by stage. The terminal operation asks the source for the next element only when it needs one; once it is satisfied it stops and the rest of the source is never touched.

~~~java
Stream.iterate(1, n -> n + 1)           // infinite
      .filter(n -> n % 7 == 0)
      .limit(3)                          // stops after 7, 14, 21
      .toList();
~~~

Contrast with **stateful** operations like §sorted§ and §distinct§, which must consume the entire upstream before emitting anything (they act as barriers, so a §limit§ after §sorted§ cannot save the sort work).`,
            `A §Collector<T, A, R>§ is defined by five pieces: a **supplier** (new accumulator), an **accumulator** (add an element), a **combiner** (merge two accumulators, needed for parallel streams), an optional **finisher** (convert accumulator to the result type) and **characteristics** (§UNORDERED§, §IDENTITY_FINISH§...).

~~~java
// Collects the N largest elements
static <T extends Comparable<T>> Collector<T, PriorityQueue<T>, List<T>> topN(int n) {
    return Collector.of(
        PriorityQueue::new,
        (heap, x) -> { heap.offer(x); if (heap.size() > n) heap.poll(); },
        (a, b) -> { a.addAll(b); while (a.size() > n) a.poll(); return a; },
        heap -> new ArrayList<>(heap),
        Collector.Characteristics.UNORDERED);
}
~~~

The accumulation must be associative and the combiner correct, otherwise parallel results will be wrong.`,
        ],
        scenario: [
            `Group by city, sum spend per customer, then take the top 3 customers per city.

~~~java
record Order(String city, String customerId, BigDecimal amount) {}

Map<String, List<String>> top3PerCity = orders.stream()
    .collect(Collectors.groupingBy(Order::city,
        Collectors.groupingBy(Order::customerId,
            Collectors.reducing(BigDecimal.ZERO, Order::amount, BigDecimal::add))))
    .entrySet().stream()
    .collect(Collectors.toMap(
        Map.Entry::getKey,
        e -> e.getValue().entrySet().stream()
              .sorted(Map.Entry.<String, BigDecimal>comparingByValue().reversed())
              .limit(3)
              .map(Map.Entry::getKey)
              .toList()));
~~~

Points to mention: use §BigDecimal§ for money, the first pass is O(n) and the sort is only over each city's customers, and **if the data lives in a database, do this in SQL** (§SUM§ with §ROW_NUMBER() OVER (PARTITION BY city ORDER BY spend DESC)§) rather than loading 1M rows into memory.`,
        ],
    }),

    "jvm-memory-gc": a({
        basic: [
            `**Heap** = shared memory for **objects** and arrays, managed by the garbage collector; all threads see it. Sized with §-Xms§/§-Xmx§; running out gives §OutOfMemoryError: Java heap space§.

**Stack** = one per thread; holds **stack frames** with local variables, primitives and *references* (the objects themselves live on the heap), plus method call state. Memory is freed automatically when the method returns. It is small (§-Xss§, ~1 MB) and exhausting it (deep recursion) gives §StackOverflowError§.

Key points: stack data is thread-private and needs no synchronisation; heap data is shared and needs care; and stack allocation/deallocation is far faster than heap allocation plus GC.`,
            `**Garbage collection** automatically reclaims memory from objects that can no longer be reached, so you do not call §free()§.

The JVM starts from **GC roots** (local variables on thread stacks, static fields, JNI references) and marks everything reachable from them. Anything not marked is garbage and is reclaimed (swept, compacted or copied away).

Important consequences: "unreachable", not "unused", is the criterion, so a forgotten reference causes a **memory leak** even with GC; GC causes **pauses** (stop-the-world) whose length matters for latency; and §System.gc()§ is only a hint and generally should not be called.`,
        ],
        intermediate: [
            `Generational GC relies on the **weak generational hypothesis**: *most objects die young* (request objects, temporaries), while a few live a long time (caches, singletons).

- **Young generation** (Eden + two survivor spaces): new objects are allocated in Eden. A **minor GC** copies the few survivors to a survivor space and clears Eden almost for free, because it only touches live objects in a small region.
- Objects that survive several minor GCs (the tenuring threshold) are **promoted** to the **Old generation**.
- **Old generation** is collected much less often (a mixed or major/full GC), which is more expensive.

Why it works: collecting a small region frequently is cheap and reclaims most garbage, so the expensive full scan of the whole heap is rare. A **card table** tracks old→young references so a minor GC need not scan the old gen.`,
            `A Java leak is an object that is **still reachable but no longer needed**, so GC cannot free it. Common causes:

- **Static or long-lived collections** that only grow (a static §Map§ used as a cache without eviction).
- **Unbounded caches** and queues.
- **Listeners / callbacks** registered but never unregistered.
- **§ThreadLocal§ values** in thread pools that are never §remove()§d (threads live forever, so the value does too).
- **Unclosed resources** (streams, connections, JDBC result sets).
- **Inner classes** and lambdas capturing an outer instance (§this§).
- **ClassLoader leaks** (redeploys in app servers) and interned/duplicated strings.

Symptom: old-gen usage climbs *after each full GC* until §OutOfMemoryError§. Fix with bounded caches (Caffeine with size/TTL), weak references where appropriate, and try-with-resources.`,
        ],
        advanced: [
            `**G1** (the default since Java 9) splits the heap into many equal **regions** and collects the regions with the most garbage first. You give it a **pause-time goal** (§-XX:MaxGCPauseMillis§, default 200 ms). Evacuation (copying live objects) happens in **stop-the-world** pauses; marking is concurrent. Good balance of throughput and latency for heaps up to tens of GB.

**ZGC** targets **very low latency**: almost all work (marking, relocation) is **concurrent** using coloured pointers and load barriers, so pauses are typically **under 1 ms regardless of heap size** (works from small heaps to multi-terabyte). Generational ZGC (JDK 21+) improves its throughput and memory use. The price: some extra CPU and memory overhead.

Choose **G1** as the default; choose **ZGC** for latency-sensitive services with large heaps or strict p99 targets; use **Parallel GC** for batch jobs where only throughput counts.`,
            `1. **Capture it:** run with §-XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=...§, or on a live process §jcmd <pid> GC.heap_dump file.hprof§ (or §jmap -dump§). Dumps are large and contain sensitive data, so handle them carefully.
2. **Open it** in **Eclipse MAT** (or VisualVM / YourKit).
3. Look at the **Leak Suspects** report, the **Histogram** (which classes have the most instances/bytes), and the **Dominator Tree** sorted by **retained size** (memory that would be freed if that object died).
4. For a suspicious object use **Path to GC Roots (excluding weak references)** to see *what is holding it* (a static map, a ThreadLocal, a cache).
5. Take **two dumps** some time apart and compare to see what grows.
6. Fix the owner of the reference, redeploy and confirm that old-gen usage after GC is flat.`,
        ],
        scenario: [
            `First separate two different failures: a Java **§OutOfMemoryError§** (heap exhausted) versus the container being **OOMKilled** (exit code 137), which can happen even if the heap is fine, because the process uses more than the container limit *in total*.

1. **Check the limit vs JVM sizing:** is §-Xmx§ close to the container limit? Heap is only part of memory. Use §-XX:MaxRAMPercentage§ (e.g. 60-75%).
2. **Look at the trend** (Prometheus/Grafana, GC logs): does **old-gen after full GC** keep climbing? Then it is a heap leak, so take a heap dump (§jcmd GC.heap_dump§) and analyse in MAT.
3. **If heap is flat but RSS grows:** non-heap memory. Check **Metaspace**, **thread count × stack size**, **direct byte buffers** (Netty), native libraries, and use **Native Memory Tracking** (§-XX:NativeMemoryTracking=summary§).
4. Correlate the growth with deploys, traffic, a specific endpoint or a scheduled job.
5. Fix (bounded cache, close resources, remove ThreadLocal, right-size limits), then verify with a soak test and an alert on memory growth rate.`,
        ],
    }),

    "threads-basics": a({
        basic: [
            `- A **process** is a running program with its **own address space** (memory, file handles). Processes are isolated, so communication needs IPC (pipes, sockets), and creating/switching is heavy.
- A **thread** is a unit of execution **inside** a process. Threads of the same process **share the heap and globals** but have their own stack and program counter. They are cheaper to create and switch, and can communicate through shared memory, which is also why they need synchronisation.

Consequences: a crash in one process normally does not take down another, but an uncaught problem in one thread can corrupt shared state for all threads of the process. In Java, each §Thread§ maps to an OS thread (until virtual threads, which are cheap and multiplexed onto few OS threads).`,
            `Both represent a task to run on a thread.

| | Runnable | Callable<V> |
|---|---|---|
| Method | §void run()§ | §V call() throws Exception§ |
| Returns a result | No | **Yes** |
| Can throw checked exceptions | No | **Yes** |
| Submit via | §Thread§, §execute§, §submit§ | §submit§ (returns a §Future<V>§) |

Use §Callable§ with an §ExecutorService§ when you need a value or want exceptions to surface through §future.get()§ (wrapped in §ExecutionException§). With a plain §Runnable§ an exception only kills that thread or goes to the uncaught-exception handler.`,
        ],
        intermediate: [
            `§volatile§ guarantees two things for a field:

1. **Visibility:** a write by one thread is immediately visible to other threads that read it (no stale value cached in a CPU register/cache).
2. **Ordering:** it creates a **happens-before** edge: everything the writer did *before* the volatile write is visible to a reader after it reads that value. It also prevents reordering around the access.

It does **not** guarantee **atomicity** of compound actions: §volatile int count; count++§ is still unsafe.

Good uses: a **stop flag** (§volatile boolean running§), safe publication of an immutable object, and the double-checked-locking singleton. For counters use §AtomicInteger§ / §LongAdder§; for multi-step invariants use §synchronized§ or locks.`,
            `§count++§ looks like one operation but is three: **read** the value, **add 1**, **write** it back. Two threads can interleave:

~~~
Thread A reads 5      Thread B reads 5
Thread A writes 6     Thread B writes 6     // one increment lost
~~~

This is a **race condition** (a lost update). Making the field §volatile§ does not help because it fixes visibility, not atomicity.

Fixes: §AtomicInteger.incrementAndGet()§ (lock-free CAS), §LongAdder§ for high contention counters, or §synchronized§ / a lock around the update. For a count that spans multiple servers, push the atomicity into the database or Redis (§INCR§).`,
        ],
        advanced: [
            `The **Java Memory Model** allows the compiler and CPU to reorder and cache operations, so without rules one thread may not see another's writes. **Happens-before** is the guarantee: *if action A happens-before action B, then A's effects are visible to B and A is ordered before B.*

Key rules:
- **Program order:** within one thread, each action happens-before later ones.
- **Monitor lock:** an unlock of a monitor happens-before every later lock of the same monitor.
- **Volatile:** a write to a volatile field happens-before every later read of it.
- **Thread start/join:** §start()§ happens-before the new thread's actions; a thread's actions happen-before another thread's successful §join()§ on it.
- **Final fields** are safely published after construction, and the relation is **transitive**.

Without a happens-before edge between a write and a read you have a **data race** and there are no guarantees.`,
            `Two reasons.

1. **Spurious wakeups:** a waiting thread may return from §wait()§ without any notify (allowed by the spec and OS behaviour).
2. **The condition may no longer hold:** between the notify and the waiter reacquiring the lock, another thread may have consumed the item (several waiters, or §notifyAll§). The waiter must re-test.

~~~java
synchronized (lock) {
    while (queue.isEmpty()) {      // while, never if
        lock.wait();
    }
    item = queue.poll();
}
~~~

Always pair it with state guarded by the same lock, and prefer §notifyAll§ unless you are sure that only one waiter can proceed. In real code use §BlockingQueue§ or §Condition§ instead of raw wait/notify.`,
        ],
        scenario: [
            `Stock goes negative because "check then decrement" is not atomic. Solutions at different layers:

1. **Database (best, authoritative):** a single atomic statement: §UPDATE inventory SET qty = qty - 1 WHERE sku = ? AND qty >= 1§ and check "rows affected = 1". Add a §CHECK (qty >= 0)§ constraint as a last defence.
2. **Pessimistic lock:** §SELECT ... FOR UPDATE§ inside a transaction (or JPA §PESSIMISTIC_WRITE§), then update.
3. **Optimistic lock:** a §version§ column; update §WHERE version = ?§ and retry on conflict.
4. **Application layer:** §synchronized§ / a §Lock§ only protects **one JVM**, so it fails with multiple instances. Use a **distributed lock** (Redis) or route all updates for a SKU through a single-partition queue (Kafka) if serialisation is required.
5. **Idempotency** keys so retries do not double-decrement.

Interview answer: fix it in the database first, because it is the one place all servers share.`,
        ],
    }),

    "concurrency-executors": a({
        basic: [
            `Creating a thread per task is expensive (each thread costs about 1 MB of stack plus OS scheduling) and **unbounded**: a traffic spike can create thousands of threads and exhaust memory. A **thread pool** gives you:

- **Reuse:** threads are created once and reused, removing creation cost and latency.
- **Bounded concurrency:** a limit on parallelism protects the CPU, memory and downstream services.
- **A queue** to absorb bursts and a **rejection policy** for overload.
- **Lifecycle control:** graceful §shutdown()§, naming, uncaught-exception handling, metrics.

Use the right pool size for the work type: roughly the number of cores for CPU-bound tasks, larger for I/O-bound tasks.`,
            `- **Future** (Java 5) represents a pending result but is limited: you can only **block** with §get()§ or poll §isDone()§, you cannot attach callbacks, combine futures, or handle errors in a pipeline.
- **CompletableFuture** (Java 8) is a **composable, non-blocking** future: chain with §thenApply§, §thenCompose§, §thenCombine§, §exceptionally§/§handle§, wait for many with §allOf§/§anyOf§, and complete it manually.

~~~java
CompletableFuture.supplyAsync(() -> loadUser(id), pool)
    .thenCombine(CompletableFuture.supplyAsync(() -> loadOrders(id), pool),
                 UserView::new)
    .exceptionally(ex -> UserView.empty());
~~~

Always pass your own executor for blocking work (the default is the shared common pool) and put timeouts on calls (§orTimeout§).`,
        ],
        intermediate: [
            `§ThreadPoolExecutor§ follows this order for every new task:

1. If fewer than **corePoolSize** threads are running → **start a new thread** (even if others are idle).
2. Otherwise **enqueue** the task in the work queue.
3. If the **queue is full** and fewer than **maximumPoolSize** threads exist → start an extra thread.
4. If the queue is full and max threads are running → apply the **rejection policy**.

The surprising part: extra threads beyond core are created *only when the queue is full*. So with an **unbounded queue** (§LinkedBlockingQueue§ default, as in §newFixedThreadPool§) maximumPoolSize is **never used** and the queue can grow until you run out of memory. Use a bounded queue and an explicit rejection policy for production pools.`,
            `Both transform a future's result when it completes. The difference is whether your function returns a plain value or another future (the **map vs flatMap** distinction).

- **thenApply(fn)**: §fn§ returns a **value** → §CompletableFuture<U>§.
- **thenCompose(fn)**: §fn§ returns a **CompletableFuture<U>** → flattened into §CompletableFuture<U>§ (avoids §CompletableFuture<CompletableFuture<U>>§).

~~~java
CompletableFuture<User>  user  = findUser(id);
CompletableFuture<String> name = user.thenApply(User::name);               // value
CompletableFuture<Order>  order = user.thenCompose(u -> findLastOrder(u)); // async call
~~~

Use §thenCompose§ for **dependent async steps**; use §thenCombine§ for two **independent** futures.`,
        ],
        advanced: [
            `Rule of thumb: **threads = cores × (1 + wait time / compute time)**. If a request spends 90 ms waiting on I/O and 10 ms computing on 8 cores, then 8 × (1 + 9) = 80 threads. Then check it against **Little's Law** (§concurrency = throughput × latency§): 500 req/s × 0.1 s = 50 in-flight requests.

But sizing is bounded by what is **downstream**: do not make a pool larger than the DB connection pool or the third-party rate limit. Therefore:
- Use **separate pools (bulkheads)** per dependency so one slow service cannot consume all threads.
- Use a **bounded queue** and timeouts.
- **Load-test** and monitor active threads, queue size and rejections, then tune.
- On Java 21+ consider **virtual threads**, which make "one thread per blocking task" cheap, so you limit concurrency with a semaphore rather than pool size.`,
            `When the pool and queue are saturated, §ThreadPoolExecutor§ invokes a **RejectedExecutionHandler**:

- **AbortPolicy** (default): throws §RejectedExecutionException§. Fails fast; the caller must handle it.
- **CallerRunsPolicy**: the *submitting thread* runs the task itself. This creates natural **back-pressure** (the producer slows down) but can block the caller, e.g. a web request thread.
- **DiscardPolicy**: silently drops the new task (dangerous: data loss).
- **DiscardOldestPolicy**: drops the oldest queued task and retries the new one.
- **Custom handler**: log, count a metric, persist to a retry queue, or return HTTP 429/503.

Production choice: bounded queue + AbortPolicy (translated to 429/503) or CallerRuns for back-pressure, with a metric and alert on rejections.`,
        ],
        scenario: [
            `All pool threads waiting with no CPU activity points to **thread starvation**. The usual causes:

1. **Nested submission deadlock:** a task running in the pool submits subtasks to the **same pool** and blocks on their §Future.get()§. When every thread is a waiting parent, no thread is free to run a child.
2. **Slow downstream without timeouts:** every thread is blocked on an HTTP/DB call to a degraded service, and the queue grows unbounded behind it.
3. A lock held by a thread that is itself waiting for a pool thread.

Confirm with a **thread dump** (§jstack§/§jcmd Thread.print§): all pool threads are in §Future.get§ or a socket read.

**Prevent it:** separate pools per dependency (bulkhead); never block on the same pool you run in (use §thenCompose§ chains instead); **timeouts** on every remote call; bounded queue plus rejection with back-pressure; a **circuit breaker**; and alerts on queue depth and active threads.`,
        ],
    }),

    "synchronization-locks": a({
        basic: [
            `| | synchronized | ReentrantLock |
|---|---|---|
| Acquire/release | Automatic at block exit (even on exception) | Manual: §lock()§ then §unlock()§ **in finally** |
| Try without blocking | No | §tryLock()§, §tryLock(timeout)§ |
| Interruptible wait | No | §lockInterruptibly()§ |
| Fairness | No | Optional (§new ReentrantLock(true)§) |
| Multiple conditions | One (§wait/notify§) | Many (§newCondition()§) |
| Read/write split | No | Via §ReentrantReadWriteLock§ |

Both are **reentrant** and provide the same visibility guarantees. Default to **synchronized** (simpler, can't leak a lock, well optimised); choose **ReentrantLock** when you need timeouts, interruptibility, fairness or multiple conditions.

~~~java
lock.lock();
try { /* critical section */ } finally { lock.unlock(); }
~~~`,
            `A **deadlock** is when two or more threads wait **forever** for locks held by each other.

~~~java
// Thread 1: lock(A) then lock(B)
// Thread 2: lock(B) then lock(A)   // each holds one and waits for the other
~~~

Symptoms: requests hang, CPU is idle, thread pool exhausted. Diagnose with a **thread dump** (§jstack§ / §jcmd Thread.print§), which reports "Found one Java-level deadlock" and shows the lock cycle. Prevent with consistent **lock ordering**, timeouts via §tryLock§, and holding fewer locks for shorter time. Databases also deadlock (two transactions locking rows in opposite order), and the DB aborts one victim, so the app must retry.`,
        ],
        intermediate: [
            `A deadlock needs **all four** (Coffman) conditions, so breaking any one prevents it:

1. **Mutual exclusion** (a resource is held exclusively): reduce with immutable data, lock-free structures (atomics, concurrent collections).
2. **Hold and wait** (holds one while requesting another): acquire everything at once, or use §tryLock§ and back off/release if you cannot get all.
3. **No preemption** (locks cannot be taken away): use §tryLock(timeout)§ and release on failure.
4. **Circular wait** (a cycle of waiters): impose a **global lock order** (e.g. always lock the account with the smaller id first).

In practice the most reliable and cheapest cure is **consistent lock ordering** plus **keeping critical sections tiny** and never calling unknown (alien) code while holding a lock.`,
            `Both make threads wait for others, but their purpose differs.

- **CountDownLatch**: a **one-shot** gate. A counter starts at N; threads call §countDown()§, and others block on §await()§ until it reaches 0. Cannot be reset. Use: "wait until all N services have started", or a start signal for tests.
- **CyclicBarrier**: **N threads wait for each other** at a barrier, and when all arrive they all proceed. It is **reusable** (resets each cycle) and may run a barrier action. Use: phased parallel computation where each phase needs all workers finished.

Memory aid: a latch is "wait for **events**" (the waiters need not be the counters); a barrier is "wait for **each other**". For finer control look at §Phaser§, §Semaphore§ and §CompletableFuture.allOf§.`,
        ],
        advanced: [
            `**CAS (compare-and-swap)** is an atomic CPU instruction: "set the variable to *new* only if it currently equals *expected*; report whether it succeeded". Java exposes it through §AtomicInteger.compareAndSet§ and §VarHandle§. Lock-free code loops:

~~~java
int prev, next;
do { prev = value.get(); next = prev + 1; }
while (!value.compareAndSet(prev, next));   // retry on contention
~~~

It avoids blocking, but spins under heavy contention (use §LongAdder§ there).

**ABA problem:** a value changes A → B → A between your read and your CAS, so the CAS succeeds although the state changed in between (dangerous in lock-free linked structures, since pointers may have been freed and reused). Fix with a **version stamp**: §AtomicStampedReference§ (or §AtomicMarkableReference§) compares both value and stamp.`,
            `Java 8+ §ConcurrentHashMap§ locks at **bucket level**:

- **Empty bucket:** insert with a lock-free **CAS** on the table slot.
- **Non-empty bucket:** take §synchronized§ on the **head node** of that bucket, then walk and update the list or tree. Updates to different buckets run fully in parallel.
- **Reads** are lock-free, relying on §volatile§ node fields.
- If the table is resizing, the thread helps transfer bins first.

Compound methods (§compute§, §merge§, §computeIfAbsent§) run the function **while holding the bucket lock**, which makes them atomic but means the function must be **short and must not touch the same map** (it can deadlock or throw).`,
        ],
        scenario: [
            `A JVM lock cannot help across two servers; the guarantee must come from something **both servers share**, and the database is the natural arbiter.

1. **Atomic conditional update:** §UPDATE items SET stock = stock - 1 WHERE id = ? AND stock > 0§; proceed only if exactly one row was updated. Simple, fast and correct.
2. **Row lock:** §SELECT ... FOR UPDATE§ in a transaction, then decrement.
3. **Optimistic version check** with retry on conflict.
4. **Reservation pattern:** create a reservation row with a **unique constraint** (and TTL) before payment, then confirm or release.
5. **Distributed lock** (Redis/Redlock, ZooKeeper) only if the work spans systems; use a **fencing token** so a stale lock holder cannot write.
6. **Serialise via a queue** partitioned by item id (Kafka) so one consumer handles each item.

Add **idempotency keys** so retries cannot double-buy, and a §CHECK (stock >= 0)§ as a final safety net. The loser of the race gets a clean "sold out" response.`,
        ],
    }),

    "sql-advanced": a({
        basic: [
            `All three number rows within an ordered partition; they differ on **ties**.

| score | ROW_NUMBER | RANK | DENSE_RANK |
|---|---|---|---|
| 100 | 1 | 1 | 1 |
| 100 | 2 | 1 | 1 |
| 90 | 3 | **3** | **2** |
| 80 | 4 | 4 | 3 |

- **ROW_NUMBER:** unique sequence, ties broken arbitrarily (add a tiebreaker column for determinism). Good for de-duplication ("keep rn = 1").
- **RANK:** ties share a rank and the **next rank skips** numbers.
- **DENSE_RANK:** ties share a rank and **no gaps**. Best for "Nth highest value".

~~~sql
SELECT name, score, DENSE_RANK() OVER (ORDER BY score DESC) AS rnk FROM results;
~~~`,
            `An **index** is a separate sorted data structure (usually a **B-tree**) that lets the database find rows without scanning the whole table: lookups, range scans and ordered reads become O(log n) instead of O(n).

Costs: every INSERT/UPDATE/DELETE must also **update each index**, so write throughput drops; indexes take **disk and memory**; and too many indexes slow writes and confuse the planner.

Good candidates: columns used in §WHERE§, §JOIN§ keys (foreign keys!), §ORDER BY§ and §GROUP BY§, and high-**selectivity** columns. Poor candidates: tiny tables, columns with few distinct values (a boolean), and write-heavy columns that are rarely queried. Always confirm usage with §EXPLAIN§.`,
        ],
        intermediate: [
            `A composite B-tree index on **(a, b, c)** is sorted by a, then b within a, then c within b. So the database can use it only from the **left**:

- §WHERE a = ?§ ✅ uses the index
- §WHERE a = ? AND b = ?§ ✅
- §WHERE a = ? AND b = ? AND c = ?§ ✅
- §WHERE b = ?§ or §WHERE c = ?§ ❌ cannot seek (the data is not sorted by b alone)
- §WHERE a = ? AND c = ?§ ⚠ uses only the "a" part for seeking

A **range** condition (§a > 5§, §LIKE 'x%'§) on a column usually stops later columns from being used for seeking, so order columns as **equality columns first, then the range column**, then sort columns. Wrapping the column in a function (§WHERE LOWER(email)=?§) or a leading wildcard (§LIKE '%x'§) also prevents index use unless there is a matching functional index.`,
            `**Clustered:** the table rows are physically stored **in the index's order**, so the index *is* the table. There can be only **one**. In MySQL InnoDB the **primary key is the clustered index**; in SQL Server you choose it.

**Non-clustered (secondary):** a separate structure holding key values plus a pointer to the row. In InnoDB the pointer is the **primary key**, so a lookup by secondary index costs a second lookup into the clustered index (a "bookmark lookup") unless the index covers the query.

PostgreSQL has no clustered index in this sense: the table is a **heap** and all indexes are secondary (§CLUSTER§ reorders once but does not maintain it).

Practical consequences: keep the clustered/primary key **short and monotonic** (auto-increment or time-ordered ids) to avoid page splits and to keep every secondary index small.`,
        ],
        advanced: [
            `A **covering index** contains **all the columns a query needs**, so the database can answer from the index alone, an **index-only scan**, with no trip to the table.

~~~sql
-- Query:
SELECT customer_id, total FROM orders WHERE status = 'PAID' AND created_at > ?;

-- Covering index (PostgreSQL / SQL Server syntax):
CREATE INDEX idx_orders_paid ON orders (status, created_at) INCLUDE (customer_id, total);
~~~

Benefit: removes random table I/O, often a big speed-up for hot read paths. Trade-offs: a wider index uses more memory and slows writes, and index-only scans in PostgreSQL also depend on the visibility map being current (autovacuum). Use sparingly for the few critical queries rather than for everything.`,
            `Run §EXPLAIN§ (estimated) or §EXPLAIN ANALYZE§ (actually executes and shows real times and row counts) and read the tree from the **innermost node outward**.

Look at:
- **Scan type:** Seq/full scan vs Index scan vs **Index-only** scan. A seq scan on a large table with a selective filter is a red flag.
- **Estimated vs actual rows:** a big gap means **stale statistics** (§ANALYZE§) or correlated columns.
- **Join algorithm:** nested loop (good for few rows with an index), hash join, merge join. A nested loop over a million rows is bad.
- **Sort / temp files** (spilling to disk), "Rows Removed by Filter" (index not selective enough), and the **cost / time** of each node.
- **Index Cond vs Filter:** a condition shown as *Filter* was not used to seek.

Then change one thing at a time (index, rewrite, statistics) and re-run EXPLAIN.`,
        ],
        scenario: [
            `A jump from 20 ms to 8 s after adding a filter means the new predicate defeated the old plan. My approach:

1. **EXPLAIN (ANALYZE, BUFFERS)** the real query with real parameters, and compare with the old plan. Look for a new sequential scan or a bad join order, and estimated vs actual rows.
2. **Check the predicate:** is it **sargable**? A function on the column (§WHERE DATE(created_at)=?§), implicit type conversion, a leading wildcard §LIKE '%x'§, or an §OR§ across columns can prevent index use.
3. **Add or adjust an index** matching the filter and sort: composite with equality columns first, then range/sort. Create it online (§CREATE INDEX CONCURRENTLY§ in PostgreSQL) to avoid blocking writes on a 50M-row table.
4. **Refresh statistics** (§ANALYZE§) if estimates are far off.
5. Reduce work: select only needed columns, use keyset pagination instead of deep §OFFSET§.
6. Rule out **lock waits** or a different cause (a different parameter value with low selectivity).

Finally verify on production-like data, check that write latency did not regress due to the new index, and add the query to monitoring.`,
        ],
    }),

    "transactions-isolation": a({
        basic: [
            `**ACID** describes the guarantees of a database transaction:

- **Atomicity:** all statements succeed or none do (an all-or-nothing commit/rollback). Money is never debited without being credited.
- **Consistency:** a transaction takes the database from one *valid* state to another, honouring constraints (foreign keys, unique, checks). Part of this is the application's responsibility.
- **Isolation:** concurrent transactions do not see each other's partial work; the strength is configurable (isolation levels).
- **Durability:** once committed, data survives crashes (via the write-ahead log and fsync).

Typical example: a transfer debits account A and credits account B inside one transaction.`,
            `A **dirty read** is reading data that another transaction has **written but not yet committed**. If that transaction later rolls back, you acted on data that never officially existed.

~~~
T1: UPDATE accounts SET balance = 0 WHERE id = 1;   -- not committed
T2: SELECT balance FROM accounts WHERE id = 1;      -- sees 0 (dirty!)
T1: ROLLBACK;                                       -- T2 used a phantom value
~~~

It is only possible at **READ UNCOMMITTED**. The default levels (READ COMMITTED and above) prevent it. The other anomalies to name: **non-repeatable read** (the same row read twice gives different values), **phantom read** (a repeated range query returns new rows) and **write skew / lost update**.`,
        ],
        intermediate: [
            `Both prevent lost updates and inconsistent writes; they differ in **when** they handle conflict.

- **Pessimistic:** assume conflicts are likely, so **lock first** (§SELECT ... FOR UPDATE§, JPA §PESSIMISTIC_WRITE§). Others wait. Safe and simple under high contention, but reduces concurrency and can **deadlock** or hold locks too long.
- **Optimistic:** assume conflicts are rare, so **do not lock**; add a **version** column and make the update conditional (§UPDATE ... SET ..., version = version + 1 WHERE id = ? AND version = ?§, JPA §@Version§). If 0 rows are updated, someone else changed it: throw/retry.

Choose **optimistic** for read-heavy, low-contention data (a user profile edit, long "think time" in a UI). Choose **pessimistic** for hot rows with high contention where retries would be wasted (inventory of a popular item), and keep those transactions very short.`,
            `**MVCC (Multi-Version Concurrency Control)** keeps **multiple versions of each row** so that **readers do not block writers and writers do not block readers**.

Each transaction reads from a **snapshot**: it sees the versions that were committed when its statement (READ COMMITTED) or transaction (REPEATABLE READ) began. An UPDATE creates a **new version** and marks the old one as expired; old versions are removed later (PostgreSQL **VACUUM**, InnoDB **purge** via undo logs).

Benefits: consistent reads with no read locks and high concurrency. Costs: storage for old versions, **bloat** and vacuum/purge overhead, and long-running transactions that keep old versions alive. MVCC is used by PostgreSQL, MySQL InnoDB, Oracle and others; writers still conflict with other writers on the same row.`,
        ],
        advanced: [
            `The SQL standard says REPEATABLE READ may allow phantom reads, but implementations differ.

**PostgreSQL REPEATABLE READ** = **snapshot isolation**: the whole transaction sees one snapshot, so no dirty, non-repeatable **or phantom** reads. If you try to update a row another transaction changed since your snapshot, you get a **serialisation failure** (SQLSTATE 40001), so the app must **retry**. It still permits **write skew** (two transactions read overlapping data and write disjoint rows, breaking an invariant); only SERIALIZABLE prevents it.

**MySQL InnoDB REPEATABLE READ** (the default): plain §SELECT§s read a snapshot, but §UPDATE§ / §SELECT ... FOR UPDATE§ read the **latest committed** data and use **next-key locks** to block phantoms in the locked range. Consequence: a read-modify-write done as "SELECT, then UPDATE ... SET x = <computed value>" can silently **lose an update**; use §SET x = x + 1§ or lock the row.

Takeaway: do not assume "REPEATABLE READ" means the same thing across databases.`,
            `**Write-ahead logging (WAL):** before a change to a data page is applied, the **log record describing it is appended to a sequential log** and flushed to disk (§fsync§) at commit. Only then is the commit acknowledged.

Why this gives durability:
- Appending to a log is a fast **sequential** write; data pages can be flushed **lazily** in the background (checkpoints).
- After a crash, recovery **replays (redoes) committed changes** from the log and **undoes** uncommitted ones, so the database returns to a consistent state with no committed data lost.
- **Group commit** batches many transactions into one fsync for throughput.

Tuning trade-off: settings like PostgreSQL §synchronous_commit = off§ or InnoDB §innodb_flush_log_at_trx_commit = 2§ trade a little durability (the last moments before a crash) for speed. The WAL also powers replication and point-in-time recovery.`,
        ],
        scenario: [
            `The race: both transactions read stock = 1, both pass the check, both decrement. Three robust fixes:

| Approach | How | Pros | Cons |
|---|---|---|---|
| **Atomic conditional update** | §UPDATE stock SET qty = qty - ? WHERE id = ? AND qty >= ?§, check rows affected | Simplest, fastest, no explicit lock handling | Only fits single-row invariants |
| **Pessimistic lock** | §SELECT ... FOR UPDATE§, check, update, commit | Easy to reason about; handles multi-step logic | Serialises hot rows; deadlock risk; keep tx short |
| **Optimistic lock** | §version§ column; update §WHERE version = ?§; retry on 0 rows | No locks held; good at low contention | Retries/wasted work under high contention |

Also possible: **SERIALIZABLE** isolation with retry (correct but heavy), and a **§CHECK (qty >= 0)§ constraint** as a safety net that makes the database reject the overselling write.

My recommendation: the atomic conditional update for inventory, with the constraint behind it, because it is correct under every isolation level and across multiple app servers.`,
        ],
    }),

    "spring-ioc-di": a({
        basic: [
            `**Dependency Injection** means an object does **not create** its collaborators; they are **supplied** from outside (by the Spring container, in constructor arguments, setters or fields). This is the practical form of *Inversion of Control* and the Dependency Inversion Principle.

~~~java
@Service
class OrderService {
    private final PaymentGateway gateway;          // an interface
    OrderService(PaymentGateway gateway) { this.gateway = gateway; }  // injected
}
~~~

Benefits: **loose coupling** (depend on interfaces), **testability** (pass a mock in a plain unit test with no Spring), configuration in one place, and lifecycle/scope management by the container. Without it you would write §new StripeGateway()§ inside the service and couldn't swap or test it easily.`,
            `**Constructor injection is preferred.**

- Dependencies can be **§final§**, so the object is immutable and always fully initialised (no half-built state).
- Required dependencies are **explicit** in the signature; the app fails fast at startup if one is missing.
- Easy to **unit test** with plain §new§, no reflection or Spring.
- It makes **too many dependencies** (a design smell) visible, and prevents circular dependencies.
- Since Spring 4.3, a single constructor needs no §@Autowired§.

**Field injection** (§@Autowired private X x§) hides dependencies, forces reflection or Spring in tests, can't be §final§, and allows null/half-built objects. Use **setter injection** only for truly optional dependencies.`,
        ],
        intermediate: [
            `A bean's **scope** controls how many instances the container creates:

- **singleton** (default): **one shared instance** per container. Must be stateless / thread-safe.
- **prototype**: a **new instance every time** it is requested. Spring does not manage its destruction.
- **request**, **session**, **application**, **websocket** (web-aware): one per HTTP request, session, ServletContext, etc.

~~~java
@Component @Scope("prototype") class ShoppingCart { }
@Component @RequestScope class RequestContext { }
~~~

Classic pitfall: injecting a **prototype into a singleton** gives you the *same* prototype instance forever, because injection happens once. Fix with §ObjectProvider<T>§ / §Provider§, §@Lookup§, or a scoped proxy (§proxyMode = TARGET_CLASS§). Also, never keep per-request state in a singleton field.`,
            `§@Repository§ is a **stereotype** specialisation of §@Component§ (so it is picked up by component scanning) marking the persistence layer. What it adds:

1. **Exception translation:** with the §PersistenceExceptionTranslationPostProcessor§ (auto-registered in Spring Boot), vendor-specific exceptions (§SQLException§, Hibernate / JPA exceptions) are translated into Spring's unchecked, technology-agnostic **§DataAccessException§** hierarchy (§DuplicateKeyException§, §DataIntegrityViolationException§...). The service layer therefore does not depend on JPA/JDBC details.
2. **Semantic clarity:** documents the role, and aspects/pointcuts can target it.

§@Service§ and §@Controller§ are likewise specialisations of §@Component§ (§@Controller§ gets web-layer handling). Spring Data repository interfaces get this behaviour automatically.`,
        ],
        advanced: [
            `For a singleton bean, in order:

1. **Instantiate** (constructor or factory method).
2. **Populate dependencies** (injection of fields/setters).
3. **Aware callbacks** (§BeanNameAware§, §ApplicationContextAware§...).
4. **BeanPostProcessor.postProcessBeforeInitialization**.
5. **Initialisation:** §@PostConstruct§ → §InitializingBean.afterPropertiesSet()§ → custom §initMethod§.
6. **BeanPostProcessor.postProcessAfterInitialization**: this is where **AOP proxies** (§@Transactional§, §@Async§) are created and wrapped around the bean.
7. **Bean is ready** and used.
8. On shutdown: §@PreDestroy§ → §DisposableBean.destroy()§ → custom §destroyMethod§.

Why it matters: in the constructor, dependencies of field injection are not yet set; and what other beans receive is the **proxy**, not the raw object, which explains self-invocation problems. Prototype beans skip the destruction phase.`,
            `Spring supports circular dependencies **only for singleton beans using setter or field injection**: it exposes an **early, not fully initialised reference** through its three-level singleton cache so the other bean can be wired.

**Constructor injection cannot do this** (neither bean can be created first) and fails with §BeanCurrentlyInCreationException§. Since Spring Boot 2.6, circular references are **prohibited by default** (§spring.main.allow-circular-references=false§).

It is a **design smell**: two classes that know each other are tightly coupled and hard to test and reason about. Fixes: extract the shared logic into a **third class** that both depend on, invert the relation with an **event/callback**, move one dependency to a method parameter, or as a last resort use §@Lazy§ on one injection point.`,
        ],
        scenario: [
            `Spring fails with **§NoUniqueBeanDefinitionException§**: when it must inject a §PaymentGateway§ and finds two candidate beans, it cannot guess which one you want, so startup fails.

Ways to resolve it:
- **§@Primary§** on the default implementation.
- **§@Qualifier("stripe")§** at the injection point (or name the bean and match by parameter/field name).
- Inject **all** of them: §List<PaymentGateway>§ or §Map<String, PaymentGateway>§ (bean name → bean) and select at runtime, which is also a neat Strategy pattern.
- Make only one exist per environment with **§@Profile§** or §@ConditionalOnProperty§.
- Remove the unneeded implementation from the component scan.

~~~java
@Service class CheckoutService {
    CheckoutService(@Qualifier("stripe") PaymentGateway gateway) { ... }
}
~~~`,
        ],
    }),

    "spring-boot-internals": a({
        basic: [
            `It is a convenience meta-annotation combining three annotations:

1. **§@SpringBootConfiguration§**, a specialised §@Configuration§ (the class can declare §@Bean§ methods).
2. **§@EnableAutoConfiguration§**, which turns on Spring Boot's auto-configuration (create beans based on the classpath and properties).
3. **§@ComponentScan§**, which scans the **package of the annotated class and its sub-packages** for §@Component§, §@Service§, §@Controller§ and so on.

That last point is why the main class should sit in the **root package**: beans in sibling or parent packages are *not* discovered. You can restrict what is auto-configured with §exclude§ or §@ComponentScan(basePackages=...)§.`,
            `A **starter** is a curated **dependency descriptor** (a Maven/Gradle artifact with no code of its own) that pulls in everything you need for a feature, with **compatible versions** managed by Boot's BOM. E.g. §spring-boot-starter-web§ brings Spring MVC, Jackson, embedded Tomcat and validation basics; §spring-boot-starter-data-jpa§ brings Hibernate, Spring Data JPA and a connection pool.

The starter itself only declares dependencies; the **auto-configuration** triggered when those classes appear on the classpath is what actually creates and configures the beans. So adding a starter often means "works with zero configuration" because of defaults you can later override.`,
        ],
        intermediate: [
            `Auto-configuration classes are ordinary §@Configuration§ classes guarded by **conditions**:

- **§@ConditionalOnClass§**: only if a class is on the classpath (e.g. a JDBC driver, §DataSource§).
- **§@ConditionalOnMissingBean§**: only if *you* did not already define a bean of that type, which is how your own beans **override** the defaults.
- **§@ConditionalOnProperty§**, §@ConditionalOnBean§, §@ConditionalOnWebApplication§, etc.

They are listed in §META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports§ (older versions: §spring.factories§) and are loaded **after your own configuration**, so user-defined beans take priority.

Debug with §--debug§ or §debug=true§: Boot prints the **conditions evaluation report** (positive matches, negative matches with the reason). The Actuator §/actuator/conditions§ shows the same.`,
            `From highest to lowest priority (simplified):

1. **Command-line arguments** (§--server.port=9000§)
2. **§SPRING_APPLICATION_JSON§** and JVM **system properties** (§-Dserver.port=9000§)
3. **OS environment variables** (§SERVER_PORT=9000§, relaxed binding)
4. **Profile-specific files** (§application-prod.yml§), external ones before packaged ones
5. **§application.properties/yml§** (external beside the jar, then inside the jar)
6. **§@PropertySource§** annotations
7. **Default properties** (§SpringApplication.setDefaultProperties§)

Practical rule: **external config overrides what is packaged in the jar**, which lets the same artifact run in every environment. Tests add §@TestPropertySource§ and §@SpringBootTest(properties=...)§ above these. Inspect the final values at runtime with Actuator §/env§ and §/configprops§.`,
        ],
        advanced: [
            `The convention is **two modules** (plus an optional umbrella):

1. **§acme-spring-boot-autoconfigure§** with the logic:
   - an §@AutoConfiguration§ class with §@Bean§ methods guarded by §@ConditionalOnClass§ / §@ConditionalOnMissingBean§ / §@ConditionalOnProperty§;
   - a §@ConfigurationProperties("acme")§ class for typed settings;
   - registration in §META-INF/spring/...AutoConfiguration.imports§;
   - optional §additional-spring-configuration-metadata.json§ so IDEs auto-complete the properties.
2. **§acme-spring-boot-starter§**, an empty module whose pom depends on the autoconfigure module and the needed libraries.

Name it §acme-spring-boot-starter§ (the §spring-boot-starter-*§ prefix is reserved for Spring's own). Make every bean **back off** with §@ConditionalOnMissingBean§ so users can override it, keep it opt-out friendly, and test with §ApplicationContextRunner§.`,
            `Because auto-configured beans are guarded by §@ConditionalOnMissingBean§, the simplest way is to **declare your own bean of that type**; the auto-configured one then backs off.

~~~java
@Configuration
class MyConfig {
    @Bean
    DataSource dataSource() { /* custom pool config */ }
}
~~~

Other options:
- **Exclude** the auto-configuration entirely: §@SpringBootApplication(exclude = DataSourceAutoConfiguration.class)§ or §spring.autoconfigure.exclude=...§.
- **Tune** it through its properties (§spring.datasource.*§) with no code.
- Mark yours **§@Primary§** if both beans must coexist.
- Customise via callback beans (e.g. §Jackson2ObjectMapperBuilderCustomizer§, §WebMvcConfigurer§) rather than replacing everything.

Use §--debug§ to confirm which auto-config backed off.`,
        ],
        scenario: [
            `Find out **which bean was created and why**, rather than guessing.

1. Start with §--debug§ (or Actuator §/actuator/conditions§): the conditions report shows which §DataSourceAutoConfiguration§ branch matched and which backed off.
2. List beans (§/actuator/beans§) to see how many §DataSource§ beans exist and which is §@Primary§.
3. Inspect **effective properties** (§/actuator/env§, §/configprops§) to see which source supplied §spring.datasource.url§: an environment variable, a profile file or a default.
4. Check the **active profiles** in the startup log ("The following profiles are active:"). The wrong profile is the most frequent cause.
5. Check the **classpath**: an embedded DB (H2/HSQL) on the runtime classpath makes Boot fall back to it when no URL is configured.
6. Look for config that was not picked up (missing env var, wrong key name in relaxed binding, config server unreachable).

Fix by setting the property explicitly or defining an explicit §@Bean@Primary§ DataSource, and add a startup assertion/health check so the mistake is caught early.`,
        ],
    }),

    "spring-aop-proxies": a({
        basic: [
            `**Aspect-Oriented Programming** separates **cross-cutting concerns** (transactions, logging, security, metrics, caching, retries) from business logic, so you write them once instead of repeating them in every method.

Vocabulary: **aspect** (the module, e.g. a logging class), **advice** (what to do: §@Before§, §@After§, §@Around§), **pointcut** (which methods, an expression), **join point** (a point in execution, in Spring always a **method execution**), **weaving** (applying aspects to targets).

Spring AOP is **proxy-based**: at runtime it wraps beans in a proxy that runs the advice around the call. §@Transactional§, §@Cacheable§, §@Async§ and §@PreAuthorize§ are all implemented this way. (Full AspectJ can weave at compile or load time and advise more than method calls, but it is rarely needed.)`,
            `Spring creates a proxy in one of two ways:

- **JDK dynamic proxy:** implements the target's **interfaces** (via §java.lang.reflect.Proxy§). Needs an interface; the proxy is *not* an instance of the concrete class, so injecting by concrete class fails.
- **CGLIB proxy:** generates a **subclass** of the target at runtime. Works without interfaces. Cannot proxy **§final§ classes or methods** (they cannot be overridden) and needs an accessible constructor (handled by Objenesis).

Spring Boot defaults to **CGLIB** (§spring.aop.proxy-target-class=true§), which avoids "cannot be cast" surprises. Either way, the proxy intercepts only calls that **come in through the proxy**, which leads directly to the self-invocation problem.`,
        ],
        intermediate: [
            `The advice lives in the **proxy**, not in your class. When another bean calls §orderService.placeOrder()§ it goes through the proxy, which starts the transaction. But when a method inside the same class calls §this.save()§, it calls the **raw object directly**, bypassing the proxy, so no transaction (or §@Async§, §@Cacheable§...) is applied.

~~~java
@Service class OrderService {
    public void process() { this.save(); }   // proxy bypassed: @Transactional ignored
    @Transactional public void save() { ... }
}
~~~

Fixes: **move** the method to **another bean** (cleanest), use §TransactionTemplate§ programmatically, inject the bean into itself (§@Lazy§) or use §AopContext.currentProxy()§ (ugly), or use **AspectJ weaving mode**. Related causes of "@Transactional does nothing": the method is not public/visible to the proxy, the class is not a Spring bean (created with §new§), or the exception is caught inside.`,
            `Propagation decides what happens when a transactional method is called while a transaction already exists.

- **REQUIRED** (default): **join** the existing transaction, or create one if none. All work commits or rolls back together.
- **REQUIRES_NEW**: **suspend** the current transaction and start a **brand new, independent** one. It commits or rolls back on its own and, if it commits, stays committed even if the outer transaction later rolls back. It uses a **second DB connection**, so overuse can exhaust the pool or deadlock.

Use REQUIRES_NEW for things that must persist regardless of the outer outcome: an audit log, a failure record, an idempotency record. Others to know: §MANDATORY§, §SUPPORTS§, §NOT_SUPPORTED§, §NEVER§, §NESTED§ (savepoint).`,
        ],
        advanced: [
            `By default Spring rolls back only for **unchecked exceptions**: §RuntimeException§ and §Error§. **Checked exceptions commit** the transaction. Override with §rollbackFor§ / §noRollbackFor§.

Further subtleties:
- If the exception is **caught inside** the transactional method, the proxy never sees it, so there is no rollback.
- With §REQUIRED§ propagation, an inner method that throws marks the **shared transaction rollback-only**. If the outer method catches the exception and tries to commit, you get an **§UnexpectedRollbackException§**.
- A rollback happens only for exceptions that propagate **out through the proxy**.
- §readOnly = true§ is an optimisation hint, not a security mechanism.

Always test the failure path: assert that data is actually rolled back.`,
            `§@Async§ is implemented by an AOP **proxy** (§AsyncAnnotationBeanPostProcessor§). When an annotated method is called through the proxy, the interceptor **wraps the call in a task and submits it to a §TaskExecutor§**, then returns immediately (§void§, §Future§ or §CompletableFuture§).

Requirements and caveats:
- You must enable it with **§@EnableAsync§**.
- It has the same **self-invocation limitation** as any proxy-based advice.
- Configure your own bounded §ThreadPoolTaskExecutor§ (the default may be unbounded or a simple per-task thread executor depending on setup).
- The **transaction, security context and MDC (log correlation id) do not propagate** to the new thread unless you add a task decorator.
- Exceptions from §void§ methods are lost unless you provide an §AsyncUncaughtExceptionHandler§; with a §CompletableFuture§ they surface in the future.`,
        ],
        scenario: [
            `The audit write needs its **own, independent transaction** so it commits even though the outer one rolls back: **§REQUIRES_NEW§ in a separate bean** (so the call goes through the proxy).

~~~java
@Service
class AuditService {
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void record(AuditEvent e) { repo.save(e); }   // commits on its own
}

@Service
class OrderService {
    private final AuditService audit;
    @Transactional
    public void place(Order o) {
        audit.record(new AuditEvent("ORDER_ATTEMPT", o.id()));  // already committed
        // ... business logic that may throw and roll back the order
    }
}
~~~

Watch out: it must be a **different bean** (self-invocation would skip REQUIRES_NEW), it takes a second DB connection (pool sizing), and a failure in the audit write should not hide the original error. If auditing can be eventually consistent, a more robust alternative is to publish an event or write to an **outbox** and persist it asynchronously.`,
        ],
    }),

    "rest-api-design": a({
        basic: [
            `- **PUT** **replaces** the entire resource with the representation you send (you must send all fields; missing ones are reset/removed). It is **idempotent**.
- **PATCH** applies a **partial update** (only the fields you send), e.g. §PATCH /users/7 {"phone":"..."}§. It is not guaranteed to be idempotent (a "increment by 1" patch is not), though a "set field to X" patch is in practice.

~~~
PUT   /users/7   {"name":"A","email":"a@x.com","phone":"1"}   // full document
PATCH /users/7   {"phone":"2"}                                 // only change phone
~~~

Choose PUT for simple, whole-resource updates and PATCH when resources are big or clients should not overwrite concurrent changes to other fields. PATCH formats: JSON Merge Patch (simple) or JSON Patch (explicit operations). Use §POST§ for creating or non-idempotent actions.`,
            `An operation is **idempotent** if performing it **multiple times has the same effect on the server's state as performing it once**. It is about the *state*, not the response (a repeated DELETE may return 404 the second time).

By HTTP definition: **GET, PUT, DELETE, HEAD, OPTIONS are idempotent**; **POST is not** (two POSTs create two resources); PATCH may or may not be.

Why it matters: networks fail, so clients **retry**, and a timeout does not tell the client whether the server processed the request. Idempotent endpoints are safe to retry. For non-idempotent operations such as creating a payment, you make them idempotent with an **Idempotency-Key** header (see the payments question).`,
        ],
        intermediate: [
            `- **400 Bad Request:** malformed JSON, missing or invalid fields (syntactic validation). Many teams use **422 Unprocessable Entity** for semantic validation failures; pick one convention and apply it consistently.
- **409 Conflict:** the request is valid but conflicts with the current state: duplicate unique value, an optimistic-lock version mismatch, an invalid state transition.
- Also: **401** (not authenticated) vs **403** (authenticated but not allowed), **404** (not found; sometimes also used to hide existence), **412** (If-Match precondition failed), **429** (rate limited).

Return a structured, consistent error body such as **RFC 7807 "Problem Details"** (§type§, §title§, §status§, §detail§, plus per-field errors) via a §@ControllerAdvice§, and never leak stack traces.`,
            `**Offset** (§?page=5&size=20§ / §LIMIT 20 OFFSET 80§):
- Simple, supports jumping to any page.
- **Slow for deep pages** (the DB scans and discards 80+ rows) and **unstable under changes**: if rows are inserted/deleted while the user pages, items are skipped or repeated.

**Cursor / keyset** (§?after=<opaque cursor>&limit=20§ using §WHERE (created_at, id) < (?, ?) ORDER BY created_at DESC, id DESC LIMIT 20§):
- Uses an index seek, so **constant cost at any depth**, and is **stable** under concurrent writes.
- No random page jumps; needs a deterministic, unique sort key (add id as a tiebreaker). Return an opaque **next cursor**.

Use cursors for feeds, large tables and infinite scroll; offset is fine for small admin tables.`,
        ],
        advanced: [
            `Use an **Idempotency-Key** (a client-generated UUID, one per logical payment attempt):

1. Client sends §POST /payments§ with header §Idempotency-Key: <uuid>§.
2. Server, in one atomic step, **inserts the key** into an idempotency table with a **unique constraint** (plus a hash of the request body and a status like §IN_PROGRESS§).
3. **First request:** process the payment, then store the **response** (status + body) against the key.
4. **Retry with the same key:** return the **stored response** and do *not* charge again. Same key but a different body → **422/409**. Still in progress → **409** or wait.
5. **Expire** keys after a window (e.g. 24 h).
6. Pass the key onward to the payment provider (Stripe supports the same header) so the downstream call is idempotent too.

The unique constraint is what makes concurrent duplicates safe; checking in application code first is not enough. Also record the payment result transactionally with the key so a crash between the charge and the stored response is recoverable by reconciliation.`,
            `The principle: **never break existing clients**. Prefer **additive, backward-compatible changes** and make version bumps rare.

- **Safe:** add new optional fields, new endpoints, new enum values (if clients tolerate unknown values: the **tolerant reader** rule). **Breaking:** remove or rename fields, change types or semantics, make an optional field required.
- **Versioning** when breaking changes are unavoidable: URI (§/v2/orders§), a header or media type. Run versions side by side.
- **Deprecate gracefully:** announce, add §Deprecation§ / §Sunset§ headers, monitor who still calls the old version, then retire.
- **Contract tests** (Pact / OpenAPI diff in CI) to catch accidental breaking changes.
- Use feature flags and expand-then-contract changes (add new, migrate, remove old).`,
        ],
        scenario: [
            `The root cause: a **non-idempotent checkout call plus an unreliable network**, so a retry after a timeout is treated as a new order. Fix the design end to end:

1. **Idempotency key:** the client generates a key when the user taps "Pay" and **reuses it on every retry**. The server stores it with a **unique constraint**, charges once, and returns the saved response on retries.
2. **Pass the key to the payment provider** so the charge itself is deduplicated.
3. **Make state queryable:** give the client a way to check §GET /orders/{id}§ / payment status after a timeout instead of blindly resubmitting.
4. **Client behaviour:** retry with exponential backoff and jitter only for safe cases; disable the button / show progress to prevent double taps.
5. **Reconciliation job** comparing provider charges with orders, to detect and refund any duplicates that still slip through.
6. Add metrics and alerts on duplicate-key hits.

This pairs **client-side retries** with **server-side deduplication**, which is the standard way to get effectively-once behaviour.`,
        ],
    }),
};
