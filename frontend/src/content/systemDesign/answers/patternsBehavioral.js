import { a } from "./util";

// Model answers for "Design Patterns: Behavioral" (Observer, Chain of
// Responsibility, Command, Iterator, Mediator, Memento, State, Strategy,
// Template Method, Visitor, Interpreter). § = backtick, ~~~ = code fence.
export const answers = {
    "pattern-observer": a({
        beginner: [
            `Observer lets **one object (the Subject) notify many dependents (Observers) automatically when its state changes**, without the Subject knowing who or how many they are. It removes hard-wired, polling or tightly coupled update code (a stock price change updating charts, alerts and logs), giving a **one-to-many, loosely coupled** dependency.`,
            `- **Subject (Observable/Publisher):** holds state, keeps a **list of observers**, and offers §subscribe/unsubscribe§ and §notify()§. It knows observers **only through a small interface** (§Observer.update()§).
- **Observer (Subscriber/Listener):** implements the interface and **reacts** to notifications. It knows the Subject (to subscribe or read state), but the Subject **doesn't know the observers' concrete types**.

The coupling is one-directional and abstract.`,
            `**Swing/AWT listeners** (§ActionListener§, §addActionListener§), **JavaBeans §PropertyChangeListener§**, **Spring §ApplicationEvent§ / §@EventListener§**, JavaFX property listeners, **§java.util.Observable§** (deprecated), RxJava/Reactor subscribers, DOM event listeners (§addEventListener§), and §Flow.Publisher/Subscriber§.`,
        ],
        intermediate: [
            `- **Push:** the Subject **sends the changed data** with the notification (§update(newPrice)§). Observers get what they need immediately, but the Subject must guess what data each needs, and may send too much.
- **Pull:** the Subject only says "I changed" (§update()§ or §update(this)§), and each Observer **queries the Subject** for what it cares about. More flexible and decoupled from the payload, but requires a Subject accessor API and extra calls.

Hybrid: send a lightweight event describing what changed, and let observers pull details.`,
            `If an observer **adds/removes itself (or others) while the Subject iterates the list**, a plain §ArrayList§ throws **§ConcurrentModificationException§** (or skips elements).

Avoid by **iterating over a snapshot copy** (§new ArrayList<>(observers)§), using **§CopyOnWriteArrayList§** (safe iteration, writes copy the array: good for few writes, many notifications), or queueing subscription changes until notification finishes. Also consider thread-safe registration.`,
            `Pub/sub is Observer **scaled across process boundaries** with a **broker in the middle**:

- **Observer:** Subject holds direct references to observers (in-process, usually synchronous, they know each other via interface).
- **Pub/sub:** **publishers and subscribers don't know each other at all**; they communicate through a **topic/channel** on a broker (Kafka, RabbitMQ), enabling **asynchronous, distributed, durable** delivery, filtering, and independent scaling.

Pub/sub adds the middleman and decouples in **time, space and process**.`,
        ],
        advanced: [
            `Don't call observers directly on the Subject's thread:

- **Dispatch to an executor** (a bounded thread pool or per-observer queue) so each notification runs independently; the Subject returns immediately.
- **Isolate failures:** wrap each call in try/catch (log, metric), use **timeouts**, and a **circuit breaker** for repeatedly failing observers; never let an exception propagate to the Subject or skip the remaining observers.
- Add **back-pressure/bounded queues**, ordering guarantees per observer if needed, and **dead-letter handling** for failed deliveries.

For stronger guarantees, publish events to a **message broker** and let observers consume independently.`,
            `**No**: an in-process Observer can't handle millions of subscribers (one JVM, a synchronous loop, no durability or delivery guarantees, memory for subscriptions).

Use a **distributed pub/sub / messaging architecture**: publish an event to **Kafka/SNS/Pub-Sub**, with **fan-out workers** consuming partitions and delivering via push gateways (WebSocket/FCM/APNs/email), **batching**, **sharded subscription stores**, **rate limiting**, retries and DLQs, and tiers for large vs small audiences (e.g. fan-out on read for celebrity topics). The Observer idea survives at the architecture level; the implementation becomes a messaging pipeline.`,
            `Reactive streams are Observer **plus** crucial capabilities:

- **Composable operators** (map, filter, merge, debounce) to build pipelines declaratively.
- **Completion and error signals** (§onComplete§, §onError§), not just data events.
- **Back-pressure**: subscribers request how many items they can handle (§Flow§ spec), preventing overload.
- **Async scheduling** and thread control (§observeOn/subscribeOn§), cancellation (§Disposable§), and lifecycle management.
- Standardised interop (Reactive Streams).

Classic Observer is a plain callback list; reactive programming treats events as **streams with operators and flow control**.`,
        ],
        followUps: [
            `If §update()§ throws and the Subject doesn't guard it, the exception **propagates up through §notify()§**, aborting the loop so **later observers never get the event**, and may crash the Subject's operation.

Make the Subject **robust**: wrap each observer call in **try/catch** (log and continue), optionally track failure counts and **unsubscribe or circuit-break** a persistently failing observer, and decide whether errors should be reported to an error handler. Keep observers' work short or async.`,
            `The **lapsed listener problem**: an observer that is registered but never unregistered stays **strongly referenced** by the Subject, so it can't be garbage-collected even when no longer needed.

Prevent with: **explicit unsubscribe** tied to the observer's lifecycle (§close()§/§AutoCloseable§ subscriptions, try-with-resources), **weak references** to observers (§WeakReference§/§WeakHashMap§-style listener lists), scoped subscriptions that auto-dispose, and tests/heap analysis that detect leaked listeners.`,
        ],
    }),

    "pattern-chain-of-responsibility": a({
        beginner: [
            `It **decouples the sender of a request from its receivers** by passing the request along a **chain of handlers** until one handles it (or all have had a chance). The sender doesn't need to know which handler will act, and handlers can be added, removed or reordered without changing the sender. It avoids a big §if/else§ that checks every possible handler.`,
            `On receiving a request a handler can:

1. **Handle it** completely and stop the chain.
2. **Pass it along** to the next handler (unhandled, or after partial processing).
3. **Do some processing and then pass it on** (e.g. logging, enriching) or **reject it** (short-circuit with an error).

(Handlers may also handle it *and* forward it if the design allows multiple handlers.)`,
            `**Servlet filters** (§chain.doFilter(req, res)§), **Express/Koa/Spring middleware and interceptors**, **Spring Security's filter chain**, Java **logging handler chains** (§java.util.logging§), exception handler resolution, **approval workflows** (manager → director → VP based on amount), and **event bubbling** in UI frameworks.`,
        ],
        intermediate: [
            `The request **falls off the end of the chain unhandled**: nothing happens, or an error occurs, depending on the design: silent dropping is dangerous.

Design for it: add a **terminal/default handler** that handles "no one handled this" (returns a 404, logs, throws a clear exception), or have the chain return a **Result/Optional** indicating unhandled, and **monitor** these cases.`,
            `Wiring is the **client's or a builder/factory's/DI container's** responsibility, not the handlers':

- Each handler has a **§setNext(Handler)§** (or constructor argument), and a builder/config links them: §a.setNext(b).setNext(c)§.
- A **pipeline builder** or Spring config assembles the chain in a defined **order** (from configuration).
- Or store handlers in a **list** and iterate with an index (as servlet filters do).

Keeping assembly outside the handlers lets you reorder or reconfigure the chain without editing them.`,
            `A plain list of validation steps just **runs each in sequence**; the *caller* controls iteration, and every step is typically called. Chain of Responsibility adds:

- **Each handler decides whether to continue or stop** (short-circuit), based on the request.
- **Handlers are decoupled** (don't know about the loop) and can be **composed dynamically** (add/remove at runtime).
- Handlers can **wrap the downstream** (before/after processing, as filters do).

If you only need "run all steps in order", a simple list is enough and simpler.`,
        ],
        advanced: [
            `Add a **default/terminal handler** at the end of the chain that records it:

- **Log** a warning with the request details and a **correlation id**, and emit a **metric** (§unhandled_requests_total§ by type) with an alert threshold.
- Optionally **throw a specific exception** or return an explicit "unhandled" result so callers can't ignore it, and send to a **dead-letter queue** for later analysis.
- In tracing, tag the span so you can find these requests.

Tests should cover "no handler matches".`,
            `Servlet filters and Express middleware are **Chain of Responsibility with a "next" function**: the container builds an ordered list of filters; calling §chain.doFilter(request, response)§ (or §next()§) **invokes the next filter** (index+1), and the final element calls the servlet/route handler. Each filter can **do work before calling next, after it returns (wrapping behaviour), or not call next at all to short-circuit** (e.g. an auth filter returning 401).

So the chain is a **recursive/continuation-style call stack**, with the container holding the order and index.`,
            `**Not ideal.** Chain of Responsibility is about **conditional handling**, where handlers may stop the chain, and it hides whether every step ran. If **all handlers must run unconditionally**, you want a **pipeline/pipes-and-filters** or a plain **list of processors iterated by a coordinator**, or **Observer** (broadcast to all listeners), or **Decorator**/composition.

This guarantees every step executes (with explicit error handling policy), and expresses the intent clearly instead of relying on every handler to remember to call §next§.`,
        ],
        followUps: [
            `A **cycle** (A → B → C → A) makes a request **loop forever** (or until a stack overflow) when nobody handles it.

Prevent: build chains through a **builder that creates a linear list** (no handler holds an arbitrary "next" assigned by callers), **validate** at construction (detect repeats), use an **index-based iteration over an immutable list** instead of mutable next pointers, and add a **max hop count/visited set** guard. Tests should cover the wiring.`,
            `With the same linked-list structure the **intent differs**:

- **Decorator:** every wrapper **always delegates** to the wrapped object and **adds behaviour**; the result is a combined behaviour of *all* layers, and the chain exists to **enhance one object**.
- **Chain of Responsibility:** each handler **decides whether to handle or pass**, and typically **only one (or a few) actually handles** the request; the chain exists to **find the right handler**.

Decorator: "enhance"; Chain: "route/handle".`,
        ],
    }),

    "pattern-command": a({
        beginner: [
            `Command **encapsulates a request (an action and its parameters) as an object**. That lets you **parameterise, queue, log, schedule, undo/redo and transmit** actions, and **decouples the object that issues the request (Invoker) from the one that performs it (Receiver)**. Instead of calling §light.on()§ directly, you create an §OnCommand(light)§ and execute it later.`,
            `1. **Command:** the interface declaring §execute()§ (and often §undo()§).
2. **ConcreteCommand:** binds a **Receiver** and an action, and holds any parameters (§LightOnCommand§).
3. **Receiver:** the object that **actually performs the work** (§Light§).
4. **Invoker:** the object that **triggers** the command without knowing details (a remote control button, a scheduler, an undo manager).

(The Client creates the ConcreteCommand and wires it to a Receiver and Invoker.)`,
            `§Runnable§/§Callable§ submitted to an **ExecutorService**, **Swing/JavaFX §Action§** objects, **undo/redo** actions in editors, **job queue tasks**, **database migration scripts** (up/down), **Spring Batch** steps, SQL transaction logs, CLI sub-commands, and Redux-style actions.`,
        ],
        intermediate: [
            `Each command stores **enough information to reverse itself**, and the invoker keeps a **history stack**:

~~~java
class AddTextCommand implements Command {
    private final Editor ed; private final String text; private int pos;
    public void execute() { pos = ed.length(); ed.append(text); }
    public void undo()    { ed.delete(pos, text.length()); }
}
// invoker: history.push(cmd) after execute; undo pops and calls cmd.undo()
~~~

The invoker only calls §execute()§/§undo()§ on the generic interface; it doesn't know what the action does. Redo uses a second stack.`,
            `Beyond the Receiver reference, a ConcreteCommand typically holds:

- **Parameters** needed to perform the action (the text to insert, the amount to transfer).
- **Prior state captured for undo** (the old value, position, deleted text), often via a memento.
- **Metadata**: id, timestamp, user, for logging/auditing.
- Sometimes **result/status** and **retry** information.

Keep it small, and immutable where possible.`,
            `Both turn behaviour into an object, but the **intent differs**:

- **Command** represents **a specific request/action to be executed** (possibly later, once, queued, undone, logged): it is bound to a **receiver and parameters**; the focus is **what to do and when**.
- **Strategy** represents **an interchangeable algorithm** for doing a task, selected by the context; it is typically **stateless, reused, and swapped**; the focus is **how to do it**.

If you'd store it in a queue or history, it's a Command; if you'd swap it to change how something is computed, it's a Strategy.`,
        ],
        advanced: [
            `Create a **Composite command** (macro) that implements §Command§ and holds a list of commands:

~~~java
class MacroCommand implements Command {
    private final List<Command> cmds;
    public void execute() { cmds.forEach(Command::execute); }
    public void undo() {
        for (int i = cmds.size() - 1; i >= 0; i--) cmds.get(i).undo();   // reverse order
    }
}
~~~

The invoker treats it as one undoable unit. Handle **partial failure** (if command 3 fails, undo 2 and 1 for atomic semantics) and ordering. It's Composite + Command.`,
            `Make commands **pure data (serialisable) plus a handler lookup**:

- Define commands as **immutable data objects** (id, type, parameters) with **no live references** (don't hold a Receiver object; hold **identifiers** the worker resolves).
- Serialise with **JSON/protobuf** (include a **type name and schema version**), publish to a **queue**, and have the consumer **deserialise and dispatch** to a handler (a command bus: type → handler).
- Ensure **idempotency** (command id), versioning, and security (validate, don't deserialise arbitrary classes).`,
            `Undo can't truly reverse **external, non-transactional side effects**: an **email already sent** can't be unsent, a **card charge** needs a **compensating refund** (with fees, delays, and different semantics), and external systems may have changed meanwhile.

Handle with **compensating actions** (not "undo"), explicit "**non-undoable**" commands, deferring the side effect until a **commit point**, idempotency, and recording intent. Be clear to users: "refund requested", not "undone".`,
        ],
        followUps: [
            `If §execute()§ throws partway, the command may have applied **part of its effect** but never gets pushed on the undo stack, leaving the system **inconsistent with its history**.

Make it robust: execute **atomically** (apply in a transaction or snapshot/rollback on failure), **push to history only after success**, make §execute§ **record undo info incrementally** so a rollback can undo what completed, or validate before mutating. For macros, undo completed sub-commands in reverse on failure.`,
            `**Yes, bound it**: unbounded history leaks memory in a long-running application.

Options: **cap by count** (last N commands, dropping the oldest), **cap by memory/size**, **time-based** expiry, **coalesce** similar commands (merge consecutive typing), store **diffs instead of full snapshots**, or **spill to disk**. Decide limits from user needs (undo depth) and make them configurable.`,
        ],
    }),

    "pattern-iterator": a({
        beginner: [
            `Iterator provides a **uniform way to traverse the elements of a collection sequentially without exposing its internal structure** (array, list, tree, hash table). Clients get one traversal interface regardless of how the data is stored, and the traversal logic is separated from the collection, allowing multiple independent traversals.`,
            `§boolean hasNext()§ (is there another element?) and §E next()§ (return the next element and advance). (§remove()§ is an optional third default method.)`,
            `The **enhanced for-each loop** (§for (String s : list)§): it works on anything implementing §Iterable<T>§ by calling §iterator()§ and then §hasNext()/next()§ under the hood.`,
        ],
        intermediate: [
            `- **External iteration:** the **client controls the loop**, pulling elements (§hasNext()/next()§, for-each):
~~~java
for (var o : orders) if (o.isLate()) late.add(o);
~~~
- **Internal iteration:** the **collection/library controls the loop** and you supply the action:
~~~java
orders.stream().filter(Order::isLate).forEach(late::add);   // or list.forEach(...)
~~~

Internal iteration is declarative and lets the library optimise (parallelise, fuse operations); external gives the caller fine-grained control (break, skip, multiple collections in step).`,
            `The list tracks a **modification count (§modCount§)**. Its iterator remembers the value at creation; if the list is **structurally modified** (add/remove) other than through the iterator, the next §next()§ detects the mismatch and throws **§ConcurrentModificationException§** (**fail-fast**), because continuing could skip or repeat elements or corrupt traversal.

Remove via §iterator.remove()§, use §removeIf§, iterate over a copy, or use concurrent collections.`,
            `Provide **multiple iterator factories or iterator classes** on the aggregate, each implementing the same §Iterator§ interface but with a different traversal strategy:

~~~java
tree.preOrder(); tree.inOrder(); tree.breadthFirst();          // each returns an Iterator<Node>
~~~

or pass a strategy (§tree.iterator(Order.REVERSE)§). The client code is unchanged; only the iterator instance differs. Each iterator keeps its **own position state**, so several traversals can run concurrently over the same collection.`,
        ],
        advanced: [
            `Track state so that §remove()§ is **valid only once after each §next()§** and keeps indexes consistent:

~~~java
class ListIter implements Iterator<E> {
    int cursor = 0, lastRet = -1; int expectedMod = list.modCount;
    public E next() { checkMod(); lastRet = cursor; return elements[cursor++]; }
    public void remove() {
        if (lastRet < 0) throw new IllegalStateException();
        checkMod();
        list.removeAt(lastRet); cursor = lastRet; lastRet = -1;   // adjust position
        expectedMod = list.modCount;                              // resync after our own change
    }
}
~~~

Throw §IllegalStateException§ if §remove()§ is called twice or before §next()§, and update the expected mod count so your own removal isn't treated as a concurrent modification.`,
            `A Stream is a **pipeline of operations** whose **terminal operation drives the traversal internally**; the library pulls elements from the source (via a **Spliterator**) and pushes them through fused stages, **lazily** and possibly short-circuiting.

This enables: **optimisations** (loop fusion, no intermediate collections), **short-circuiting** (limit, findFirst), and **easy parallelism**: the Spliterator can **split the source** into chunks processed by the ForkJoin pool and combined (§parallelStream()§), which is hard to do with caller-controlled external loops.`,
            `Choose a strategy that fits your consistency needs:

- Use a **concurrent collection** (§CopyOnWriteArrayList§: **snapshot iterators**, never throw; §ConcurrentHashMap§/§ConcurrentLinkedQueue§: **weakly consistent** iterators that tolerate concurrent changes).
- **Snapshot** the structure (copy) under a lock and iterate the copy.
- **Lock** the collection during iteration (blocks writers).
- Use **versioned/persistent structures** so the iterator sees a consistent immutable version.

Be explicit about whether the iterator may miss or see concurrent updates.`,
        ],
        followUps: [
            `**Internal iteration (streams, §forEach§):** concise, declarative, optimisable and parallelisable, but the caller has **less control**: you can't easily §break§/§continue§/§return§ from the enclosing method, handle checked exceptions, advance two iterators in lockstep, or insert custom pauses/error handling mid-loop; debugging is harder.

**External iteration:** full control over flow and state, at the cost of verbosity, risk of mistakes (off-by-one, CME) and less automatic optimisation.`,
            `§hasNext()§ is expected to be a **cheap, idempotent query**: callers (and for-each, streams, wrappers) may call it **multiple times** before §next()§, or not at all. If it **advances or consumes state**, calling it twice **skips an element** or changes results, producing very subtle bugs.

Any necessary lookahead (e.g. reading the next line from a file) should be **buffered** so that repeated §hasNext()§ calls return the same answer without extra side effects, and §next()§ consumes the buffered value.`,
        ],
    }),

    "pattern-mediator": a({
        beginner: [
            `Mediator solves **tangled many-to-many communication between objects**. When many components reference and call each other directly, they become **tightly coupled and hard to change or reuse**. A Mediator **centralises the interaction logic** so components talk only to the mediator, which coordinates them (e.g. dialog widgets, chat room, air-traffic control).`,
            `**Colleagues know only the Mediator**, not each other: each holds a reference to the mediator interface and **notifies it of events** (§mediator.notify(this, "clicked")§), and the mediator decides which other colleagues to call. This keeps colleagues **decoupled and reusable**; all knowledge of who talks to whom lives in the mediator.`,
            `- An **air traffic control tower** coordinating planes (planes don't talk to each other directly).
- A **chat room/server** relaying messages between users.
- A **UI dialog controller** that enables/disables fields depending on others (checkbox toggles a text field).
- A **Spring §DispatcherServlet§** coordinating controllers, view resolvers and handlers; **§java.util.Timer§** scheduling tasks; an **event bus**.`,
        ],
        intermediate: [
            `Without a mediator each of N colleagues may reference up to N−1 others: **N×(N−1) connections (many-to-many)**. With a mediator each colleague has **one** link to the mediator and the mediator has links to all: **N connections (many-to-one / star topology)**.

Adding or changing a colleague touches **only the mediator** instead of every colleague that communicates with it, so complexity grows linearly instead of quadratically.`,
            `A Mediator accumulates **all interaction logic**, so it can grow into a **huge, unmaintainable "God object"** that everything depends on.

Mitigate: **split it** by feature/area into several smaller mediators, keep colleagues **self-sufficient** for their own logic (only coordination lives in the mediator), use **events/messages** with small handlers, delegate to **strategies/commands**, enforce review limits, and introduce **hierarchies** of mediators when needed.`,
            `Both involve a central object notifying others, but:

- **Mediator:** a **two-way coordinator**: it contains the **interaction logic** (decides *who should do what* when something happens), colleagues communicate **through** it, and colleagues usually know the mediator.
- **Observer:** a **one-way broadcast**: the Subject doesn't know or care who listens and **contains no coordination logic**; observers decide how to react.

Mediator centralises control of a known group; Observer decouples an event source from unknown listeners (they can also be combined, with the mediator implemented via events).`,
        ],
        advanced: [
            `Split by **cohesive responsibility**:

1. **Group the interactions** inside the mediator by feature (e.g. form validation, navigation, notifications).
2. **Extract each group** into its own mediator/coordinator class that colleagues subscribe to for relevant events only.
3. Use an **event bus or a mediator hierarchy** (a top-level mediator delegating to sub-mediators).
4. Move behaviour that belongs to a colleague **back into the colleague**.
5. Do it incrementally, behind tests of the interaction behaviour.

Each smaller mediator should be describable in one sentence.`,
            `- **Facade:** **simplifies access to a subsystem** for outside clients; communication is **one-way** (client → facade → subsystem), and subsystem classes **don't know the facade**.
- **Mediator:** **coordinates communication among peer objects** that **know the mediator** and talk **through** it (two-way).

A design may need both: a **Mediator inside a subsystem** to manage interactions among its components, plus a **Facade** exposing a simple API of that subsystem to the rest of the application.`,
            `Replace the colleagues with **test doubles** and verify the mediator's coordination:

~~~java
var button = mock(Button.class); var field = mock(TextField.class);
var dialog = new LoginDialogMediator(button, field);
dialog.notify(checkbox, "checked");
verify(field).setEnabled(true);          // correct colleague reaction
~~~

Test **each event-to-reaction rule** (inputs: events from a colleague; outputs: calls on others), including edge cases and ordering. The mediator depends on colleague **interfaces**, so no concrete UI/services are needed.`,
        ],
        followUps: [
            `The mediator **stops being the single point of coordination**: hidden **direct dependencies** reappear, coordination logic gets duplicated or contradicts the mediator's, behaviour becomes unpredictable, and the benefits (decoupling, reuse) erode.

Prevent it with **interfaces that expose only the mediator**, no references between colleagues, **code review/architecture tests (ArchUnit)** enforcing dependency rules, and package-private visibility. If colleagues *must* talk directly, that interaction may belong inside one component.`,
            `A mediator across threads or processes needs **concurrency and messaging**:

- **Threads:** make the mediator **thread-safe** (serialise events through a **single-threaded executor/queue** or actor, or synchronise state) and avoid calling colleagues while holding locks.
- **Processes:** the mediator becomes a **message broker/orchestrator service** (queues, RPC), with **idempotency, retries, ordering, timeouts** and failure handling; use an **event bus** or a **saga orchestrator**.

Keep colleague interfaces **asynchronous** and message-based.`,
        ],
    }),

    "pattern-memento": a({
        beginner: [
            `Memento lets you **capture an object's internal state in a snapshot and restore it later (undo/rollback) without violating encapsulation**, i.e. without exposing its private fields. Typical uses: undo/redo in editors, saved game checkpoints, transaction rollback.`,
            `- **Originator:** the object whose state is saved; it **creates a Memento** of its current state and can **restore** from one. It knows the memento's contents.
- **Memento:** an **opaque snapshot** object holding the saved state (ideally immutable).
- **Caretaker:** **stores and manages mementos** (history stack, undo manager) and decides when to save/restore, but **never inspects or modifies** their contents (it treats them as opaque tokens).`,
            `If the caretaker could read or modify the memento, it would **break the Originator's encapsulation** (depending on its internals) and could **corrupt state** by changing the snapshot, making restores invalid or unsafe. Keeping the memento opaque means the Originator can **change its internal representation freely** without affecting the caretaker, and only it controls what is stored and restored.`,
        ],
        intermediate: [
            `Without Memento, to save/restore state externally you'd need **public getters and setters for every field**, exposing internals and letting any code change them arbitrarily. With Memento, the Originator **packages its own state** into an opaque object and **only it can unpack it**, so **no internals leak** and invariants are preserved; outsiders only hold and hand back tokens.`,
            `Each full-state memento **copies the whole state**, so memory grows **linearly with the history length × state size**. A 10 MB document with 1,000 undo steps could need gigabytes.

Mitigate: **limit history depth**, store **diffs/deltas** or commands instead of full snapshots, share unchanged structure (**persistent data structures**/copy-on-write), compress, or snapshot periodically with incremental changes in between.`,
            `Use a **nested class** inside the Originator, with a **private constructor and private fields**, and expose the memento to the caretaker only as an **opaque marker type/interface**:

~~~java
class Editor {
    private String text;
    public Memento save() { return new Memento(text); }
    public void restore(Memento m) { this.text = m.text; }

    public static final class Memento {          // caretaker sees only this opaque type
        private final String text;               // private to Editor (nested class access)
        private Memento(String text) { this.text = text; }
    }
}
~~~

Only §Editor§ can read §m.text§ (nested classes share private access); caretakers can only store and pass it back. Make it **immutable** with defensive copies.`,
        ],
        advanced: [
            `Instead of storing the entire state each time, store **only what changed** (a delta/patch) relative to the previous snapshot, plus occasional **full checkpoints**. To restore state N, start from the nearest full snapshot and **replay diffs** forward (or apply reverse diffs backward for undo).

Added complexity: computing and **applying diffs correctly** (and reversing them), more code and bugs, restore cost grows with distance from a checkpoint, handling structural changes, and the diff format must be maintained when state changes shape. The saving can be dramatic for large states with small edits.`,
            `Bound the history by **policy**:

- **Cap the number of mementos** (e.g. the last 100; a ring buffer/deque drops the oldest).
- **Cap total memory** (track memento sizes and evict oldest until under budget).
- **Thin out old history** (keep every Nth snapshot beyond a certain age).
- **Use diffs/compression**, or spill old snapshots to disk.
- **Coalesce** rapid successive changes (typing) into one snapshot.

Make limits configurable and tell users what's recoverable.`,
            `- **Memento:** an **in-memory, short-lived snapshot** for the same process, with focus on **encapsulation and fast undo**; it may hold object references (cheap) but isn't designed for compatibility across versions.
- **Serialisation:** converts state to **bytes/text for storage or transfer** (files, databases, network), surviving **restarts and version changes**; slower, requires a stable format and versioning, and may expose internals.

Use Memento for **transient undo/rollback**; use serialisation for **persistence, sharing, or crash recovery**. A memento can *use* serialisation internally if state must be stored durably.`,
        ],
        followUps: [
            `A **shallow copy of a mutable field** means the memento **shares that object with the live Originator**: later changes to the object **silently alter the saved snapshot**, so "restoring" returns **corrupted state** (the snapshot isn't a snapshot).

Always **defensively deep-copy mutable state** (collections, arrays, nested objects) when creating the memento (and again when restoring), or ensure the state objects are **immutable**.`,
            `Replace the linear stack with a **tree (version graph)** of states: each memento has a **parent pointer**, and the caretaker keeps a **current node**. **Undo** moves to the parent; **redo** moves to a chosen child (storing which child was last used or prompting the user); **making a new change after undo creates a new branch** instead of discarding the redo stack.

Provide UI/APIs to navigate branches (like git or Vim's undo tree) and manage memory with pruning of old or unreachable branches.`,
        ],
    }),

    "pattern-state": a({
        beginner: [
            `State lets an object **change its behaviour when its internal state changes**, replacing sprawling §if/else§ or §switch§ statements on a status field (repeated in every method) with **separate state classes**, each encapsulating the behaviour of one state. It appears to change class at runtime (a media player behaves differently when playing, paused, stopped; an order when placed, shipped, cancelled).`,
            `- **Context:** the object whose behaviour varies; it holds a **reference to the current State** and **delegates** state-dependent operations to it.
- **State (interface):** declares the operations that depend on state (§pay()§, §ship()§, §cancel()§).
- **ConcreteStates:** implement the **behaviour for one specific state**, and often trigger **transitions** (setting the context's next state).`,
            `With a **switch**, each method **inspects the status field** and branches (§switch (status) { case PAID: ... }§), repeated in every operation. With **State**, the context just calls §state.ship(this)§ and **polymorphism dispatches to the correct class**; no conditional on status exists. Adding a state means **adding a class**, not editing every switch.`,
        ],
        intermediate: [
            `Transitions are performed by **changing the Context's current-state reference** (§context.setState(new ShippedState())§).

**Who decides?** Either:
- **The ConcreteStates decide** the next state (most common): after handling §ship()§, the PaidState sets ShippedState. Logic stays with the state, but states know about each other.
- **The Context decides** (a central transition table), keeping states simple and unaware of each other; easier to see the full machine, but the context grows.

Choose based on how complex the transitions are.`,
            `If a ConcreteState **holds no per-context data** (all data lives in the Context, which is passed to the state's methods), it is **stateless** and **identical for every context**, so **one shared instance** (singleton or static final/enum) can serve all contexts, saving memory and allocation.

This only works if states are stateless and thread-safe; if a state needs its own mutable data, create separate instances.`,
            `They are **structurally identical** (a context delegating to an interface implementation) but differ in **intent and who drives the change**:

- **State:** the object's **behaviour depends on its internal state**, and the **states themselves (or the context) change the current state as the object operates** (Playing → Paused → Stopped). States are **aware of one another** (they trigger transitions), the client usually doesn't choose them, and the object appears to **change class** over its lifecycle.
- **Strategy:** the **client or configuration picks an algorithm** to do a job (sorting order, pricing rule). Strategies are **independent and unaware of each other**, and normally **don't switch themselves**.

Ask: *"Does the behaviour change because the object moved through a lifecycle (State), or because someone chose a different way of doing the same task (Strategy)?"*`,
        ],
        advanced: [
            `Because transitions are scattered across classes, generate or maintain **documentation of the machine**:

- Draw a **UML state diagram** (PlantUML/Mermaid) kept in the repo and **tested against the code**.
- Keep a **central transition table/enum** (state → allowed events → next state) that the code uses, so it **can be printed or visualised** automatically.
- Use a **state-machine library** (Spring Statemachine, Squirrel) that can export diagrams.
- Add **tests that enumerate every (state, event) pair**.

Treat the diagram as part of the code, not a one-off drawing.`,
            `Make invalid transitions **loud and impossible to ignore**:

- Each state implements all operations and the **illegal ones throw** a clear exception (§IllegalStateException("Cannot ship a CANCELLED order")§) rather than doing nothing (a **no-op default** would hide bugs).
- Use a **central transition check/table** (allowed next states per state) enforced by the context.
- **Log and test** illegal transition attempts, and consider **sealed types/enums** so unhandled cases fail at compile time.
- Record a **transition history/audit** for diagnosis.`,
            `Usually **no**: with only **two states** (on/off, open/closed) a simple **boolean or enum with an §if§** is clearer; State pattern adds classes and indirection with no benefit.

Consider it when: behaviour differs substantially per state across **many methods**, **more states are expected**, transitions have rules, or the conditionals are duplicated. Start simple and refactor to State when branching grows (YAGNI).`,
        ],
        followUps: [
            `Because the instance is **shared by many contexts**, **per-context data stored in it leaks between contexts**: one order's data appears in another's, plus **thread-safety races**, producing bugs that are very hard to find.

Keep shared states **stateless**, passing the Context (and its data) as a method parameter; store data on the Context. If a state needs private data, don't share it (create a new instance per context).`,
            `Test each ConcreteState **with a stub/mock Context**:

~~~java
Context ctx = mock(Context.class);
new PaidState().ship(ctx);
verify(ctx).setState(isA(ShippedState.class));      // transition happened
assertThrows(IllegalStateException.class, () -> new CancelledState().ship(ctx));
~~~

Test both the **allowed transitions (resulting state/side effects)** and **illegal operations**, one state at a time, then a few end-to-end tests with a real Context across a full lifecycle.`,
        ],
    }),

    "pattern-strategy": a({
        beginner: [
            `Strategy lets you **define a family of interchangeable algorithms, encapsulate each in its own class, and swap them at runtime**, so the algorithm can **vary independently of the code that uses it** (sorting, pricing, payment, compression, routing). It replaces conditionals that pick an algorithm with polymorphism.`,
            `- **Strategy (interface):** declares the common operation the algorithms implement (§calculate(order)§).
- **ConcreteStrategy:** each class implements one **specific algorithm**.
- **Context:** holds a reference to a Strategy and **delegates** the work to it (the context may let clients set or change the strategy).`,
            `**§Comparator§** passed to §Collections.sort()§/§List.sort()§ (each comparator is a sorting strategy), **§java.util.zip§** compression levels/strategies, **§RejectedExecutionHandler§** in thread pools, **Spring §PasswordEncoder§**, §LayoutManager§ in Swing, **§Collector§** in streams, and the §ThreadPoolExecutor§ queue policy.`,
        ],
        intermediate: [
            `Each strategy is **a self-contained implementation of the same interface**, chosen by the **context/client**, not by the other strategies; they are **alternatives, not collaborators**. Independence gives: **swappability** (any can replace another), **no ripple effects** when adding/removing one, simple **testing** in isolation, and adherence to Open/Closed. If strategies depended on each other, they wouldn't be interchangeable.`,
            `Give the Context a **setter** (§setStrategy(...)§) or accept the strategy **per call** (§process(order, strategy)§), or look it up from a **registry/map** by key (user choice, config, a feature flag):

~~~java
context.setStrategy(strategies.get(user.getPaymentType()));
~~~

Decide strategy selection at the edge (controller/factory) so the context stays generic. Take care with **thread-safety** if the strategy changes while in use (use immutable contexts or pass strategies per call).`,
            `Structurally identical, but the **intent differs**:

- **Strategy:** the **client (or configuration) picks** an algorithm; strategies are **independent**, interchangeable ways to do the **same job**, and typically **don't change by themselves** during the context's life.
- **State:** the **object's internal state drives** which behaviour applies; states are **aware of transitions** and often switch the context to the next state automatically.

Strategy = *how* to do a task (chosen from outside); State = *what mode am I in* (changes from within).`,
        ],
        advanced: [
            `Prefer **Template Method** when the **overall algorithm skeleton is fixed** and only **some steps** vary, and you want the base class to **enforce the sequence** and share code (steps often need the base class's protected state); variation is decided at **compile time by subclassing**, and subclasses are naturally tied to the framework (JUnit, servlets).

Prefer **Strategy** when you need **runtime swapping**, **composition over inheritance**, reuse of the algorithm across unrelated contexts, or you can't/won't subclass. Strategy is more flexible; Template Method is simpler when the skeleton is stable.`,
            `For single-method strategy interfaces (functional interfaces), use **lambdas or method references**:

~~~java
Comparator<Order> byTotal = Comparator.comparing(Order::total);
discountPolicy = (total) -> total.multiply(new BigDecimal("0.9"));   // Function<BigDecimal,BigDecimal>
~~~

**Gains:** far less boilerplate, inline definitions, easy composition (§andThen§, §thenComparing§). **Trade-offs:** anonymous behaviour has **no name/documentation**, harder to reuse and test in isolation if inline, can't hold **state or multiple methods** easily, and stack traces are less readable. Use named classes for complex or reused strategies.`,
            `Test the Context against a **test double of the Strategy interface** (stub/mock/lambda), so no concrete strategies are required:

~~~java
Strategy fake = order -> Money.of(10);                      // lambda stub
var ctx = new PricingContext(fake);
assertEquals(Money.of(10), ctx.price(order));

Strategy mock = mock(Strategy.class);
ctx.setStrategy(mock); ctx.price(order); verify(mock).calculate(order);
~~~

Each ConcreteStrategy gets its **own unit tests** separately.`,
        ],
        followUps: [
            `Heavy shared logic suggests **duplication in the wrong place**; Strategy is still valid, but factor the common part out:

- Extract the shared 90% into a **helper/base class** or **composed collaborator** (or a **Template Method** base for the strategies), keeping only the differing 10% in each strategy.
- Or make the strategies **parameterised variants** of one implementation (data/config differences, not classes).

If almost everything is shared, reconsider whether you need separate strategies at all (maybe one strategy with a parameter).`,
            `DI wires the chosen strategy into the context, typically **by constructor injection**: §@Component class CardPayment implements PaymentStrategy§, and the context receives either **one specific strategy** (configured by profile/property/§@Qualifier§) or **all strategies** as a **§Map<String, PaymentStrategy>§ / §List<PaymentStrategy>§** to select at runtime by key. Spring's bean names/qualifiers make the selection configuration-driven, and tests inject fakes.`,
        ],
    }),

    "pattern-template-method": a({
        beginner: [
            `The **skeleton (sequence of steps) of an algorithm** in a method of the base class, leaving some steps to subclasses. The base class controls the **overall flow and invariant parts**, and subclasses **override specific steps** without changing the structure ("don't call us, we'll call you", the Hollywood principle).`,
            `- A **required abstract step** is a method the base class **declares abstract**: subclasses **must** implement it because the algorithm can't work without it.
- A **hook method** has a **default (often empty) implementation** in the base class; subclasses **may optionally override** it to customise behaviour at certain points (e.g. §beforeSave()§, §isEnabled()§).

Abstract = mandatory variation; hook = optional extension.`,
            `Marking the template method §final§ **prevents subclasses from changing the algorithm's sequence or skipping steps**, protecting the invariant structure and the base class's guarantees. Subclasses should only customise the **steps**, not rewrite the **skeleton**; otherwise the point of the pattern is lost.`,
        ],
        intermediate: [
            `**§java.util.AbstractList§/§AbstractMap§** (implement few methods, the template provides the rest), **§InputStream.read(byte[])§** built on abstract §read()§, **§HttpServlet.service()§** calling §doGet/doPost§, Spring's **§JdbcTemplate§/§RestTemplate§**/§AbstractController§, **JUnit** lifecycle, **§Comparator§**-based sorts, §Thread.run()§ pattern.`,
            `Ask:

- **Must every subclass provide it for the algorithm to be meaningful?** → **abstract** step (compiler enforces it).
- **Is there a sensible default and only some subclasses customise?** → **hook** with default implementation.
- **Is a wrong/missing implementation dangerous?** → prefer abstract (a silent no-op default hides bugs).

Keep the number of abstract methods small to make subclassing easy.`,
            `Both let you vary parts of an algorithm, but:

- **Template Method** uses **inheritance**: the variation is chosen at **compile time**, via subclass, and steps share the base class's context; it controls the whole flow from the superclass.
- **Strategy** uses **composition**: the algorithm (or a part of it) is a **separate object** injected and **swappable at runtime**; no inheritance coupling.

Template Method: *"vary some steps of a fixed skeleton by subclassing"*. Strategy: *"replace an algorithm by plugging in an object"*.`,
        ],
        advanced: [
            `The variation is fixed by **which subclass the object is**, which is decided when it's **created** and **can't change** for that object's lifetime (an object can't switch classes). To change behaviour you'd need a **new object**.

It matters when behaviour must be **selected or switched at runtime** (per user, config, feature flag, per request), when **combinations** of variations are needed (inheritance explodes), or you need **reuse across unrelated classes**; then use Strategy (composition).`,
            `Deep template hierarchies (templates invoking other templates through several subclass layers) become **hard to follow**: behaviour is scattered across many classes.

Refactor by **replacing inheritance with composition**: extract the varying steps into **Strategy** objects (or small collaborators) injected into a single, flat class; flatten layers one at a time under tests; keep the template only for a genuine, **stable skeleton** with few hooks; and **document the extension points** (which methods may be overridden).`,
            `JUnit's runner is the template: the **fixed sequence** is *setup → test → teardown* (§@BeforeEach§ → §@Test§ → §@AfterEach§, plus §@BeforeAll/@AfterAll§). The framework (the "base algorithm") **calls your methods at defined points**; you provide the **steps (hooks)** and never control the sequence. If a test throws, teardown still runs, which the template guarantees.

(JUnit 3's §TestCase§ used actual inheritance with §setUp()/tearDown()§; JUnit 4/5 achieve the same via annotations/extensions.)`,
        ],
        followUps: [
            `A silent no-op default for a step that is **essential** means a subclass can **forget to implement it and still compile and run**, producing **wrong or incomplete behaviour with no error**: the algorithm quietly skips an important step (e.g. never validating, never saving), a bug found late.

If implementation is truly required, make it **§abstract§** so the compiler enforces it. Use hooks only for genuinely optional extension points, with documented defaults.`,
            `Test the **template through a minimal test subclass** whose steps **record calls** (or a mock/spy) and assert the **order and number of invocations**:

~~~java
List<String> calls = new ArrayList<>();
var t = new Template() {
    protected void stepA() { calls.add("A"); }
    protected void stepB() { calls.add("B"); }
};
t.run();
assertEquals(List.of("A", "hook", "B"), calls);
~~~

This verifies the fixed sequence (including hook points and error/cleanup behaviour) independent of real subclasses.`,
        ],
    }),

    "pattern-visitor": a({
        beginner: [
            `Visitor lets you **add new operations to a hierarchy of classes without modifying those classes**. Instead of adding a method (§export§, §calculateTax§, §render§) to every element class, you put the operation in a separate **Visitor** object that has one method per element type. Useful when the structure is **stable** but **operations change often** (AST processing, file system scans, document exports).`,
            `Every Element implements **§accept(Visitor v)§**, which simply **calls back the visitor's matching method, passing itself**: §v.visit(this)§. This lets the visitor receive the element's **concrete type** (resolved at compile time in each element class), so the right §visit(...)§ overload runs.`,
            `**Double dispatch** means the method that runs depends on the **runtime types of two objects**, not one: the element's type and the visitor's type. Java only does single dispatch (on the receiver), so Visitor simulates it: §element.accept(visitor)§ dispatches on the **element's** type, then inside §accept§ the call §visitor.visit(this)§ dispatches on the **visitor's** type, with §this§ bound to the concrete element class.`,
        ],
        intermediate: [
            `Java **overloads are resolved at compile time using the static type** of the argument. If the visitor had a single §visit(Element e)§, you'd have to use §instanceof§ inside. With **one §visit(File)§, §visit(Directory)§, etc.**, each element's §accept()§ calls §visitor.visit(this)§ where §this§ has its **exact static type** inside that class, so the compiler picks the right overload. That gives a type-safe, branch-free double dispatch and forces visitors to **handle every element type** (compile error if one is missing).`,
            `Adding a new Element type means **changing the Visitor interface** to add §visit(NewElement)§, and therefore **every existing ConcreteVisitor** must implement it (or inherit a default), plus the new element's §accept()§.

This is Visitor's main drawback: **new operations are easy; new element types are expensive**. Use it when the element hierarchy is stable.`,
            `**Compilers/interpreters** use Visitor to process an **abstract syntax tree (AST)**: a node hierarchy (§Add§, §Literal§, §Variable§, §IfStatement§) with visitors such as a **type checker**, **code generator**, **pretty-printer**, **optimiser** or **evaluator**; each pass is a new visitor without touching the node classes. Examples: **javac's tree visitors**, ANTLR's generated visitors, JavaParser's §VoidVisitorAdapter§, and the §java.nio.file.FileVisitor§ for directory trees.`,
        ],
        advanced: [
            `In a normal OO hierarchy it's **easy to add new element types** (a new subclass) but **hard to add new operations** (you must edit every class). Visitor **inverts that**: **new operations are easy** (a new visitor class) but **new element types are hard** (every visitor changes).

So it shifts the extensibility axis (the "expression problem"): choose Visitor when the **data structure is stable and operations keep growing**; stay with plain polymorphic methods when new **types** are the common change.`,
            `Visitor needs access to the elements' state, which can pressure you to **expose internals** (public getters) and weakens encapsulation.

Limit exposure by: giving elements **narrow read-only accessors** needed for operations (not setters), exposing **immutable views/DTOs**, putting visitors in the **same package** with package-private access, letting each element's §accept§ pass only the **data relevant** to that visit, or using an **inner-class visitor** where truly intimate. Consider whether the operation really belongs inside the element.`,
            `Use an **Iterator (or recursion) to traverse** and the **Visitor to operate** on each element:

~~~java
Iterator<Node> it = tree.depthFirst();
while (it.hasNext()) it.next().accept(visitor);
~~~

Separating **traversal (how we walk)** from **operation (what we do)** lets you reuse the same visitor over different traversal orders and the same traversal for different visitors. Alternatively the composite's §accept()§ forwards the visitor to its children (traversal inside the structure).`,
        ],
        followUps: [
            `Options to limit the blast radius:

- Provide an **abstract/default visitor base (adapter)** with **no-op default §visit§ methods** so existing visitors keep compiling, and override only where needed (then audit where behaviour is actually required).
- Use **default methods** in the Visitor interface to add the new overload.
- Introduce **acyclic Visitor** (a separate interface per element type; visitors implement only those they support) to avoid central changes.
- Consider whether **sealed types + pattern matching switch** (Java 17+/21) is a better fit.

Track which visitors must be updated, and add tests for the new type.`,
            `- **Single dispatch** (ordinary polymorphism): the method executed depends on **one** runtime type, the **receiver** (§shape.draw()§ picks Circle's or Square's implementation).
- **Double dispatch**: the executed method depends on the runtime types of **both the receiver and an argument** (the element and the visitor); Java doesn't support this natively (overloads use the argument's *static* type), so Visitor achieves it with **two successive single-dispatch calls** (§accept§ then §visit§).`,
        ],
    }),

    "pattern-interpreter": a({
        beginner: [
            `Interpreter defines a **representation of a simple language's grammar as a class hierarchy** and an **interpreter that evaluates sentences** by walking that structure (an abstract syntax tree). Each grammar rule is a class with an **§interpret(Context)§** method that evaluates itself (and its children) and returns a result: used for expression evaluators, rule engines, simple query/filter languages.`,
            `- **TerminalExpression:** a **leaf** of the grammar that **evaluates directly** without sub-expressions (a number literal, a variable).
- **NonTerminalExpression:** a **composite rule built from other expressions** (Add, And, Or, Not); its §interpret()§ **evaluates its children and combines results**.

They mirror terminals and non-terminals in a formal grammar.`,
            `Both form a **tree of nodes sharing one interface**, with **leaves** (terminals) and **composites** (non-terminals) holding children, and operations that **recurse** (§interpret()§ calls children's §interpret()§). The Interpreter's AST is effectively a **Composite structure** specialised to represent grammar rules and evaluate them.`,
        ],
        intermediate: [
            `The **Context** holds the **global information the interpretation needs**: variable bindings/symbol table (§x = 5§), input data, the evaluation environment, and sometimes the output/results. Expressions read from (and write to) it during §interpret(context)§, so the tree itself stays **stateless and reusable** across different inputs.`,
            `Each grammar rule (production) is **its own class** implementing §interpret()§ in the same style. A new rule/operator (e.g. a §Modulo§ or §Between§ expression) means **writing a new Expression class** and wiring it into the parser; existing classes don't change (Open/Closed), which makes small grammars easy to extend but causes **class proliferation** in large ones.`,
            `Small DSLs such as: **arithmetic/boolean expressions** (§price > 100 AND category = 'books'§), **discount/pricing rules**, **search filters/query languages**, **access-control or validation rule expressions**, simple **regex-like matching**, **spreadsheet formulas**, configuration conditions, or a SQL-like filter for an admin UI.`,
        ],
        advanced: [
            `Because it **doesn't scale**: each rule is a class, so **large grammars lead to huge class hierarchies**, performance is poor (tree-walking with virtual calls), error handling and precedence are awkward, and the pattern defines **no parser** (you still have to build the tree from text).

In production prefer: **parser generators** (ANTLR, JavaCC), **parser combinators**, an **embedded scripting/expression engine** (Spring Expression Language, MVEL, JEXL, Groovy, CEL), **rule engines** (Drools), or a data-driven design (a JSON rule AST evaluated by a small generic evaluator).`,
            `A hand-built Interpreter tree only **evaluates a tree you've already constructed**; it says nothing about **parsing text**. Adding **precedence/associativity** requires a real parser (precedence climbing, Pratt parsing, grammar layers) and the structure becomes complex. **Good syntax-error messages** (line/column, expected tokens, recovery) are hard to hand-build.

That's the point where you move to a **parser generator** (ANTLR) or well-known libraries, which handle grammar definition, precedence and error reporting properly.`,
            `Both use a **tree of nodes with uniform interface**, but the **intent differs**:

- **Composite:** for **part-whole hierarchies of objects** (files/folders, UI trees) so clients **treat single and grouped objects uniformly**; the structure is *data/domain*.
- **Interpreter:** for **evaluating sentences of a language**: the tree represents a **grammar/AST**, and the behaviour is **semantic evaluation of language rules**.

Interpreter is often *implemented using* Composite, but it adds the **grammar and evaluation context** concepts.`,
        ],
        followUps: [
            `Migrate when the language **outgrows the hand-built approach**:

- **Complexity:** you need **precedence, nesting, many operators, or keywords**, and you're hand-writing a parser (bugs, maintenance).
- Users (non-developers) write expressions and need **good error messages**, tooling or versioned syntax.
- **Class count and duplication** are exploding, or performance matters.
- The grammar changes frequently, and you want it **declarative** (a grammar file) with generated lexer/parser, plus visitors/listeners for evaluation.

Keep the existing Expression classes as the **evaluation layer** (or generate a tree from ANTLR into them) to migrate incrementally.`,
            `Keep them as **two separate phases and components**:

1. **Parser (text → Expression tree)**: a lexer/tokenizer and a parser (hand-written recursive descent or ANTLR) produce the **AST** and report syntax errors.
2. **Interpreter (tree → result)**: the Expression classes (or a separate **Visitor**) **evaluate** the tree given a Context.

Benefits: you can **test each independently** (parse to expected AST; evaluate a hand-built AST), **swap syntaxes** (JSON or text) producing the same tree, **cache/optimise** the AST, and evaluate it many times without re-parsing.`,
        ],
    }),
};
