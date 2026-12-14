import { a } from "./util";

// Model answers for "LLD Case Studies" (Parking Lot, Elevator, Tic-Tac-Toe,
// Snake & Ladder, Library, Vending Machine, ATM, Car Rental, Food Delivery,
// Logging Framework). § = backtick, ~~~ = code fence.
export const answers = {
    "case-study-parking-lot": a({
        beginner: [
            `Typical classes:

- **§ParkingLot§** (facade/entry point), **§ParkingFloor§**, **§ParkingSpot§** (with a **§SpotType§** enum: MOTORCYCLE, COMPACT, LARGE).
- **§Vehicle§** (abstract) with **§Car§, §Motorcycle§, §Bus§** or a **§VehicleType§** enum.
- **§Ticket§** (entry time, spot, vehicle), **§Payment§/§PricingStrategy§**, **§EntryGate§/§ExitGate§**.
- Services: **§SpotAllocator§/§SpotFinder§**, **§PricingService§**, with **repositories/enums** for status.

Keep entities simple and put workflows in services (SRP).`,
            `Because a spot is a **physical size constraint**: a vehicle can park in any spot **at least as large as it needs** (motorcycle ≤ compact ≤ large), but a bus physically **can't fit a compact spot**. Model it as an ordering/compatibility rule (§VehicleType.canFit(SpotType)§ or each spot type lists the vehicle types it accepts), prefer the **smallest suitable spot** to preserve large spots, and keep the rule in one place.`,
            `A **Ticket** holds: **ticket id**, **vehicle** (plate number/type), **assigned spot** (and floor), **entry timestamp**, optionally the **entry gate/operator**, and a **status** (ACTIVE/PAID/LOST); on exit it gets **exit time**, **fee**, and **payment reference**. It's the **proof of parking** and the input to pricing.`,
        ],
        intermediate: [
            `In a separate **§PricingStrategy§/§PricingService§**, not inside §ParkingLot§, because pricing **changes independently** of allocation (rates, peak hours, vehicle type, discounts) and is a different **responsibility** (SRP). Putting it in §ParkingLot§ makes that class a god-object that must be edited for every pricing rule, and hard to unit test.

Inject a strategy so rules are added by **new classes** (Open/Closed) and tested in isolation (given duration and vehicle → fee).`,
            `1. The vehicle arrives at the **entry gate**; the system reads its **type**.
2. **§SpotAllocator§** searches floors for the **smallest compatible available spot** (by strategy: lowest floor/nearest).
3. It **atomically claims** the spot (§spot.tryClaim()§: free → occupied), so no one else takes it.
4. Create a **§Ticket§** (spot, vehicle, entry time) and persist it.
5. Return the ticket and **open the gate**; update availability counts/display.
6. If none is available, return a "lot full" response.`,
            `The **Strategy pattern** fits pricing: define §PricingStrategy.calculate(Ticket, exitTime)§ with implementations (§HourlyPricing§, §FlatRatePricing§, §WeekendSurcharge§ via Decorator), chosen by configuration or vehicle type. It lets you **swap or add pricing rules without modifying** the lot or ticket code, supports **runtime selection**, and keeps each rule independently testable.`,
        ],
        advanced: [
            `The danger is **check-then-act**: both threads see the spot free and assign it. Prevent by making the **claim atomic**:

~~~java
class ParkingSpot {
    private final AtomicBoolean occupied = new AtomicBoolean(false);
    boolean tryClaim() { return occupied.compareAndSet(false, true); }  // only one thread wins
    void release()     { occupied.set(false); }
}
~~~

The allocator loops over candidates and calls §tryClaim()§: exactly **one** vehicle gets §true§; the loser's call returns §false§ and it moves on to the next candidate (or reports lot full). No global lock is needed.`,
            `In-memory atomics only protect **one JVM**, so move the guarantee to the **shared database**:

- Claim with a **conditional update**: §UPDATE spots SET status='OCCUPIED', ticket_id=? WHERE id=? AND status='FREE'§ and check **rows affected = 1**; or §SELECT ... FOR UPDATE SKIP LOCKED§ to pick a free spot.
- Add a **unique constraint** so a spot can't have two active tickets.
- Make services **stateless**, keep availability counters in Redis (eventually consistent) or derive from the DB, use **idempotency keys** for entry requests, and handle retries/timeouts.
- Use the repository abstraction so the in-memory allocator is replaced by a DB-backed one.`,
            `Make "nearest" a **pluggable allocation strategy**: define §SpotSelectionStrategy§ (§Optional<ParkingSpot> select(List<ParkingSpot> free, Vehicle v)§) with implementations §FirstAvailableStrategy§ and §NearestToElevatorStrategy§ (using each spot's **distance attribute** from the elevator/entrance).

Add a **§distanceToElevator§ field** on spots, keep candidates in a **priority structure** ordered by distance (a heap or sorted set per spot type) so lookup is efficient. The allocator takes the strategy by injection, so existing code is unchanged (Open/Closed).`,
        ],
        followUps: [
            `The loop simply **continues to the next candidate spot** (or refreshes its candidate list and retries) until a claim succeeds or candidates are exhausted (then "lot full"). It is safe because a failed §tryClaim()§ **has no side effects**: it changed nothing (the CAS failed), so there's nothing to roll back; spots only move free → occupied on success, so progress is monotonic and the loop terminates.`,
            `Test the race **deliberately and repeatedly**:

~~~java
var spot = new ParkingSpot();
int threads = 50; var latch = new CountDownLatch(1);
var winners = new AtomicInteger();
ExecutorService ex = Executors.newFixedThreadPool(threads);
for (int i = 0; i < threads; i++) ex.submit(() -> { latch.await(); if (spot.tryClaim()) winners.incrementAndGet(); return null; });
latch.countDown(); ex.shutdown(); ex.awaitTermination(5, SECONDS);
assertEquals(1, winners.get());
~~~

Run many iterations; also test the allocator with N vehicles and M spots (N > M) and assert **no spot is assigned twice and exactly M succeed**.`,
        ],
    }),

    "case-study-elevator": a({
        beginner: [
            `- An **internal (cabin) request** is made **inside** the elevator: a passenger presses a **destination floor** button. It's tied to a specific elevator.
- An **external hall call** is made **on a floor** with an **up/down** button: the system must decide **which elevator** responds (dispatch), and the direction matters because the passenger indicates the way they want to go.

They need different data (hall calls: floor + direction; cabin: target floor + elevator id) and different handling (dispatch vs scheduling).`,
            `An elevator has **several distinct modes** with **different rules and allowed actions**: IDLE, MOVING_UP, MOVING_DOWN, DOORS_OPEN, MAINTENANCE/OUT_OF_SERVICE. A boolean can't express that, and you'd get nested ifs (can doors open while moving? can it accept a new request while in maintenance?).

A **State machine** (State pattern) gives each state its **own behaviour and legal transitions** (doors can open only when stopped), prevents invalid actions, and makes new modes easy to add without editing existing logic.`,
            `**FIFO** serves requests **in arrival order**, causing the elevator to zig-zag across the building (up for request 1, down for request 2, up again...), wasting time.

**LOOK** (like the disk-scheduling algorithm) **continues in the current direction, servicing all requests ahead of it along the way, then reverses only when no requests remain ahead** (it "looks" ahead rather than going to the end). It minimises direction changes and average waiting/travel time.`,
        ],
        intermediate: [
            `They are **different decisions that vary independently**:

- **Dispatch strategy**: *which elevator* should take a new hall call (nearest, least loaded, zone-based, destination dispatch).
- **Scheduling strategy**: *in what order does one elevator visit floors* (FIFO, LOOK/SCAN, priority).

Separate Strategy interfaces mean you can combine any dispatch policy with any scheduling policy, change one without touching the other (SRP/OCP), and test each independently. One combined interface would force a class per combination.`,
            `Elevator moving **up** at floor 5 gets a **request for floor 2** (below it):

1. The request is added to the elevator's **pending set (a "down" set)**; it does **not** change direction mid-trip.
2. The elevator **continues up**, servicing all up-requests above (floors 6, 8...).
3. When **no more requests ahead** in the current direction, it **reverses** (direction becomes DOWN).
4. It then services lower floors on the way down, **including floor 2**.

(If it were idle, it would just start moving down.) Requests are stored in sorted structures (§TreeSet§) per direction.`,
            `Under LOOK the elevator **reverses direction when there are no outstanding requests ahead in the current direction** (and there are requests in the opposite direction). It does not go all the way to the top/bottom floor if nothing is requested there. If **no requests exist at all**, it becomes **IDLE**. The check happens after each stop: "any requests above (when going up)? If not, any below? If yes, reverse; else idle."`,
        ],
        advanced: [
            `Avoid **thrashing** (repeated reassignments) by making assignment **sticky and atomic**:

- Once a hall call is assigned, **commit the assignment** (mark it with an elevator id) so later calls don't re-evaluate it unless the elevator fails.
- Use a **single dispatcher** (a queue/serialised handler) so decisions are made one at a time with a consistent view of elevator state, plus **load tracking** (count pending requests) so the strategy accounts for already-assigned work.
- Add **hysteresis** (reassign only if the improvement exceeds a threshold) and **tie-breakers** (round-robin) to avoid always choosing the same elevator.`,
            `Add a **new strategy/policy instead of editing the states**: implement §DispatchStrategy§ as §ZonedDispatchStrategy§ (elevators serve floor zones) or an **express** policy that only accepts requests to specific floors (e.g. lobby ↔ upper floors). Configure the elevator with a **§FloorFilter§/§ServiceZone§** that the dispatcher consults before assigning.

State classes (Idle, MovingUp, DoorsOpen...) are unaffected, since they only handle *movement/door behaviour*, not *which requests are acceptable*. This is Open/Closed in action.`,
            `Test the scheduler as a **pure component**: give it an **in-memory request set, a current floor and direction**, and assert the **next floor** and **direction changes**, with no State or Dispatch objects:

~~~java
var s = new LookScheduler();
s.add(7); s.add(3); s.add(9);
assertEquals(7, s.next(5, UP));     // continue up
s.remove(7); s.remove(9);
assertEquals(3, s.next(9, UP));     // nothing above: reverse and pick 3
~~~

Cover edge cases (requests at the current floor, empty set, simultaneous up/down, duplicates).`,
        ],
        followUps: [
            `Serialise assignment decisions through **one controlling component** (a single-threaded dispatcher queue or a lock around "choose + assign"), so both calls are evaluated **one after another** with up-to-date elevator state, rather than concurrently reading stale loads. Each elevator's pending-request structure is thread-safe (or confined to its own thread/actor).

Because assignment is atomic and ordered (by sequence/arrival id), the second call sees the first's assignment and picks accordingly. Use immutable request objects and unique request ids for idempotency.`,
            `With **destination dispatch**, passengers specify their **destination floor at the hall** before boarding, so the request becomes **(origin floor, destination floor)** (plus maybe passenger count/accessibility) instead of (floor, direction).

The §Request§ model gains an explicit **origin and destination**, the dispatcher assigns an **elevator at the hall call** (optimising groups with similar destinations), and cabins have **no floor buttons** (the destination is already known). Scheduling stays LOOK-like, but each elevator's stop list contains pickup and drop-off pairs with constraints (drop-off after pickup).`,
        ],
    }),

    "case-study-tic-tac-toe": a({
        beginner: [
            `- **§Board§**: an N×N grid of **§Cell§**s (or a 2D array of §Symbol§), with methods to place a symbol, check bounds/empty, and report full.
- **§Player§**: name and **§Symbol§** (X/O).
- **§Move§**: row, column (and the player).
- **§Game§** orchestrates turns (current player, status: IN_PROGRESS/WON/DRAW), plus a **§WinningStrategy§** to detect a winner.`,
            `**Board owns its state and invariants**: knowing its size and which cells are empty makes it the natural place for "is this move legal on the grid?" (bounds, occupied). If §Game§ does it, §Game§ must reach into the board's internals (breaking encapsulation), and every other user of Board would need to duplicate the checks.

Following **information expert / encapsulation**: §board.place(move, symbol)§ throws or returns false on invalid input, keeping §Game§ about **turn order and game status**.`,
            `A **draw** occurs when **the board is full and no player has won**. Track a **move counter** (§moves == N×N§) or check "no empty cells". Always **check for a win first** after each move (a winning last move on a full board is a win, not a draw), then check the full-board condition.`,
        ],
        intermediate: [
            `Only the **just-played cell** can create a **new** winning line, so a win can only appear in the **row, column, and (if on a diagonal) the diagonals through that cell**. Checking just those lines costs **O(N)** (or O(1) with counters per row/column/diagonal) instead of **O(N²)** for a full rescan each move.

Optimisation: keep **per-player counters** for each row, column and diagonal; after a move increment the relevant counters and check whether any equals N (O(1)).`,
            `The **Strategy pattern**: a §WinningStrategy§ interface (§boolean isWin(Board, Move)§) with implementations §RowWinStrategy§, §ColumnWinStrategy§, §DiagonalWinStrategy§ (or K-in-a-row). The game holds a **list of strategies** and asks each after a move.

It separates win rules from game flow, lets you **add rule variants** (e.g. 4 corners) without changing §Game§ (Open/Closed), and makes each rule testable on its own.`,
            `Make the player list and symbols **data-driven**: a §List<Player>§ with a **rotating turn index** (§current = (current + 1) % players.size()§), each with a **unique §Symbol§** (use an enum with more values or a char). Generalise win detection to "**K same symbols in a row**" for the player who just moved. Validate unique symbols and keep the board size appropriate for the number of players (bigger board for more players).`,
        ],
        advanced: [
            `Parameterise **board size N** and **win length K**, and make win detection **direction-based and generic**: from the last move, count consecutive same-symbol cells in **each of four directions** (horizontal, vertical, two diagonals) along both senses using direction vectors:

~~~java
int[][] dirs = {{0,1},{1,0},{1,1},{1,-1}};
for (var d : dirs) {
    int count = 1 + count(row, col, d[0], d[1], sym) + count(row, col, -d[0], -d[1], sym);
    if (count >= k) return true;
}
~~~

The same logic works for any N and K (O(K) per move), so no rewrite is needed; the 3x3 game is just N=3, K=3.`,
            `Use the **Command pattern with a move history stack**: each §MoveCommand§ stores just the **cell and the player/previous state (empty)**; undo **clears that cell** and **reverts turn and game status** (and win counters).

~~~java
void undo() { Move m = history.pop(); board.clear(m); turn = previousPlayer(); status = IN_PROGRESS; }
~~~

You only store small move records (O(moves)), not full board snapshots. Redo can use a second stack.`,
            `Test the win logic on a **hand-built board** with no turn loop:

~~~java
Board b = BoardBuilder.of("XXX", "O O", "   ");     // helper to set up
assertTrue(new RowWinStrategy().isWin(b, new Move(0, 1), X));
~~~

Cover **rows, columns, both diagonals, near misses, edge positions, full board with no win, and larger NxN/K cases**. Because the strategy depends only on the Board and the last move, no §Game§, players or I/O are needed.`,
        ],
        followUps: [
            `Two **correct** strategies never disagree, so a disagreement signals a **bug**: the game shouldn't try to "resolve" it silently. Options: have **§Game§ stop at the first strategy that reports a win** (simple), or evaluate all and **fail fast / log an invariant violation** if they identify different winners (assertion, since two players can't both win with one move).

The real fix is tests for each strategy, and making the winner determination **derive from the player who just moved**, so ambiguity can't arise.`,
            `Concurrent remote moves require **server-authoritative state and serialisation**:

- The **server owns the Game** and applies moves in a **single-threaded (per game) queue** or synchronised method; clients just send move requests.
- Validate **whose turn it is, cell empty, game not over** on the server (never trust the client).
- Use **versions/sequence numbers** to reject stale/duplicate moves (idempotency), broadcast the updated state to both players, and handle **disconnect/timeouts/reconnect**.

Game logic stays the same; the new concerns are concurrency control and network protocol.`,
        ],
    }),

    "case-study-snake-and-ladder": a({
        beginner: [
            `A **Player** holds: **name/id**, **current position** (cell number, starting at 0/1), and optionally a **token/colour** and game stats (turns, status). The player doesn't need to know board rules; the §Game§ moves it according to the dice and board.`,
            `Both are the same concept: a **"jump" from a start cell to an end cell**. A **snake** jumps **down** (end < start) and a **ladder** jumps **up** (end > start). So one class (§Jump§ or §BoardEntity§ with §start§ and §end§) represents both, and the direction is simply derived. It avoids duplicate classes and logic, and the board stores a **map (start → end)**.`,
            `After a **turn completes** (the player rolled, moved, and any snake/ladder was applied), control passes to the **next player** in rotation, unless the **game ended** (someone won) or a **house rule gives an extra turn** (e.g. rolling a 6). Typically: §current = (current + 1) % players.size()§ unless the player rolled a bonus value (configurable rule) or the move was invalid and the turn is skipped.`,
        ],
        intermediate: [
            `A **§Dice§ interface** lets you **inject different implementations**: a real random dice (§RandomDice§), a **deterministic/fixed dice for tests** (returns a scripted sequence), a **loaded dice** or multiple dice rules (two dice, 1-6 / 1-12). A hard-coded RNG makes tests **nondeterministic** and impossible to simulate specific scenarios (landing exactly on a snake, winning on exact roll). It's Dependency Inversion applied to randomness.`,
            `1. The player rolls and computes **new position = old + roll**.
2. The game updates the player's position and **checks the board's jump map**: the cell is a **snake start** so the **destination = snake end** (lower cell).
3. The player's position is **set to the snake's end** (the player "slides down").
4. Chained effects: usually **no chaining** (validated at setup so a destination isn't another jump's start); if allowed, **apply repeatedly** until no jump applies.
5. Check win, then pass the turn.`,
            `Validate at **board construction time** (in the §Board§ builder/constructor, or a dedicated §BoardValidator§): reject configurations where (1) any jump's **end cell is another jump's start** (would chain, creating loops/ambiguity), (2) **two jumps share the same start**, (3) start/end are **out of range or equal**, or (4) a jump starts on the final cell (or cell 1). Failing fast at setup prevents inconsistent states at runtime.`,
        ],
        advanced: [
            `Add a **post-move rule hook** in the turn loop: after moving, check whether **another player occupies the destination cell**; if so, **send that player back to start** (position 0).

Implement it as a pluggable **§GameRule§/§MoveRule§** (Strategy/Chain of Responsibility): the game runs a list of rules after each move (§JumpRule§, §CaptureRule§, §WinRule§). The "capture" rule is enabled by configuration, so the core loop remains unchanged, and only the rule class + config are added (Open/Closed).`,
            `Model the overshoot behaviour as a **§OvershootStrategy§**: given (current position, roll, board size) it returns the **new position**:

- **§MustLandExactly§**: if §pos + roll > last§ → stay.
- **§BounceBack§**: go to the last cell then count back.
- **§AllowOvershootWin§**: any overshoot wins.

The turn loop just calls §overshoot.resolve(pos, roll, size)§; no if/else scattered. Choose the strategy by configuration at game creation.`,
            `Use a **deterministic Dice stub** and a small board configuration:

~~~java
var dice = new FixedDice(4, 6, 2);           // scripted rolls
var game = new Game(board(100), List.of(p1), dice, new MustLandExactly());
p1.setPosition(94);
game.playTurn();                              // rolls 4 → 98
game.playTurn();                              // rolls 6 → overshoot, stays 98 (exact-landing rule)
game.playTurn();                              // rolls 2 → 100 → win
assertEquals(WINNER, game.status());
~~~

No randomness or I/O involved.`,
        ],
        followUps: [
            `Catch it at **construction/validation time**: when building the board, insert each jump into a **map keyed by start cell** and **throw an exception on a duplicate start** (§IllegalArgumentException("Cell 17 already has a jump")§). Add the other validations (no chained jumps, in range). Because the §Board§ cannot be created in an invalid state, the runtime game loop never needs to handle the ambiguity. Add unit tests for invalid configurations.`,
            `Separate **game definition (immutable board/config)** from **game instance state**: create a **§GameSession§ per game** (own players, positions, current turn, dice), sharing an immutable §Board§. A **§GameService§/lobby** manages sessions by id (map/store), with **per-session synchronisation** (or single-thread/actor per game) for concurrency.

Add persistence (so sessions survive restarts), session lifecycle (created, in progress, finished), player join/leave, and a notification mechanism (WebSocket) for turn updates.`,
        ],
    }),

    "case-study-library-management": a({
        beginner: [
            `A **title** (the work) and a **physical copy** are different concepts with different data and lifecycles:

- **§Book§** is the **catalogue entry** (title, author, ISBN, subject), shared by all copies; it's what members search.
- **§BookItem§** is **one physical copy** with its own **barcode/id, condition, location, status** (available, loaned, reserved, lost), which is what is actually borrowed.

Without the split, you'd duplicate bibliographic data per copy and be unable to say "3 of 5 copies are available".`,
            `**§Book§ (title level):** ISBN, title, authors, publisher, subject/category, publication year, (maybe description). Shared by all copies.

**§BookItem§ (copy level):** barcode/copy id, a reference to its §Book§, **status** (AVAILABLE, LOANED, RESERVED, LOST, DAMAGED), **location/branch/shelf**, acquisition date/price, current **due date** (or active loan reference).`,
            `The member searches for a **§Book§**; the system checks **its collection of §BookItem§s** for any with status **AVAILABLE**: e.g. §book.hasAvailableCopy()§ or a count of available copies (maintained as a counter or index for O(1)). The UI shows "available now" or the earliest due date, and offers a **reservation** if none are available.`,
        ],
        intermediate: [
            `1. Member selects the title and requests **checkout**; the system **validates the member** (active, under loan limit, no blocking fines).
2. A service finds an **AVAILABLE §BookItem§** and **atomically claims it** (status AVAILABLE → LOANED); if two members race, only one wins.
3. Create a **§Loan§** (member, item, checkout date, **due date** from policy) and attach it.
4. Update the member's loan count and the title's availability (it's now 0).
5. Fulfil/clear any matching **reservation** for this member.
6. Return the receipt/due date; if none is available, offer to reserve.`,
            `Fine calculation belongs in a **separate §FineCalculator§/§FinePolicy§ (Strategy)**, not in §Loan§, because the **rules change independently** (per-day rate, caps, grace period, member type, book type) and are a distinct responsibility. §Loan§ stays a data/behaviour object about the loan (dates, status), and a policy computes §fine(loan, returnDate)§: easily swapped and unit tested.`,
            `Keep an **ordered reservation queue per Book (FIFO or priority)**. When a copy is **returned**:

1. The system checks the title's reservation queue.
2. If someone is waiting, set the copy's status to **RESERVED/ON_HOLD** for the **first member**, and **notify** them with a pickup window (e.g. 3 days).
3. If they don't collect in time, **release the hold** and move to the next member (or return the copy to the shelf).
4. Otherwise the copy becomes AVAILABLE.

Use events (§BookReturned§) and a scheduled job for hold expiry.`,
        ],
        advanced: [
            `Introduce a **§Branch§** (or §Library§) entity that **owns BookItems** (§BookItem.branch§), keeping §Book§ (the title) **global and unchanged**. Availability queries can then be **per-branch or across branches**; add **transfer/inter-branch loan** workflows (item status IN_TRANSIT), branch-specific policies (hours, limits) and routing of reservations to the nearest branch. The catalogue stays a single source of truth, while inventory is distributed.`,
            `Maintain **an index/counter** instead of scanning:

- Keep a **§Map<BookId, Set<BookItem>>§ of available items** (or a count), updated **on checkout/return** (add/remove from the available set).
- Or store **availableCount** on §Book§ (atomically updated), and a **per-book queue of available copies**; selecting a copy becomes **poll()** from the queue (O(1)).
- In a database, use an **indexed query** (status index + book id) or a materialised counter.

Updates must be **atomic with the status change** to stay consistent.`,
            `Add a **LOST** state to the §BookItem§ state machine (LOANED → LOST) triggered by the member or staff after a threshold. Consequences: the active **§Loan§ is closed as LOST**, a **replacement fee/fine** is charged (item price + processing fee, per policy, replacing the daily overdue fines), the item is **removed from circulation and availability counts** (and reservations are reassigned to other copies), and the record is retained for audit. If found later, allow a **reversal** (LOST → AVAILABLE) with fee refund rules, and log the transitions.`,
        ],
        followUps: [
            `The **atomic claim** of the copy. The status change is a **single atomic operation** (compare-and-set, §synchronized§ per item, or a DB conditional update §UPDATE book_items SET status='LOANED' WHERE id=? AND status='AVAILABLE'§ with rows-affected = 1). The second request sees the item no longer available and either picks **another copy** or fails with "not available" (and offers a reservation). The loan creation happens only for the winner, ideally in the same transaction.`,
            `Treat an **e-book as a BookItem variant with different constraints**: digital items have **no physical scarcity unless licensed**: model licences as **limited concurrent "copies"** (e.g. 5 simultaneous loans) managed with the same claim/return logic, and **auto-return at expiry** (no late fines, access revoked via DRM).

Make §BookItem§ an abstraction with §PhysicalItem§ and §DigitalItem§ implementations (different loan duration, delivery method, no shelf location), while §Book§, §Member§, §Loan§ and reservations are reused.`,
        ],
    }),

    "case-study-vending-machine": a({
        beginner: [
            `Because the **same action means different things in different modes**: inserting a coin when the machine is **idle** moves it into "has money"; when it's already **has money** it adds to the balance; during **dispensing** it should be rejected or ignored; in **out-of-service** it should be refunded.

The behaviour depends on state, which is why the State pattern fits: each state implements §insertCoin()§ differently instead of one method with a giant switch.`,
            `A simple machine: **§IdleState§** (waiting for money), **§HasMoneyState§** (balance > 0, awaiting selection), **§DispensingState§** (delivering the item), **§OutOfStockState§/§SoldOutState§** (nothing to sell), and optionally **§OutOfServiceState§/§MaintenanceState§**. Transitions: Idle → HasMoney (coin inserted) → Dispensing (valid selection, enough money) → Idle (after dispense and change).`,
            `The machine should **reject the selection with a clear message**, **not take money or dispense**, and **stay in HasMoney** (keep the balance so the customer can choose another item or cancel for a refund). Don't deduct anything. If the entire machine is out of stock, it moves to a SoldOut state (and refuses coins).`,
        ],
        intermediate: [
            `Change-making is an **algorithmic concern** (which coins to return given the available coin inventory), independent of the **machine's mode behaviour**. Keeping it in a separate **§ChangeCalculator§/Strategy** (e.g. greedy by denomination) means: **single responsibility**, reuse across states, swappable algorithms (greedy vs optimal when coins are limited), and **unit-testable** without any state machine. States just call §changeCalculator.change(amount)§.`,
            `1. **Idle**: customer inserts a coin → balance increases → transition to **HasMoney**.
2. **HasMoney**: more coins add to balance; customer **selects an item** (e.g. A3).
3. The machine checks **stock and price**; if enough money → transition to **Dispensing** (else remain, ask for more).
4. **Dispensing**: the item is released (hardware call), **inventory decremented**, **change calculated and returned**.
5. Machine resets balance → back to **Idle** (or **SoldOut** if the last item went).
Illegal actions at any step are rejected by that state.`,
            `With a **single enum + if/else**, every method contains **branches for every state**, which become large, duplicated and error-prone; adding a state means **editing many methods** (violates Open/Closed), illegal transitions are easy to miss, and it's hard to see/test each state's behaviour in isolation.

The State pattern localises behaviour per state, makes transitions explicit and prevents unhandled combinations (the compiler forces each state to implement each action).`,
        ],
        advanced: [
            `Add a new **§MaintenanceState§ class** implementing the State interface, whose methods **reject (or refund) every customer action** and only allow an admin action to exit. Enter it via a new transition trigger (§machine.setState(new MaintenanceState())§ from an admin command or a fault event).

Existing states need **no edits** because they don't have to know about maintenance; the context just changes its current state. (If the transition into maintenance must be allowed from every state, put that in the **context** as an admin operation.)`,
            `Define a **payment abstraction** (§PaymentMethod§ with §CoinPayment§ and §CardPayment§) and have the machine collect a **"credit/authorisation" in a common way**, e.g. introduce **§CardPaymentState§** (or make states depend on a §PaymentSession§ interface returning "funds available") instead of coin counters.

New card states/handlers are **added alongside**, while coin states remain unchanged; the shared §DispensingState§ calls §payment.settle(price)§ (charge a card vs deduct a coin balance and compute change). Choose the flow by which payment interaction started.`,
            `Test each state **with a stub/mocked machine context**, driving actions and asserting the **resulting state and side effects**:

~~~java
var machine = mock(VendingMachine.class);
new IdleState(machine).insertCoin(Coin.QUARTER);
verify(machine).setState(isA(HasMoneyState.class));     // legal transition
assertThrows(IllegalStateException.class, () -> new IdleState(machine).selectItem("A1"));  // illegal
~~~

Cover **every (state, action)** pair, including illegal ones, in a table-driven/parameterised test.`,
        ],
        followUps: [
            `The change is calculated in the **dispensing step (via the §ChangeCalculator§ called by the machine/context, or by §DispensingState§ delegating to it)** after the item is released: it computes §balance − price§ and dispenses coins.

It's **not inside a state class** because the state's job is **mode-specific behaviour and transitions**, whereas change-making is **reusable business logic** with its own algorithm and tests; embedding it would duplicate it across states (e.g. cancel/refund also needs it) and mix responsibilities.`,
            `Model each lane as an **independent purchase session**: give the machine **two (or N) §PurchaseSession§/slot contexts**, each with **its own state machine, balance and selected item**, sharing the machine's **inventory and coin store** (which need thread-safe/atomic updates).

State classes remain as they are (they operate on a session context, not the whole machine), and the **machine becomes a container** coordinating lanes and shared resources (coin change availability, stock decrement atomicity).`,
        ],
    }),

    "case-study-atm": a({
        beginner: [
            `A typical session: **IDLE** (waiting for a card) → **CARD_INSERTED** (card read) → **PIN_ENTRY/AUTHENTICATING** (PIN verified; limited attempts) → **AUTHENTICATED/TRANSACTION_SELECTION** (menu) → **TRANSACTION_IN_PROGRESS** (withdraw, deposit, transfer, balance) → back to menu or **ENDING** → **CARD_EJECTED** → IDLE. Failure paths: **CARD_RETAINED/BLOCKED** after too many bad PINs, **OUT_OF_SERVICE** if cash/hardware fails.`,
            `The ATM is an **untrusted, physical endpoint**: verifying locally would require **storing PIN data/keys on the device**, which could be stolen or tampered with, and you couldn't enforce **central rules** (attempt limits across ATMs, blocking cards, fraud checks).

So the ATM **encrypts the PIN (PIN block) in a hardware security module** and sends it to the **bank/card network for verification**; the bank holds the secrets and returns approved/declined. The ATM never learns or stores the PIN.`,
            `- A **withdrawal** **changes state**: it **debits the account** and **dispenses cash** (touches the account ledger, the cash dispenser/cassette inventory, requires authorisation, limits and an audit record).
- A **balance inquiry** is **read-only**: it reads the account balance, **changes nothing** (no cash movement, no ledger mutation), so it needs no atomic debit and is safe to retry.`,
        ],
        intermediate: [
            `Debit first because **if you dispensed cash first and the debit then failed, the bank loses money** (and you can't "un-dispense" cash), while a debit followed by a dispense failure can be **compensated by reversing the debit (a refund)**.

If dispensing then fails (jam, hardware error), run a **compensating transaction**: **reverse/credit the amount** back to the account (idempotently), log the incident, and tell the customer; the debit must therefore carry a reference id so the reversal can find it. Often use **hold/authorise → dispense → capture** to make this cleaner.`,
            `The **Command pattern** (with elements of Template Method): each transaction is a **command object** (§Transaction.execute(session)§) that encapsulates the request and its parameters. It lets the session/ATM **run any transaction through a uniform interface**, add new types (bill payment) **without changing the session code**, log/audit commands, queue/retry/reverse them, and test each in isolation.`,
            `The **session State machine** only accepts the transaction actions in the **AUTHENTICATED** state; in earlier states (CARD_INSERTED, PIN_ENTRY) §selectTransaction()§ is **rejected** (illegal operation), because those state classes don't implement or allow it.

The only path to the menu is a successful PIN verification, so a transaction **can't be attempted before authentication**. It also gives a single place for timeouts and invalid-sequence handling.`,
        ],
        advanced: [
            `The **account balance update must be atomic and serialised in the bank's backend**, not at the ATMs:

- The debit is an **atomic conditional operation** (§UPDATE accounts SET balance = balance - :amt WHERE id = :id AND balance >= :amt§, rows affected = 1) or a **row lock** (§SELECT ... FOR UPDATE§) inside a transaction, so concurrent requests are processed **one after another**.
- The second request sees the reduced balance, and **fails with insufficient funds** if it would overdraw.
- Add **daily limits** checks in the same transaction.

Neither ATM can overdraw because the database enforces it at the single source of truth.`,
            `Use an **idempotency key per logical transaction** so retries are safe:

1. The ATM generates a **transaction id** (once per attempted withdrawal) and sends §debit(accountId, amount, txId)§.
2. If the request **times out**, the ATM doesn't know the result, so it **retries with the same txId** (or queries status).
3. The backend **records processed txIds**: if the debit already succeeded, it **returns the original success** instead of debiting again; if it never arrived, it processes normally.
4. The ATM then dispenses only after receiving a **confirmed success**; on unrecoverable uncertainty it can **reverse** with the same txId and do not dispense.

So a double debit is impossible.`,
            `Add a **new §TransferTransaction§** implementing the same §Transaction§ interface (Open/Closed), using a **saga/atomic unit of work**: both legs in **one database transaction** (debit A and credit B atomically) when they're in the same bank; for different systems use a **two-step saga with compensation** (debit A → credit B; if credit fails, **reverse the debit**) with **idempotent ids**.

The ATM session and existing Withdraw/Deposit classes are untouched; the new class composes existing account-service operations and defines its own compensation.`,
        ],
        followUps: [
            `The key represents **the user's intent for one logical transaction** ("withdraw $100 now"). Retries of the same attempt (after timeouts) must **carry the same key** so the backend recognises them as the **same operation** and returns the original result.

If a new key were generated per network request, a retry would look like a **new withdrawal and debit again**, defeating the purpose. So: generate once when the transaction is created (before the first send), persist it with the transaction, and reuse for every retry/reversal.`,
            `Inject a **fake/mock §CashDispenser§** (behind an interface) that you can script to **throw/return failure**:

~~~java
CashDispenser dispenser = mock(CashDispenser.class);
doThrow(new DispenseException("jam")).when(dispenser).dispense(100);
var bank = new FakeBankService();                      // records debit/credit calls
var tx = new WithdrawTransaction(bank, dispenser);
tx.execute(session, 100);
assertTrue(bank.wasReversed("txId-1"));                // compensation happened
assertEquals(initialBalance, bank.balance(acct));
~~~

Verify the debit occurred, the **compensating credit with the same reference**, and idempotent behaviour if the compensation is retried.`,
        ],
    }),

    "case-study-car-rental": a({
        beginner: [
            `A **Reservation** holds: **reservation id**, **customer**, **vehicle (or vehicle type/category requested)**, **pickup and return branch**, **pickup and return date/time**, **status** (PENDING, CONFIRMED, CANCELLED, FULFILLED), **price/quoted total** (and options like insurance/add-ons), and creation timestamp. It's a **promise** of a vehicle for a period.`,
            `Vehicles have **different attributes and rules** (type, seats, fuel, daily rate, mileage rules, licence requirements): a hierarchy (§Car§, §SUV§, §Truck§, §Van§) or a type-based design lets pricing, eligibility and capabilities vary per type without huge conditionals.

Prefer a **common §Vehicle§ with a §VehicleType§/category (composition)** over deep inheritance when differences are mostly data; use subclasses only where behaviour differs. It also supports searching by category.`,
            `- **Reservation**: the **booking/promise** made in advance for particular dates and vehicle category/vehicle, possibly cancelled or modified without any physical handover.
- **RentalAgreement**: the **contract created at pickup** when the customer actually takes a **specific vehicle**: includes driver verification, vehicle condition/odometer/fuel at pickup, actual start time, deposit, and later return details and final charges.

Reservation → (pickup) → RentalAgreement → return/closure.`,
        ],
        intermediate: [
            `Put it on the **§Vehicle§ (or a §VehicleAvailabilityCalendar§/repository)**, the object that **owns its booked periods**: §vehicle.isAvailable(range)§, rather than scattering overlap logic across reservation code. That keeps **one definition of "available"** (half-open intervals, maintenance blocks, buffer times) and makes it testable.

It matters because duplicated, slightly different overlap checks cause **double bookings or false rejections** and are hard to fix consistently.`,
            `Pricing belongs in a **§PricingStrategy§/§PricingService§**, not in §Reservation§, because rules (daily/weekly rates, vehicle category, season, add-ons, insurance, taxes, discounts, late fees) **change independently** and aren't the reservation's core responsibility. Use **Strategy (and Decorator for add-ons)** so new rules are new classes, and the reservation just stores/asks for the computed price; it's easily unit tested.`,
            `Use a **search/availability service** that queries the **vehicle inventory across selected branches**: filter by **category, branch, and availability for the date range** (using indexed availability data), then **aggregate/rank** (price, distance). Implement it with a repository query (§findAvailable(branchIds, category, range)§) or parallel queries per branch merged, and cache hot searches briefly. Branch is just an attribute on a vehicle (and optionally a filter), so it generalises easily.`,
        ],
        advanced: [
            `Make the **check and creation atomic**:

- In a DB: do both inside **one transaction** with a lock on the vehicle (§SELECT ... FOR UPDATE§ on the vehicle row) or use an **exclusion constraint** on (vehicle_id, daterange) so overlaps are impossible.
- In memory: **synchronise per vehicle** (a lock object per vehicle, or a per-vehicle single-threaded queue): the first request checks and inserts; the second then sees the new booking and **fails**.

The check must not be separate from the write, otherwise both pass the check before either inserts.`,
            `Add **pickup and drop-off branches** to the reservation (§pickupBranch§, §dropoffBranch§) and treat vehicle **location as part of availability**: a vehicle is available for a one-way trip if it's at the pickup branch for the period **and** the return changes its future location.

Needs: **one-way fees** (a pricing rule), **inventory rebalancing** (vehicles accumulate at popular destinations, so repositioning/transfer tasks), availability that considers **where the vehicle will be** (a location timeline), and branch capacity limits. The Vehicle gets a **current branch/location** updated at return.`,
            `Move correctness to the **shared database**, since in-memory locks only work per instance:

- Use a **transaction** that locks the vehicle (§FOR UPDATE§) or an **exclusion constraint (PostgreSQL range type)** for the date range, making overlapping inserts fail in the DB regardless of which server issues them.
- Make services **stateless**; handle failures (**retry on serialisation/constraint errors**), use an **idempotency key** for reservation creation, and keep caches as eventually consistent search aids only.
- Optionally add a **TTL hold** to give users time to pay.`,
        ],
        followUps: [
            `A classic **check-then-act (TOCTOU) race**: two requests both run the overlap check and both see the vehicle free, then **both insert**, producing a **double booking** (overlapping reservations for the same vehicle). The check result is already stale by the time the second step runs, so the two operations must be one atomic unit (a lock/transaction/constraint).`,
            `Test the overlap function as a **pure function of two date ranges**, with a parameterised table of cases:

~~~java
@ParameterizedTest
@CsvSource({"1,5,5,8,false", "1,5,4,8,true", "1,5,6,8,false", "1,10,3,4,true", "3,4,1,10,true", "1,5,1,5,true"})
void overlap(int s1,int e1,int s2,int e2,boolean expected) {
    assertEquals(expected, new DateRange(d(s1), d(e1)).overlaps(new DateRange(d(s2), d(e2))));
}
~~~

Cover **adjacent (end = start), nested, identical, partial overlaps, and single-day** ranges, with no reservation-creation flow involved.`,
        ],
    }),

    "case-study-food-delivery": a({
        beginner: [
            `A typical lifecycle: **PLACED** → **ACCEPTED** (restaurant confirms) → **PREPARING** → **READY_FOR_PICKUP** → **PICKED_UP** (delivery partner collected) → **OUT_FOR_DELIVERY/ON_THE_WAY** → **DELIVERED**. Alternative paths: **REJECTED/CANCELLED** (by customer or restaurant), **FAILED/REFUNDED**. Model it as a state machine with legal transitions.`,
            `The app can be **notified (push)** when the status changes instead of **polling** the server repeatedly (wasteful, delayed, load-heavy). With the **Observer pattern**, the order (Subject) notifies registered observers (customer app via push/WebSocket, restaurant dashboard, delivery app) whenever its state changes, so updates are **instant and efficient**.`,
            `An **Order** holds: **order id**, **customer** and **delivery address**, **restaurant**, **line items** (menu item, quantity, price, notes), **totals** (subtotal, taxes, delivery fee, discounts), **payment info/status**, **current state** (and history/timestamps), the assigned **delivery partner**, **estimated times**, and **special instructions**.`,
        ],
        intermediate: [
            `If notification happened wherever the field is assigned, it would be **scattered and easy to forget or duplicate**, and state could change without notifying (or notify before validation). Putting §notifyObservers()§ **inside each state's transition method** ties notification to the **valid transition itself**: it fires **exactly when a legal transition completes**, once, with the right event data, and can't be bypassed by a stray setter.

It also keeps the state machine as the single place where status changes happen.`,
            `The **Strategy pattern** fits delivery-partner **assignment**: §AssignmentStrategy.assign(order, partners)§ with implementations (nearest, load-balanced, rating-based, batching). It's separate from the order's State machine because **assignment is a different concern** (a policy for matching a resource) that changes independently, may involve external data/ML, and shouldn't be entangled with the lifecycle rules (SRP). The state machine just triggers "assignment needed" and receives the result.`,
            `1. Restaurant staff marks the order **READY**, so the Order's **PREPARING** state handles §markReady()§ and transitions to **READY_FOR_PICKUP**.
2. The state's transition code **notifies observers** (customer app: "ready for pickup"; delivery partner app; ops dashboard).
3. An observer/handler **triggers delivery-partner assignment** (if not already assigned) using the AssignmentStrategy; the partner is notified.
4. The assigned partner **picks up** the order (marking PICKED_UP) → customer is notified again; the next states follow.
5. All steps are logged/audited.`,
        ],
        advanced: [
            `Add cancellation behaviour **polymorphically in each state**: each ConcreteState implements §cancel(order)§ with its own rules: **PLACED** → full refund, cancel immediately; **ACCEPTED/PREPARING** → partial refund or restaurant fee; **PICKED_UP/DELIVERED** → not allowed.

Because each state class already exists, you add a §cancel()§ method to the **State interface** (each state defines the answer) or introduce a **§CancellationPolicy§ strategy** keyed by state, avoiding if/else in existing logic. For minimal modification, make new states handle cancellation and use a **default method** that rejects it, then override where allowed.`,
            `Extend the **strategy's inputs**: include each partner's **current in-flight orders** (count, remaining route/ETA) in the candidate data, and compute a **cost/score** (distance + current load penalty + expected delay); optionally support **batching** (assign a nearby second order if detour is small). Implement as a new §LoadAwareAssignmentStrategy§ (or a **composite scoring strategy**) so the order state machine is unchanged; keep partner state (§PartnerLoad§) updated atomically to avoid over-assignment.`,
            `Decouple observers from the transition:

- Publish a **domain event** (§OrderStatusChanged§) to an **asynchronous dispatcher** (executor/queue/Kafka), so the state transition returns immediately.
- Wrap each observer call in **try/catch with timeouts**, retries with backoff, and a **dead-letter queue**; use a **circuit breaker** for flaky observers (push service).
- Use the **outbox** pattern so the event is durably recorded with the state change, delivering reliably.

A slow or failing observer can never block or roll back the order's transition.`,
        ],
        followUps: [
            `Keep the strategy selection **outside the Order**: the **order service/assigner looks up a strategy via a §AssignmentStrategyResolver§** (by restaurant tier, region, or config) and invokes it; the Order only emits "assignment needed". The resolver maps tier → strategy (a map or DI configuration), so the Order depends neither on specific strategies nor on tier logic. New tiers add a mapping and perhaps a new strategy class, with no order changes.`,
            `Inject a **fake/mock §NotificationService§ (observer)** into the order, then drive the transition and assert the notification interaction:

~~~java
Observer observer = mock(Observer.class);
order.addObserver(observer);
order.markReady();
verify(observer).onStatusChanged(argThat(e -> e.newStatus() == READY_FOR_PICKUP));
~~~

You can also test with a recording fake that collects events, verify **exactly-once notification per transition**, **no notification for illegal transitions**, and failure isolation when an observer throws.`,
        ],
    }),

    "case-study-logging-framework": a({
        beginner: [
            `Levels have a **natural order of severity** (TRACE < DEBUG < INFO < WARN < ERROR < FATAL), and filtering depends on **comparison** ("log everything at INFO or above"). An ordered enum supports §level.isAtLeast(min)§ or §compareTo§ directly (using ordinal/priority), is **type-safe** (no typos), and can carry metadata (name, numeric value). String constants have no ordering, so you'd need maps or error-prone comparisons.`,
            `An **Appender (handler/sink)** is responsible for **where log output goes**: writing a formatted event to a **destination** (console, file, rolling file, database, network/syslog, Kafka). A system uses **several** because logs often need multiple destinations at once: console for developers, files for retention, error-only alerts to a monitoring service, structured JSON to a log aggregator. Each can have its own level threshold, format and I/O behaviour.`,
            `The call is **filtered out and discarded early**: the logger compares the call's level with its configured minimum and **returns immediately without formatting the message or creating an event**, so it costs almost nothing. (This is why parameterised/lazy messages, §logger.debug("x {}", expr)§ or suppliers, matter: avoid building expensive strings for filtered-out levels.)`,
        ],
        intermediate: [
            `Separation of concerns (SRP):

- The **Logger** decides *whether and what* to log (levels, event creation, routing).
- The **Appender** decides *where* output goes (I/O).
- The **Formatter** decides *how an event looks* (plain text, JSON, patterns).

Keeping them separate lets you **combine freely** (JSON to a file, text to console), **change formats without touching I/O or logging code**, reuse formatters across appenders, and test each independently. If formatting lived in Logger or Appender you'd duplicate it per destination.`,
            `In an **async design**:

1. The app calls §logger.error("msg", ex)§; the logger **checks level** (passes).
2. It **creates an immutable §LogEvent§** (timestamp, level, message, thread, exception, context/MDC) on the calling thread.
3. It **enqueues** the event on a **bounded queue** and returns immediately.
4. A **background worker thread** repeatedly **drains the queue**.
5. For each event, it calls each **Appender**, which uses its **Formatter** to produce output and writes it (console/file/network), with per-appender error handling.
6. On shutdown, the worker flushes the queue.`,
            `**Singleton Logger (global access):** convenient (§Logger.getLogger()§ anywhere), but it's **global state**: hard to **mock/replace in tests**, hidden dependencies, shared mutable configuration, and harder per-component configuration.

**Injected logger:** explicit dependencies, easy to **test with a fake appender**, per-class/context loggers (named hierarchy), configurable per component. Costs a bit of boilerplate (mitigated by DI or per-class factory).

Common compromise: a **logger factory/registry** (static access to *get* named loggers) over **injectable, configurable** underlying components, as SLF4J/Log4j do.`,
        ],
        advanced: [
            `A **bounded async queue can fill** when producers outpace the consumer (slow disk/network). Without a policy the system must **block producers (hurting app latency), grow memory without bound (OOM), or lose messages silently**.

Overflow options: **block the caller** (back-pressure, guarantees no loss but risks stalling), **drop newest** (discard the incoming event), **drop oldest** (discard queue head), **drop low-priority levels first (DEBUG before ERROR)**, **spill to disk**, or **sync fallback** for ERROR. Choose based on value of logs vs app latency, and **count/report dropped events**.`,
            `Add a **per-appender threshold** (§Appender.minLevel§) and check it where events are **delivered to appenders**: in the worker loop (or inside the appender's §append()§ wrapper):

~~~java
for (Appender a : appenders) if (event.level().isAtLeast(a.minLevel())) a.append(event);
~~~

Or wrap each appender in a **§FilteringAppender§ decorator** that carries the level (and other filters). Logger's §log()§ and §drainQueue()§ stay the same; the filter policy is encapsulated in appenders (Decorator + Strategy).`,
            `Asynchronous logging inherently trades **durability for speed**; guaranteeing no loss needs a different approach:

- **Synchronous (or write-through) logging for critical levels** (ERROR/FATAL): flush before returning, or write to a **durable local write-ahead file/journal** first (memory-mapped, fsync batching) and then process downstream.
- A **shutdown hook** and crash handlers to flush where possible (but can't help with kill -9/power loss).
- Use a **persistent queue/disk-backed ring buffer** (Chronicle Queue/Log4j2 async with disk spill).

State the trade-off: stronger durability means added latency; choose per level or per use case.`,
        ],
        followUps: [
            `Isolate appenders from each other:

- Give **each appender its own queue and worker thread** (or use async appender wrappers), so a slow network appender only backs up its own queue while the console appender proceeds.
- Apply a **per-appender overflow policy** (drop or bound) and timeouts/circuit breaker for the slow one.
- Avoid a shared single-threaded loop that calls appenders sequentially.

Monitor per-appender queue depth and failures so you notice when the slow destination lags.`,
            `Use a **test appender (in-memory/recording or mock)** and set the logger's minimum level to INFO, then log at DEBUG and assert **nothing was appended**:

~~~java
var recorder = new InMemoryAppender();
Logger logger = new Logger(Level.INFO, List.of(recorder));
logger.debug("hidden");
logger.info("shown");
assertEquals(1, recorder.events().size());
assertEquals("shown", recorder.events().get(0).message());
~~~

(For the async variant, flush/drain or use a synchronous executor in tests.) You can also verify that the message **isn't even formatted** when filtered (use a lazy supplier that fails if invoked).`,
        ],
    }),
};
