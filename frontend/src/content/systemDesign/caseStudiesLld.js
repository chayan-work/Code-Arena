import { buildTopic } from "./schema";

export const topics = [
    buildTopic({
        id: "case-study-parking-lot",
        module: "case-studies-lld",
        order: 1501,
        title: "Case Study: Parking Lot",
        track: "Case Study",
        difficulty: "Medium",
        prerequisites: ["oop-principles", "solid-kiss-dry-yagni", "concurrency-and-thread-safety"],
        relatedTopics: ["pattern-strategy", "pattern-factory-method", "distributed-locks", "case-study-car-rental"],
        estimatedMinutes: 45,
        theory: {
            definition: `Design a multi-floor parking lot that accepts vehicles of different sizes — motorcycle, compact car, bus/truck — and assigns each an appropriately-sized spot.

The lot issues a ticket on entry and computes a fee on exit. It must never assign the same physical spot to two vehicles at once.`,
            whyItExists: `This is the canonical LLD warm-up because it forces the same four decisions every object-design interview cares about:

- How to model a type hierarchy that varies by size and behavior (\`Vehicle\`).
- How to represent a physical resource with mutually-exclusive occupancy (\`ParkingSpot\`).
- How to isolate a policy that will obviously change later (pricing).
- How to guarantee a correctness invariant — one spot, one vehicle — once multiple entry gates run concurrently.

Almost every other LLD case study reuses at least two of these four ideas.`,
            coreConcepts: [
                "A `Vehicle` type hierarchy (**Motorcycle**, **Car**, **Truck/Bus**) where each subtype declares the spot size it requires, rather than a `ParkingLot` full of type-checking if/else.",
                "`ParkingSpot` is typed by `SpotSize` (MOTORCYCLE, COMPACT, LARGE) — a motorcycle can use any spot size in a pinch, a compact needs COMPACT or LARGE, a bus needs LARGE only. This **asymmetric-fit rule** is a common follow-up question.",
                "`ParkingFloor` aggregates spots and exposes a floor-level search; `ParkingLot` aggregates floors and is the single entry point callers use.",
                "`Ticket` is the receipt object created at entry (vehicle, spot, entryTime) and consumed at exit to compute a `Payment` via a pluggable pricing policy.",
                "The **spot-assignment algorithm** is a search-and-claim: find the smallest spot size that still fits the vehicle (don't waste a LARGE spot on a motorcycle), then atomically claim it."
            ],
            howItWorks: `On entry, \`ParkingLot.parkVehicle(vehicle)\` asks each \`ParkingFloor\` (in some order — nearest-to-entrance first is a common refinement) for the first available spot whose size is compatible with the vehicle.

Once a candidate spot is found, the lot doesn't just check \`isOccupied()\` and then separately mark it occupied. It calls a single **atomic** \`spot.tryClaim(vehicle)\` that checks-and-sets in one step, and only proceeds to build a \`Ticket\` if the claim succeeded. If it failed — another thread grabbed it first — the search continues to the next candidate spot.

On exit, the \`Ticket\` (or its ID, scanned at the gate) is looked up, the elapsed duration is handed to a \`PricingStrategy\` implementation to compute the fee, a \`Payment\` is produced, and the spot is released back to the pool.`,
            internalMechanics: `The concurrency gotcha is the whole point of this exercise. Writing \`if (!spot.isOccupied()) { spot.setOccupied(true); ... }\` is a classic **check-then-act race**: two entry gates evaluating two vehicles at the same moment can both read \`isOccupied() == false\` before either writes \`true\`, and both hand out the same spot.

The fix is to make the check-and-claim a single atomic operation, using one of:

- A \`synchronized\` method on \`ParkingSpot\` (\`synchronized boolean tryClaim(Vehicle v)\`).
- A \`ReentrantLock\` per spot.
- If spots are rows in a database, a conditional update (\`UPDATE spots SET occupied = true WHERE id = ? AND occupied = false\`) whose affected-row-count tells you whether the claim succeeded.

Locking at the level of the individual spot — not the whole floor or the whole lot — is what keeps two unrelated gates from blocking each other unnecessarily.`,
            analogy: "A parking spot is like a single-occupancy hotel room key box: two front-desk clerks (entry gates) must never both hand the same physical key to two different guests, so the box itself — not a shared whiteboard that says 'room 12 is free' — is what enforces one key can be taken at a time."
        },
        mentalModel: "Model the physical world literally (Vehicle, Spot, Floor, Lot) so the class diagram reads like the parking lot itself, then treat pricing as a plug-in policy and spot-claiming as an atomic hardware-like operation — everything else in this case study is composition of those two decisions.",
        examples: {
            realWorld: [
                "Airport and mall parking systems that print a ticket with entry timestamp and charge on exit are a direct real-world instance of this exact object model.",
                "The asymmetric-fit rule (a motorcycle can use a LARGE spot but a bus can't use a COMPACT one) mirrors real garage signage — 'compact cars only' zones exist precisely to prevent this kind of size mismatch."
            ],
            code: {
                language: "java",
                snippet: "enum SpotSize { MOTORCYCLE, COMPACT, LARGE }\n\nclass ParkingSpot {\n    private final String id;\n    private final SpotSize size;\n    private final AtomicBoolean occupied = new AtomicBoolean(false);\n\n    ParkingSpot(String id, SpotSize size) { this.id = id; this.size = size; }\n\n    boolean fits(Vehicle vehicle) { return size.ordinal() >= vehicle.requiredSize().ordinal(); }\n\n    // Atomic check-and-claim: compareAndSet fails if another thread already claimed it\n    boolean tryClaim(Vehicle vehicle) {\n        if (!fits(vehicle)) return false;\n        return occupied.compareAndSet(false, true);\n    }\n\n    void release() { occupied.set(false); }\n}\n\nclass ParkingFloor {\n    private final List<ParkingSpot> spots;\n\n    Optional<ParkingSpot> claimSpotFor(Vehicle vehicle) {\n        return spots.stream()\n            .filter(s -> s.fits(vehicle))\n            .sorted(Comparator.comparing(ParkingSpot::size)) // smallest fitting size first\n            .filter(s -> s.tryClaim(vehicle)) // atomic; stops at first successful claim\n            .findFirst();\n    }\n}",
                explanation: "`tryClaim` uses `AtomicBoolean.compareAndSet` so the check ('is it free?') and the act ('mark it taken') happen as one indivisible operation — two threads racing on the same spot can never both succeed. `claimSpotFor` prefers the smallest fitting size first (a motorcycle shouldn't consume a LARGE spot while one is free) and only stops searching once a claim actually succeeds, so a lost race on one spot just falls through to the next candidate instead of failing the whole request."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class ParkingLot {\n        -List~ParkingFloor~ floors\n        -PricingStrategy pricingStrategy\n        +parkVehicle(Vehicle) Ticket\n        +unparkVehicle(Ticket) Payment\n    }\n    class ParkingFloor {\n        -int floorNumber\n        -List~ParkingSpot~ spots\n        +claimSpotFor(Vehicle) ParkingSpot\n    }\n    class ParkingSpot {\n        -String id\n        -SpotSize size\n        -AtomicBoolean occupied\n        +fits(Vehicle) boolean\n        +tryClaim(Vehicle) boolean\n        +release() void\n    }\n    class Vehicle {\n        <<abstract>>\n        -String licensePlate\n        +requiredSize() SpotSize\n    }\n    class Motorcycle\n    class Car\n    class Truck\n    class Ticket {\n        -String id\n        -Vehicle vehicle\n        -ParkingSpot spot\n        -Instant entryTime\n    }\n    class Payment {\n        -double amount\n    }\n    class PricingStrategy {\n        <<interface>>\n        +calculateFee(Ticket) double\n    }\n    class HourlyPricingStrategy\n    class FlatRatePricingStrategy\n    ParkingLot o-- ParkingFloor\n    ParkingFloor o-- ParkingSpot\n    Vehicle <|-- Motorcycle\n    Vehicle <|-- Car\n    Vehicle <|-- Truck\n    ParkingLot --> PricingStrategy\n    PricingStrategy <|.. HourlyPricingStrategy\n    PricingStrategy <|.. FlatRatePricingStrategy\n    ParkingSpot --> Ticket\n    Ticket --> Payment",
            caption: "ParkingLot composes floors composes spots; Vehicle varies by size, PricingStrategy varies by policy — both are extension points, not switch statements."
        },
        application: {
            whenToUse: ["As an entry-level LLD interview problem to demonstrate you can turn a physical-world problem into a clean class hierarchy plus one or two policy interfaces within 30-45 minutes.", "As a template for any 'shared, mutually-exclusive resource pool with typed capacity' system (bike racks, EV charging bays, locker banks)."],
            whenNotToUse: ["Don't introduce a distributed lock service or a message queue for this in an interview unless the interviewer explicitly pushes into a distributed multi-datacenter version — a per-spot atomic claim is the expected depth.", "Don't model every real-world detail (license plate recognition, gate hardware protocols) — the interviewer is grading object design, not IoT integration."],
            comparisons: [
                { vs: "Car Rental System", note: "Structurally similar (a typed resource pool with an availability check), but parking's unit of contention is a physical spot claimed at the moment of arrival, while rental's is a date range that must be checked before the vehicle physically exists at the location — the race condition is the same shape but resolved at different points in time." },
                { vs: "Vending Machine", note: "Both need atomic state transitions, but parking's concurrency problem is about a shared resource across many identical requests, while a vending machine's State pattern is about one machine's internal session sequencing." }
            ],
            advantages: ["Spot typed by size avoids a wasteful allocation (motorcycle taking a bus spot) with a single comparison, not a rules engine.", "Pluggable `PricingStrategy` lets the fee model change (hourly, flat, weekday/weekend, first-hour-free) without touching allocation logic.", "Per-spot atomic claim scales naturally — spots on different floors never contend with each other."],
            disadvantages: ["A purely in-memory `AtomicBoolean`/lock approach doesn't survive a multi-instance deployment (two app servers, one database) without moving the atomic claim into the database itself.", "Smallest-fitting-spot-first search is O(spots) per request in a naive implementation; a real system indexes free spots by size per floor.", "Ticket-based fee calculation assumes the ticket is never lost — real systems need a fallback (lost-ticket policy) that this model doesn't cover unless asked."],
            tradeoffs: ["In-memory locking (fast, simple, single-instance only) vs. database-level conditional update (slower per-claim, but correct across multiple app server instances).", "Nearest-floor-first search (better user experience) vs. simplest-implementation-first (just scan all floors) — worth mentioning as a refinement, not required for a first pass."],
            commonMistakes: [
                "Writing `if (!spot.isOccupied()) spot.setOccupied(true)` as two separate steps — this is the textbook check-then-act race the interviewer is listening for you to avoid.",
                "Modeling vehicle size as a string compared with `.equals()` instead of an ordered `enum`, which makes the 'motorcycle fits in a bigger spot' rule awkward to express.",
                "Hard-coding the fee formula inside `ParkingLot` instead of behind a `PricingStrategy` interface, so adding a weekend rate means editing the core class.",
                "Forgetting to release the spot on exit, silently shrinking capacity over time."
            ]
        },
        practice: {
            think: "Before coding the happy path, write down: what data structure do two concurrent entry gates share, and what is the exact statement that must be atomic? If you can't point to one line of code that is the race-condition fix, you haven't solved the concurrency requirement yet.",
            attempt: "Extend the design to support reserved/VIP spots that only certain vehicles (pre-registered members) can claim, and electric-vehicle spots that both charge the vehicle and park it, without editing `ParkingSpot` or `ParkingFloor`.",
            hint: "Reserved-ness and charging capability are properties that vary independently of size — think about whether they belong as new `SpotSize` enum values (which would explode the fits() comparison) or as a separate composed capability check.",
            solution: "Keep `SpotSize` limited to physical size. Add a small `SpotFeature` set (e.g. `RESERVED`, `EV_CHARGING`) on `ParkingSpot` and a `SpotEligibilityPolicy` (or a couple of predicate checks) that `claimSpotFor` consults alongside `fits()` — a reserved spot only claims successfully if the vehicle carries a matching membership token; an EV spot's `tryClaim` can additionally start a charging session as a side effect via a small `ChargingService` collaborator injected into the spot. Neither `ParkingFloor`'s search loop nor the atomic `tryClaim` compare-and-set mechanism needs to change.",
            explanation: "This is Open/Closed in action: the axis of variation (what makes a spot eligible for a vehicle) is isolated behind a small policy/predicate the search already calls, so adding a new eligibility rule is a new check, not a rewritten `ParkingSpot`. It also keeps the atomic claim (the concurrency-critical part) completely untouched, which matters more than any single feature addition."
        },
        interviewQuestions: {
            beginner: ["What classes would you create for a parking lot with multiple floors and vehicle types?", "Why should a motorcycle be allowed to park in a large spot but not a bus in a compact one?", "What information does a Ticket need to hold?"],
            intermediate: ["Where would you put the pricing logic, and why not directly inside ParkingLot?", "Walk through what happens, step by step, when a vehicle enters and a spot is found.", "What GoF pattern fits the pricing policy, and why?"],
            advanced: ["Two vehicles arrive at the same instant and both qualify for the same last free compact spot — walk through exactly how your code prevents a double-assignment.", "How would this design change if the parking lot ran across multiple app server instances backed by one shared database?", "How would you support a 'find me the nearest available spot to the elevator' feature without a full redesign?"],
            followUps: ["If `tryClaim` fails because another thread won the race, what does your search loop do next, and why is that safe?", "How would you unit test the race condition itself, not just the happy path?"]
        },
        videos: [{ title: "Parking Lot System Design | Low Level Design (LLD) Explained with Java", creator: "Himanshu Singal", url: "https://www.youtube.com/watch?v=an_KV6hDBXM" }],
        revisionCheatSheet: [
            "Vehicle hierarchy varies by required spot size; ParkingSpot is typed by SpotSize (ordered enum) so 'fits' is one comparison.",
            "Claim a spot with a single atomic compare-and-set (or a DB conditional UPDATE) — never separate isOccupied() check from setOccupied() write.",
            "Pricing lives behind a PricingStrategy interface so fee-model changes never touch allocation code.",
            "Prefer the smallest fitting spot first so large spots stay free for vehicles that actually need them.",
            "Extensibility test: can you add a new vehicle type or pricing rule by adding a class, not editing an if/else chain?"
        ],
        assessment: {
            questions: [
                { q: "Two entry gates evaluate the same free compact spot at the same instant. What specifically prevents both from succeeding?", options: ["Checking isOccupied() twice in a row", "An atomic compare-and-set (or equivalent) that combines the check and the write into one indivisible operation", "Sorting spots by size before searching", "Using an enum instead of a string for spot size"], correctIndex: 1, explanation: "A separate read-then-write is a check-then-act race; only a single atomic operation (CAS, synchronized method, or a conditional DB UPDATE) guarantees exactly one caller succeeds." },
                { q: "Why is SpotSize modeled as an ordered enum (MOTORCYCLE < COMPACT < LARGE) rather than a plain string?", options: ["Enums use less memory", "It lets 'does this vehicle fit in this spot' be expressed as a simple ordinal comparison instead of a lookup table", "Strings can't be compared in Java", "It is required by the Strategy pattern"], correctIndex: 1, explanation: "Ordering the enum lets `fits()` express the asymmetric rule (a motorcycle can use a bigger spot, but not vice versa) as one ordinal comparison." },
                { q: "Where should the fee calculation formula live so a new pricing scheme (e.g. weekend rates) doesn't require editing ParkingLot?", options: ["Directly inside ParkingLot.unparkVehicle()", "Inside the Ticket class", "Behind a PricingStrategy interface injected into ParkingLot", "Inside the ParkingSpot class"], correctIndex: 2, explanation: "Isolating the fee formula behind a PricingStrategy interface means a new pricing rule is a new implementing class, not a change to ParkingLot — this is the Open/Closed Principle applied via the Strategy pattern." },
                { q: "In the claimSpotFor() search, why does the code keep searching after a tryClaim() call fails on a candidate spot?", options: ["Because failure means the spot doesn't exist", "Because a failed claim means another thread already took that specific spot a moment earlier, so the next candidate might still be free", "Because spots must be claimed in a fixed order", "Because the vehicle doesn't fit any spot"], correctIndex: 1, explanation: "A failed compare-and-set only means this particular spot lost the race; it says nothing about other spots, so the search must continue rather than fail outright." },
                { q: "Why would an in-memory AtomicBoolean-based lock be insufficient once the parking lot runs behind multiple app server instances?", options: ["AtomicBoolean is slower than a database call", "Each instance has its own memory, so a claim made on one instance's object is invisible to another instance's copy of the same spot", "AtomicBoolean cannot be used with enums", "Multiple instances always cause deadlocks"], correctIndex: 1, explanation: "In-memory atomics only coordinate threads within one process; across processes/instances the shared state must live in something all instances see, like a database with a conditional update or a distributed lock." }
            ]
        }
    }),
    buildTopic({
        id: "case-study-elevator",
        module: "case-studies-lld",
        order: 1502,
        title: "Case Study: Elevator System",
        track: "Case Study",
        difficulty: "Hard",
        prerequisites: ["pattern-state", "pattern-strategy", "concurrency-and-thread-safety"],
        relatedTopics: ["pattern-observer", "extensibility-and-maintainability", "case-study-parking-lot"],
        estimatedMinutes: 55,
        theory: {
            definition: `Design a multi-elevator system for a building. Each elevator has a current floor, a direction of travel, and a door state.

Users press an internal cabin button (a destination) or an external hall call button (a floor plus a desired direction). A central controller decides which elevator answers which request and in what order, to minimize wait and travel time.`,
            whyItExists: `The elevator problem is the hardest of the common LLD case studies because it has two independent scheduling problems stacked on top of each other:

1. Given one elevator and a set of pending requests, in what order should it visit floors — the SCAN/LOOK disk-scheduling-style problem.
2. Given multiple elevators and a new hall call, which elevator should even get the request — a dispatch/assignment problem.

It also has a genuine **State** machine — an elevator's valid next actions depend entirely on whether it's idle, moving, or has its doors open — which most other case studies only gesture at.`,
            coreConcepts: [
                "An **internal request** (a passenger inside the cabin pressing a destination floor) versus an **external hall call** (someone on a floor pressing up/down) are modeled as distinct types — a hall call carries a desired direction, an internal request does not.",
                "`Elevator` holds mutable session state — current floor, direction, door status — behind a `State` interface (`IdleState`, `MovingUpState`, `MovingDownState`, `DoorOpenState`) so each state knows its own valid transitions.",
                "A per-elevator `SchedulingStrategy` (typically a **LOOK** variant: keep moving in the current direction servicing requests until none remain ahead, then reverse) decides the visiting order without starving requests behind the elevator's current direction.",
                "An `ElevatorController` (or `Dispatcher`) owns the building-wide view: when a new hall call arrives, it picks which elevator answers it via an assignment `SchedulingStrategy` (e.g. nearest idle elevator, or least total pending work).",
                "Multiple elevators and multiple simultaneous requests mean the controller's assignment decision and each elevator's internal queue must both be thread-safe."
            ],
            howItWorks: `A hall call (\`floor=7, direction=UP\`) arrives at the \`ElevatorController\`, which asks its dispatch \`SchedulingStrategy\` to score every elevator (distance, current direction, current load) and assigns the call to the best match; that elevator adds the floor to its internal pending-stops queue.

Each elevator independently runs a loop driven by its own \`SchedulingStrategy\` (LOOK-style): while moving up, it keeps servicing any pending stop above its current floor in ascending order; once no requests remain ahead in the current direction, it reverses and repeats for the other direction. If it becomes fully idle, it transitions to \`IdleState\` and waits.

Arriving at a stop transitions to \`DoorOpenState\` — open doors, allow entry/exit, accept any new internal cabin requests — then back to moving.`,
            internalMechanics: `The State pattern earns its keep here because the *same* method call means different things depending on state. \`Elevator.receiveRequest(floor)\` while \`MovingUpState\` just enqueues the floor if it's ahead in the current direction (or defers it otherwise); the same call during \`DoorOpenState\` might be rejected or queued for the next cycle; during \`IdleState\` it immediately triggers a direction decision and a transition to \`MovingUpState\`/\`MovingDownState\`.

Encoding this as \`if (state == IDLE) ... else if (state == MOVING_UP) ...\` branches inside \`Elevator\` would need a new branch anywhere state-dependent behavior is checked. The State pattern instead gives each state class its own \`receiveRequest\`/\`arriveAtFloor\`/\`openDoor\` implementation, so \`Elevator\` just delegates to \`currentState\`.`,
            analogy: "Think of a single elevator car as an elevator operator following one rule: 'keep going the way you're going, picking up and dropping off anyone whose floor is still ahead of you, and only turn around once there's truly nobody left ahead' — that's the LOOK strategy. The building dispatcher is a separate person at a switchboard deciding, for each new call, which operator to radio — a decision the operator inside the car never has to make."
        },
        mentalModel: "There are two schedulers, not one: an assignment scheduler (which elevator gets this new hall call — a building-wide decision) and a visiting-order scheduler (given my assigned stops, which one do I go to next — a per-elevator decision). Keep them as two separate Strategy interfaces and the whole system stops feeling tangled.",
        examples: {
            realWorld: [
                "Modern destination-dispatch elevator banks (where you type your destination floor at a lobby kiosk before boarding, not inside the car) are a real deployment of a smarter assignment SchedulingStrategy that groups passengers heading to the same floors onto the same car.",
                "The classic hard disk SCAN/LOOK scheduling algorithms this case study borrows from solve the same shape of problem: a read/write head servicing pending disk-block requests in the order that minimizes backtracking."
            ],
            code: {
                language: "java",
                snippet: "interface ElevatorState {\n    void handleRequest(Elevator elevator, int floor);\n    void arriveAtFloor(Elevator elevator, int floor);\n}\n\nclass MovingUpState implements ElevatorState {\n    public void handleRequest(Elevator elevator, int floor) {\n        if (floor >= elevator.currentFloor()) {\n            elevator.enqueueStop(floor); // ahead in current direction: service it on the way\n        } else {\n            elevator.deferStop(floor); // behind: pick up on the return trip\n        }\n    }\n    public void arriveAtFloor(Elevator elevator, int floor) {\n        elevator.openDoors();\n        elevator.setState(new DoorOpenState());\n        if (!elevator.hasStopsAbove(floor)) {\n            elevator.setPendingDirection(Direction.DOWN); // reverse once nothing ahead\n        }\n    }\n}\n\nclass ElevatorController {\n    private final List<Elevator> elevators;\n    private final DispatchStrategy dispatchStrategy; // e.g. nearest-idle-elevator\n\n    void handleHallCall(int floor, Direction direction) {\n        Elevator best = dispatchStrategy.selectElevator(elevators, floor, direction);\n        best.receiveExternalRequest(floor, direction);\n    }\n}",
                explanation: "`MovingUpState.handleRequest` is where the LOOK logic actually lives: a request ahead of the current floor is enqueued for this trip, one behind is deferred until the elevator reverses — no other class needs an if/else on 'what state am I in' to make that decision. `ElevatorController` is deliberately a separate class from `Elevator`: it only knows how to pick an elevator for a new hall call, never how that elevator internally orders its stops."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class ElevatorController {\n        -List~Elevator~ elevators\n        -DispatchStrategy dispatchStrategy\n        +handleHallCall(floor, direction) void\n    }\n    class DispatchStrategy {\n        <<interface>>\n        +selectElevator(elevators, floor, direction) Elevator\n    }\n    class NearestIdleStrategy\n    class LeastLoadedStrategy\n    class Elevator {\n        -int currentFloor\n        -ElevatorState state\n        -SchedulingStrategy schedulingStrategy\n        +receiveExternalRequest(floor, direction) void\n        +receiveInternalRequest(floor) void\n        +setState(ElevatorState) void\n    }\n    class ElevatorState {\n        <<interface>>\n        +handleRequest(Elevator, floor) void\n        +arriveAtFloor(Elevator, floor) void\n    }\n    class IdleState\n    class MovingUpState\n    class MovingDownState\n    class DoorOpenState\n    class Request {\n        <<abstract>>\n        -int floor\n    }\n    class HallCall {\n        -Direction direction\n    }\n    class CabinRequest\n    class SchedulingStrategy {\n        <<interface>>\n        +nextStop(pendingStops, currentFloor, direction) int\n    }\n    ElevatorController --> DispatchStrategy\n    DispatchStrategy <|.. NearestIdleStrategy\n    DispatchStrategy <|.. LeastLoadedStrategy\n    ElevatorController o-- Elevator\n    Elevator --> ElevatorState\n    ElevatorState <|.. IdleState\n    ElevatorState <|.. MovingUpState\n    ElevatorState <|.. MovingDownState\n    ElevatorState <|.. DoorOpenState\n    Elevator --> SchedulingStrategy\n    Request <|-- HallCall\n    Request <|-- CabinRequest\n    Elevator --> Request",
            caption: "Two Strategy axes (which elevator gets a call, and which stop an elevator visits next) plus a State machine for the elevator's own moment-to-moment behavior."
        },
        application: {
            whenToUse: ["A senior/staff-level LLD interview where the interviewer explicitly wants to see State + Strategy composed together, and a genuine scheduling algorithm, not just class modeling.", "As a template for any 'multiple workers, a shared queue of typed requests, and a per-worker visiting-order optimization' system (delivery routing, warehouse pick-robots)."],
            whenNotToUse: ["A 20-minute intro-level interview slot — this case study routinely runs long because of the two-scheduler complexity; propose scoping to a single elevator first if time is tight.", "Don't attempt to implement real physics (acceleration, door-sensor timing) — the interview is about request scheduling and state transitions, not hardware simulation."],
            comparisons: [
                { vs: "Parking Lot", note: "Parking's concurrency problem is 'don't double-assign a resource'; the elevator's hard problem is 'in what order do I visit already-assigned stops,' a scheduling/ordering problem rather than a mutual-exclusion problem." },
                { vs: "Vending Machine (State pattern)", note: "Both use State for a session-like object, but the elevator's states also carry real scheduling logic (LOOK direction decisions) inside them, while a vending machine's states are mostly about legality of the next action." }
            ],
            advantages: ["Separating dispatch (which elevator) from scheduling (which floor next) lets you improve either independently — swap in a smarter dispatch strategy without touching a single elevator's LOOK logic.", "The State pattern means adding a new elevator mode (e.g. a maintenance/out-of-service state) is a new class, not a new branch scattered through Elevator.", "LOOK-style scheduling avoids the starvation problem of naive FIFO servicing (a request 'behind' the current sweep direction isn't ignored forever, just deferred to the reversal)."],
            disadvantages: ["A pure nearest-elevator dispatch strategy can create pathological cases (repeatedly reassigning the same elevator) under bursty traffic without additional load-balancing.", "LOOK scheduling optimizes for the elevator's own trip efficiency, not necessarily for building-wide average wait time — real systems must balance both.", "State explosion risk: without discipline, states can accumulate ad-hoc mutable fields that make transitions hard to reason about."],
            tradeoffs: ["Nearest-idle dispatch (simple, low latency to compute) vs. least-total-wait-time dispatch (better outcomes, more expensive to compute per call).", "Destination-dispatch (passenger declares floor before boarding, enabling smarter grouping) vs. classic hall-call-plus-cabin-button (simpler UX, less schedulable information up front)."],
            commonMistakes: [
                "Modeling elevator state as a plain enum checked with if/else throughout Elevator instead of the State pattern, which is exactly the maintainability problem this case study is designed to expose.",
                "Conflating the dispatch decision (which elevator) with the per-elevator scheduling decision (which floor next) into one method — they are genuinely separate concerns with separate Strategy interfaces.",
                "Servicing requests strictly FIFO by arrival time instead of by LOOK direction, which causes wildly inefficient zig-zagging.",
                "Forgetting that a hall call carries a desired direction (someone on floor 5 wanting to go down should not be picked up by an elevator only servicing upward requests past floor 5)."
            ]
        },
        practice: {
            think: "Before writing any scheduling code, separate the two questions on paper: 'which elevator answers this call' and 'given my assigned stops, what do I do next.' If your design answers both with the same method or the same class, you've conflated dispatch with scheduling.",
            attempt: "Extend the design to support an express elevator that only stops at floors 1, 20, 30-40 (a zoned elevator), without changing the DispatchStrategy interface or rewriting the LOOK logic inside Elevator.",
            hint: "Zoning is a constraint on which requests an elevator is even eligible to receive, not a change to how it orders the requests it does receive — where would you filter requests before they ever reach an elevator's scheduling strategy?",
            solution: "Give each `Elevator` a `Zone` (a set or range of eligible floors) and have the `DispatchStrategy` implementation filter candidate elevators by `elevator.servesFloor(requestedFloor)` before scoring them — an express elevator simply never gets considered for a hall call outside its zone. `MovingUpState`/`MovingDownState`'s LOOK logic is untouched because it only ever operates on requests that already passed the zone filter.",
            explanation: "This keeps the change entirely inside the DispatchStrategy layer (a new/modified strategy implementation, per OCP) while the State classes — the part most tempting to special-case — remain exactly as they were. It's the same lesson as the parking lot's eligibility policy: isolate the new axis of variation as a filter/predicate applied before the existing algorithm runs, not a fork inside the algorithm."
        },
        interviewQuestions: {
            beginner: ["What's the difference between an internal cabin request and an external hall call?", "Why does an elevator need a State machine instead of a simple boolean 'isMoving' flag?", "What does the LOOK algorithm do differently from simple FIFO request servicing?"],
            intermediate: ["Why are dispatch (which elevator) and scheduling (which floor next) modeled as two separate Strategy interfaces instead of one?", "Walk through what happens when an elevator moving up receives a request for a floor below its current position.", "What causes an elevator to reverse direction in a LOOK-style scheduler?"],
            advanced: ["How would you prevent one dispatch strategy from repeatedly reassigning the same elevator under bursty concurrent hall calls?", "How would you extend this design to support a zoned/express elevator without touching the State classes?", "How would you unit test the LOOK scheduling logic in isolation from the State transitions and the dispatch strategy?"],
            followUps: ["If two hall calls arrive at the exact same millisecond for two different floors, how does your ElevatorController avoid a race in assigning elevators?", "How would destination-dispatch (passengers declare their floor before boarding) change your Request model?"]
        },
        videos: [{ title: "Simple design of an Elevator System using State design pattern for Low Level Design interviews", creator: "System Design and Gossip", url: "https://www.youtube.com/watch?v=zieb_0WujWY" }],
        revisionCheatSheet: [
            "Two independent schedulers: DispatchStrategy (which elevator gets a new call) and SchedulingStrategy/LOOK (which floor an assigned elevator visits next).",
            "Elevator behavior is a State machine (Idle, MovingUp, MovingDown, DoorOpen) — each state implements handleRequest/arriveAtFloor differently instead of Elevator branching on a status flag.",
            "Hall calls carry a direction; cabin requests don't — dispatch and scheduling must respect that distinction to avoid picking up someone heading the wrong way.",
            "LOOK scheduling services all requests ahead in the current direction before reversing, avoiding both starvation and FIFO zig-zagging.",
            "Extensibility test: can you add zoning/express elevators by filtering candidates before dispatch, without touching the State classes?"
        ],
        assessment: {
            questions: [
                { q: "Why is the elevator's behavior modeled with the State pattern instead of a boolean 'moving' flag plus if/else?", options: ["State pattern is faster at runtime", "Each state (Idle, MovingUp, MovingDown, DoorOpen) has genuinely different valid responses to the same method call, and State lets each own its own logic instead of Elevator branching everywhere", "Java requires the State pattern for enums", "It reduces the number of classes"], correctIndex: 1, explanation: "The same call, e.g. receiveRequest(), means something different depending on current state; State pattern encapsulates each state's behavior in its own class rather than scattering conditionals through Elevator." },
                { q: "What is the key difference between a hall call and a cabin (internal) request?", options: ["Hall calls are free, cabin requests cost money", "A hall call carries a desired travel direction; a cabin request is just a destination floor", "Cabin requests can only be made when idle", "There is no meaningful difference"], correctIndex: 1, explanation: "Someone on a floor pressing 'up' or 'down' is declaring a direction before boarding, which the dispatch/scheduling logic must respect; a passenger already inside just picks a destination floor." },
                { q: "Why are the DispatchStrategy (which elevator) and the per-elevator SchedulingStrategy (which floor next) kept as two separate interfaces?", options: ["To reduce total lines of code", "Because they solve genuinely different problems — building-wide assignment vs. one elevator's own visiting order — and can be improved or swapped independently", "Because Java forbids one class from doing both", "Because the State pattern requires two interfaces"], correctIndex: 1, explanation: "Conflating them into one method/class would mean a change to how one elevator orders its stops could accidentally affect which elevator gets picked for new calls, and vice versa." },
                { q: "In a LOOK-style scheduler, what happens to a pending request that is 'behind' the elevator's current direction of travel?", options: ["It is discarded", "It is deferred and serviced once the elevator reverses direction", "It is always given top priority immediately", "It causes the elevator to stop instantly"], correctIndex: 1, explanation: "LOOK keeps moving in the current direction until nothing remains ahead, then reverses and services what was deferred — this avoids both starvation and inefficient zig-zagging." },
                { q: "To add a zoned/express elevator that only serves certain floors, where should that constraint be enforced with minimal changes to existing code?", options: ["Inside every ElevatorState implementation", "As a filter applied by the DispatchStrategy before an elevator is even considered a candidate for a given call", "By rewriting the LOOK algorithm", "It cannot be added without a full redesign"], correctIndex: 1, explanation: "Zoning restricts which requests an elevator is eligible for at all — a dispatch-time filter keeps that concern out of the State classes and the LOOK scheduling logic entirely." }
            ]
        }
    }),
    buildTopic({
        id: "case-study-tic-tac-toe",
        module: "case-studies-lld",
        order: 1503,
        title: "Case Study: Tic-Tac-Toe",
        track: "Case Study",
        difficulty: "Easy",
        prerequisites: ["oop-principles", "solid-kiss-dry-yagni"],
        relatedTopics: ["pattern-strategy", "extensibility-and-maintainability", "case-study-snake-and-ladder"],
        estimatedMinutes: 30,
        theory: {
            definition: `Design a two-player Tic-Tac-Toe game on an NxN board (default 3x3). Players alternate placing their symbol in an empty cell.

The game recognizes a win the instant a row, column, or diagonal is completed, or a draw when the board fills with no winner.`,
            whyItExists: `This is a canonical intro LLD warm-up that teaches turn-based flow and board state. Its real teaching point is exposed the moment an interviewer asks "what if the board were 10x10, needing 5 in a row to win?"

A naive full-board win-check hardcoded for a 3x3 grid becomes both slow and impossible to extend without a rewrite. So the exercise is really about keeping win-detection generalized and isolated behind a **Strategy** interface, instead of hardcoded loop bounds.`,
            coreConcepts: [
                "`Board` wraps a 2D grid of `Symbol` and only exposes `placeSymbol(row, col, symbol)` and `isFull()` — no caller reaches into the grid directly.",
                "`Player` holds a name and a `Symbol` (X, O, or generalized to N players each with a unique symbol).",
                "`Move` is a simple value object recording player, row, and col — useful for the incremental win-check and for undo/replay.",
                "`WinningStrategy` abstracts **'did this move complete a winning line?'** so row, column, and diagonal checks are each evaluated only around the just-played cell, not the entire board.",
                "`Game` owns the turn loop: delegate placement to `Board`, ask every `WinningStrategy` whether the move won, switch turns, and check for a draw."
            ],
            howItWorks: `Each turn, \`Game.play()\` runs the same loop:

1. Ask the current player for a move (\`row\`, \`col\`).
2. Delegate placement to \`Board\`, which validates that the cell is empty and in bounds.
3. Evaluate every registered \`WinningStrategy\` against the just-played move.
4. If any strategy reports a win, the game ends immediately with that player as winner.
5. Otherwise, if the board is full, it's a draw; else turn switches to the next player.`,
            internalMechanics: `A naive implementation rescans the whole board's rows, columns, and two diagonals after every move — O(n^2) work per move, using four nearly-identical hardcoded loops that must all be edited if the win rule changes.

The better approach checks only the lines through the just-played cell using running counters (e.g. \`rowCount[row][symbol]++\`), so each move is an O(1) increment-and-compare against a configurable \`winLength\`, rather than a fresh scan.

This is what lets the same \`WinningStrategy\` code work unchanged for a 3x3-need-3 game and a 15x15-need-5 game — \`winLength\` becomes a constructor parameter, not a rewritten loop bound.`,
            analogy: "Think of each row, column, and diagonal as its own tiny scoreboard that increments only when a move lands on it — the game never re-reads the whole board like a proofreader re-reading a whole page after every keystroke; it just asks 'did this one line I care about just cross the threshold?'"
        },
        mentalModel: "Model win-checking as a Strategy evaluated only around the just-played cell, parameterized by board size and win-length, so generalizing the board never means touching the checking logic — just the parameters you construct it with.",
        examples: {
            realWorld: [
                "Connect Four is this same design with winLength=4 on a taller board with gravity-constrained placement — proof that generalizing win-length is a real, not academic, extension.",
                "Any 'N-in-a-row' puzzle game reuses this same incremental line-counting technique to keep win detection fast on large boards."
            ],
            code: {
                language: "java",
                snippet: "enum Symbol { X, O, EMPTY }\n\nclass Board {\n    private final int size;\n    private final Symbol[][] grid;\n\n    Board(int size) {\n        this.size = size;\n        this.grid = new Symbol[size][size];\n        for (Symbol[] row : grid) Arrays.fill(row, Symbol.EMPTY);\n    }\n\n    void placeSymbol(int row, int col, Symbol symbol) {\n        if (grid[row][col] != Symbol.EMPTY) throw new IllegalStateException(\"Cell occupied\");\n        grid[row][col] = symbol;\n    }\n\n    boolean isFull() {\n        return Arrays.stream(grid).flatMap(Arrays::stream).noneMatch(s -> s == Symbol.EMPTY);\n    }\n}\n\ninterface WinningStrategy {\n    boolean checkWin(Move move); // evaluated only around the just-played cell\n}\n\nclass LineCountWinningStrategy implements WinningStrategy {\n    private final int winLength;\n    private final Map<String, Integer> lineCounts = new HashMap<>();\n\n    LineCountWinningStrategy(int winLength) { this.winLength = winLength; }\n\n    public boolean checkWin(Move move) {\n        String rowKey = \"row\" + move.row() + move.symbol();\n        String colKey = \"col\" + move.col() + move.symbol();\n        int rowCount = lineCounts.merge(rowKey, 1, Integer::sum);\n        int colCount = lineCounts.merge(colKey, 1, Integer::sum);\n        return rowCount >= winLength || colCount >= winLength; // diagonals follow the same pattern\n    }\n}",
                explanation: "`checkWin` never rescans the board — it increments a counter for only the row and column the just-played move touches (diagonals follow the identical pattern) and compares against `winLength`, a constructor parameter rather than a hardcoded '3'. This is exactly what makes the same class work unchanged for a bigger board with a different win-length."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class Game {\n        -Board board\n        -List~Player~ players\n        -int currentPlayerIndex\n        -List~WinningStrategy~ winningStrategies\n        +play() void\n        +makeMove(Move) boolean\n    }\n    class Board {\n        -int size\n        -Symbol[][] grid\n        +placeSymbol(row, col, Symbol) void\n        +isFull() boolean\n    }\n    class Player {\n        -String name\n        -Symbol symbol\n    }\n    class Move {\n        -Player player\n        -int row\n        -int col\n    }\n    class Symbol {\n        <<enumeration>>\n        X\n        O\n        EMPTY\n    }\n    class WinningStrategy {\n        <<interface>>\n        +checkWin(Move) boolean\n    }\n    class RowWinStrategy\n    class ColumnWinStrategy\n    class DiagonalWinStrategy\n    Game o-- Board\n    Game o-- Player\n    Game --> WinningStrategy\n    WinningStrategy <|.. RowWinStrategy\n    WinningStrategy <|.. ColumnWinStrategy\n    WinningStrategy <|.. DiagonalWinStrategy\n    Player --> Symbol\n    Move --> Player\n    Game --> Move",
            caption: "Win-checking is a Strategy evaluated only around the just-played cell; board size and win-length are both parameters, not hardcoded 3x3 assumptions."
        },
        application: {
            whenToUse: ["As a 20-30 minute intro LLD problem to demonstrate clean turn-based state management and Strategy-based extensibility.", "As a template for any 'fixed grid, alternating placement, pattern-completion' game."],
            whenNotToUse: ["Don't over-engineer a generic N-player, N-symbol framework unless the interviewer explicitly asks — a clean 2-player 3x3 solution that's obviously extensible is the expected first pass.", "Don't reach for a full rules-engine/DSL for win conditions; a parameterized Strategy is sufficient depth."],
            comparisons: [
                { vs: "Snake and Ladder", note: "Both are simple turn-based board games, but Tic-Tac-Toe's core exercise is win-condition generalization while Snake and Ladder's is unifying two special-cased entities into one polymorphic abstraction." },
                { vs: "Connect Four (extension)", note: "Same Strategy-based win-check design, but Connect Four adds a placement constraint (gravity: a symbol always falls to the lowest empty row in a column) that Tic-Tac-Toe's model doesn't need." }
            ],
            advantages: ["Win-checking limited to the lines through the just-played cell avoids O(n^2) full-board rescans.", "WinLength and board size as constructor parameters make the 'generalize to NxN, K-in-a-row' interview follow-up nearly free.", "Board, Player, and Move are trivially unit-testable in isolation from the turn loop."],
            disadvantages: ["A generalized N-player board removes the simplifying assumption that exactly 2 symbols exist, which can complicate the incremental counters if not designed carefully up front.", "Incremental line-counters add bookkeeping complexity that's overkill if the interviewer only ever wants a fixed 3x3 board.", "Undo/redo support isn't free — it requires either storing full board snapshots or making Move reversible."],
            tradeoffs: ["Rescanning the whole board every move (simpler code, worse performance) vs. incremental per-line counters (more state to maintain, O(1) per move).", "A single generalized 'line strategy' parameterized by direction vector vs. four separate concrete Strategy classes (row/col/diag/anti-diag) — fewer classes vs. more explicit code."],
            commonMistakes: [
                "Hardcoding exactly two win-checks (one loop for rows, one for diagonals) that only work for a 3x3 board, so the interviewer's NxN follow-up requires a rewrite instead of a parameter change.",
                "Rescanning the entire board after every move instead of checking only the lines through the just-played cell.",
                "Putting win-checking logic directly inside the Game's turn loop instead of behind a WinningStrategy interface.",
                "Not validating move bounds/occupancy inside Board, letting an invalid move corrupt game state."
            ]
        },
        practice: {
            think: "Before writing any win-check, ask yourself: does my code assume the board is exactly 3x3 and win-length is exactly 3? If you can't change those two numbers via a constructor without touching the checking logic, you haven't isolated the axis of variation yet.",
            attempt: "Extend the design to support an NxN board where a player wins by getting K symbols in a row (Connect-Four-style generalization), without rewriting the WinningStrategy implementations.",
            hint: "Board size and win-length are just numbers your WinningStrategy already receives (or can receive) — where would you thread them through so the same row/column/diagonal-checking code works for any N and K?",
            solution: "Parameterize `LineCountWinningStrategy`'s constructor with `winLength` and have `Board`'s constructor accept `size`. The incremental per-line counters (indexed by row number, column number, and diagonal offset) already scale to any board dimension because they're keyed by position, not hardcoded to 3 indices. The only genuinely new code is computing diagonal/anti-diagonal keys generically (`row - col` for one diagonal family, `row + col` for the other) instead of assuming a single 3x3 diagonal pair. No existing WinningStrategy class needs to change — only its constructor arguments do.",
            explanation: "This is the same OCP lesson as the other case studies: the axis of variation (board size, win-length) was identified up front and threaded through as constructor parameters/generic key computation rather than baked into loop bounds, so scaling the game up is a configuration change, not a rewrite."
        },
        interviewQuestions: {
            beginner: ["What classes would you create to represent the board, a player, and a single move?", "Why should Board be responsible for validating that a cell is empty and in bounds, rather than the Game class?", "How do you detect a draw?"],
            intermediate: ["Why check only the lines through the just-played cell instead of rescanning the whole board after every move?", "What GoF pattern fits the win-condition check, and why?", "How would you support more than 2 players, each with a distinct symbol?"],
            advanced: ["How would you generalize this design to an NxN board where K-in-a-row wins, without rewriting the win-check logic?", "How would you add an 'undo last move' feature without storing full board snapshots after every move?", "How would you unit test the win-detection logic in isolation from the turn-taking loop?"],
            followUps: ["If two WinningStrategy implementations disagree (shouldn't happen, but suppose one has a bug) — how would your Game decide who won?", "How would your design change if moves could arrive concurrently from two remote players over a network?"]
        },
        videos: [{ title: "Design Tic Tac Toe Game | Tic Tac Toe LLD JAVA | Low Level Design Interview Ques | System Design", creator: "Code View And Talk", url: "https://www.youtube.com/watch?v=YCPVwLXg0vg" }],
        revisionCheatSheet: [
            "Board owns the grid and validates placement (bounds + empty cell) — Game never touches the grid directly.",
            "Win-checking is a Strategy evaluated only around the just-played cell, not a full-board rescan.",
            "Board size and win-length are constructor parameters, never hardcoded loop bounds — this is what makes the NxN/K-in-a-row generalization free.",
            "Move is a simple value object (player, row, col) useful for both win-checking and undo/replay.",
            "Extensibility test: can you change board size and win-length via constructor arguments alone, with zero WinningStrategy code edited?"
        ],
        assessment: {
            questions: [
                { q: "Why does the design check only the row, column, and diagonals through the just-played cell instead of rescanning the entire board after every move?", options: ["Because full-board scans are illegal in Java", "Because checking only the affected lines is both faster and is what makes the win-check generalize cleanly to larger boards", "Because Board doesn't expose the full grid", "Because Move objects can't be compared"], correctIndex: 1, explanation: "Checking only the lines through the just-played cell is O(1)-ish and, because it's driven by the move's own row/col rather than fixed loop bounds, scales cleanly to any board size." },
                { q: "Where should board-size and win-length live so that generalizing from 3x3-need-3 to 15x15-need-5 requires no change to WinningStrategy implementations?", options: ["Hardcoded as constants inside each WinningStrategy", "As constructor parameters passed into Board and the WinningStrategy implementations", "As static fields on the Game class", "They cannot be generalized without rewriting WinningStrategy"], correctIndex: 1, explanation: "Threading size and winLength through constructors keeps the checking algorithm itself untouched — only the configuration changes." },
                { q: "Why is win-checking modeled as a WinningStrategy interface rather than inline code inside Game's turn loop?", options: ["Because Java requires interfaces for all checks", "So a new or modified win rule is a new/changed Strategy implementation, not an edit to Game's core loop (Open/Closed Principle)", "Because interfaces run faster than methods", "Because Board cannot call interface methods"], correctIndex: 1, explanation: "Isolating win-checking behind an interface means Game's loop never needs to change when the win rule changes." },
                { q: "What is the responsibility split between Board and Game?", options: ["Game validates moves; Board decides whose turn it is", "Board owns and validates grid state (bounds, occupancy); Game owns turn order and delegates win-checking to WinningStrategy", "They are merged into a single class in a good design", "Board decides the winner; Game only stores symbols"], correctIndex: 1, explanation: "Board is purely about grid state and validity; Game orchestrates turns and consults WinningStrategy for the win decision." },
                { q: "A naive implementation hardcodes exactly one loop for rows and one for the two diagonals of a 3x3 board. What's the main problem this creates?", options: ["It runs out of memory", "It cannot detect a draw", "It must be rewritten (not just reconfigured) the moment the board size or win-length changes", "It violates Java's type system"], correctIndex: 2, explanation: "Hardcoded loop bounds tied to a 3x3 assumption mean any board-size or win-length change requires editing the algorithm itself, not just its parameters." }
            ]
        }
    }),
    buildTopic({
        id: "case-study-snake-and-ladder",
        module: "case-studies-lld",
        order: 1504,
        title: "Case Study: Snake & Ladder",
        track: "Case Study",
        difficulty: "Easy",
        prerequisites: ["oop-principles", "composition-vs-inheritance"],
        relatedTopics: ["pattern-strategy", "extensibility-and-maintainability", "case-study-tic-tac-toe"],
        estimatedMinutes: 30,
        theory: {
            definition: `Design a single-board multiplayer Snake & Ladder game. Players take turns rolling a die and advancing their token by the roll amount.

If a player lands on a cell that has either a snake's mouth or a ladder's bottom, they are instantly relocated to another cell — down for a snake, up for a ladder. The first player to reach the final cell wins.`,
            whyItExists: `This case study looks trivial until the interviewer asks "how do you represent snakes and ladders?"

The natural first instinct — two separate classes, a \`Snake\` with a \`bite()\` method and a \`Ladder\` with a \`climb()\` method, each handled by its own if/else branch inside the game loop — is exactly the anti-pattern the exercise is designed to expose. The single insight that separates a clean solution from a mediocre one is recognizing that a snake and a ladder are both just **"landing on cell X actually means you end up on cell Y"** — one polymorphic \`Jump\` abstraction, not two special-cased types.`,
            coreConcepts: [
                "`Board` is a fixed number of cells, each of which may optionally have a `Jump` associated with it — a snake or a ladder are the *same* class, differing only in whether `end` is less than or greater than `start`.",
                "`Jump` has exactly two fields — `start` and `end` — and one behavior: if a player's token lands on `start`, move it to `end` instead. Nothing in the game loop needs to know or care whether that's a 'downward' snake jump or an 'upward' ladder climb.",
                "`Player` holds a token position; `Dice` is a pluggable strategy for producing the next roll (a single six-sided die, two dice summed, or a deterministic test die).",
                "`Game` owns the turn loop: roll the dice, tentatively advance the current player's position, ask the Board whether the landing cell has a Jump and apply it if so, then check for a win."
            ],
            howItWorks: `Each turn, \`Game\` asks the current \`Dice\` for a roll, then computes \`newPosition = currentPosition + roll\` — clamped or re-rolled if it overshoots the final cell, depending on the configured overshoot rule — and calls \`Board.resolveLanding(newPosition)\`.

If a \`Jump\` exists at that cell, the player's token is immediately moved again to \`jump.end()\`. A well-designed \`Board\` validates at setup time that no jump's destination is itself another jump's start, so this never needs to chain at runtime.

Once the position is finalized, \`Game\` checks whether it equals the last cell. If so, that player wins; otherwise turn passes to the next player.`,
            internalMechanics: `The design mistake this case study is built to catch is modeling Snake and Ladder as two distinct classes with two distinct methods, each requiring its own conditional branch in the game loop (\`if (cell.hasSnake()) {...} else if (cell.hasLadder()) {...}\`).

A snake's effect (move token to a predetermined cell) and a ladder's effect (also move token to a predetermined cell) are behaviorally identical — only the direction of the number differs. Unifying them into a single \`Jump(start, end)\` class collapses two conditional branches and two classes into one lookup: \`board.resolveLanding(position)\` either returns a relocated position or the original one, and applying it is the same one line of code regardless of whether \`end > start\` or \`end < start\`.`,
            analogy: "A snake and a ladder are like a 'teleporter tile' in a video game that always sends you to a fixed destination tile — the game engine doesn't need a TeleportUp class and a separate TeleportDown class; a teleporter tile just has a destination, and whether that destination happens to be 'further along' or 'further back' is irrelevant to how the engine applies it."
        },
        mentalModel: "Snakes and ladders are not two features — they're one feature (a fixed cell-to-cell jump) applied twice with opposite-signed deltas; model the one abstraction, and both 'features' fall out for free.",
        examples: {
            realWorld: [
                "Board games with 'teleporter' or 'portal' spaces are a direct generalization of the same single-abstraction jump design.",
                "Chutes and Ladders (the US edition of the same game) uses the identical mechanic and the identical 'it's just one abstraction' insight."
            ],
            code: {
                language: "java",
                snippet: "class Jump {\n    private final int start;\n    private final int end;\n\n    Jump(int start, int end) { this.start = start; this.end = end; }\n\n    int start() { return start; }\n    int end() { return end; } // no distinction between \"snake\" and \"ladder\" in code\n}\n\nclass Board {\n    private final int size;\n    private final Map<Integer, Jump> jumps; // keyed by start cell\n\n    Board(int size, List<Jump> jumps) {\n        this.size = size;\n        this.jumps = jumps.stream().collect(Collectors.toMap(Jump::start, j -> j));\n    }\n\n    int resolveLanding(int position) {\n        Jump jump = jumps.get(position);\n        return jump == null ? position : jump.end(); // one lookup, works for snakes and ladders alike\n    }\n\n    int size() { return size; }\n}\n\nclass Game {\n    private final Board board;\n    private final Dice dice;\n    private final Deque<Player> turnOrder;\n\n    Player playTurn() {\n        Player current = turnOrder.peekFirst();\n        int roll = dice.roll();\n        int tentative = Math.min(current.position() + roll, board.size());\n        current.moveTo(board.resolveLanding(tentative));\n        turnOrder.addLast(turnOrder.pollFirst());\n        return current.position() == board.size() ? current : null;\n    }\n}",
                explanation: "resolveLanding is the entire payoff of the design: one Map lookup handles both snakes and ladders identically because Jump never encodes which one it 'is' — only where it sends the token. Game.playTurn never branches on jump type at all."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class Game {\n        -Board board\n        -Dice dice\n        -Deque~Player~ turnOrder\n        +playTurn() Player\n    }\n    class Board {\n        -int size\n        -Map~Integer, Jump~ jumps\n        +resolveLanding(int) int\n    }\n    class Jump {\n        -int start\n        -int end\n        +start() int\n        +end() int\n    }\n    class Player {\n        -String name\n        -int position\n        +moveTo(int) void\n    }\n    class Dice {\n        <<interface>>\n        +roll() int\n    }\n    class SingleDie\n    class DoubleDice\n    Game o-- Board\n    Game o-- Player\n    Game --> Dice\n    Dice <|.. SingleDie\n    Dice <|.. DoubleDice\n    Board o-- Jump",
            caption: "Snake and Ladder are both represented by the single Jump class — the design's entire teaching point is that this unification, not the turn loop, is what makes the game clean."
        },
        application: {
            whenToUse: ["An entry-level LLD interview to test whether a candidate spots unnecessary type duplication and collapses it into one polymorphic abstraction.", "As a template for any 'landing on X redirects you to Y' mechanic (board games, workflow state redirects, retry-with-fallback routing)."],
            whenNotToUse: ["Don't add a SnakeStrategy/LadderStrategy Strategy-pattern layer — there's no behavioral variation to abstract, only a naming distinction that shouldn't exist in code at all.", "Don't model chained jumps (a jump landing on another jump's start) unless asked — validate against it at board-setup time instead."],
            comparisons: [
                { vs: "Tic-Tac-Toe", note: "Both are simple turn-based games, but Tic-Tac-Toe's exercise is about generalizing a win-check algorithm, while Snake & Ladder's is about recognizing two seemingly different real-world things are one abstraction in code." },
                { vs: "Vending Machine", note: "Vending Machine's State pattern models genuinely different behavior per state; Snake & Ladder deliberately avoids introducing extra types because the 'different' cases (snake vs ladder) turn out to have identical behavior." }
            ],
            advantages: ["Collapsing Snake and Ladder into one Jump class removes an entire duplicated code path and a conditional branch from the game loop.", "Board setup (defining where snakes/ladders are) becomes pure data (a list of start/end pairs) with no behavioral code attached.", "Pluggable Dice strategy makes the game trivially unit-testable with a deterministic/fake die."],
            disadvantages: ["If a future requirement genuinely needs snake-specific behavior (e.g., a penalty that ladders don't share) that ladders don't have, the unification would need to be revisited — a real limit of the abstraction, not a flaw to hide.", "Overshoot rule variants (exact-landing-required vs. any-roll-that-reaches-or-passes) add a small amount of conditional logic to the turn loop that the core Jump design doesn't address.", "Multiple players landing on the exact same cell (a common house rule sends the earlier player back to start) isn't modeled unless explicitly added."],
            tradeoffs: ["One unified Jump class (less code, but the name 'Jump' is less immediately readable than 'Snake'/'Ladder' to a newcomer skimming the code) vs. two named subclasses (more readable class names, but duplicated behavior and an extra conditional branch).", "Storing jumps in a Map keyed by start cell (O(1) lookup) vs. storing them on Cell objects directly (more object-oriented, but requires a full Cell class purely to hold an optional Jump reference)."],
            commonMistakes: [
                "Creating separate Snake and Ladder classes with separate methods, forcing the game loop to branch on which one occupies the landing cell.",
                "Allowing chained jumps (a jump's end cell is itself another jump's start) to go unvalidated, causing confusing infinite-loop-like behavior.",
                "Hardcoding a single 6-sided die instead of an injectable Dice interface, making the win condition and overshoot rule hard to test deterministically.",
                "Forgetting to rotate turn order correctly when a player wins mid-round, leaving the game loop in an inconsistent state."
            ]
        },
        practice: {
            think: "Before writing any code, ask: does my design have a class or method that only exists to answer 'is this a snake or a ladder'? If so, you likely haven't unified the abstraction yet.",
            attempt: "Extend the design to support multiple dice (e.g., roll two dice and sum them, or let players choose 1 or 2 dice) and a configurable board size, without changing Jump, Board's jump-resolution logic, or Game's turn-passing logic.",
            hint: "Both requirements are already isolated behind interfaces/parameters in the design above — which one, and where would you plug in a new implementation or constructor argument?",
            solution: "Multiple dice is exactly what the Dice interface is for: add a DoubleDice implements Dice that rolls two SingleDie instances and sums them, and inject whichever Dice implementation the game is configured with — Game.playTurn() doesn't change because it only ever calls dice.roll(). Configurable board size is already a constructor parameter on Board. Neither change touches Jump or resolveLanding() at all.",
            explanation: "This demonstrates that isolating the two genuinely independent axes of variation (how many pips a turn produces, and how big the board is) as an interface and a constructor parameter respectively — while deliberately not creating unnecessary variation points for snakes vs. ladders — is what makes both extensions free."
        },
        interviewQuestions: {
            beginner: ["What data does a Player need to hold?", "Why can a single class represent both a snake and a ladder?", "What determines whether a game turn moves on to the next player?"],
            intermediate: ["Why is Dice modeled as an interface instead of a hardcoded random number generator?", "Walk through what happens when a player's token lands exactly on a snake's mouth.", "Where would you validate that no jump's destination is itself another jump's start?"],
            advanced: ["How would you support a house rule where landing on a cell already occupied by another player sends that player back to start?", "How would you make the overshoot rule ('must land exactly on the final cell') configurable without an if/else scattered through the turn loop?", "How would you unit test the game's win condition without relying on real dice rolls?"],
            followUps: ["If two snakes' start cells overlapped by mistake in the board configuration, how would your design catch that at setup time rather than at runtime?", "How would your design change to support a board with multiple simultaneous games (e.g., an online multiplayer lobby)?"]
        },
        videos: [{ title: "Snake and Ladder System Design | LLD | Object-Oriented Design | Interview Problem | Developer Coder", creator: "Developer Coder", url: "https://www.youtube.com/watch?v=lyC7BBLnldI" }],
        revisionCheatSheet: [
            "Snake and Ladder are the same abstraction — a single Jump(start, end) class, not two special-cased types.",
            "Board resolves a landing position with one Map lookup (resolveLanding) that works identically for snakes and ladders.",
            "Dice is a pluggable interface so single-die, double-dice, and deterministic test dice are all drop-in implementations.",
            "Board size and jump configuration are pure constructor data — no behavioral code needed to add more snakes/ladders.",
            "Extensibility test: can you add multiple dice or a bigger board without touching Jump or Board.resolveLanding?"
        ],
        assessment: {
            questions: [
                { q: "Why should Snake and Ladder be represented by the same Jump class instead of two separate classes?", options: ["Because Java doesn't allow multiple classes with similar fields", "Because their behavior — move the token to a fixed destination cell — is identical; only the direction of the number differs", "Because ladders are technically a type of snake", "Because it reduces the number of dice rolls needed"], correctIndex: 1, explanation: "A snake and a ladder both just relocate the token to a fixed destination cell; there's no behavioral difference to justify two types." },
                { q: "In Board.resolveLanding(position), what determines whether landing on a cell moves the player anywhere extra?", options: ["A separate hasSnake()/hasLadder() boolean check", "Whether a Jump exists in the map keyed by that starting position", "The player's current score", "The number rolled on the dice"], correctIndex: 1, explanation: "A single map lookup by starting position tells you whether a jump applies, regardless of whether it's conceptually a snake or a ladder." },
                { q: "Why is Dice modeled as an interface rather than a hardcoded random() call inside Game?", options: ["Interfaces are required by the JVM for randomness", "So single-die, double-dice, and deterministic test dice are all interchangeable without changing Game's turn logic", "Because dice rolls must be cached", "Because Board depends on Dice directly"], correctIndex: 1, explanation: "Injecting Dice as an interface lets the game swap roll-generation strategies (including a deterministic test double) without touching the turn loop." },
                { q: "What real design risk did NOT get addressed by the base Jump abstraction, according to the case study?", options: ["Chained jumps, where one jump's destination is itself another jump's start cell", "Turn order rotation", "Reading the board size from a constructor", "Rolling a single die"], correctIndex: 0, explanation: "Chained jumps need explicit validation at board-setup time; the base Jump abstraction doesn't automatically prevent them." },
                { q: "Which change would require modifying the Jump class itself, versus being handled elsewhere in the design?", options: ["Adding a bigger board", "Adding a second die", "Adding snake-specific behavior that ladders don't share, e.g. an extra turn penalty only on snake bites", "Adding a third player"], correctIndex: 2, explanation: "Genuinely divergent behavior between snakes and ladders would break the unification and require revisiting the Jump abstraction; the other changes are already isolated elsewhere." }
            ]
        }
    }),
    buildTopic({
        id: "case-study-library-management",
        module: "case-studies-lld",
        order: 1505,
        title: "Case Study: Library Management System",
        track: "Case Study",
        difficulty: "Medium",
        prerequisites: ["entities-value-objects-services", "domain-modeling"],
        relatedTopics: ["pattern-strategy", "relationships-and-cardinality", "case-study-vending-machine"],
        estimatedMinutes: 40,
        theory: {
            definition: `Design a library system that maintains a catalog of book titles and tracks multiple physical copies of the same title.

Members can search by title, author, or ISBN; check out and return copies; place holds/reservations when all copies are out; and the system computes overdue fines.`,
            whyItExists: `This exercise handles a subtlety most other LLD case studies skip: two conceptually different levels of "a book" must be modeled as two different classes.

- The **catalog entry** — title, author, ISBN — shared by every copy.
- The **physical, individually-trackable copy** — barcode, condition, current status.

Conflating them is the single most common mistake here, and it cascades into broken availability tracking and an inability to cheaply answer "how many copies of this title are currently available?"`,
            coreConcepts: [
                "`Book` is a catalog entry — title, author(s), ISBN, publisher — that is effectively a value: two members searching for 'Clean Code' should see the same Book regardless of which physical copy eventually gets loaned to them.",
                "`BookItem` is a specific physical copy — barcode/accession number, condition, current `BookItemStatus` (AVAILABLE, LOANED, RESERVED, LOST) — and is the actual entity that gets checked out, returned, or reserved; a single Book typically has many BookItems.",
                "`Member` holds an ID, contact info, and a bounded set of currently active Loans (most libraries cap how many books one member can have out at once).",
                "`Loan` is the transactional record linking a specific BookItem to a Member with a checkout date and due date; `Reservation` is a similar record for a member waiting on a currently-unavailable title.",
                "A `FineCalculationStrategy` computes the overdue fee from a Loan's due date and return date, kept separate from Library/Loan so the fine formula (flat per-day, capped maximum, grace period) can change independently."
            ],
            howItWorks: `A member searches the catalog (\`Library.searchByTitle/Author/ISBN\`), which returns matching Books. The member then asks for availability, and \`Library\` finds the first \`BookItem\` for that Book whose status is AVAILABLE.

**Checkout** transitions that \`BookItem\`'s status to LOANED and creates a \`Loan\` record with today's date and a computed due date. If no \`BookItem\` is AVAILABLE, the member can instead create a \`Reservation\`; when any copy of that Book is returned, the library checks the reservation queue and, if one exists, holds that copy for the next member in line instead of returning it to general availability.

On **return**, the \`Loan\` is closed and the \`BookItem\`'s status returns to AVAILABLE (or RESERVED if a reservation is waiting). If the return date is past the due date, the \`FineCalculationStrategy\` computes and records a fine against the Member.`,
            internalMechanics: `The \`Book\`/\`BookItem\` split is what makes "how many copies of Clean Code are available right now" an O(copies-of-that-title) query, instead of requiring the catalog itself to somehow track a mutable occupancy count that could drift out of sync with reality.

Because status lives on \`BookItem\`, not on \`Book\`, adding or removing a physical copy never touches the catalog entry at all — it's just adding or removing a \`BookItem\` row that references the existing \`Book\`.

This mirrors the general **Entity-vs-Value-Object** distinction: \`Book\` has no individual identity that matters to the loan workflow (any copy of the same title is interchangeable at checkout time), while \`BookItem\` has an identity — its barcode — that must be tracked precisely, because it is the actual thing physically leaving the building.`,
            analogy: "Think of Book like a product listing on a retail site (one page for 'Clean Code' regardless of stock) and BookItem like the individual warehouse-tagged units of that product — the listing page doesn't change when a unit sells, but the specific unit's status flips from 'in stock' to 'shipped.'"
        },
        mentalModel: "Ask 'does this attribute belong to the title, or to this specific physical copy?' for every field you're about to add — title/author/ISBN belong to Book; status/barcode/condition belong to BookItem. Getting that split right up front prevents most of the rest of the design from going wrong.",
        examples: {
            realWorld: [
                "University and public library catalog systems (e.g., displaying 'Clean Code — 3 of 5 copies available') are a direct real-world instance of the Book/BookItem split.",
                "E-commerce 'one product listing, many warehouse units' inventory models use the exact same Entity/Value split for the same reason."
            ],
            code: {
                language: "java",
                snippet: "class Book { // catalog entry — a value shared by every copy\n    private final String isbn;\n    private final String title;\n    private final List<String> authors;\n}\n\nenum BookItemStatus { AVAILABLE, LOANED, RESERVED, LOST }\n\nclass BookItem { // one physical, individually-tracked copy\n    private final String barcode;\n    private final Book book;\n    private BookItemStatus status = BookItemStatus.AVAILABLE;\n\n    boolean checkout() {\n        if (status != BookItemStatus.AVAILABLE) return false;\n        status = BookItemStatus.LOANED;\n        return true;\n    }\n\n    void returnItem() { status = BookItemStatus.AVAILABLE; }\n    BookItemStatus status() { return status; }\n}\n\nclass Library {\n    private final Map<String, List<BookItem>> itemsByIsbn; // one Book, many BookItems\n\n    Optional<BookItem> findAvailableCopy(String isbn) {\n        return itemsByIsbn.getOrDefault(isbn, List.of()).stream()\n            .filter(item -> item.status() == BookItemStatus.AVAILABLE)\n            .findFirst();\n    }\n\n    long availableCopyCount(String isbn) {\n        return itemsByIsbn.getOrDefault(isbn, List.of()).stream()\n            .filter(item -> item.status() == BookItemStatus.AVAILABLE)\n            .count();\n    }\n}",
                explanation: "Book never appears mutated anywhere in this snippet — only BookItem.status changes. Library.findAvailableCopy and availableCopyCount both operate purely over the BookItem list for a given ISBN, which is exactly why adding a new physical copy or losing one never requires touching the catalog entry."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class Library {\n        -Map~String, List~BookItem~~ itemsByIsbn\n        -FineCalculationStrategy fineStrategy\n        +searchByTitle(String) List~Book~\n        +checkout(BookItem, Member) Loan\n        +returnItem(Loan) double\n    }\n    class Book {\n        -String isbn\n        -String title\n        -List~String~ authors\n    }\n    class BookItem {\n        -String barcode\n        -Book book\n        -BookItemStatus status\n        +checkout() boolean\n        +returnItem() void\n    }\n    class BookItemStatus {\n        <<enumeration>>\n        AVAILABLE\n        LOANED\n        RESERVED\n        LOST\n    }\n    class Member {\n        -String memberId\n        -List~Loan~ activeLoans\n    }\n    class Loan {\n        -BookItem item\n        -Member member\n        -LocalDate checkoutDate\n        -LocalDate dueDate\n    }\n    class Reservation {\n        -Book book\n        -Member member\n        -LocalDate reservedDate\n    }\n    class FineCalculationStrategy {\n        <<interface>>\n        +calculateFine(Loan, LocalDate) double\n    }\n    Library o-- BookItem\n    Book \"1\" --> \"many\" BookItem\n    BookItem --> BookItemStatus\n    Library --> FineCalculationStrategy\n    Member \"1\" --> \"many\" Loan\n    Loan --> BookItem\n    Reservation --> Book\n    Reservation --> Member",
            caption: "Book is the shared catalog entry; BookItem is the individually-tracked physical copy — this Entity/Value split is the whole design."
        },
        application: {
            whenToUse: ["A mid-level LLD interview to test whether a candidate correctly separates catalog data (Book) from individually-tracked inventory (BookItem).", "As a template for any 'one shared listing, many individually-tracked physical/digital units' system (equipment rental, media lending, warehouse inventory)."],
            whenNotToUse: ["Don't model a full recommendation/search-relevance engine — the interview is about entity modeling and the loan/reservation workflow, not search ranking.", "Don't skip straight to a single merged Book-with-a-copiesAvailable-counter class — that's the exact anti-pattern this case study is built to expose."],
            comparisons: [
                { vs: "Vending Machine", note: "Both track inventory, but a vending machine's items are typically fungible/interchangeable within a slot, while a library's BookItems are individually tracked by barcode even though they share a catalog entry." },
                { vs: "Car Rental System", note: "Car Rental's Vehicle-to-specific-unit relationship is structurally identical to Book-to-BookItem — both need a 'shared listing, many trackable units, check real-time availability' design." }
            ],
            advantages: ["Book/BookItem split keeps availability counts always consistent with reality — there's no separate counter that can drift.", "Adding or retiring a physical copy never touches the catalog entry, keeping catalog search stable and cheap.", "FineCalculationStrategy isolated behind an interface lets the fine formula change without touching Loan or Library."],
            disadvantages: ["Naive findAvailableCopy scans a list per ISBN — fine for a single branch, but needs an index at scale.", "Reservation fairness (first-come-first-served across many waiting members) needs explicit queue ordering, which this model doesn't fully specify until asked.", "Multi-branch libraries (copies physically located at different sites) add a location dimension this base model doesn't cover unless extended."],
            tradeoffs: ["Storing BookItems as a flat list scanned per lookup (simple, fine for small catalogs) vs. a status-partitioned index of available items per ISBN (more bookkeeping, O(1) availability lookups).", "Reservations that eagerly hold the next returned copy for the head of the queue (fair, but the copy sits unused until claimed) vs. reservations that only notify (faster reuse, risk of losing the hold to someone else)."],
            commonMistakes: [
                "Merging Book and BookItem into one class with a copiesAvailable integer field, which loses per-copy tracking entirely.",
                "Putting the fine formula directly inside Loan or Library instead of behind a FineCalculationStrategy interface.",
                "Not handling the case where all copies are checked out and a member wants to reserve — treating 'no copy available' as just an error rather than a Reservation opportunity.",
                "Letting a member check out unlimited books instead of enforcing a configurable max-active-loans limit on Member."
            ]
        },
        practice: {
            think: "Before adding any new field, ask which class it belongs to: the shared catalog entry, or the individually-tracked copy? Most bugs in this exercise come from putting a per-copy fact on the shared Book instead.",
            attempt: "Extend the design to support multiple library branches, where a member can search the combined catalog but a checkout must happen at a specific branch that physically holds that copy, without changing the Book class.",
            hint: "Which class already represents 'a specific trackable, locatable unit' — could it gain one more attribute rather than requiring a new hierarchy?",
            solution: "Add a Branch reference to BookItem (each physical copy lives at exactly one branch) — Book doesn't change at all, since the catalog entry was never location-specific. Library.searchByTitle still returns Books from the combined catalog; a follow-up call like findAvailableCopyAtBranch(isbn, branchId) filters the existing BookItem list by both status and branch. Checkout/return logic is untouched because it already operates at the BookItem level.",
            explanation: "This works cleanly precisely because the Entity/Value split was correct from the start: location is a fact about a specific physical copy, not about the abstract title, so it slots into BookItem as one more field rather than requiring a redesign of the catalog or the checkout workflow."
        },
        interviewQuestions: {
            beginner: ["Why does a library need two different classes for 'book' — one for the title and one for the physical copy?", "What data belongs on Book versus BookItem?", "How does a member find out if any copy of a title is currently available?"],
            intermediate: ["Walk through what happens, step by step, when a member checks out the last available copy of a title.", "Where does the fine calculation logic live, and why not directly inside Loan?", "How would reservations work when a book is returned and multiple members are waiting?"],
            advanced: ["How would you extend this design to support multiple physical branches without changing the Book class?", "How would you make availability lookups O(1) instead of scanning every BookItem for a title?", "How would you handle a lost BookItem — what state transitions and fine implications does that require?"],
            followUps: ["If two members simultaneously try to check out the last available copy, what in your design prevents both from succeeding?", "How would digital/e-book lending fit into this same Book/BookItem model?"]
        },
        videos: [{ title: "Library Management System LLD - Low Level Design", creator: "Reactify Labs", url: "https://www.youtube.com/watch?v=fVqv4B8sG1s" }],
        revisionCheatSheet: [
            "Book is the shared catalog entry (title/author/ISBN); BookItem is the individually-tracked physical copy (barcode/status) — never merge them.",
            "Availability is always computed from BookItem status, never from a separately-maintained counter on Book.",
            "FineCalculationStrategy is a pluggable interface so the fine formula changes without touching Loan or Library.",
            "Reservation exists for the 'all copies checked out' case — the next returned copy can be held for the head of the reservation queue.",
            "Extensibility test: can you add multi-branch support by adding one field to BookItem, without touching Book?"
        ],
        assessment: {
            questions: [
                { q: "Why does this design use two separate classes, Book and BookItem, instead of one?", options: ["Because Java requires at least two classes per feature", "Because catalog data (title/author/ISBN) is shared by every copy, while status/barcode/condition belong to one specific physical copy", "Because BookItem is a subclass of Book", "Because a single class would exceed a field-count limit"], correctIndex: 1, explanation: "The Entity/Value split reflects reality: catalog data is shared, but each physical copy has its own independent state." },
                { q: "Where should the count of 'available copies' of a title come from?", options: ["A separate integer counter maintained on Book", "Filtering that title's BookItems by status == AVAILABLE at query time", "The member's Loan history", "The Reservation queue length"], correctIndex: 1, explanation: "Deriving availability from BookItem status directly avoids a separately-maintained counter that could drift out of sync." },
                { q: "Why is fine calculation kept behind a FineCalculationStrategy interface rather than hardcoded inside Loan?", options: ["Loan objects cannot contain methods", "So the fine formula (flat rate, grace period, cap) can change without editing Loan or Library", "Because fines must be calculated by Member, not Loan", "Because interfaces are required for all date math in Java"], correctIndex: 1, explanation: "Isolating the fine formula behind an interface means a policy change is a new Strategy implementation, not an edit to Loan or Library." },
                { q: "What happens in a well-designed version of this system when a member wants to check out a title but every BookItem for it is LOANED?", options: ["The request silently fails with no recourse", "The member can create a Reservation, and the next returned copy of that title can be held for them", "The catalog entry is deleted", "A new BookItem is automatically created"], correctIndex: 1, explanation: "Reservation exists precisely to handle the 'currently unavailable' case gracefully." },
                { q: "To add multi-branch support (copies live at specific physical locations), which class should gain a branch reference?", options: ["Book, since the catalog is branch-specific", "BookItem, since a specific physical copy is the thing that has a physical location", "Member", "FineCalculationStrategy"], correctIndex: 1, explanation: "Location is a fact about a specific physical copy, so it belongs on BookItem, not on the shared catalog entry." }
            ]
        }
    }),
    buildTopic({
        id: "case-study-vending-machine",
        module: "case-studies-lld",
        order: 1506,
        title: "Case Study: Vending Machine",
        track: "Case Study",
        difficulty: "Medium",
        prerequisites: ["pattern-state", "oop-principles"],
        relatedTopics: ["pattern-singleton", "case-study-atm", "case-study-parking-lot"],
        estimatedMinutes: 40,
        theory: {
            definition: `Design a vending machine that accepts coins/cash, lets a customer select an item, and dispenses the item plus any change once enough money has been inserted.

It must correctly refuse selection when out of stock, and refuse dispensing when funds are insufficient — modeled as an explicit session **state machine** rather than a tangle of boolean flags.`,
            whyItExists: `This is a canonical State-pattern teaching exercise because the same two operations — \`selectItem()\` and \`insertCoin()\` — must behave completely differently depending on where the machine is in its transaction: idle vs. money-inserted vs. mid-dispense vs. out-of-stock.

A boolean-flag implementation (\`isMoneyInserted\`, \`isDispensing\`, \`isOutOfStock\`, checked in every method) is exactly the kind of code this exercise is designed to make painfully obvious is wrong.`,
            coreConcepts: [
                "A `VendingMachineState` interface declares every session action (selectItem, insertCoin, dispense) and each concrete state (`IdleState`, `HasMoneyState`, `DispensingState`, `OutOfStockState`) implements only the subset that's legal, refusing or reinterpreting the rest.",
                "`VendingMachine` (the context) holds a reference to its currentState and delegates every customer action to it, plus common fields (selected item, inserted amount) the states read and mutate.",
                "`Inventory` maps item slot codes to Item (price, stock count) and is the single source of truth the states consult, never duplicated as machine-level fields.",
                "**Change-making** — computing which denominations to return — is a small, independently-testable function, separate from the state machine, since it's a pure calculation, not a transition."
            ],
            howItWorks: `In \`IdleState\`, \`selectItem(code)\` looks up the item; if it's in stock, the machine remains ready to accept coins for that selection. \`insertCoin()\` then accumulates money, transitioning to \`HasMoneyState\` once the price is met.

\`HasMoneyState.dispense()\` checks whether the inserted amount covers the price. If so, \`Inventory\` decrements stock, the item physically dispenses, any change above the price is calculated and returned, and the machine transitions back to \`IdleState\` — or to \`OutOfStockState\` if that was the last unit.

Attempting \`selectItem\` on an item with zero stock is rejected by consulting \`Inventory\` before any state transition happens.`,
            internalMechanics: `The reason State beats a boolean-flag design is extensibility. Adding one more mode — say, a \`MaintenanceState\` that rejects all customer actions but allows a technician to restock — with flags would require auditing every existing method for one more \`if (!isMaintenance)\` guard. With the State pattern, it's one new class implementing the same interface, and every existing state's code is untouched.

Similarly, \`insertCoin()\` behaves completely differently in \`IdleState\` (start a new transaction) versus \`DispensingState\` (should be rejected — a coin shouldn't be accepted mid-dispense) versus \`OutOfStockState\` (rejected outright). Each state's own \`insertCoin\` implementation encodes exactly its own legal behavior, with no shared conditional logic anywhere.`,
            analogy: "A vending machine's states are like a small checklist taped inside each 'mode' — the idle-mode checklist says 'accept coins, accept selections'; the dispensing-mode checklist says 'ignore new coins, ignore new selections, finish dispensing'; nobody has to re-read one giant combined checklist and figure out which rules currently apply."
        },
        mentalModel: "Ask, for every customer action, 'does the valid response to this depend on what mode the machine is currently in?' If yes for both selectItem and insertCoin (it is), that's your signal the State pattern is the right shape, not an accident of this particular exercise.",
        examples: {
            realWorld: [
                "Real vending machines' physical UI (a lit 'insert coins' light vs. a lit 'select item' light vs. a temporarily dark keypad during dispensing) is a direct hardware reflection of exactly these internal states.",
                "Ticket kiosks and self-checkout payment terminals follow the identical idle -> payment -> dispensing/printing -> idle state machine shape."
            ],
            code: {
                language: "java",
                snippet: "interface VendingMachineState {\n    void selectItem(VendingMachine machine, String code);\n    void insertCoin(VendingMachine machine, Coin coin);\n    void dispense(VendingMachine machine);\n}\n\nclass IdleState implements VendingMachineState {\n    public void selectItem(VendingMachine machine, String code) {\n        Item item = machine.inventory().find(code);\n        if (item == null || item.stock() == 0) throw new IllegalStateException(\"Out of stock\");\n        machine.setSelectedItem(item);\n    }\n    public void insertCoin(VendingMachine machine, Coin coin) {\n        machine.addBalance(coin.value());\n        if (machine.balance() >= machine.selectedItemPrice()) {\n            machine.setState(new HasMoneyState());\n        }\n    }\n    public void dispense(VendingMachine machine) {\n        throw new IllegalStateException(\"Select an item and insert money first\");\n    }\n}\n\nclass HasMoneyState implements VendingMachineState {\n    public void selectItem(VendingMachine machine, String code) {\n        throw new IllegalStateException(\"Transaction already in progress\");\n    }\n    public void insertCoin(VendingMachine machine, Coin coin) {\n        machine.addBalance(coin.value()); // still accept extra coins before dispensing\n    }\n    public void dispense(VendingMachine machine) {\n        machine.inventory().decrementStock(machine.selectedItem());\n        machine.returnChange(machine.balance() - machine.selectedItemPrice());\n        machine.setState(machine.inventory().hasStock(machine.selectedItem())\n            ? new IdleState() : new OutOfStockState());\n    }\n}",
                explanation: "Each state implements the full VendingMachineState interface but only makes the transitions that are actually legal from that state — IdleState.dispense() fails loudly instead of silently doing nothing, and HasMoneyState.selectItem() refuses a mid-transaction item change. VendingMachine itself never contains an if/else on 'what state am I in' anywhere."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class VendingMachine {\n        -VendingMachineState currentState\n        -Inventory inventory\n        -Item selectedItem\n        -int balance\n        +selectItem(String) void\n        +insertCoin(Coin) void\n        +dispense() void\n        +setState(VendingMachineState) void\n    }\n    class VendingMachineState {\n        <<interface>>\n        +selectItem(VendingMachine, String) void\n        +insertCoin(VendingMachine, Coin) void\n        +dispense(VendingMachine) void\n    }\n    class IdleState\n    class HasMoneyState\n    class DispensingState\n    class OutOfStockState\n    class Inventory {\n        -Map~String, Item~ slots\n        +find(String) Item\n        +decrementStock(Item) void\n        +hasStock(Item) boolean\n    }\n    class Item {\n        -String code\n        -double price\n        -int stock\n    }\n    class Coin {\n        -int value\n    }\n    VendingMachine --> VendingMachineState\n    VendingMachineState <|.. IdleState\n    VendingMachineState <|.. HasMoneyState\n    VendingMachineState <|.. DispensingState\n    VendingMachineState <|.. OutOfStockState\n    VendingMachine o-- Inventory\n    Inventory o-- Item\n    VendingMachine --> Coin",
            caption: "Every customer action is delegated to currentState, which owns exactly the transitions legal from that state — VendingMachine itself contains no state-checking conditionals."
        },
        application: {
            whenToUse: ["A mid-level LLD interview specifically meant to test State pattern fluency.", "Any 'session with a fixed set of legal next actions per phase' system (checkout flows, onboarding wizards, connection handshake protocols)."],
            whenNotToUse: ["Don't build a generic finite-state-machine engine/DSL unless asked — four or five concrete state classes implementing one interface is the expected depth.", "Don't model real hardware concerns (motor timing, coin sensor debouncing) — the interview is about the session state machine, not embedded firmware."],
            comparisons: [
                { vs: "ATM System", note: "Both use State for a session, but an ATM's states are gated by authentication (PIN) as a precondition, while a vending machine's states are gated purely by money-and-selection progress." },
                { vs: "Elevator (State pattern)", note: "An elevator's states also carry real scheduling logic inside them; a vending machine's states are comparatively simple legality gates with no embedded algorithm." }
            ],
            advantages: ["Each state's legal actions are self-contained and independently testable, with no shared conditional logic to audit.", "Adding a new mode (maintenance, exact-change-only) is a new class, not new branches scattered across existing states.", "Inventory is the single source of truth for stock, so 'select' and 'dispense' never disagree about availability."],
            disadvantages: ["A large number of near-identical states (e.g., separate states per payment method) can lead to state-class proliferation if not designed carefully.", "State transitions living inside the states themselves can make the full set of valid transitions harder to see at a glance without reading every class.", "Concurrent access (two customers interacting with a hypothetical shared machine object) needs explicit synchronization this base model doesn't address unless asked."],
            tradeoffs: ["State objects created fresh per transition (simple, slight allocation overhead) vs. singleton/flyweight state instances shared across all machines (more setup, less allocation).", "Exact-change-only mode as a machine-level flag consulted by states (quick) vs. as its own state (more consistent with the pattern, more classes)."],
            commonMistakes: [
                "Using a single TransactionStatus enum checked with if/else throughout VendingMachine instead of the State pattern — the exact anti-pattern this exercise is designed to expose.",
                "Putting the change-making calculation inside a state class instead of a separate, independently-testable function.",
                "Letting insertCoin() succeed silently during DispensingState instead of explicitly rejecting it.",
                "Forgetting to transition to OutOfStockState the moment the last unit of an item is dispensed."
            ]
        },
        practice: {
            think: "For every pair (state, action), write down whether that action is legal, and if so what it does. If two different states need genuinely different logic for the same action name, that's exactly what the State pattern is for — don't collapse them into one method with a flag check.",
            attempt: "Extend the design to support paying by card (in addition to coins) — where card payment is authorized instantly for the exact price, with no 'extra coins' or 'change' concept — without modifying IdleState, HasMoneyState, or DispensingState.",
            hint: "Card payment skips the incremental balance-accumulation entirely — could a different concrete state (or a different transition path from Idle) handle it as its own class, still implementing the shared interface, without touching the coin-based states?",
            solution: "Add a CardPaymentState (or handle card payment as a distinct transition directly from IdleState.payWithCard(), if the interface is extended) that authorizes the exact price and transitions straight to DispensingState, bypassing HasMoneyState's incremental-balance logic entirely. Because VendingMachineState is an interface, IdleState/HasMoneyState/DispensingState don't need to know card payment exists at all — the new class just needs to end up in a state DispensingState already knows how to handle.",
            explanation: "This is Open/Closed applied to the State pattern itself: a new payment method is a new state (or a new transition path), not a change to the existing states' logic, because the interface already defines the seam every state — old or new — must honor."
        },
        interviewQuestions: {
            beginner: ["Why does insertCoin() need to behave differently depending on the machine's current mode?", "What states would you create for a simple vending machine?", "What should happen if a customer tries to select an item that's out of stock?"],
            intermediate: ["Why is change-making kept separate from the state classes?", "Walk through the full sequence of state transitions from an idle machine to a successfully dispensed item.", "What's the risk of modeling this with a single enum and if/else instead of the State pattern?"],
            advanced: ["How would you add a maintenance mode that rejects all customer actions without editing any existing state class?", "How would you support paying by card without touching the coin-based states?", "How would you unit test each state's legal and illegal transitions in isolation?"],
            followUps: ["If a customer inserts more coins than the item costs, where exactly does the change calculation happen, and why is it not inside a state class?", "How would your design change if the machine needed to support two simultaneous independent purchase slots (dual-lane vending)?"]
        },
        videos: [{ title: "State Design Pattern | Build Vending Machine (UML & Code) | System Design", creator: "Coder Army", url: "https://www.youtube.com/watch?v=bJPmvie_p4w" }],
        revisionCheatSheet: [
            "VendingMachineState interface + IdleState/HasMoneyState/DispensingState/OutOfStockState — each implements the same actions with different legal behavior.",
            "VendingMachine (the context) delegates every customer action to currentState and never contains a state-checking if/else itself.",
            "Inventory is the single source of truth for stock — states consult it, never duplicate stock counts locally.",
            "Change-making is a separate, independently-testable calculation, not logic embedded inside a state class.",
            "Extensibility test: can you add a new mode (maintenance, card payment) as a new state class with zero edits to existing states?"
        ],
        assessment: {
            questions: [
                { q: "Why does a boolean-flag implementation (isMoneyInserted, isDispensing, etc.) become a maintenance problem in this design?", options: ["Booleans use more memory than enums", "Every method must be re-audited with a new if/else branch each time a new mode is added", "Java doesn't allow more than 3 booleans per class", "Booleans can't be tested"], correctIndex: 1, explanation: "Flags scattered across methods mean every new mode requires touching every existing method; State isolates each mode's logic instead." },
                { q: "In HasMoneyState, what does selectItem() do, and why?", options: ["It selects a new item, replacing the current one", "It throws/rejects, because a transaction is already in progress and changing the selection mid-transaction isn't legal", "It silently ignores the call", "It transitions to OutOfStockState"], correctIndex: 1, explanation: "HasMoneyState represents a transaction already underway, so changing the selection mid-transaction is rejected." },
                { q: "Where should the change-making calculation (which denominations to return) live?", options: ["Inside IdleState", "Inside DispensingState only", "As a separate, independently-testable function/component, not embedded inside any one state class", "Inside the Coin class"], correctIndex: 2, explanation: "Change-making is a pure calculation unrelated to state transitions, so it's kept separate and independently testable." },
                { q: "What is the cleanest way to add a maintenance mode that rejects all customer actions?", options: ["Add an isMaintenance boolean checked at the top of every existing state's methods", "Add a new class implementing VendingMachineState whose methods reject/no-op, with zero changes to existing states", "Delete IdleState and replace it", "Add a static flag on Inventory"], correctIndex: 1, explanation: "A new state class is the Open/Closed way to add a mode without touching existing states." },
                { q: "Why is Inventory treated as the single source of truth for stock rather than each state tracking its own stock count?", options: ["States are stateless and can't hold data", "So selectItem and dispense can never disagree about whether an item is actually available", "Because Inventory is a Singleton by requirement", "Because Java requires shared mutable state to live in one class"], correctIndex: 1, explanation: "A single source of truth for stock prevents selectItem and dispense from ever seeing inconsistent availability information." }
            ]
        }
    }),
    buildTopic({
        id: "case-study-atm",
        module: "case-studies-lld",
        order: 1507,
        title: "Case Study: ATM System",
        track: "Case Study",
        difficulty: "Hard",
        prerequisites: ["pattern-state", "concurrency-and-thread-safety", "idempotency"],
        relatedTopics: ["pattern-command", "distributed-locks", "case-study-vending-machine"],
        estimatedMinutes: 55,
        theory: {
            definition: `Design a single ATM's software. A customer inserts a card, authenticates with a PIN, and chooses a transaction — withdraw, deposit, transfer, or balance inquiry. The ATM validates the request and executes it against a bank account, dispenses cash if applicable, and ejects the card.

The hard requirement: a withdrawal must never succeed twice for the same request, and two ATMs must never be able to overdraw the same account together.`,
            whyItExists: `This case study combines a session **State machine** (card-inserted -> authenticated -> menu -> transaction-in-progress -> card-ejected) with a **Command/Strategy**-modeled set of transaction types.

It also makes the concurrency problem genuinely hard. An ATM withdrawal touches a shared account balance that a second, physically separate ATM (or a concurrent online transfer) might touch at the same instant. A network timeout during cash dispensing creates a real risk of either double-dispensing cash or silently losing the customer's money.

This is where LLD case studies stop being purely about class design and start requiring the same **distributed-locking** and **idempotency** reasoning as backend systems.`,
            coreConcepts: [
                "`ATM` is a session context holding a reference to the currently inserted `Card`, the authenticated `Account`, and a `currentState` (`CardInsertedState` -> `PinEntryState` -> `SessionActiveState` -> ... -> `CardEjectedState`).",
                "`Transaction` is an abstract base (or interface) with concrete subtypes `WithdrawTransaction`, `DepositTransaction`, `TransferTransaction`, `BalanceInquiryTransaction` — a **Command**-pattern shape where each transaction type encapsulates its own validation and execution logic against an `Account`.",
                "`Account` exposes only balance-mutating operations that enforce invariants (`debit(amount)` fails if funds are insufficient; there's never a raw `setBalance`), so no transaction type can corrupt the balance by bypassing validation.",
                "`CashDispenser` is a hardware-facing component that computes a denomination breakdown for a requested amount and reports success/failure — separated from `Transaction` so denomination logic doesn't leak into account logic.",
                "A withdrawal is a **two-phase operation** from the account's point of view — debit the account, then dispense cash — and the design must guarantee these two steps never get out of sync."
            ],
            howItWorks: `On card insertion, the ATM transitions to \`CardInsertedState\` and requests a PIN. Correct authentication moves it to \`SessionActiveState\`, exposing the transaction menu.

Selecting withdraw constructs a \`WithdrawTransaction(account, amount, idempotencyKey)\`. Its \`execute()\` first validates sufficient funds and daily limits, then calls \`account.debit(amount)\` guarded by an **atomic conditional update** — since the account often lives on a shared backend reached over a network.

Only if the debit succeeds does the ATM ask \`CashDispenser\` to physically dispense the amount. If dispensing fails after a successful debit, the ATM must reverse the debit with a **compensating credit** rather than leave the customer short. After the transaction completes (or fails cleanly), the ATM transitions back to the menu or ejects the card.`,
            internalMechanics: `The **idempotency key** protects against the scariest failure mode in this exercise: the network call to debit the account times out from the ATM's point of view, but the debit actually succeeded on the bank's server. If the ATM's client code simply retries the debit request, a naive account service would double-debit the customer.

Attaching a unique idempotency key to the withdrawal request — generated once per attempted transaction, not per retry — lets the account service recognize "I've already processed this exact request" and return the original result instead of debiting again.

Separately, the **"two ATMs, one account"** race is the same check-then-act problem as the Parking Lot's spot-claiming: two concurrent debit calls executing \`if (balance >= amount) balance -= amount\` can both read a sufficient balance before either writes, together overdrawing the account. The fix is the same atomic conditional update (checking the affected-row count), or a per-account distributed lock if the debit path can't be expressed as one atomic statement.`,
            analogy: "Think of the account balance like a single shared ledger book that multiple bank tellers (ATMs) might try to write into at the same moment — a teller can't just read the current balance, do arithmetic on paper, and write the new number back a moment later, because another teller might do the same in between; the ledger itself needs a rule ('only write if the balance you're subtracting from still matches what you expect') that makes each teller's update atomic."
        },
        mentalModel: "Treat every ATM transaction as a request that must (a) validate before touching money, (b) mutate the account balance atomically and idempotently, and (c) only claim success to the customer after the mutation is durably confirmed — never before.",
        examples: {
            realWorld: [
                "Real-world 'ATM ate my card but didn't give me money, and my account was still debited' complaints are exactly the failure mode this design's compensating-transaction logic exists to prevent.",
                "Payment gateways require an idempotency key on every charge request for precisely the same reason — a client-side retry after a network timeout must never double-charge."
            ],
            code: {
                language: "java",
                snippet: "interface Transaction {\n    TransactionResult execute(Account account);\n}\n\nclass WithdrawTransaction implements Transaction {\n    private final double amount;\n    private final String idempotencyKey;\n    private final CashDispenser dispenser;\n\n    public TransactionResult execute(Account account) {\n        boolean debited = account.debit(amount, idempotencyKey); // atomic conditional update\n        if (!debited) return TransactionResult.insufficientFunds();\n\n        boolean dispensed = dispenser.dispense(amount);\n        if (!dispensed) {\n            account.credit(amount, idempotencyKey + \":reversal\"); // compensating transaction\n            return TransactionResult.dispenseFailed();\n        }\n        return TransactionResult.success(amount);\n    }\n}\n\nclass Account {\n    private final Set<String> processedKeys = new HashSet<>();\n    private double balance;\n\n    // debit succeeds only if balance sufficient AND this idempotencyKey hasn't been applied yet\n    synchronized boolean debit(double amount, String idempotencyKey) {\n        if (processedKeys.contains(idempotencyKey)) return true; // already applied, safe no-op\n        if (balance < amount) return false;\n        balance -= amount;\n        processedKeys.add(idempotencyKey);\n        return true;\n    }\n}",
                explanation: "WithdrawTransaction.execute never dispenses cash before the debit is confirmed, and reverses the debit with a compensating credit if dispensing then fails — the customer's balance and the physical cash given out can never disagree. Account.debit treats the idempotency key as a de-duplication token, so a retried request after a timeout is a safe no-op rather than a second debit."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class ATM {\n        -ATMState currentState\n        -Card insertedCard\n        -Account authenticatedAccount\n        +insertCard(Card) void\n        +enterPin(String) void\n        +selectTransaction(Transaction) TransactionResult\n        +ejectCard() void\n    }\n    class ATMState {\n        <<interface>>\n        +handleAction(ATM) void\n    }\n    class CardInsertedState\n    class PinEntryState\n    class SessionActiveState\n    class CardEjectedState\n    class Transaction {\n        <<interface>>\n        +execute(Account) TransactionResult\n    }\n    class WithdrawTransaction\n    class DepositTransaction\n    class TransferTransaction\n    class BalanceInquiryTransaction\n    class Account {\n        -String accountId\n        -double balance\n        -Set~String~ processedKeys\n        +debit(double, String) boolean\n        +credit(double, String) void\n    }\n    class Card {\n        -String cardNumber\n        -String hashedPin\n    }\n    class CashDispenser {\n        +dispense(double) boolean\n    }\n    ATM --> ATMState\n    ATMState <|.. CardInsertedState\n    ATMState <|.. PinEntryState\n    ATMState <|.. SessionActiveState\n    ATMState <|.. CardEjectedState\n    ATM --> Transaction\n    Transaction <|.. WithdrawTransaction\n    Transaction <|.. DepositTransaction\n    Transaction <|.. TransferTransaction\n    Transaction <|.. BalanceInquiryTransaction\n    ATM --> Card\n    Transaction --> Account\n    WithdrawTransaction --> CashDispenser",
            caption: "A session State machine gates which actions are legal; each Transaction type is an independent Command executed atomically and idempotently against Account."
        },
        application: {
            whenToUse: ["A senior-level LLD interview where the interviewer wants both object design (State + Command/Strategy) and a genuine concurrency/idempotency discussion, not just class modeling.", "As a template for any 'physical terminal, shared backend balance, must never double-apply a request' system (point-of-sale terminals, self-service kiosks)."],
            whenNotToUse: ["A short intro-level slot — this case study is intentionally one of the hardest and routinely runs long because of the concurrency depth expected.", "Don't attempt to model real card-network protocols (EMV chip handshake, ISO 8583 messaging) — the interview is about session state and transactional safety, not payment-network internals."],
            comparisons: [
                { vs: "Parking Lot", note: "Both have a 'shared resource, two concurrent claimants' race, but the ATM's stakes are financial correctness (double-debit, lost money) rather than a double-assigned physical spot, which is why idempotency keys — not just atomic claims — enter the picture." },
                { vs: "Vending Machine", note: "Both use a session State machine, but the ATM's transaction execution has a real distributed-systems dimension (the account often lives on a separate backend reached over a network) that a vending machine's local inventory does not." }
            ],
            advantages: ["Idempotency keys make retries after network timeouts safe by construction, rather than relying on the client to 'just not retry.'", "Separating Transaction types behind a common interface means adding a new transaction type doesn't touch the ATM's session State machine.", "Compensating transactions keep the account balance and physical cash given out always consistent."],
            disadvantages: ["Idempotency keys must be generated and tracked correctly by the client — a bug that reuses a key across genuinely different requests would silently drop a legitimate second withdrawal.", "Atomic conditional updates or per-account locks add latency to every transaction compared to a naive read-then-write.", "Session state alone doesn't prevent a customer from removing their card mid-transaction — real ATMs need timeout-driven state transitions this base model only gestures at."],
            tradeoffs: ["Per-account distributed lock held for the duration of debit+dispense (simpler reasoning, but the lock is held across a hardware call, which is slow) vs. a purely atomic conditional-update debit followed by a best-effort compensating credit if dispensing fails (faster, but requires correct compensation logic).", "Verifying PIN locally on the ATM (faster, but requires distributing sensitive auth data to every terminal) vs. delegating authentication entirely to the bank backend (network round-trip, but centralizes the sensitive check)."],
            commonMistakes: [
                "Dispensing cash before the account debit is confirmed successful, risking dispensing money the account was never actually charged for.",
                "Treating a network timeout on the debit call as 'it must have failed' and blindly retrying without an idempotency key, risking a double-debit.",
                "Using a naive read-then-write balance check instead of an atomic conditional update, reproducing the exact race two concurrent ATMs could trigger.",
                "Modeling ATM session state as a boolean 'authenticated' flag instead of an explicit State machine, making it easy to accidentally allow a transaction before PIN entry completes."
            ]
        },
        practice: {
            think: "Before coding withdraw, write down the exact sequence of operations and, for each one, what happens if the next operation fails. If you can't say what happens to the account balance when cash-dispensing fails after a successful debit, you haven't finished the design.",
            attempt: "Extend the design to support a fund transfer between two accounts, where either both the debit and the corresponding credit succeed, or neither does, without changing the Withdraw/Deposit transaction classes.",
            hint: "A transfer is really two account mutations that must succeed or fail together — where would you put logic that either commits both or rolls back both, without asking WithdrawTransaction or DepositTransaction to know about each other?",
            solution: "Add a TransferTransaction implements Transaction that internally performs fromAccount.debit(amount, key) and, only if that succeeds, toAccount.credit(amount, key); if the credit step could ever fail, TransferTransaction issues a compensating credit back to fromAccount using the same idempotency-key discipline already used for withdraw's compensating logic. WithdrawTransaction and DepositTransaction are untouched — TransferTransaction is simply a new Transaction implementation that composes the same Account.debit/credit primitives.",
            explanation: "This works because Account.debit/credit were already designed as atomic, idempotent, individually-safe primitives — a transfer is just a new orchestration of two calls to those same primitives, which is exactly what the Command/Transaction abstraction is meant to make possible without touching existing transaction types."
        },
        interviewQuestions: {
            beginner: ["What states does an ATM session pass through from card insertion to card ejection?", "Why is PIN authentication typically not verified locally on the ATM itself?", "What's the difference between a withdrawal and a balance inquiry in terms of what they touch?"],
            intermediate: ["Why must the account debit happen before cash is physically dispensed, and what happens if dispensing then fails?", "What GoF pattern do WithdrawTransaction/DepositTransaction/TransferTransaction fit, and why?", "How does a session State machine prevent a transaction from being attempted before authentication completes?"],
            advanced: ["Two ATMs attempt to withdraw from the same account at the same instant — walk through exactly how your design prevents an overdraw.", "A withdrawal's network request to debit the account times out from the ATM's perspective, but actually succeeded on the backend. Walk through what your retry logic does and why it's safe.", "How would you extend this design to support a fund transfer between two accounts with all-or-nothing semantics, without modifying existing transaction classes?"],
            followUps: ["Why is an idempotency key generated once per attempted transaction rather than once per network request/retry?", "How would you unit test the compensating-transaction path (debit succeeds, dispensing fails) without a real cash dispenser?"]
        },
        videos: [{ title: "17. LLD of ATM | ATM Low Level System Design | Design an ATM | Low Level Design Interview question", creator: "Concept && Coding - by Shrayansh", url: "https://www.youtube.com/watch?v=JH7gcXeR3ds" }],
        revisionCheatSheet: [
            "ATM session is a State machine (CardInserted -> PinEntry -> SessionActive -> CardEjected); transaction types are separate Command/Strategy objects.",
            "Never dispense cash before the account debit is confirmed; reverse (compensate) the debit if dispensing then fails.",
            "Idempotency keys make retries after a network timeout safe — the account service recognizes and no-ops a repeated key instead of double-debiting.",
            "The 'two ATMs, one account' race needs the same atomic conditional-update fix as any check-then-act race, not a read-then-write balance check.",
            "Extensibility test: can you add a TransferTransaction by composing existing Account.debit/credit primitives, without touching Withdraw/Deposit?"
        ],
        assessment: {
            questions: [
                { q: "Why must the account debit be confirmed successful before cash is physically dispensed?", options: ["Dispensing is always faster than debiting", "So the account balance and the physical cash given out can never disagree — if dispensing then fails, only a debit can be safely reversed", "Because CashDispenser cannot access Account", "It's purely a UI ordering convention with no correctness impact"], correctIndex: 1, explanation: "Confirming the debit first means a failed dispense only requires reversing a completed debit, never leaving cash given out with no matching debit." },
                { q: "What problem does an idempotency key on a withdrawal request specifically solve?", options: ["It speeds up the network call", "It lets the account service safely no-op a retried request instead of double-debiting after a client-perceived timeout", "It authenticates the customer's PIN", "It encrypts the transaction amount"], correctIndex: 1, explanation: "The idempotency key lets the backend recognize a retried request as the same request, avoiding a double-debit." },
                { q: "Why is a naive `if (balance >= amount) balance -= amount` unsafe with two concurrent ATMs on the same account?", options: ["It's syntactically invalid in Java", "Two concurrent calls can both read a sufficient balance before either writes the debit, together overdrawing the account", "balance must be a String, not a double", "ATMs never share the same account in practice"], correctIndex: 1, explanation: "This is a classic check-then-act race; only an atomic conditional update prevents both concurrent calls from succeeding." },
                { q: "If dispensing cash fails right after a successful debit, what should the design do?", options: ["Leave the account debited with no further action", "Issue a compensating credit to reverse the debit, since the customer never actually received the cash", "Retry dispensing indefinitely without adjusting the account", "Eject the card without resolving the balance"], correctIndex: 1, explanation: "A compensating credit keeps the account balance consistent with the cash actually given to the customer." },
                { q: "To add a fund transfer between two accounts with all-or-nothing semantics, what's the cleanest extension?", options: ["Modify WithdrawTransaction to accept two accounts", "Add a new TransferTransaction that composes the existing Account.debit/credit primitives and compensates on partial failure", "Merge Account and Transaction into one class", "Transfers cannot be supported without redesigning ATMState"], correctIndex: 1, explanation: "A transfer is a new orchestration of existing atomic primitives, added as a new Transaction implementation with zero changes to existing ones." }
            ]
        }
    }),
    buildTopic({
        id: "case-study-car-rental",
        module: "case-studies-lld",
        order: 1508,
        title: "Case Study: Car Rental System",
        track: "Case Study",
        difficulty: "Medium",
        prerequisites: ["domain-modeling", "concurrency-and-thread-safety"],
        relatedTopics: ["pattern-strategy", "case-study-parking-lot", "case-study-library-management"],
        estimatedMinutes: 45,
        theory: {
            definition: `Design a car rental system. A customer searches for a vehicle by category (economy, SUV, luxury) at a given branch and date range, reserves an available vehicle, picks it up — creating a \`RentalAgreement\` — and returns it.

Pricing varies by category, duration, and add-ons. The hard guarantee: the same physical vehicle must never be double-booked for overlapping date ranges.`,
            whyItExists: `This case study is structurally similar to **Parking Lot** (a typed resource pool with an availability check) and to **Library Management** (a shared catalog with individually-trackable units). But it introduces a genuinely different concurrency shape.

Instead of contention over a spot claimed at the moment of physical arrival, the contention here is over a **future date range** that must be checked before the vehicle physically exists at the pickup location. "Is this vehicle free from March 5-10" is a query against a history of other reservations, not a single boolean flag.

That's exactly the design decision this exercise forces: which class, and which method, owns that availability check.`,
            coreConcepts: [
                "A `Vehicle` hierarchy (`Economy`, `SUV`, `Luxury`, ...) captures category-specific attributes while every vehicle is still an individually-trackable unit (VIN/license plate), similar to a library's `BookItem`.",
                "`Reservation` records a specific vehicle, a customer, and a date range — before pickup, it's just a hold. `RentalAgreement` is created at actual pickup time and records the agreed terms, odometer reading, and add-ons.",
                "**Availability** is decided by asking 'does any existing `Reservation` for this specific vehicle overlap this requested date range?' — a range-overlap check owned by a dedicated method, never duplicated inline wherever a booking happens.",
                "A `PricingStrategy` computes the total cost from vehicle category, rental duration, and selected add-ons (insurance, GPS) — kept separate from `Reservation`/`RentalAgreement` so pricing rules can change independently.",
                "A multi-branch fleet means searching for availability spans multiple `Branch` objects, each holding its own subset of vehicles, with a combined search returning matches across all of them."
            ],
            howItWorks: `A search request (category, branch, date range) filters the branch's fleet by category, then for each candidate vehicle checks date-range overlap against its existing reservations. Only vehicles with zero overlapping reservations are returned as available.

Reserving a vehicle creates a \`Reservation\` for that date range — this step must be atomic so two customers can't both reserve the same vehicle for overlapping dates.

At pickup, the \`Reservation\` converts into a \`RentalAgreement\`; \`PricingStrategy\` computes the total due based on the final duration and add-ons. At return, the \`RentalAgreement\` closes, and the vehicle becomes available again for any date range starting from the return date.`,
            internalMechanics: `The "is this vehicle available for these dates" check must live in exactly one place — typically a method like \`Vehicle.isAvailableFor(DateRange requested)\` that checks for date-range overlap against every existing reservation: \`requestedStart < existingEnd && requestedEnd > existingStart\`.

The concurrency risk mirrors Parking Lot's check-then-act race, but at a different timescale. Two customers could both call \`isAvailableFor\` for the same vehicle and same dates, both see "available" (because neither reservation exists yet), and both proceed to create a \`Reservation\`.

So creating a \`Reservation\` must itself be an atomic operation — a database unique constraint on an overlapping date range, or a per-vehicle lock spanning the check-and-create — rather than a separate check followed by a separate insert.`,
            analogy: "Booking a rental car for a future date range is like booking a hotel room online — the 'is this room free March 5-10' check and the 'reserve it' action must happen as one atomic operation at the database level, because a room shown as available in a search result a second ago might already be gone by the time you click confirm."
        },
        mentalModel: "Availability is a range-overlap query owned by exactly one method, and reserving must be that same query plus a write, executed atomically — never a search-then-book flow with a gap between them.",
        examples: {
            realWorld: [
                "Real car rental platforms show 'no vehicles available for these dates' precisely because of this same range-overlap check across every vehicle in the requested category and branch.",
                "Hotel and short-term equipment rental booking systems share the identical 'future date-range contention on an individually-trackable unit' design shape."
            ],
            code: {
                language: "java",
                snippet: "class DateRange {\n    private final LocalDate start;\n    private final LocalDate end;\n\n    boolean overlaps(DateRange other) {\n        return start.isBefore(other.end) && other.start.isBefore(end);\n    }\n}\n\nclass Vehicle {\n    private final String vin;\n    private final VehicleCategory category;\n    private final List<Reservation> reservations = new ArrayList<>();\n\n    synchronized boolean reserveFor(DateRange requested, Customer customer) {\n        boolean hasOverlap = reservations.stream()\n            .anyMatch(r -> r.dateRange().overlaps(requested)); // check\n        if (hasOverlap) return false;\n        reservations.add(new Reservation(this, customer, requested)); // and act, same lock\n        return true;\n    }\n\n    boolean isAvailableFor(DateRange requested) {\n        return reservations.stream().noneMatch(r -> r.dateRange().overlaps(requested));\n    }\n}\n\nclass Branch {\n    private final List<Vehicle> fleet;\n\n    List<Vehicle> searchAvailable(VehicleCategory category, DateRange requested) {\n        return fleet.stream()\n            .filter(v -> v.category() == category)\n            .filter(v -> v.isAvailableFor(requested))\n            .collect(Collectors.toList());\n    }\n}",
                explanation: "reserveFor is synchronized so the overlap check and the reservation write happen as one atomic unit per vehicle — exactly the same check-then-act fix as the Parking Lot's tryClaim, applied to a date range instead of a single occupied flag. Branch.searchAvailable is a pure read that never mutates state, so it's safe to call freely even though its result can go stale the instant another customer reserves the same vehicle."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class Branch {\n        -String branchId\n        -List~Vehicle~ fleet\n        +searchAvailable(VehicleCategory, DateRange) List~Vehicle~\n    }\n    class Vehicle {\n        <<abstract>>\n        -String vin\n        -VehicleCategory category\n        -List~Reservation~ reservations\n        +isAvailableFor(DateRange) boolean\n        +reserveFor(DateRange, Customer) boolean\n    }\n    class Economy\n    class SUV\n    class Luxury\n    class Reservation {\n        -Vehicle vehicle\n        -Customer customer\n        -DateRange dateRange\n    }\n    class RentalAgreement {\n        -Reservation reservation\n        -int odometerAtPickup\n        -List~AddOn~ addOns\n        -double totalCost\n    }\n    class PricingStrategy {\n        <<interface>>\n        +calculateCost(RentalAgreement) double\n    }\n    class DurationBasedPricing\n    class DateRange {\n        -LocalDate start\n        -LocalDate end\n        +overlaps(DateRange) boolean\n    }\n    Branch o-- Vehicle\n    Vehicle <|-- Economy\n    Vehicle <|-- SUV\n    Vehicle <|-- Luxury\n    Vehicle o-- Reservation\n    Reservation --> DateRange\n    Reservation --> RentalAgreement\n    RentalAgreement --> PricingStrategy\n    PricingStrategy <|.. DurationBasedPricing",
            caption: "Availability is a range-overlap check owned by Vehicle; Reservation converts to RentalAgreement at pickup, with pricing isolated behind a Strategy."
        },
        application: {
            whenToUse: ["A mid-level LLD interview to test date-range availability modeling and where the check-and-reserve atomicity belongs.", "As a template for any 'individually-trackable unit, booked for a future date range, must never double-book' system (equipment rental, meeting-room booking, short-term housing)."],
            whenNotToUse: ["Don't build a full dynamic-pricing/surge-pricing engine unless asked — a PricingStrategy interface with one or two concrete implementations is the expected depth.", "Don't model real payment processing/insurance underwriting — the interview is about the reservation and availability model."],
            comparisons: [
                { vs: "Parking Lot", note: "Structurally similar, but parking's contention is a physical spot claimed at the moment of arrival, while rental's is a future date range that must be checked before the vehicle exists at the location — the race is the same shape, resolved at a different point in time." },
                { vs: "Library Management System", note: "Both have a 'shared catalog, individually-trackable units' split, but a library's checkout has no future date-range dimension — it's available now or it isn't." }
            ],
            advantages: ["Owning the range-overlap check in exactly one method means every caller gets consistent availability logic.", "PricingStrategy isolated from Reservation/RentalAgreement lets pricing rules change without touching the booking flow.", "Vehicle hierarchy by category cleanly separates category-specific attributes from the booking/availability logic that applies uniformly to all vehicles."],
            disadvantages: ["A naive implementation scans every reservation for a vehicle on every availability check — fine for a small fleet, but needs an interval-tree or calendar index at scale.", "Cross-branch one-way rentals add a location-transition dimension this base model doesn't cover unless extended.", "Cancellations and no-shows need explicit handling this model only gestures at."],
            tradeoffs: ["Per-vehicle synchronized reserveFor (simple, correct for a single app instance) vs. a database-level unique/exclusion constraint on the vehicle and date range — correct across multiple app server instances, but requires database support for range exclusion constraints.", "Checking availability with a full scan of that vehicle's reservations vs. an indexed calendar structure per vehicle."],
            commonMistakes: [
                "Checking availability and creating the Reservation as two separate steps with a gap between them, reproducing a check-then-act race under concurrent bookings.",
                "Modeling category-specific attributes as fields checked with if/else in a single Vehicle class instead of a clean subtype hierarchy.",
                "Hardcoding the pricing formula inside Reservation or RentalAgreement instead of behind a PricingStrategy interface.",
                "Forgetting that 'available' must mean 'no overlapping reservation,' not just 'not currently checked out' — a future-dated reservation should block overlapping requests even before pickup."
            ]
        },
        practice: {
            think: "Before writing the reservation flow, write down exactly which method owns the range-overlap check, and whether that method's check and its write happen atomically. If checking and reserving are two separate calls with any gap between them, you've reintroduced the exact race this exercise is testing for.",
            attempt: "Extend the design to support one-way rentals (pick up at Branch A, return at Branch B), without changing how Vehicle.reserveFor or PricingStrategy work.",
            hint: "One-way rentals change which branch's fleet the vehicle counts toward after return — is that a fact about the Vehicle/Reservation model itself, or about what happens to Branch's fleet listings after the RentalAgreement closes?",
            solution: "Add a dropoffBranch field to Reservation/RentalAgreement (distinct from the pickup branch), and when a RentalAgreement closes, move the Vehicle from its original Branch's fleet list to the dropoffBranch's fleet list. Vehicle.reserveFor's overlap check and PricingStrategy's cost calculation are untouched, since neither ever assumed a vehicle stays at one branch.",
            explanation: "This works because availability was correctly modeled as a property of the vehicle's reservation history, not of a fixed branch assignment — adding a drop-off location is new data plus a bookkeeping update to Branch's fleet membership, not a change to the core availability or pricing logic."
        },
        interviewQuestions: {
            beginner: ["What information does a Reservation need to hold?", "Why does a car rental system need a Vehicle hierarchy rather than one generic Vehicle class?", "What's the difference between a Reservation and a RentalAgreement?"],
            intermediate: ["Which class or method should own the 'is this vehicle available for these dates' check, and why does that matter?", "Where does pricing logic live, and why not directly inside Reservation?", "How would you search availability across multiple branches at once?"],
            advanced: ["Two customers request the same vehicle for overlapping dates at nearly the same instant — walk through exactly how your design prevents a double-booking.", "How would you extend this design to support one-way rentals (pick up at one branch, return at another)?", "How would this design change if reservations needed to be checked and created across multiple app server instances backed by one shared database?"],
            followUps: ["If a reservation's overlap check and its creation were two separate steps, what specific race condition would that reintroduce?", "How would you unit test the date-range overlap logic in isolation from the reservation-creation flow?"]
        },
        videos: [{ title: "Car Rental System | Low Level Design | UML + Concurrency + Java Code Walkthrough", creator: "Shubh Patel", url: "https://www.youtube.com/watch?v=H68JE5U7Qvw" }],
        revisionCheatSheet: [
            "Availability is a date-range overlap check owned by exactly one method, never duplicated inline at each call site.",
            "Checking overlap and creating the Reservation must be atomic — a search-then-book gap reintroduces a check-then-act race, just like Parking Lot's spot claim.",
            "Vehicle hierarchy captures category-specific attributes; Reservation/RentalAgreement captures the booking; PricingStrategy captures cost — three separate concerns, three separate places.",
            "Reservation (a hold) converts into RentalAgreement (actual pickup terms) — they are genuinely different lifecycle stages, not the same object renamed.",
            "Extensibility test: can you add one-way rentals by adding a dropoffBranch field, without touching reserveFor or PricingStrategy?"
        ],
        assessment: {
            questions: [
                { q: "Why is car rental's availability contention different in timing from Parking Lot's spot-claiming contention?", options: ["They are identical in every respect", "Rental's contention is over a future date range checked before the vehicle exists at the location, while parking's is a physical spot claimed at the moment of arrival", "Car rental has no concurrency concern at all", "Parking Lot never has concurrent requests"], correctIndex: 1, explanation: "The two systems share the same race shape but resolve it at different points in time — future date range vs. moment of physical arrival." },
                { q: "What specifically must be true about the 'check availability' and 'create the Reservation' steps to prevent a double-booking?", options: ["They just need to run on the same thread eventually", "They must execute as a single atomic operation, not two separate calls with a gap between them", "The check must run twice for safety", "Only the Reservation write needs to succeed; the check is optional"], correctIndex: 1, explanation: "Any gap between checking and reserving reintroduces a classic check-then-act race." },
                { q: "Where should the total-cost formula (duration, category, add-ons) live?", options: ["Directly inside Reservation", "Behind a PricingStrategy interface, separate from Reservation and RentalAgreement", "Inside the Vehicle class", "Inside DateRange"], correctIndex: 1, explanation: "Isolating the pricing formula behind an interface lets it change without touching the booking flow." },
                { q: "What is the key difference between a Reservation and a RentalAgreement in this design?", options: ["They are the same object, just renamed", "A Reservation is a future hold created at booking time; a RentalAgreement is created at actual pickup and records pickup-specific terms like odometer reading", "RentalAgreement always precedes Reservation", "Reservation only applies to luxury vehicles"], correctIndex: 1, explanation: "Reservation and RentalAgreement represent genuinely different lifecycle stages of a booking." },
                { q: "To support one-way rentals (pickup at one branch, return at another) with minimal changes, what should you add?", options: ["A rewrite of Vehicle.reserveFor's overlap logic", "A dropoffBranch field on Reservation/RentalAgreement plus a fleet-membership update at return time", "A new PricingStrategy interface", "A new Vehicle subclass per branch"], correctIndex: 1, explanation: "Drop-off location is new data on the booking, not a change to the overlap-checking or pricing logic." }
            ]
        }
    }),
    buildTopic({
        id: "case-study-food-delivery",
        module: "case-studies-lld",
        order: 1509,
        title: "Case Study: Food Delivery App",
        track: "Case Study",
        difficulty: "Hard",
        prerequisites: ["pattern-state", "pattern-observer", "pattern-strategy"],
        relatedTopics: ["extensibility-and-maintainability", "case-study-elevator", "case-study-atm"],
        estimatedMinutes: 55,
        theory: {
            definition: `Design a food delivery platform's core order lifecycle. A customer browses a restaurant's menu and places an order. The restaurant accepts and prepares it, a delivery partner is assigned and picks it up, and the customer is kept notified at every step until delivery completes.

This all happens across potentially many restaurants and many concurrently available delivery partners.`,
            whyItExists: `This is one of the hardest LLD case studies because it combines three distinct design decisions that each show up individually elsewhere but rarely all together:

- An explicit order-lifecycle **State machine** (placed -> accepted -> preparing -> out-for-delivery -> delivered/cancelled).
- An **Observer** relationship so the customer (and possibly the restaurant and delivery partner) get pushed updates on every state change rather than having to poll.
- A genuinely nontrivial assignment **Strategy** for picking which of many available delivery partners gets a given order.`,
            coreConcepts: [
                "`Restaurant` owns a menu (`MenuItem`s with price and availability) and accepts/rejects incoming orders based on capacity or operating hours.",
                "`Order` is the central entity: a list of ordered `MenuItem`s, a reference to the `Restaurant` and `Customer`, and a `currentState` implementing an `OrderState` interface (`PlacedState`, `AcceptedState`, `PreparingState`, `OutForDeliveryState`, `DeliveredState`, `CancelledState`), each of which knows its own legal next transitions.",
                "`Order` is also an **Observable**/Subject: it maintains a list of `OrderObserver`s (the customer's notification service, and optionally the restaurant's dashboard) and notifies all of them on every state transition.",
                "A `DeliveryPartnerAssignmentStrategy` interface decides which available `DeliveryPartner` gets a newly-accepted order — e.g. `NearestAvailableStrategy` or `LoadBalancedStrategy`.",
                "`DeliveryPartner` tracks its own availability status and current location, consulted by the assignment strategy but never making the assignment decision itself."
            ],
            howItWorks: `A customer places an \`Order\`, starting in \`PlacedState\`; the restaurant accepts it (\`AcceptedState\`) or rejects it (\`CancelledState\`). Once accepted, the restaurant marks it \`PreparingState\`.

When food is ready, the system asks the configured \`DeliveryPartnerAssignmentStrategy\` to select a \`DeliveryPartner\` from those currently available near the restaurant, and the order transitions to \`OutForDeliveryState\` once that partner picks it up.

Each of these transitions calls \`Order.notifyObservers()\`, which pushes an update to every registered \`OrderObserver\` — the customer's app receives a push notification, the restaurant dashboard updates its queue view, all without any of those consumers needing to poll \`Order\` for its current status.

Delivery completion transitions to \`DeliveredState\`, a terminal state after which no further transitions are legal.`,
            internalMechanics: `The **State** pattern here does double duty. It both restricts illegal transitions (you can't go from \`PlacedState\` directly to \`OutForDeliveryState\`, skipping preparation) and is the natural hook point for the Observer notifications — each state's \`transitionTo(nextState)\` method is exactly where \`notifyObservers()\` gets called, so notification firing is centralized rather than scattered at every call site that happens to change order status.

The delivery-partner assignment problem is kept entirely separate from both of these. It's a pure selection algorithm over the set of currently-available partners, invoked once at the "ready for pickup" transition, and swapping strategies never touches \`Order\`'s state machine or its observer-notification logic.`,
            analogy: "Think of Order as a live order-tracking web page — the page doesn't poll a server every second asking 'has anything changed?'; instead, the backend pushes an update to that page exactly when the order's state actually changes, which is the Observer pattern in its most literal, everyday-recognizable form."
        },
        mentalModel: "Separate three concerns that are tempting to tangle into one giant Order class: what states exist and which transitions are legal (State), who gets told when a transition happens (Observer), and which delivery partner gets picked (Strategy) — each is an independent axis of variation with its own interface.",
        examples: {
            realWorld: [
                "Live order-tracking screens in food delivery apps are the Observer pattern made visible — every state change pushes an update to the customer's screen in real time.",
                "Ride-hailing driver-assignment algorithms (nearest available driver, or a scored combination of distance and rating) are structurally the same assignment-strategy problem as delivery-partner selection here."
            ],
            code: {
                language: "java",
                snippet: "interface OrderState {\n    void next(Order order); // advance to the legal next state\n}\n\nclass PreparingState implements OrderState {\n    public void next(Order order) {\n        DeliveryPartner partner = order.assignmentStrategy().selectPartner(order.restaurant());\n        order.setDeliveryPartner(partner);\n        order.setState(new OutForDeliveryState());\n        order.notifyObservers(); // centralized here, not scattered at every call site\n    }\n}\n\ninterface OrderObserver {\n    void onOrderUpdated(Order order);\n}\n\nclass CustomerNotificationObserver implements OrderObserver {\n    public void onOrderUpdated(Order order) {\n        pushNotification(order.customer(), \"Your order is now: \" + order.currentStateName());\n    }\n}\n\ninterface DeliveryPartnerAssignmentStrategy {\n    DeliveryPartner selectPartner(Restaurant restaurant);\n}\n\nclass NearestAvailableStrategy implements DeliveryPartnerAssignmentStrategy {\n    public DeliveryPartner selectPartner(Restaurant restaurant) {\n        return availablePartners.stream()\n            .min(Comparator.comparingDouble(p -> p.distanceTo(restaurant.location())))\n            .orElseThrow();\n    }\n}",
                explanation: "PreparingState.next() is where the assignment Strategy gets invoked and the Observer notification fires — both happen as a side effect of one legal state transition, but through two completely separate interfaces that know nothing about each other or about the State pattern driving the transition."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class Order {\n        -OrderState currentState\n        -Restaurant restaurant\n        -Customer customer\n        -DeliveryPartner deliveryPartner\n        -List~OrderObserver~ observers\n        +setState(OrderState) void\n        +notifyObservers() void\n    }\n    class OrderState {\n        <<interface>>\n        +next(Order) void\n    }\n    class PlacedState\n    class AcceptedState\n    class PreparingState\n    class OutForDeliveryState\n    class DeliveredState\n    class CancelledState\n    class OrderObserver {\n        <<interface>>\n        +onOrderUpdated(Order) void\n    }\n    class CustomerNotificationObserver\n    class RestaurantDashboardObserver\n    class DeliveryPartnerAssignmentStrategy {\n        <<interface>>\n        +selectPartner(Restaurant) DeliveryPartner\n    }\n    class NearestAvailableStrategy\n    class LoadBalancedStrategy\n    class Restaurant {\n        -List~MenuItem~ menu\n    }\n    class DeliveryPartner {\n        -boolean available\n        -Location currentLocation\n    }\n    Order --> OrderState\n    OrderState <|.. PlacedState\n    OrderState <|.. AcceptedState\n    OrderState <|.. PreparingState\n    OrderState <|.. OutForDeliveryState\n    OrderState <|.. DeliveredState\n    OrderState <|.. CancelledState\n    Order o-- OrderObserver\n    OrderObserver <|.. CustomerNotificationObserver\n    OrderObserver <|.. RestaurantDashboardObserver\n    Order --> DeliveryPartnerAssignmentStrategy\n    DeliveryPartnerAssignmentStrategy <|.. NearestAvailableStrategy\n    DeliveryPartnerAssignmentStrategy <|.. LoadBalancedStrategy\n    Order --> Restaurant\n    Order --> DeliveryPartner",
            caption: "Three independent axes — State (legal transitions), Observer (who gets notified), and Strategy (which delivery partner) — compose inside Order without tangling into one another."
        },
        application: {
            whenToUse: ["A senior-level LLD interview intended to test State + Observer + Strategy composed together in one realistic system.", "As a template for any 'multi-stage fulfillment pipeline with live status updates and a worker-assignment decision' system (ride-hailing, package delivery, service dispatch)."],
            whenNotToUse: ["A short intro-level slot — like the Elevator case study, this one has enough independent moving parts that it routinely runs long; consider scoping to just the Order state machine first if time is tight.", "Don't attempt real-time GPS tracking/routing algorithms — the interview is about the order lifecycle, notification design, and assignment strategy, not mapping/routing engines."],
            comparisons: [
                { vs: "Elevator System", note: "Both compose multiple patterns (Elevator: State + two Strategy axes; Food Delivery: State + Observer + Strategy), but food delivery adds the Observer/notification dimension that the elevator case study doesn't need." },
                { vs: "ATM System", note: "Both have a State machine gating legal actions, but food delivery's states are asynchronous and long-running, pushing notifications along the way, while an ATM's session states resolve within one short interactive session." }
            ],
            advantages: ["Centralizing notifyObservers() inside each state's transition method guarantees no state change is ever silently missed by observers.", "DeliveryPartnerAssignmentStrategy isolated from the state machine means the assignment algorithm can be swapped or A/B tested without touching Order's lifecycle logic.", "Adding a new observer requires zero changes to Order's state or assignment logic — just one more registered OrderObserver."],
            disadvantages: ["A naive NearestAvailableStrategy doesn't account for a delivery partner already committed to another pickup on the way — real systems need a more sophisticated scoring function.", "Observer notification delivery isn't free — a failed push notification needs a retry/queueing strategy this base model doesn't specify unless asked.", "Cancellation mid-flow needs careful state-machine design to avoid wasted food or a stranded delivery partner."],
            tradeoffs: ["Push notifications via the Observer pattern (real-time, more moving parts) vs. client-side polling (simpler backend, worse user experience and more load).", "Nearest-available assignment (fast to compute, may not minimize total delivery time) vs. a scored multi-factor strategy considering distance, current partner load, and rating (better outcomes, more expensive to compute per assignment)."],
            commonMistakes: [
                "Scattering notifyObservers() calls at every place in the code that happens to change order status, instead of centralizing it inside each state's transition logic.",
                "Conflating the delivery-partner assignment decision with the order's state transition logic into one method.",
                "Modeling order status as a plain enum checked with if/else instead of the State pattern, making illegal transitions easy to accidentally allow.",
                "Notifying observers synchronously and letting a slow/failing observer block the state transition itself."
            ]
        },
        practice: {
            think: "Before wiring anything together, write down the three separate questions this design must answer: what transitions are legal (State), who finds out when a transition happens (Observer), and which delivery partner gets picked (Strategy). If any one class tries to answer more than one of these, you've tangled concerns that should stay separate.",
            attempt: "Extend the design to support order cancellation at any point before OutForDeliveryState (with different consequences depending on how far preparation has progressed), without adding if/else branches to existing states like PlacedState or AcceptedState.",
            hint: "Cancellation-with-different-consequences-per-state sounds like it needs special-casing, but each existing state already implements its own version of the same interface — could 'cancel' just be one more method on that same interface, implemented differently by each state?",
            solution: "Add a cancel(Order order) method to the OrderState interface itself; PlacedState.cancel() and AcceptedState.cancel() can transition straight to CancelledState with no cost, while PreparingState.cancel() might transition to a CancelledWithChargeState — each state decides its own cancellation consequence independently, and OutForDeliveryState.cancel() can simply refuse since cancellation past pickup isn't supported. No existing state's next() transition logic changes at all.",
            explanation: "This is the same lesson as the Elevator's zoning extension and the Vending Machine's maintenance-mode extension: a new action across an existing State hierarchy is a new interface method each state implements according to its own rules, not a new if/else fork layered on top of the state machine from outside."
        },
        interviewQuestions: {
            beginner: ["What states does an order pass through from being placed to being delivered?", "Why does the customer's app not need to repeatedly poll the order's status?", "What information does an Order need to hold?"],
            intermediate: ["Why is notifyObservers() called from inside each state's transition method rather than from wherever the order-status field happens to change?", "What GoF pattern fits delivery-partner assignment, and why keep it separate from the order's state machine?", "Walk through what happens, end to end, when a restaurant marks an order ready for pickup."],
            advanced: ["How would you add order cancellation with different consequences depending on the current state, without adding if/else branches to existing states?", "How would you extend the assignment strategy to consider a delivery partner's current in-flight orders, not just distance?", "How would you make observer notification resilient to a slow or failing observer, without blocking the order's state transition?"],
            followUps: ["If two different assignment strategies were active for different restaurant partnership tiers, how would your design support that without Order needing to know which one applies?", "How would you unit test a state transition's notification behavior without a real push-notification service?"]
        },
        videos: [{ title: "Build Zomato Food Delivery App | System Design", creator: "Coder Army", url: "https://www.youtube.com/watch?v=2SAUqTn3TrU" }],
        revisionCheatSheet: [
            "Order's lifecycle is a State machine (Placed -> Accepted -> Preparing -> OutForDelivery -> Delivered/Cancelled) — never a plain enum with if/else.",
            "notifyObservers() is called centrally inside each state's own transition method, not scattered at every call site that changes status.",
            "DeliveryPartnerAssignmentStrategy is a separate Strategy interface, invoked once at the 'ready for pickup' transition, decoupled from both State and Observer.",
            "Three independent axes — State, Observer, Strategy — compose inside Order without any one of them needing to know about the others.",
            "Extensibility test: can you add cancellation-with-per-state-consequences as one new OrderState interface method, with zero if/else added to existing states?"
        ],
        assessment: {
            questions: [
                { q: "Why is notifyObservers() called from inside each state's transition method rather than wherever order status happens to be set?", options: ["It's purely a stylistic preference with no functional difference", "It centralizes notification firing so no state change can be made without also triggering it, avoiding accidentally-missed notifications", "Observers can only be called from State classes in Java", "It reduces the number of classes needed"], correctIndex: 1, explanation: "Centralizing notification inside the transition method guarantees it can never be skipped by a call site that forgets to fire it." },
                { q: "Why is DeliveryPartnerAssignmentStrategy kept as a separate interface from OrderState?", options: ["Because Java forbids one class implementing two interfaces", "Because assignment (which partner) and state transitions (what's legal next) are genuinely independent concerns that can each change without affecting the other", "Because DeliveryPartner cannot be referenced from OrderState", "Because Strategy and State patterns cannot coexist in one system"], correctIndex: 1, explanation: "Keeping the two interfaces separate lets the assignment algorithm evolve independently of the lifecycle rules." },
                { q: "What is the main risk of a naive NearestAvailableStrategy?", options: ["It always picks the most expensive partner", "It may pick a partner who is nearest by distance but already committed to another pickup, ignoring current load", "It cannot be swapped for another strategy", "It requires modifying OrderState"], correctIndex: 1, explanation: "Distance alone ignores a partner's current workload, which can lead to poor real-world assignment outcomes." },
                { q: "To add order cancellation with different consequences depending on the current state, what's the cleanest approach?", options: ["Add if/else branches checking order status inside a single cancel() method on Order", "Add a cancel() method to the OrderState interface, implemented differently by each concrete state", "Create a completely separate class hierarchy unrelated to OrderState", "Cancellation cannot be added without breaking existing states"], correctIndex: 1, explanation: "Adding cancel() to the existing interface lets each state define its own consequence without touching other states." },
                { q: "Why shouldn't observer notifications be delivered synchronously and block the state transition itself?", options: ["Synchronous calls are always faster", "A slow or failing observer would delay or break the order's actual state transition, which should succeed independently of notification delivery", "Java doesn't support synchronous method calls", "Observers must always run before the state changes, never after"], correctIndex: 1, explanation: "The core state transition's correctness shouldn't depend on the reliability or speed of a notification channel." }
            ]
        }
    }),
    buildTopic({
        id: "case-study-logging-framework",
        module: "case-studies-lld",
        order: 1510,
        title: "Case Study: Logging Framework",
        track: "Case Study",
        difficulty: "Medium",
        prerequisites: ["pattern-singleton", "concurrency-and-thread-safety"],
        relatedTopics: ["pattern-strategy", "pattern-observer", "case-study-vending-machine"],
        estimatedMinutes: 40,
        theory: {
            definition: `Design a logging framework. Application code calls \`logger.info(message)\`, \`logger.error(message, exception)\`, etc. The framework filters by configured log level, formats the message (timestamp, level, thread, message), and delivers it to one or more registered output destinations — console, file, remote log-aggregation service.

The hard requirement: a logging call must never block the caller waiting on slow I/O.`,
            whyItExists: `This deceptively simple-looking case study packs in several real design debates:

- How a **\`LogLevel\` filter** should work — a simple ordinal threshold, not a rules engine.
- How multiple simultaneous output destinations should be modeled as a **Strategy/Observer hybrid** — every registered \`Appender\` gets every qualifying log event, but each formats/delivers independently.
- The perennial "should \`Logger\` be a **Singleton**" debate that most real logging frameworks (Log4j, SLF4J) surface, despite Singleton's well-known testability criticisms.
- The part that separates a shallow answer from a strong one: making logging **asynchronous** so a slow file/network write never blocks the calling application thread.`,
            coreConcepts: [
                "`LogLevel` is an ordered enum (`DEBUG` < `INFO` < `WARN` < `ERROR` < `FATAL`) so 'should this message be logged' is one ordinal comparison against the configured minimum level, not a lookup table.",
                "`Logger` is the application-facing API (`debug`/`info`/`warn`/`error(message)`) that filters by level, builds a `LogEvent` (timestamp, level, message, thread, optional exception), and hands it off to every registered `Appender`.",
                "`Appender` is an interface (`ConsoleAppender`, `FileAppender`, `NetworkAppender`) — each registered appender receives every qualifying `LogEvent` (an **Observer**-like broadcast) but each independently decides how to write it out (a **Strategy**-like variation in destination and I/O mechanism).",
                "`LogFormatter` is a separate, independently-swappable component that turns a `LogEvent` into an output string (plain text, JSON, a custom pattern) — kept out of both `Logger` and `Appender` so format changes don't touch filtering or delivery logic.",
                "Logging is **asynchronous**: `Logger` doesn't write to any `Appender` directly on the calling thread — it enqueues the `LogEvent` onto a queue that a dedicated background worker thread drains, calling each `Appender` in turn, so a slow disk or network write never blocks application code."
            ],
            howItWorks: `Application code calls \`logger.error("failed", exception)\`. \`Logger\` first checks \`level.ordinal() >= configuredMinimumLevel.ordinal()\` and returns immediately (a no-op) if the message doesn't meet the threshold.

If it does, \`Logger\` constructs a \`LogEvent\` and pushes it onto an internal \`BlockingQueue<LogEvent>\`, then returns immediately — the calling thread's work is done.

A single background thread continuously polls that queue. For each \`LogEvent\` it pulls off, it calls \`formatter.format(event)\` once and then calls \`appender.write(formattedString)\` on every registered \`Appender\`.

If the queue fills faster than the background thread can drain it, an **overflow policy** (drop oldest, block the caller, or drop the log) is an explicit configuration decision, not an accident.`,
            internalMechanics: `The Singleton-vs-injected-instance debate is worth stating precisely rather than picking a side reflexively. A single static \`Logger.getInstance()\` is what most real frameworks converge on, because loggers are genuinely global, cross-cutting infrastructure that nearly every class needs — threading a \`Logger\` instance through every constructor as a dependency is real ceremony for arguably little benefit. But the well-known Singleton criticisms still apply: hard to substitute a test double, hidden global state, hard to have per-module log configuration.

A pragmatic middle ground many frameworks actually use — SLF4J's \`LoggerFactory.getLogger(SomeClass.class)\` — is a **Factory** that hands back a per-class \`Logger\` instance backed by shared, globally-configured infrastructure: global configuration, but not a literal single testability-hostile object reference passed everywhere.

The async queue is the second subtlety. Making \`Logger.info()\` non-blocking requires a background consumer thread and a thread-safe queue, and it changes the failure mode from "a slow disk write blocks my request handler" to "a burst of log events might build up faster than they can be flushed" — which is exactly why an explicit overflow policy has to be a first-class design decision, not an afterthought.`,
            analogy: "Think of the async logging queue like a restaurant's order-ticket rail — the waiter (application thread) drops off an order and immediately goes back to serving other tables; the kitchen (background thread) works through the tickets at its own pace. If tickets pile up faster than the kitchen can cook, that's a capacity problem the restaurant needs an explicit policy for — not something the waiter should be stuck waiting to resolve."
        },
        mentalModel: "Logger decides whether to log (level filtering) and hands off what to log (a LogEvent) to a queue; a background thread and a set of Appenders decide how and where — keeping 'whether' fast and synchronous while making 'how/where' asynchronous is the entire design.",
        examples: {
            realWorld: [
                "Log4j2 and Logback both support asynchronous appenders for exactly this reason — synchronous file/network logging under load is a well-documented real-world latency problem.",
                "SLF4J's LoggerFactory.getLogger(MyClass.class) pattern is the real-world version of the Singleton-vs-injected debate's pragmatic middle ground: per-class logger instances backed by shared global configuration."
            ],
            code: {
                language: "java",
                snippet: "enum LogLevel { DEBUG, INFO, WARN, ERROR, FATAL }\n\nclass LogEvent {\n    final LogLevel level;\n    final String message;\n    final Instant timestamp;\n    final String threadName;\n}\n\ninterface Appender {\n    void write(String formattedMessage);\n}\n\nclass ConsoleAppender implements Appender {\n    public void write(String formattedMessage) { System.out.println(formattedMessage); }\n}\n\nclass Logger {\n    private final LogLevel minimumLevel;\n    private final List<Appender> appenders;\n    private final LogFormatter formatter;\n    private final BlockingQueue<LogEvent> queue = new LinkedBlockingQueue<>(10_000);\n\n    Logger(LogLevel minimumLevel, List<Appender> appenders, LogFormatter formatter) {\n        this.minimumLevel = minimumLevel;\n        this.appenders = appenders;\n        this.formatter = formatter;\n        Thread worker = new Thread(this::drainQueue);\n        worker.setDaemon(true);\n        worker.start();\n    }\n\n    void log(LogLevel level, String message) {\n        if (level.ordinal() < minimumLevel.ordinal()) return; // fast, synchronous filter\n        queue.offer(new LogEvent(level, message, Instant.now(), Thread.currentThread().getName()));\n        // returns immediately — caller never waits on I/O\n    }\n\n    private void drainQueue() {\n        while (true) {\n            try {\n                LogEvent event = queue.take(); // background thread only\n                String formatted = formatter.format(event);\n                for (Appender appender : appenders) appender.write(formatted);\n            } catch (InterruptedException ignored) { Thread.currentThread().interrupt(); }\n        }\n    }\n}",
                explanation: "log() does exactly two cheap things on the calling thread — an ordinal comparison and a non-blocking queue offer — then returns; every actual I/O operation happens on the dedicated drainQueue background thread, which is what guarantees a slow FileAppender or NetworkAppender never stalls application code."
            }
        },
        diagram: {
            kind: "classDiagram",
            mermaid: "classDiagram\n    class Logger {\n        -LogLevel minimumLevel\n        -List~Appender~ appenders\n        -LogFormatter formatter\n        -BlockingQueue~LogEvent~ queue\n        +log(LogLevel, String) void\n        -drainQueue() void\n    }\n    class LogLevel {\n        <<enumeration>>\n        DEBUG\n        INFO\n        WARN\n        ERROR\n        FATAL\n    }\n    class LogEvent {\n        -LogLevel level\n        -String message\n        -Instant timestamp\n        -String threadName\n    }\n    class Appender {\n        <<interface>>\n        +write(String) void\n    }\n    class ConsoleAppender\n    class FileAppender\n    class NetworkAppender\n    class LogFormatter {\n        <<interface>>\n        +format(LogEvent) String\n    }\n    class PlainTextFormatter\n    class JsonFormatter\n    Logger --> LogLevel\n    Logger o-- Appender\n    Appender <|.. ConsoleAppender\n    Appender <|.. FileAppender\n    Appender <|.. NetworkAppender\n    Logger --> LogFormatter\n    LogFormatter <|.. PlainTextFormatter\n    LogFormatter <|.. JsonFormatter\n    Logger --> LogEvent",
            caption: "Logger filters by level and enqueues LogEvents; a background thread drains the queue, formats each event once, and broadcasts it to every registered Appender."
        },
        application: {
            whenToUse: ["A mid-level LLD interview to test Strategy/Observer-hybrid design (multiple Appenders) plus a genuine 'don't block the caller' asynchronous design discussion.", "As a template for any 'broadcast an event to multiple independently-configured output destinations without blocking the producer' system (metrics emission, audit-event publishing, telemetry)."],
            whenNotToUse: ["Don't build a full structured-query log-search backend — the interview is about the logging framework's producer-side design, not a log-analytics platform.", "Don't over-engineer a pluggable rules-engine for level filtering — an ordered enum and one ordinal comparison is the expected depth."],
            comparisons: [
                { vs: "Food Delivery (Observer)", note: "Both broadcast an event to multiple listeners, but a logging framework's Appenders are typically all-or-nothing infrastructure configured once at startup, while Food Delivery's Observers are business-level notifications tied to a specific order's lifecycle." },
                { vs: "Vending Machine (Singleton debate)", note: "The Logger Singleton debate is a direct real-world instance of the same tradeoff pattern-thinking exercises raise about Singleton generally — global convenience versus testability, here made concrete instead of abstract." }
            ],
            advantages: ["Asynchronous logging via a background-thread queue guarantees application code never blocks on slow file/network I/O.", "Each Appender independently decides its own delivery mechanism, so adding a new output destination is a new class, not a change to Logger.", "Separating LogFormatter from Appender means the output format can change without touching any delivery logic."],
            disadvantages: ["Asynchronous logging means a crash between enqueueing and draining can lose the most recent log events — a real tradeoff against the simplicity of synchronous logging.", "An unbounded queue risks unbounded memory growth under sustained high log volume; a bounded queue needs an explicit, deliberate overflow policy.", "A single background thread draining all Appenders serially means one slow Appender can delay delivery to the others unless appenders are dispatched concurrently."],
            tradeoffs: ["Synchronous logging (simpler, guarantees an event is fully written before the call returns, but can block the caller on slow I/O) vs. asynchronous logging via a queue and background thread (never blocks the caller, but risks losing recent events on a crash and needs an overflow policy).", "A single static Logger.getInstance() (simplest global access, but hard to substitute in unit tests and hides configuration) vs. a per-class Logger obtained from a Factory backed by shared global configuration (still convenient, meaningfully more testable) vs. full dependency injection of a Logger interface everywhere (most testable, most ceremony)."],
            commonMistakes: [
                "Writing to Appenders synchronously on the calling thread, so a slow disk or network write directly stalls application request-handling code.",
                "Modeling LogLevel as a set of unordered string constants compared with .equals(), instead of an ordered enum enabling a single ordinal comparison.",
                "Coupling formatting logic directly inside each Appender instead of a shared, swappable LogFormatter, causing format changes to require editing every Appender.",
                "Using an unbounded queue for async logging with no overflow policy, risking unbounded memory growth under a sustained burst of log events."
            ]
        },
        practice: {
            think: "Before wiring up any Appenders, ask: on the calling thread, what is the most expensive operation my log() call performs? If the answer involves any disk or network I/O, you haven't made logging asynchronous yet — the calling thread should do nothing more than a level check and a queue offer.",
            attempt: "Extend the design to support per-Appender minimum log levels (e.g., console shows INFO and above, but the file/network appender only persists WARN and above), without changing Logger's core log()/drainQueue() flow.",
            hint: "The single minimumLevel field currently lives on Logger and gates whether an event is even enqueued at all — where would a second, per-destination level check need to live instead, given every Appender already receives every enqueued event?",
            solution: "Keep Logger's minimumLevel as a coarse, cheap first-pass filter, but give each Appender its own minimumLevel field and have drainQueue() check event.level().ordinal() >= appender.minimumLevel().ordinal() before calling appender.write(...) for that specific appender — so a single dequeued event can be written to some appenders and skipped for others. Logger.log()'s signature and drainQueue()'s overall loop structure don't change; only the per-appender dispatch step gains one more check.",
            explanation: "This keeps the coarse/fine filtering split clean: Logger's level gate stays a cheap early-exit optimization on the hot path, while per-destination filtering is naturally a property of each Appender, since 'how noisy should this specific destination be' is a fact about that destination, not about logging in general."
        },
        interviewQuestions: {
            beginner: ["Why is LogLevel modeled as an ordered enum instead of a set of string constants?", "What is an Appender responsible for, and why might a system have more than one?", "What happens to a log call whose level is below the configured minimum?"],
            intermediate: ["Why is LogFormatter kept separate from both Logger and Appender?", "Walk through what happens, step by step, when application code calls logger.error(...) in an asynchronous design.", "What are the real tradeoffs of making Logger a Singleton versus injecting it as a dependency?"],
            advanced: ["Why does asynchronous logging require an explicit overflow policy, and what are the options when the queue fills up?", "How would you add per-Appender minimum log levels without changing Logger's core log()/drainQueue() flow?", "How would you guarantee no log events are lost if the application crashes right after a log() call enqueues an event but before the background thread drains it?"],
            followUps: ["If two Appenders have very different I/O latencies (a fast console write, a slow network call), how would you prevent the slow one from delaying delivery to the fast one?", "How would you unit test that logger.debug() is correctly filtered out when the configured minimum level is INFO, without needing a real Appender?"]
        },
        videos: [{ title: "L03: Logging Framework| Low Level Design", creator: "CodeNCode", url: "https://www.youtube.com/watch?v=_GdGuYpZmEg" }],
        revisionCheatSheet: [
            "LogLevel is an ordered enum — filtering is one ordinal comparison, not a lookup table or rules engine.",
            "Logger only does two cheap things synchronously: level-check and queue-offer; a background thread does all the actual formatting and I/O.",
            "Every registered Appender receives every qualifying LogEvent (Observer-like broadcast) but each independently decides its own delivery mechanism (Strategy-like variation).",
            "The Singleton-vs-injected-Logger debate has a pragmatic middle ground: per-class Logger instances from a Factory, backed by shared global configuration (what SLF4J actually does).",
            "Extensibility test: can you add per-Appender minimum levels by adding one field and one check in drainQueue, without changing Logger.log()'s signature?"
        ],
        assessment: {
            questions: [
                { q: "Why is LogLevel modeled as an ordered enum (DEBUG < INFO < WARN < ERROR < FATAL) rather than unordered string constants?", options: ["Enums are required by the JVM for configuration", "It lets 'should this message be logged' be a single ordinal comparison instead of a lookup table", "Strings cannot be used as method parameters", "It makes the Appender interface unnecessary"], correctIndex: 1, explanation: "An ordered enum turns level filtering into a single ordinal comparison rather than a lookup table." },
                { q: "What must a Logger.log() call do on the calling thread to guarantee it never blocks on slow I/O?", options: ["Write directly to every Appender before returning", "Perform only a cheap level check and a non-blocking queue offer, leaving all formatting and I/O to a background thread", "Open a file handle for every call", "Acquire a lock on every registered Appender"], correctIndex: 1, explanation: "Keeping the calling thread's work to a level check plus a queue offer is what makes logging non-blocking." },
                { q: "Why is LogFormatter kept as a separate component from Appender?", options: ["Because Appender cannot contain any logic", "So the output format (plain text, JSON, custom pattern) can change without editing every Appender implementation", "Because formatting must always happen on the calling thread", "Because Java requires formatters to be static"], correctIndex: 1, explanation: "Separating formatting from delivery means a format change never requires touching every Appender." },
                { q: "What is the well-known criticism of making Logger a plain static Singleton, and what pragmatic middle ground do frameworks like SLF4J use instead?", options: ["Singletons are illegal in Java; SLF4J uses reflection instead", "Singletons are hard to substitute in tests and hide configuration; SLF4J instead hands back per-class Logger instances from a Factory, backed by shared global configuration", "There is no real criticism of Singleton in this context", "SLF4J avoids the issue by making every method static"], correctIndex: 1, explanation: "SLF4J's LoggerFactory.getLogger(Class) pattern is the real-world pragmatic middle ground between a bare Singleton and full dependency injection." },
                { q: "Why does an asynchronous logging design need an explicit overflow policy?", options: ["Because Java queues cannot hold more than 10 items", "Because if log events are produced faster than the background thread can drain them, an unbounded queue risks unbounded memory growth, so the behavior under overflow must be a deliberate decision", "Because Appenders reject events without one", "Because LogFormatter requires it to compile"], correctIndex: 1, explanation: "Without an explicit overflow policy, a sustained burst of log events could grow the queue without bound." }
            ]
        }
    })
];
