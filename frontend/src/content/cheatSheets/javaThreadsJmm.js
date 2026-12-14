import { sheet } from "./util";

// Cheat sheet 1 of 2 for "Core Java: Multithreading & Concurrency".
// § = backtick, ~~~ = code fence. Facts are for Java 8+ unless a version is named.
export const javaThreadsJmm = sheet({
    id: "java-threads-jmm",
    module: "Core Java · Multithreading & Concurrency (1 of 2)",
    title: "Threads, Synchronization & the Java Memory Model",
    blurb: "Thread lifecycle, race conditions, synchronized, volatile, happens-before, wait/notify, interruption, deadlock, ThreadLocal and safe publication.",
    minutes: 50,

    sections: [
        {
            no: 1, id: "overview", title: "Module overview", view: "full", type: "md",
            body: `**What it is:** multithreading lets one JVM process run several threads of execution that share the same heap. The **Java Memory Model (JMM)** defines when one thread's writes are guaranteed to be visible to another and in what order operations may appear.

**Why it exists:** to use multiple CPU cores and to keep working while waiting on I/O (DB, network). Every web server, message consumer and batch job is multithreaded.

**The problem it creates:** shared mutable state. Without rules you get **race conditions**, **stale reads** and **deadlocks**, and the bugs are intermittent and hard to reproduce.

**Why interviewers care:** concurrency separates people who have *used* frameworks from people who understand what happens under load. It is asked in almost every backend round (§count++§, §volatile§, deadlock, "is HashMap thread-safe?", thread pool sizing).

**What a 3-5 year developer must know:** the three hazards (atomicity, visibility, ordering), §synchronized§ vs §volatile§ vs atomics, happens-before, thread states and what a thread dump shows, deadlock causes and fixes, interruption, and how to make code thread-safe by design.

### Subtopic map (study in this order)

| # | Subtopic | Priority |
|---|---|---|
| A | Process vs thread, creating threads, lifecycle | 🔴 P0 |
| B | Race conditions: atomicity, visibility, ordering | 🔴 P0 |
| C | §synchronized§ and monitors | 🔴 P0 |
| D | §volatile§ and happens-before (JMM) | 🔴 P0 |
| E | §wait/notify§, §join§, interruption | 🟡 P1 |
| F | Deadlock, livelock, starvation | 🔴 P0 |
| G | Thread-safe design: immutability, confinement, safe publication, ThreadLocal | 🟡 P1 |

> The second sheet, **Concurrency Utilities**, covers executors, CompletableFuture, locks, atomics, synchronizers and virtual threads.`
        },
        {
            no: 2, id: "concepts", title: "Fundamental concepts", view: "full", type: "md",
            body: `| Concept | Simple definition | Why it matters | Key detail | 💡 Example |
|---|---|---|---|---|
| 🔴 **Process vs thread** | Process = isolated program with its own memory; thread = execution path inside it | Threads share the heap, so they communicate cheaply and also corrupt each other cheaply | Each thread has its own stack and program counter | one JVM, many request threads |
| 🔴 **Race condition** | Result depends on timing of threads | Intermittent wrong results | Read-modify-write and check-then-act are the classics | §count++§ |
| 🔴 **Atomicity** | An operation completes as one indivisible step | Compound actions are not atomic | §count++§ is read, add, write | §AtomicInteger§ |
| 🔴 **Visibility** | A write by one thread becomes visible to others | Caches/registers can hide updates | Needs §volatile§, a lock or another happens-before edge | stop flag never seen |
| 🔴 **Ordering** | Order of operations as observed by other threads | Compilers and CPUs reorder | Within one thread results look sequential | unsafe publication |
| 🔴 **Monitor (intrinsic lock)** | Lock built into every object | Basis of §synchronized§ | Reentrant; gives mutual exclusion **and** visibility | §synchronized(this)§ |
| 🔴 **happens-before** | JMM guarantee: A's effects are visible to B and ordered before it | The language of correctness | unlock→lock, volatile write→read, start, join | see section 4 |
| 🔴 **Deadlock** | Threads wait on each other forever | Hangs the app silently | Needs four conditions (Coffman) | A holds L1 wants L2, B the reverse |
| 🟡 **Safe publication** | Sharing an object so others see it fully constructed | Prevents half-built objects | final fields, volatile, locks, static init | holder singleton |
| 🟡 **Thread confinement** | Data used by only one thread | No sharing, no locking | stack variables, §ThreadLocal§ | local variables |
| 🟡 **Context switch** | CPU moves between threads | Overhead of too many threads | microseconds each, plus cache loss | 5,000 threads on 8 cores |
| 🟡 **Daemon thread** | Background thread that doesn't keep the JVM alive | Exit behaviour | set before §start()§ | GC, housekeeping |`
        },
        {
            no: 3, id: "core", title: "Core knowledge", view: "full", type: "md",
            body: `### Creating threads 🔴
- §extends Thread§ (rarely best), **§Runnable§** (task, no result), **§Callable<V>§** (result + checked exception, used with executors). Prefer **executors** over raw threads.
- **§start()§** creates a new thread that runs §run()§. Calling **§run()§** directly just runs on the **current** thread. Calling §start()§ twice throws §IllegalThreadStateException§.
- Uncaught exceptions kill only that thread (handled by an §UncaughtExceptionHandler§).

### Thread states 🔴
| State | Meaning | How you get there |
|---|---|---|
| §NEW§ | created, not started | §new Thread()§ |
| §RUNNABLE§ | running or ready to run (also blocked in native I/O) | §start()§ |
| §BLOCKED§ | waiting to **enter** a monitor | contended §synchronized§ |
| §WAITING§ | waiting indefinitely | §wait()§, §join()§, §LockSupport.park()§ |
| §TIMED_WAITING§ | waiting with timeout | §sleep(ms)§, §wait(ms)§, §join(ms)§ |
| §TERMINATED§ | finished | §run()§ returned or threw |

### The three hazards 🔴
1. **Atomicity:** §count++§ = read, add, write. Two threads can interleave and lose an update.
2. **Visibility:** without synchronisation a thread may keep reading a stale cached value forever.
3. **Ordering:** the compiler/CPU may reorder independent operations; another thread can observe them out of order.

### synchronized 🔴
- Instance method locks **§this§**; static method locks the **§Class§ object**; a block locks the object you name.
- **Reentrant:** the owner can re-enter without deadlocking itself.
- Gives **mutual exclusion + visibility** (unlock *happens-before* the next lock of the same monitor) + ordering.
- Locks are released automatically on exit, even on exception.
- ⚠️ Never lock on a §String§ literal, boxed value, or a mutable/non-final field; prefer a private final lock object.

### volatile 🔴
- Guarantees **visibility** and **ordering** (a volatile write happens-before every later read of that variable).
- Does **not** make compound actions atomic: §volatile int c; c++§ is still a race.
- Right for: stop flags, status flags, safe publication of an immutable object, the reference in double-checked locking.

### wait / notify / join / sleep 🟡
- §wait()§ releases the monitor, must be called while holding it (else §IllegalMonitorStateException§), and must be in a **loop** (spurious wakeups, changed condition).
- §notify()§ wakes one waiter, §notifyAll()§ wakes all; prefer §notifyAll§ unless sure.
- §sleep()§ does **not** release locks. §join()§ waits for a thread to finish.

### Interruption 🔴
- §interrupt()§ sets a flag; it does not kill a thread. Blocking calls (§sleep§, §wait§, §join§, blocking queues) throw §InterruptedException§ and **clear** the flag.
- Never swallow it: either rethrow or restore with §Thread.currentThread().interrupt()§.
- §Thread.interrupted()§ **clears** the flag; §isInterrupted()§ does not.

### Deadlock 🔴
Needs all four: **mutual exclusion, hold and wait, no preemption, circular wait**. Break one: consistent **lock ordering**, §tryLock§ with timeout, acquire all at once, or avoid nested locks.
- **Livelock:** threads keep reacting to each other and make no progress. **Starvation:** a thread never gets the resource (unfair locks, low priority).

### Thread-safety strategies 🔴
1. **Don't share** (local variables, §ThreadLocal§).
2. **Don't mutate** (immutable objects, §final§ fields, §List.copyOf§).
3. **Synchronise** (§synchronized§, locks).
4. **Use concurrency utilities** (atomics, §ConcurrentHashMap§, queues).

### ThreadLocal 🟡
Per-thread value (e.g. user context, §SimpleDateFormat§). In **thread pools** threads are reused, so values **leak between requests** unless you §remove()§ in a §finally§. Java 21 previews §ScopedValue§ as a safer alternative.`
        },
        {
            no: 4, id: "internals", title: "Internal working (under the hood)", view: "full", type: "md",
            body: `### Why visibility bugs happen 🔴
~~~
 Thread A                         Thread B
 core 1 registers / L1 cache      core 2 registers / L1 cache
        \\                              /
         ---- shared main memory (heap) ----
~~~
Each core caches values and the JIT may hoist reads out of loops. Without a synchronisation action a write may sit in A's cache/store buffer, and B may never re-read memory:
~~~java
boolean running = true;                       // not volatile
void worker() { while (running) { } }          // JIT can turn this into: if (running) while (true) {}
void stop()   { running = false; }             // may never be seen
~~~

### The count++ race 🔴
~~~
 time   Thread A            Thread B           counter
  1     read  5                                5
  2                         read  5            5
  3     write 6                                6
  4                         write 6            6     <- one increment lost
~~~

### happens-before (JMM) 🔴
If action X happens-before Y, then X's effects are **visible** to Y and X is **ordered** before it. The rules:
| Rule | Meaning |
|---|---|
| Program order | in one thread, earlier actions happen-before later ones |
| Monitor lock | §unlock§ of a monitor happens-before every later §lock§ of it |
| Volatile | a write to a volatile happens-before every later read of it |
| Thread start | §t.start()§ happens-before any action in §t§ |
| Thread join | all actions in §t§ happen-before §t.join()§ returns |
| Interruption | §interrupt()§ happens-before the interrupted thread detects it |
| Final fields | after the constructor finishes, other threads see final fields correctly (if §this§ didn't escape) |
| Transitivity | A hb B and B hb C ⇒ A hb C |
Executors, §Future.get§, concurrent collections and locks all establish these edges for you (e.g. actions before §submit§ happen-before the task; the task happens-before §Future.get§).

### Monitor internals 🟡
Every object can act as a monitor (state lives in its header). A thread that finds it taken goes to the **entry set** (state §BLOCKED§); §wait()§ moves a thread to the **wait set** (state §WAITING§) and releases the lock; §notify§ moves one back to the entry set to re-acquire. The JVM uses cheap CAS-based locking when uncontended and inflates to an OS-level monitor under contention.

~~~
          lock free          +------------+  notify
 BLOCKED --(acquire)--> OWNER |  wait set  | <--------- WAITING
 (entry set)               \\--wait()-----> +------------+
~~~

### Double-checked locking 🔴
~~~java
class Singleton {
    private static volatile Singleton instance;          // volatile is REQUIRED
    static Singleton get() {
        if (instance == null) {                           // 1st check, no lock
            synchronized (Singleton.class) {
                if (instance == null) instance = new Singleton();   // 2nd check
            }
        }
        return instance;
    }
}
~~~
Without §volatile§, §new Singleton()§ (allocate, run constructor, assign reference) can be reordered so another thread sees a non-null **partially constructed** object.

### Reading a thread dump 🟡
~~~
"http-nio-8080-exec-7" #42 BLOCKED on java.lang.Object@5f2a  (waiting to lock <0x5f2a>)
        - locked <0x7c10> ...                    <- what this thread already holds
Found one Java-level deadlock:
"T1": waiting to lock monitor 0x..., which is held by "T2"
"T2": waiting to lock monitor 0x..., which is held by "T1"
~~~
Take **3 dumps 5-10 s apart** (§jstack <pid>§ or §jcmd <pid> Thread.print§). Many threads §BLOCKED§ on one monitor → contention; all pool threads §WAITING§ → starvation; the JVM prints deadlocks for you.

### Safe publication 🟡
An object is safely visible to other threads if it is published via: a **static initialiser**, a **volatile** field, a **final** field of a properly constructed object, a field guarded by a **lock**, or a **concurrent collection**. Never let §this§ escape from a constructor (e.g. registering a listener).`
        },
        {
            no: 5, id: "comparisons", title: "Comparison tables", view: "full", type: "md",
            body: `### synchronized vs volatile vs atomics 🔴
| Feature | §synchronized§ | §volatile§ | §Atomic*§ (CAS) |
|---|---|---|---|
| Mutual exclusion | ✅ | ❌ | ❌ (lock-free) |
| Visibility | ✅ | ✅ | ✅ |
| Atomic compound ops | ✅ (inside block) | ❌ | ✅ for its own methods |
| Blocks threads | yes | no | no (may retry) |
| Multi-variable invariants | ✅ | ❌ | ❌ (one variable) |
| **When to choose** | invariants over several fields | flags, safe publication | single counters/references |

### Thread vs Runnable vs Callable 🔴
| Feature | §Thread§ | §Runnable§ | §Callable<V>§ |
|---|---|---|---|
| What it is | a thread | a task | a task with result |
| Returns value | ❌ | ❌ | ✅ |
| Checked exception | ❌ | ❌ | ✅ |
| Reuse by pool | ❌ | ✅ | ✅ |
| **When to choose** | almost never | fire-and-forget task | task whose result/error you need |

### start() vs run() 🔴
| | §start()§ | §run()§ |
|---|---|---|
| Creates new thread | ✅ | ❌ |
| Runs on | new thread | calling thread |
| Call twice | §IllegalThreadStateException§ | allowed |

### sleep vs wait vs yield vs join 🔴
| Feature | §sleep§ | §wait§ | §join§ | §yield§ |
|---|---|---|---|---|
| Class | §Thread§ (static) | §Object§ | §Thread§ | §Thread§ (static) |
| Releases monitor | ❌ | ✅ | n/a | n/a |
| Needs synchronized | ❌ | ✅ | ❌ | ❌ |
| Woken by | timeout / interrupt | notify / timeout / interrupt | thread end | scheduler hint |
| Use | pause | condition coordination | wait for completion | rarely |

### Process vs thread 🔴
| | Process | Thread |
|---|---|---|
| Memory | own address space | shares heap, own stack |
| Creation / switch cost | high | low |
| Communication | IPC (sockets, pipes) | shared memory |
| Failure isolation | strong | one thread can corrupt all |

### Intrinsic lock vs ReentrantLock 🟡
| Feature | §synchronized§ | §ReentrantLock§ |
|---|---|---|
| Release | automatic | manual §unlock()§ in finally |
| tryLock / timeout | ❌ | ✅ |
| Interruptible wait | ❌ | ✅ |
| Fairness option | ❌ | ✅ |
| Multiple conditions | one wait set | many §Condition§s |
| **When to choose** | default | need the extra features |

### wait/notify vs notify vs notifyAll 🟡
| | §notify§ | §notifyAll§ |
|---|---|---|
| Wakes | one waiter | all waiters |
| Risk | wrong thread woken (lost signal) | thundering herd |
| **Choose** | only if all waiters are equivalent | **default** |`
        },
        {
            no: 6, id: "rules", title: "Rules and facts to memorise", view: "full", type: "md",
            body: `### Critical 🔴
- **§count++§ is not atomic.** §volatile§ doesn't fix it; use §AtomicInteger§, §LongAdder§ or a lock.
- **§volatile§ = visibility + ordering, never atomicity of compound actions.**
- **§start()§ not §run()§.** One §start()§ per thread.
- **Always §wait()§ in a loop** inside §synchronized§; notify must also hold the monitor.
- **§sleep§ keeps locks, §wait§ releases them.**
- **Never swallow §InterruptedException§**: rethrow or re-set the flag.
- **Release locks in §finally§** (§ReentrantLock§).
- **Lock ordering** prevents deadlock: always acquire multiple locks in the same global order.
- **Don't call unknown ("alien") code while holding a lock** (callbacks, overridable methods).
- **Compound actions on thread-safe collections still need atomicity** (check-then-act).
- **Double-checked locking needs §volatile§.**
- **ThreadLocal in pools must be removed.**

### Important 🟡
- Reads/writes of references and primitives (except non-volatile §long§/§double§) are atomic, but compound actions are not.
- A non-volatile §long§/§double§ write may be non-atomic in theory (JLS 17.7); a volatile one is atomic.
- Static §synchronized§ and instance §synchronized§ use **different locks** (§Class§ vs §this§).
- A thread can hold the same monitor many times (reentrancy); it must release as many times.
- §Thread.getState()§ is a monitoring aid, not for synchronisation.
- Daemon status must be set **before** §start()§. The JVM exits when only daemon threads remain.
- Thread priorities are hints; don't rely on them.
- Each thread reserves stack memory (typically **~1 MB** on 64-bit; §-Xss§), so thousands of platform threads are costly.
- Amdahl's law: speed-up is capped by the serial fraction (10% serial ⇒ max 10×).

### Good to know 🟢
- Thread-safe lazy singleton: **enum** or the **initialisation-on-demand holder** idiom (class loading is thread-safe).
- §Collections.synchronizedList§ still needs manual locking to iterate.
- Locks never make code fast; they make it correct. Reduce **scope** and **hold time**.
- Virtual threads (Java 21) change the cost model for blocking I/O (see sheet 2).`
        },
        {
            no: 7, id: "complexity", title: "Complexity and performance", view: "full", type: "md",
            body: `### Cost model 🔴
| Cost | Approximate order | Implication |
|---|---|---|
| Uncontended §synchronized§ | tens of ns | fine for most code |
| Contended lock / park-unpark | microseconds + context switch | contention is the real cost |
| Context switch | ~1-10 µs plus cache refill | too many runnable threads wastes CPU |
| Thread creation (platform) | tens of µs, ~1 MB stack reserve | pool threads |
| CAS (atomics) | ~ns uncontended, retries under contention | §LongAdder§ for hot counters |
| Cache-line ping-pong | ~100 ns | shared hot fields scale badly |

### Backend view 🟡
| Dimension | What drives it |
|---|---|
| **CPU** | context switches, spinning, GC with many threads |
| **Memory** | thread stacks (≈1 MB each), ThreadLocal data, queued tasks |
| **Latency** | lock wait time, thread-pool queueing, blocked I/O |
| **Throughput** | number of cores usable (Amdahl), lock granularity, contention |
| **Scalability limit** | threads vs cores; blocking I/O needs more threads than cores |

### Sizing rules of thumb 🟡
- **CPU-bound:** threads ≈ number of cores (+1).
- **I/O-bound:** threads ≈ cores × (1 + wait time / compute time).
- Always bound by downstream capacity (DB connection pool, third-party rate limits) and **measure**.

### Reducing contention 🟡
Shorter critical sections · lock striping/partitioning (§ConcurrentHashMap§) · read-write splits · atomics/§LongAdder§ · immutability and copy-on-write · thread confinement · avoid shared hot counters.`
        },
        {
            no: 8, id: "code", title: "Code cheat sheet", view: "full", type: "md",
            body: `### 1. Creating and starting threads 🔴
~~~java
Thread t = new Thread(() -> System.out.println("hello from " + Thread.currentThread().getName()), "worker-1");
t.start();            // NOT t.run()
t.join();             // wait for it (throws InterruptedException)
~~~
Prefer an §ExecutorService§ (sheet 2) over raw threads in real code.

### 2. Interrupt-friendly loop 🔴
~~~java
Runnable task = () -> {
    try {
        while (!Thread.currentThread().isInterrupted()) {
            doWork();
            Thread.sleep(100);                    // throws if interrupted
        }
    } catch (InterruptedException e) {
        Thread.currentThread().interrupt();       // restore the flag, then exit
    }
};
~~~
Never write §catch (InterruptedException e) {}§.

### 3. Fixing a counter 🔴
~~~java
class Counter {
    private int c;
    synchronized void inc() { c++; }              // mutual exclusion + visibility
    synchronized int get() { return c; }          // reads need the same lock
}
// or: AtomicInteger c = new AtomicInteger(); c.incrementAndGet();   // lock-free
~~~
Note §get()§ must be synchronised too, otherwise it may read a stale value.

### 4. Private lock object 🟡
~~~java
class Account {
    private final Object lock = new Object();     // callers can't synchronise on it
    private long balance;
    void deposit(long x) { synchronized (lock) { balance += x; } }
}
~~~

### 5. volatile stop flag 🔴
~~~java
class Worker implements Runnable {
    private volatile boolean running = true;
    public void run() { while (running) { doWork(); } }
    void stop() { running = false; }              // visible to the worker thread
}
~~~

### 6. wait/notify producer-consumer (the canonical pattern) 🟡
~~~java
class Box {
    private String item;
    synchronized void put(String s) throws InterruptedException {
        while (item != null) wait();              // loop, not if
        item = s; notifyAll();
    }
    synchronized String take() throws InterruptedException {
        while (item == null) wait();
        String s = item; item = null; notifyAll(); return s;
    }
}
~~~
In real code use a §BlockingQueue§ (sheet 2).

### 7. Deadlock and the fix 🔴
~~~java
// Deadlock: T1 transfer(a,b) locks a then b; T2 transfer(b,a) locks b then a.
void transfer(Account from, Account to, long amt) {
    Account first  = from.id() < to.id() ? from : to;       // global order by id
    Account second = first == from ? to : from;
    synchronized (first) { synchronized (second) { from.debit(amt); to.credit(amt); } }
}
~~~

### 8. Safe lazy singleton (holder idiom) 🟡
~~~java
class Config {
    private Config() {}
    private static class Holder { static final Config INSTANCE = new Config(); }   // class init is thread-safe + lazy
    static Config get() { return Holder.INSTANCE; }
}
~~~

### 9. ThreadLocal in a web filter 🟡
~~~java
private static final ThreadLocal<User> CURRENT = new ThreadLocal<>();
void doFilter(...) {
    CURRENT.set(resolveUser(req));
    try { chain.doFilter(req, res); }
    finally { CURRENT.remove(); }               // pool threads are reused: ALWAYS remove
}
~~~

### 10. Diagnosing a hang 🔴
~~~
jps                                   # find the PID
jcmd <pid> Thread.print > dump1.txt   # repeat 3 times, 5-10 s apart
# look for: "Found one Java-level deadlock", many BLOCKED on one monitor, pool threads all WAITING
~~~`
        },
        {
            no: 9, id: "questions", title: "Common interview questions", view: "full", type: "qa",
            groups: [
                {
                    title: "Level 1: Fundamentals",
                    items: [
                        { q: "Process vs thread?", a: "A process has its own address space; threads live inside a process and **share the heap** but each has its own stack and registers. Threads are cheaper to create and switch and communicate via shared memory, which is why they need synchronisation; one faulty thread can corrupt the whole process.", follow: ["What's shared and what's private per thread?", "How do processes communicate?"] },
                        { q: "How can you create a thread? Which is preferred?", a: "Extend §Thread§, implement §Runnable§, or submit a §Callable§ to an executor. Prefer §Runnable§/§Callable§ with an **executor**: it separates the task from execution, reuses threads and handles results/exceptions.", follow: ["Runnable vs Callable?", "Why not extend Thread?"] },
                        { q: "start() vs run()?", a: "§start()§ creates a new thread which then calls §run()§. Calling §run()§ executes on the current thread (no concurrency). Calling §start()§ twice throws §IllegalThreadStateException§.", follow: ["What does start do internally?"] },
                        { q: "What are the thread states?", a: "NEW, RUNNABLE, BLOCKED (waiting for a monitor), WAITING (wait/join/park), TIMED_WAITING (sleep/timeouts), TERMINATED.", follow: ["Difference between BLOCKED and WAITING?"] },
                        { q: "What is a race condition? Give an example.", a: "When correctness depends on the timing of threads. §count++§ is read-add-write; two threads can both read 5 and write 6, losing an update. Also check-then-act (§if (!map.containsKey(k)) map.put(k, v)§).", follow: ["How do you fix it?", "Is volatile enough?"] },
                        { q: "What does synchronized do?", a: "It acquires the object's monitor, giving **mutual exclusion**, **visibility** (unlock happens-before the next lock) and ordering. Instance methods lock §this§, static methods lock the class, blocks lock the given object. It's reentrant and releases on exit even if an exception occurs.", follow: ["Static vs instance synchronized?", "What is reentrancy?"] }
                    ]
                },
                {
                    title: "Level 2: Intermediate",
                    items: [
                        { q: "volatile vs synchronized?", a: "§volatile§ gives visibility and ordering for a single variable but no mutual exclusion or atomic compound actions. §synchronized§ gives all three and can protect invariants spanning several variables, at the cost of blocking. Use volatile for flags and safe publication; synchronized/atomics for read-modify-write.", follow: ["Why isn't volatile int ++ safe?", "Can volatile replace a lock?"] },
                        { q: "Why is count++ not thread-safe even if count is volatile?", a: "It compiles to read, add, write. Volatile makes each read/write visible but another thread can slip in between them. Use §AtomicInteger.incrementAndGet()§ (CAS), §LongAdder§, or synchronise.", follow: ["How does CAS work?"] },
                        { q: "sleep() vs wait()?", a: "§sleep§ is a static Thread method that pauses without releasing any lock. §wait§ is an Object method that must be called inside §synchronized§, **releases** the monitor, and waits for §notify§/timeout/interrupt. wait should be in a loop re-checking the condition.", follow: ["Why a loop?", "What if notify comes before wait?"] },
                        { q: "How should you handle InterruptedException?", a: "Interruption is a cooperative cancellation request. Either propagate it (declare/rethrow) or restore the flag with §Thread.currentThread().interrupt()§ and stop work. Swallowing it makes the thread impossible to cancel and breaks executors' shutdown.", follow: ["isInterrupted vs interrupted?", "Does interrupt stop a thread?"] },
                        { q: "How do deadlocks occur and how do you prevent them?", a: "Four conditions together: mutual exclusion, hold and wait, no preemption, circular wait. Prevent by acquiring locks in a consistent global order, using §tryLock§ with timeouts, holding fewer locks for shorter time, and not calling alien code under a lock. Detect with a thread dump (§jstack§).", follow: ["Livelock vs starvation?", "How do databases deadlock?"] },
                        { q: "What is a daemon thread?", a: "A background service thread that doesn't prevent JVM exit: the JVM terminates when only daemon threads remain (finally blocks may not run). Must be set before §start()§.", follow: ["Example of daemon threads in the JVM?"] }
                    ]
                },
                {
                    title: "Level 3: Advanced",
                    items: [
                        { q: "Explain the Java Memory Model and happens-before.", a: "The JMM defines which writes a read may observe given compiler/CPU reordering and caching. If action A happens-before B, A's effects are visible to B and ordered before it. Key edges: program order, monitor unlock→lock, volatile write→read, §Thread.start§, §Thread.join§, final-field freeze, transitivity. Without such an edge two threads accessing the same variable (one writing) form a data race with no guarantees.", follow: ["Name three happens-before rules.", "How do executors establish it?"] },
                        { q: "Why does double-checked locking need volatile?", a: "§instance = new Singleton()§ is allocate, construct, publish. Without volatile the publish can be reordered before construction completes, so another thread passes the unsynchronised null check and sees a partially built object. Volatile forbids that reordering and ensures visibility. The holder idiom or an enum avoids the issue.", follow: ["Alternative implementations?"] },
                        { q: "What is safe publication?", a: "Making an object reachable by other threads so they see its fully constructed state. Safe ways: static initialiser, volatile or final field, field guarded by a lock, concurrent collection/queue hand-off. Unsafe: assigning to a plain field and letting others read it; leaking §this§ from a constructor.", follow: ["Why are final fields special?", "What is 'this' escape?"] },
                        { q: "How do final fields help thread safety?", a: "After the constructor completes, any thread that obtains a reference sees the correct values of final fields (and objects reachable through them) without synchronisation, thanks to the JMM 'freeze' action, provided §this§ didn't escape. This is why immutable objects are safely shareable.", follow: ["Is an immutable object with a mutable List field safe?"] },
                        { q: "Why does wait() need synchronized and a loop?", a: "Checking the condition and waiting must be atomic with respect to notifiers, otherwise a notify could be lost between the check and the wait. The loop guards against spurious wakeups and against the condition changing before the woken thread re-acquires the lock (another consumer took the item).", follow: ["notify vs notifyAll?", "How would a Condition do this?"] },
                        { q: "How do ThreadLocals leak in a thread pool?", a: "Pool threads outlive requests, so a value set in one request remains for the next request run by that thread (wrong user context) and keeps its object graph alive (memory leak, class-loader leaks in app servers). Always §remove()§ in finally; consider ScopedValue (Java 21 preview) or passing context explicitly.", follow: ["InheritableThreadLocal in pools?"] },
                        { q: "How would you find the cause of a hung application?", a: "Take several thread dumps a few seconds apart. Look for 'Found one Java-level deadlock'; many threads BLOCKED on one monitor (contention); pool threads all WAITING on futures/IO (starvation or slow dependency). Correlate with metrics (pool queue depth, DB connections) and fix the lock order/timeouts/pool design.", follow: ["How do you tell livelock from deadlock?"] }
                    ]
                },
                {
                    title: "Level 4: Scenario-based",
                    items: [
                        { q: "A background loop never stops after you set a flag to false.", a: "The flag is non-volatile, so the JIT/CPU cache keeps the stale value. Make it §volatile§ (or use interruption). Verify the loop doesn't swallow the interrupt.", follow: ["Why does it work in debug mode?"] },
                        { q: "Two requests update the same inventory row and stock goes negative.", a: "Check-then-act race across threads and servers. Fix at the database (atomic conditional update §WHERE qty >= n§, row lock, or optimistic version) since a JVM lock doesn't cover other instances; use idempotency keys for retries.", follow: ["Why isn't synchronized enough?"] },
                        { q: "Users occasionally see another user's data.", a: "Likely a ThreadLocal (or non-thread-safe shared field in a singleton bean) leaking across requests on reused pool threads. Clear ThreadLocals in finally; keep singletons stateless; audit static mutable fields and non-thread-safe helpers like SimpleDateFormat.", follow: ["How would you reproduce it?"] },
                        { q: "Intermittent NullPointerException on a field that is assigned in a constructor.", a: "Unsafe publication or §this§ escape: another thread got the reference before construction finished or without a happens-before edge. Make fields final, publish via volatile/lock/safe holder, don't register listeners in constructors.", follow: ["What about double-checked locking?"] }
                    ]
                }
            ]
        },
        {
            no: 10, id: "scenarios", title: "Scenario-based engineering problems", view: "full", type: "scenarios",
            items: [
                {
                    title: "The application hangs: no errors, CPU is idle",
                    body: `**Problem:** requests time out; CPU near zero; no exceptions in logs.

**Possible causes**
- **Deadlock** (inconsistent lock order, nested locks across services/caches).
- All pool threads **waiting** on each other or on a dead dependency (no timeouts).
- A lock held across blocking I/O.

**Investigation**
- §jcmd <pid> Thread.print§ three times, a few seconds apart. Search for §Found one Java-level deadlock§, many §BLOCKED§ threads on one monitor, pool threads §WAITING§ in §Future.get§ or socket reads.
- Check DB connection pool, queue depth and downstream latency.

**Solutions**
- Fix lock ordering or remove nested locks; use §tryLock(timeout)§ and fail fast.
- Add timeouts to every remote call; separate pools per dependency (bulkheads).
- Release locks before I/O.

**Trade-offs:** timeouts convert hangs into errors (needs retry/fallback design); finer locks add complexity.`
                },
                {
                    title: "Counters and totals are wrong under load",
                    body: `**Problem:** metrics/balances drift; tests pass locally but fail under concurrency.

**Possible causes**
- §count++§ or §map.put(k, map.get(k) + 1)§ on shared state (lost updates).
- Non-thread-safe collection (§HashMap§, §ArrayList§) shared across threads.
- Reads without synchronisation seeing stale values.

**Investigation**
- Find shared mutable fields (static fields, singleton beans); write a concurrent stress test (many threads, latch start) and compare expected vs actual.

**Solutions**
- §AtomicInteger/LongAdder§, §ConcurrentHashMap.merge§, or a lock around the invariant.
- Make state per-thread and aggregate, or immutable snapshots.
- For cross-instance correctness use DB/Redis atomic operations.

**Trade-offs:** atomics are cheap but cover single variables; locks protect invariants but can contend; LongAdder trades exact reads for throughput.`
                },
                {
                    title: "Loop never terminates after setting a stop flag",
                    body: `**Problem:** a worker keeps running although another thread set §running = false§.

**Possible causes**
- Field isn't §volatile§ (stale value cached/hoisted by the JIT).
- Loop swallows interruption or blocks forever in an uninterruptible call.

**Investigation**
- Thread dump shows the worker §RUNNABLE§ in the loop; inspect the field declaration and loop body.

**Solutions**
- Declare the flag §volatile§, or better use §interrupt()§ plus a cancellation-aware loop.
- Use blocking calls with timeouts so the thread can re-check.

**Trade-offs:** volatile is cheap but only one variable; interruption integrates with blocking APIs and executors.`
                },
                {
                    title: "OutOfMemoryError: unable to create native thread",
                    body: `**Problem:** JVM fails to start new threads; process memory or thread count is huge.

**Possible causes**
- Thread-per-request or an unbounded pool (§newCachedThreadPool§) under load.
- Leaked threads (never terminated, pools created per request).
- OS limits (§ulimit -u§, container limits) or large §-Xss§.

**Investigation**
- Count threads (§jcmd Thread.print§, §ps -L§); group by name prefix to find the creator; check pool configs.

**Solutions**
- Use bounded pools with queues and rejection policies; reuse executors (create once).
- Reduce stack size if safe; raise limits only after fixing the leak.
- Consider virtual threads for blocking I/O workloads (Java 21).

**Trade-offs:** bounding rejects or delays work (back-pressure is a feature); virtual threads need different resource limiting (semaphores/connection pools).`
                },
                {
                    title: "Users occasionally see another user's data",
                    body: `**Problem:** rare cross-user data leaks in a pooled server.

**Possible causes**
- A §ThreadLocal§ set per request but never removed; the pool thread serves the next user.
- Non-thread-safe shared helper (e.g. §SimpleDateFormat§) or mutable state in a singleton.

**Investigation**
- Search for §ThreadLocal§, static mutable fields, and singleton fields mutated per request; reproduce with concurrent tests.

**Solutions**
- §remove()§ in §finally§ (filter/interceptor); prefer passing context explicitly or ScopedValue (preview in 21).
- Replace shared helpers with thread-safe ones (§DateTimeFormatter§) or per-call instances.

**Trade-offs:** explicit passing adds parameters; stateless beans are the cleanest but need discipline.`
                },
                {
                    title: "Rare NullPointerException / half-initialised object in production",
                    body: `**Problem:** fields that are always set in the constructor are sometimes seen as null or default.

**Possible causes**
- Unsafe publication (no happens-before) or §this§ escaping the constructor.
- Double-checked locking without §volatile§.

**Investigation**
- Review how the object is shared (static field, lazy init, listener registration in constructor).

**Solutions**
- Make fields §final§, publish via §volatile§, lock, static holder or a concurrent collection.
- Use the holder idiom or enum singleton; register listeners after construction (factory method).

**Trade-offs:** immutability may require copying; factories add an indirection but remove a class of bugs.`
                }
            ]
        },
        {
            no: 11, id: "mistakes", title: "Common mistakes and misconceptions", view: "full", type: "md",
            body: `| ⚠️ Mistake / misconception | ✅ Correct understanding |
|---|---|
| "volatile makes §count++§ thread-safe." | It only gives visibility/ordering; the read-modify-write is still racy. |
| "Calling §run()§ starts a thread." | §run()§ is a normal method call; §start()§ creates the thread. |
| "§synchronized§ on a method locks the method." | It locks §this§ (or the Class for static methods). Different instances don't exclude each other. |
| "Synchronising only the writer is enough." | Readers need the same lock (or volatile) to see the update. |
| "§sleep()§ releases the lock." | It does not; §wait()§ does. |
| "Use §if§ around §wait()§." | Always §while§: spurious wakeups and changed conditions. |
| "Catch InterruptedException and ignore it." | That breaks cancellation; rethrow or restore the interrupt flag. |
| "Thread-safe collection ⇒ thread-safe code." | Check-then-act and multi-step operations still need atomic methods or locks. |
| "Locking on a String/Integer/§this§ is fine." | Interned/boxed objects are shared with unrelated code; use a private final lock object. |
| "More threads = faster." | Past the core count, CPU-bound work slows down (context switches); I/O-bound work needs sizing by wait ratio. |
| "Deadlock only happens with synchronized." | Any blocking locks, DB row locks, thread-pool starvation and latches can deadlock. |
| "ThreadLocal is free memory-wise." | In pools it leaks values and objects until removed. |
| "Double-checked locking works without volatile on modern JVMs." | Not guaranteed; the reordering problem is real. |
| "Immutable means the class is thread-safe." | Only if it's *deeply* immutable (a final field pointing to a mutable list is not). |
| "Interview mistake: defining terms without a scenario." | Show the failing interleaving (two threads, three steps) and the fix. |`
        },
        {
            no: 12, id: "framework", title: "Interview answer framework", view: "full", type: "md",
            body: `### Structure
**Problem (what can go wrong) → Mechanism (why) → Fix → Trade-off → Example**

Concurrency answers are strongest when you **show the bad interleaving**, then the guarantee that fixes it.

### Example: "What does volatile do?"
**⛔ Weak answer**
> "Volatile means the variable is stored in main memory and it's thread safe."

Why weak: inaccurate ("thread safe"), no hint about atomicity, ordering or when to use it.

**✅ Strong answer**
> "volatile guarantees visibility and ordering for that one variable: a write happens-before every subsequent read, so other threads see the latest value and the compiler/CPU can't reorder around it. It does not provide atomicity of compound actions, so §volatile int count; count++§ is still a race; for that I'd use §AtomicInteger§ or a lock. I use volatile for flags like a stop signal, or to safely publish an immutable object, for example in double-checked locking."

### Drills
- **Define, then break it:** "§count++§ is read-add-write: T1 reads 5, T2 reads 5, both write 6."
- **Say the guarantee by name:** "monitor unlock happens-before the next lock."
- **Offer the alternative:** "or use an atomic / ConcurrentHashMap.merge."
- **Scenario answers:** *symptom → shared state? → evidence (thread dump, stress test) → fix → trade-off*.
- If unsure, say what you'd verify (a thread dump, a jcstress test) instead of guessing.`
        },
        {
            no: 13, id: "usecases", title: "Real-world engineering use cases", view: "full", type: "md",
            body: `### Backend use cases 🔴
- **Request handling:** servlet containers run each request on a pool thread; your beans must be thread-safe (stateless singletons).
- **Background jobs:** schedulers, §@Async§, batch workers sharing state.
- **Parallel I/O:** calling several downstream services concurrently and joining the results.
- **In-memory shared state:** counters, caches, registries guarded by locks or concurrent structures.

### Production use cases 🟡
- **Graceful shutdown:** interrupt/stop flags and awaiting termination.
- **Diagnostics:** thread dumps during incidents; naming threads for readable dumps.
- **Request context:** MDC/security context via ThreadLocal (and propagating it to async tasks).

### Architectural use cases 🟡
- The same hazards reappear across machines: **race conditions → distributed locks / DB constraints**, **visibility → cache invalidation**, **deadlock → lock ordering across services/DB rows**.
- Single-writer designs (one thread/actor per entity) avoid locking altogether.

### Performance use cases 🟡
- Reduce lock scope, striping, copy-on-write for read-mostly data, thread confinement.
- Avoid shared mutable hot spots; batch updates.

### Failure scenarios ⚠️
- Deadlock hangs, thread leaks, lost updates, stale flags, data leaks through ThreadLocals, partially constructed objects, swallowed interrupts blocking shutdown.`
        },
        {
            no: 14, id: "quick", title: "Quick revision (5-10 minutes)", view: "quick", type: "md",
            body: `### ⚡ Top concepts
- Threads share heap; each has own stack. Hazards: **atomicity, visibility, ordering**.
- §count++§ = read-add-write → race. Fix: atomic / lock.
- §synchronized§ = mutual exclusion + visibility; reentrant; instance=§this§, static=Class.
- §volatile§ = visibility + ordering, **no atomicity**.
- happens-before: program order, unlock→lock, volatile write→read, start, join, final fields, transitivity.

### ⚡ States
NEW → RUNNABLE ⇄ BLOCKED/WAITING/TIMED_WAITING → TERMINATED. BLOCKED = monitor; WAITING = wait/join/park.

### ⚡ Rules
- §start()§ not §run()§. §wait()§ in a **loop**, inside §synchronized§, releases lock; §sleep§ doesn't.
- Never swallow §InterruptedException§. Release locks in finally. Lock ordering avoids deadlock.
- Double-checked locking needs §volatile§. ThreadLocal in pools → §remove()§.

### ⚡ Deadlock
Coffman: mutual exclusion, hold-and-wait, no preemption, circular wait. Fix: ordering, tryLock+timeout, fewer/shorter locks. Detect: thread dump.

### ⚡ Safe design
Don't share → don't mutate (immutable/final) → synchronise → use concurrent utilities. Safe publication: static init, volatile, final, lock, concurrent collection.

### ⚡ Sizing
CPU-bound ≈ cores(+1); I/O-bound ≈ cores × (1 + wait/compute). Thread stack ≈ 1 MB.

### ⚡ Traps
volatile counter · swallowed interrupt · if-instead-of-while around wait · synchronizing on String/Integer · ThreadLocal leak · check-then-act on thread-safe collection · alien call under lock.

### 🎯 Critical questions
1. volatile vs synchronized. 2. Why isn't count++ atomic? 3. Explain happens-before. 4. Why DCL needs volatile. 5. Deadlock: cause, detect, fix. 6. sleep vs wait. 7. How to stop a thread safely.`
        },
        {
            no: 15, id: "onepage", title: "One-page ultra-quick revision", view: "quick", type: "md",
            body: `~~~
THREADS & JMM: ONE-PAGE SHEET
==============================================================================
HAZARDS      atomicity (count++)  |  visibility (stale cache)  |  ordering (reordering)
TOOLS        synchronized = exclusion + visibility + ordering (reentrant, releases on exit)
             volatile     = visibility + ordering ONLY (flags, safe publication, DCL ref)
             atomics/CAS  = lock-free single-variable updates (LongAdder for hot counters)
STATES       NEW RUNNABLE BLOCKED(monitor) WAITING(wait/join/park) TIMED_WAITING TERMINATED
HAPPENS-BEFORE  program order | unlock->lock | volatile write->read | start | join | final | transitivity

LOCK TARGET  instance method = this | static method = Class | block = given object
             private final Object lock is best; never String/Integer/mutable field

WAIT/NOTIFY  synchronized + while(!cond) wait()  ; notifyAll default ; wait RELEASES lock, sleep DOESN'T
INTERRUPT    flag only; blocking calls throw + clear flag; rethrow OR re-set; interrupted() clears

DEADLOCK     mutual exclusion + hold&wait + no preemption + circular wait
             FIX: lock ordering | tryLock(timeout) | fewer locks | no alien calls under lock
             DETECT: jcmd <pid> Thread.print x3  ("Found one Java-level deadlock")

SAFE DESIGN  confine -> immutable (final, deep) -> synchronize -> concurrent utilities
PUBLISH      static init | volatile | final | lock | concurrent collection ; never leak this
SINGLETON    enum | holder idiom | DCL WITH volatile
THREADLOCAL  remove() in finally (pools reuse threads)

SIZING       CPU-bound ~ cores | I/O-bound ~ cores*(1+wait/compute) | stack ~1MB/thread

CRITICAL MISTAKES
  - volatile counter           - run() instead of start()       - swallowed InterruptedException
  - if around wait()           - check-then-act on safe collection - ThreadLocal not removed
  - DCL without volatile       - holding locks during I/O / callbacks
~~~`
        },
        {
            no: 18, id: "priority", title: "Topic priority", view: "full", type: "md",
            body: `### 🔴 P0: Must know
- Thread vs process, creating threads, lifecycle/states, §start()§ vs §run()§.
- Race conditions; atomicity, visibility, ordering.
- §synchronized§ semantics and what it locks.
- §volatile§ vs §synchronized§ vs atomics.
- Deadlock: conditions, detection, prevention.
- Interruption handling; §wait/notify§ basics.

### 🟡 P1: Strongly recommended
- happens-before rules and safe publication; final-field semantics.
- Double-checked locking and singleton idioms.
- ThreadLocal pitfalls in pools.
- Reading thread dumps; livelock/starvation.
- Thread sizing and cost model.

### 🟢 P2: Advanced differentiators
- JMM reordering details, data races vs race conditions.
- Lock inflation/monitor internals, memory barriers.
- Amdahl's law applied to real designs.
- Designing lock-free or single-writer architectures.

### ⚪ P3: Specialised
- jcstress testing, false sharing/§@Contended§.
- Biased/thin/fat lock history, JIT lock elision and coarsening.
- Formal JMM (causality requirements), VarHandle access modes.`
        }
    ],

    flashcards: [
        { q: "Why is count++ not atomic?", a: "It is read, add, write. Two threads can interleave and lose an update." },
        { q: "What does volatile guarantee?", a: "Visibility and ordering of that variable (write happens-before later reads). Not atomicity of compound actions." },
        { q: "What does synchronized guarantee?", a: "Mutual exclusion, visibility (unlock happens-before next lock) and ordering; it is reentrant." },
        { q: "What does an instance synchronized method lock? A static one?", a: "this; the Class object." },
        { q: "start() vs run()?", a: "start() creates a new thread that calls run(); run() executes on the current thread. start() twice throws IllegalThreadStateException." },
        { q: "List the thread states.", a: "NEW, RUNNABLE, BLOCKED, WAITING, TIMED_WAITING, TERMINATED." },
        { q: "BLOCKED vs WAITING?", a: "BLOCKED: waiting to enter a monitor. WAITING: waiting for another thread (wait/join/park) with no timeout." },
        { q: "sleep() vs wait()?", a: "sleep keeps locks and pauses; wait releases the monitor, needs synchronized and waits for notify/timeout." },
        { q: "Why call wait() in a loop?", a: "Spurious wakeups and the condition may change before the woken thread re-acquires the lock." },
        { q: "notify vs notifyAll?", a: "notify wakes one waiter; notifyAll wakes all. Prefer notifyAll unless all waiters are equivalent." },
        { q: "What happens on interrupt()?", a: "It sets the interrupt flag. Blocking calls throw InterruptedException and clear it. It is a cooperative cancellation request." },
        { q: "How do you handle InterruptedException?", a: "Propagate it, or restore the flag with Thread.currentThread().interrupt(). Never swallow it." },
        { q: "isInterrupted() vs Thread.interrupted()?", a: "isInterrupted() reads the flag; the static interrupted() reads and clears it." },
        { q: "Four conditions for deadlock?", a: "Mutual exclusion, hold and wait, no preemption, circular wait." },
        { q: "Best way to prevent deadlock?", a: "Acquire locks in a consistent global order; also tryLock with timeouts and fewer nested locks." },
        { q: "Livelock vs starvation?", a: "Livelock: threads keep reacting and make no progress. Starvation: a thread never gets the resource it needs." },
        { q: "Name three happens-before rules.", a: "Monitor unlock → later lock; volatile write → later read; Thread.start → actions in the thread (also join, final fields, program order)." },
        { q: "Why does double-checked locking need volatile?", a: "To stop reordering that publishes a reference before the constructor finishes, which exposes a partially built object." },
        { q: "What is safe publication?", a: "Sharing an object so others see it fully constructed: static initialiser, volatile, final, lock, or concurrent collection." },
        { q: "Why are final fields special in the JMM?", a: "After construction completes, all threads see final fields correctly without synchronisation (if this didn't escape)." },
        { q: "What is a daemon thread?", a: "A background thread that doesn't keep the JVM alive. Set before start()." },
        { q: "How does ThreadLocal leak in a pool?", a: "Pool threads are reused, so values persist across requests. Call remove() in finally." },
        { q: "CPU-bound vs I/O-bound pool size?", a: "CPU-bound ≈ cores (+1). I/O-bound ≈ cores × (1 + wait/compute)." },
        { q: "How do you diagnose a hang?", a: "Take 3 thread dumps 5-10 s apart (jcmd Thread.print); look for deadlock reports, many BLOCKED threads, pool threads all WAITING." },
        { q: "Why shouldn't you synchronize on a String literal?", a: "Literals are interned and shared; unrelated code may lock the same object. Use a private final lock object." },
        { q: "Is a ConcurrentHashMap enough to make check-then-act safe?", a: "No. Use atomic methods (putIfAbsent, computeIfAbsent, merge) or lock the compound action." },
        { q: "Approximate memory cost of a platform thread?", a: "About 1 MB of stack reserved on 64-bit (-Xss), plus OS structures; thousands of threads get expensive." }
    ],

    checklist: {
        Beginner: [
            "I can explain process vs thread and why threads need coordination.",
            "I can create a thread with Runnable and explain start() vs run().",
            "I can list thread states and what each means.",
            "I can explain what a race condition is with the count++ example."
        ],
        Intermediate: [
            "I can explain synchronized, what it locks, and that it provides visibility.",
            "I can explain volatile and why it doesn't make count++ safe.",
            "I can write a correct wait/notify loop and explain sleep vs wait.",
            "I handle InterruptedException correctly and stop threads cooperatively.",
            "I can describe deadlock conditions and a lock-ordering fix."
        ],
        "Interview-ready": [
            "I can explain happens-before with concrete rules and examples.",
            "I can explain double-checked locking, safe publication and final-field semantics.",
            "I can read a thread dump and identify deadlock, contention and starvation.",
            "I can explain ThreadLocal leaks in pools and the fix.",
            "I can answer follow-ups on memory visibility, reordering and JIT hoisting."
        ],
        Strong: [
            "I can design a component to be thread-safe by immutability/confinement and justify the choice.",
            "I can write a stress test that reproduces a race and prove the fix.",
            "I can connect JVM-level hazards to distributed equivalents (locks, constraints, idempotency).",
            "I can quantify thread cost and size pools from CPU/IO ratios."
        ]
    }
});
