import { m } from "./util";

// Phase 1 (Days 1-21): foundations.
export const materials = [
    m({
        id: "complexity", phase: 1, area: "DSA", title: "Complexity analysis & how to attack a problem",
        why: "Interviewers do not grade you on the final code alone; they grade whether you can reason about cost. Big-O is the shared language for 'will this still work when n is a million?'.",
        intuition: "Count how the work grows when the input doubles. If doubling the input doubles the work it is O(n); if it quadruples, O(n^2); if it adds one step, O(log n). Ignore constants and lower-order terms because they stop mattering at scale.",
        depth: `
### The growth ladder
O(1) < O(log n) < O(n) < O(n log n) < O(n^2) < O(2^n) < O(n!). For n = 10^5 you can afford O(n log n); O(n^2) is 10^10 operations and will time out.

### How to count
- A single loop over n items: O(n). Nested loops over the same n: O(n^2).
- A loop that halves the range each step (binary search): O(log n).
- Sorting dominates a pipeline: O(n log n). HashMap get/put: O(1) average.
- Recursion: draw the call tree. Fibonacci without memo has ~2^n nodes; with memo it has n.
- Space counts the extra memory you allocate **and** the recursion stack depth.

### A problem-solving routine you can repeat
1. Clarify input size, duplicates, negatives, sorted or not.
2. Write the brute force and its complexity out loud.
3. Ask: *what work am I repeating?* Remove it with a map, a pointer, a sort or a cache.
4. Code the optimised version, then dry-run one example by hand.

~~~java
// O(n^2): checks every pair
boolean hasPairBrute(int[] a, int target) {
    for (int i = 0; i < a.length; i++)
        for (int j = i + 1; j < a.length; j++)
            if (a[i] + a[j] == target) return true;
    return false;
}

// O(n) time, O(n) space: remember what you have seen
boolean hasPair(int[] a, int target) {
    Set<Integer> seen = new HashSet<>();
    for (int x : a) {
        if (seen.contains(target - x)) return true;
        seen.add(x);
    }
    return false;
}
~~~`,
        mistakes: [
            "Calling a loop O(n) when the body hides an O(n) call such as §list.contains()§ or §String +=§ (it is really O(n^2)).",
            "Forgetting that recursion uses O(depth) stack space.",
            "Stating complexity only for the best case.",
        ],
        questions: {
            basic: ["What is the time complexity of binary search and why?", "Difference between time and space complexity?"],
            intermediate: ["Why is building a string with += inside a loop O(n^2) in Java?", "Amortised O(1) append in ArrayList: what does 'amortised' mean?"],
            advanced: ["Derive the complexity of merge sort using the recursion tree.", "When is O(n^2) acceptable and when is it not?"],
            scenario: ["Your API takes 40 ms for 1,000 rows but 4 s for 10,000. What does that suggest about the complexity, and where would you look?"],
        },
        task: "Take Two Sum and write three versions (brute force, sorted + two pointers, HashMap). Write the time and space complexity as a comment above each one, then explain the trade-off aloud in under 90 seconds.",
        recall: ["Explain O(n log n) without notes.", "State the complexity of every Java collection operation you used last week."],
    }),

    m({
        id: "java-oop-solid", phase: 1, area: "Java", title: "OOP and SOLID in Java",
        why: "OOP is how large Java codebases stay changeable. SOLID is the checklist interviewers use to judge whether your design will survive new requirements.",
        intuition: "Objects bundle data with the behaviour that protects it. Good design means a change in one place does not ripple everywhere; that is what each SOLID letter is guarding against.",
        depth: `
### The four pillars
- **Encapsulation**: private fields, behaviour via methods, so invariants cannot be broken from outside.
- **Abstraction**: depend on *what* something does (interface), not *how*.
- **Inheritance**: "is-a" reuse. Prefer **composition** ("has-a") because inheritance couples child to parent internals.
- **Polymorphism**: the same call runs different code depending on the runtime type (dynamic dispatch). Overloading is compile-time; overriding is run-time.

### SOLID with a backend example
- **S**ingle Responsibility: an §OrderService§ that also sends emails and writes PDFs has three reasons to change. Split them.
- **O**pen/Closed: add a new discount without editing old code by using a §DiscountStrategy§ interface.
- **L**iskov: a subclass must honour the parent's contract. A §ReadOnlyList§ that throws on §add()§ breaks callers.
- **I**nterface Segregation: many small interfaces beat one fat one.
- **D**ependency Inversion: high-level code depends on an interface; the implementation is injected. This is exactly what Spring DI does.

~~~java
interface DiscountPolicy { BigDecimal apply(BigDecimal total); }

class FestiveDiscount implements DiscountPolicy {
    public BigDecimal apply(BigDecimal t) { return t.multiply(new BigDecimal("0.90")); }
}

class CheckoutService {
    private final DiscountPolicy policy;           // depends on abstraction
    CheckoutService(DiscountPolicy policy) { this.policy = policy; }
    BigDecimal total(BigDecimal cart) { return policy.apply(cart); }
}
~~~

### Java specifics worth knowing
- §abstract class§ can hold state and constructors; §interface§ cannot hold instance state but can have §default§ methods.
- §equals()§ and §hashCode()§ must agree, or HashMap/HashSet misbehave.
- §final§ on a class prevents inheritance, on a method prevents overriding, on a variable prevents reassignment (not mutation).`,
        mistakes: [
            "Using inheritance just to reuse code instead of composition.",
            "Memorising SOLID definitions without being able to show a violation in real code.",
            "Making every class implement an interface 'just in case' (over-engineering).",
        ],
        questions: {
            basic: ["Abstract class vs interface?", "Overloading vs overriding?"],
            intermediate: ["Why prefer composition over inheritance?", "What does Liskov Substitution say, with an example of a violation?"],
            advanced: ["How does Dependency Inversion relate to Spring's IoC container?", "Why must you override hashCode when you override equals?"],
            scenario: ["A pricing class has 12 §if/else§ branches for customer types and you must add a 13th every sprint. How do you redesign it?"],
        },
        task: "Take a class from your Order-Shipment project that does more than one job. Sketch how you would split it by responsibility, naming the interfaces. Explain the split aloud.",
        recall: ["Explain each SOLID letter with a Spring example.", "Draw the difference between composition and inheritance."],
    }),

    m({
        id: "hashmap-internals", phase: 1, area: "Java", title: "HashMap: from 'what is a map' to internals",
        why: "HashMap is the single most asked Java internals topic, and it underpins most DSA optimisations.",
        intuition: "A map answers 'given a key, what is the value?'. A phone book sorted by name is slow to update; a HashMap instead computes a bucket number straight from the key, so lookup does not scan.",
        depth: `
### How it works
1. §hashCode()§ of the key is computed and spread (high bits are XORed into low bits) to reduce collisions.
2. The index is §(n - 1) & hash§ where n (the table length) is always a power of two.
3. Each bucket holds a linked list of entries; since Java 8, a bucket with 8+ entries (and table >= 64) is converted to a **red-black tree** so worst-case lookup is O(log n) instead of O(n).
4. §equals()§ decides whether a key already exists in the bucket.

### Resizing
Default capacity 16, load factor 0.75. When size > capacity * 0.75 the table doubles and entries are re-distributed. Resize is O(n), so pre-size with §new HashMap<>(expected / 0.75 + 1)§ when you know the size.

### Collisions
Two different keys landing in one bucket is normal and handled by chaining. Bad §hashCode§ (e.g. always returns 1) degrades the map to a list/tree.

~~~java
Map<String, Integer> freq = new HashMap<>();
for (String w : words) freq.merge(w, 1, Integer::sum);   // counting idiom

class Point {
    final int x, y;
    Point(int x, int y) { this.x = x; this.y = y; }
    @Override public boolean equals(Object o) {
        return o instanceof Point p && p.x == x && p.y == y;
    }
    @Override public int hashCode() { return java.util.Objects.hash(x, y); }
}
~~~

### Related structures
- §LinkedHashMap§: keeps insertion (or access) order; the basis of an LRU cache.
- §TreeMap§: sorted keys via red-black tree, O(log n).
- §ConcurrentHashMap§: thread-safe; Java 8+ locks per bin and uses CAS, not one global lock.
- §Hashtable§ / §Collections.synchronizedMap§: coarse locking, avoid for new code.`,
        mistakes: [
            "Using a mutable object as a key and changing it after insertion: the entry becomes unreachable.",
            "Overriding equals but not hashCode.",
            "Assuming HashMap iteration order is stable or thread-safe.",
        ],
        questions: {
            basic: ["What happens when you put a key that already exists?", "Can a HashMap contain a null key?"],
            intermediate: ["Explain what happens inside put(k, v).", "Why is the table size a power of two?"],
            advanced: ["Why did Java 8 introduce tree bins, and when is a bucket treeified?", "How does ConcurrentHashMap achieve thread safety without locking the whole map?"],
            scenario: ["A production HashMap lookup suddenly became slow after a deployment that added a new key class. What do you check first?"],
        },
        task: "Implement a tiny HashMap in Java (array of linked lists, put/get/remove, resize at 0.75). Then explain every line aloud.",
        recall: ["Draw put() step by step.", "Explain collision, resize and treeification without notes."],
        minutes: 60,
    }),

    m({
        id: "collections-tour", phase: 1, area: "Java", title: "Java Collections: choosing the right structure",
        why: "Picking ArrayList vs LinkedList vs HashSet vs PriorityQueue is a daily decision and a staple interview question.",
        intuition: "Every collection is a different trade-off between lookup speed, insertion speed, ordering and memory.",
        depth: `
| Structure | get/search | add | remove | Notes |
|---|---|---|---|---|
| §ArrayList§ | O(1) by index | O(1) amortised end | O(n) middle | backed by array; resize x1.5 |
| §LinkedList§ | O(n) | O(1) at ends | O(1) at node | poor cache locality; rarely the best choice |
| §HashSet§ / §HashMap§ | O(1) avg | O(1) avg | O(1) avg | unordered, backed by HashMap |
| §LinkedHashSet/Map§ | O(1) | O(1) | O(1) | insertion order |
| §TreeSet/TreeMap§ | O(log n) | O(log n) | O(log n) | sorted, range queries |
| §PriorityQueue§ | peek O(1) | O(log n) | O(log n) | binary heap, not fully sorted |
| §ArrayDeque§ | - | O(1) both ends | O(1) both ends | best stack/queue |

### Rules of thumb
- Default to §ArrayList§, §HashMap§, §HashSet§, §ArrayDeque§.
- Use §Deque<Integer> stack = new ArrayDeque<>()§, not the legacy §Stack§.
- §Arrays.asList§ is fixed-size; §List.of§ is immutable.
- Modifying a list while iterating throws §ConcurrentModificationException§ (fail-fast); use an Iterator's §remove()§ or §removeIf§.
- Comparators: §Comparator.comparingInt(...).thenComparing(...)§. Never subtract ints to compare (overflow).

~~~java
PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> Integer.compare(a[1], b[1]));
Deque<Character> stack = new ArrayDeque<>();
List<Integer> safe = new ArrayList<>(List.of(1, 2, 3));
safe.removeIf(x -> x % 2 == 0);
~~~`,
        mistakes: [
            "Using §LinkedList§ for 'fast insertion' without noticing that finding the position is O(n).",
            "Comparator written as §a - b§ which overflows for large values.",
            "Removing from a list inside a for-each loop.",
        ],
        questions: {
            basic: ["ArrayList vs LinkedList?", "HashSet vs TreeSet?"],
            intermediate: ["How does PriorityQueue order elements, and is iteration sorted?", "What is fail-fast iteration?"],
            advanced: ["How does ArrayList grow and what does that cost?", "Why is ArrayDeque preferred over Stack?"],
            scenario: ["You must return the top 10 scores from a stream of 10 million. Which structure and why?"],
        },
        task: "Solve Top K Frequent Elements twice: once by sorting, once with a size-K PriorityQueue. Compare complexities.",
        recall: ["Recite the complexity table from memory.", "Explain when you would choose TreeMap."],
    }),

    m({
        id: "strings-java", phase: 1, area: "Java", title: "Strings: immutability, pool and StringBuilder",
        why: "String questions test whether you know Java memory behaviour and avoid O(n^2) traps.",
        intuition: "A Java String never changes after creation. Every 'modification' creates a new object, which is why sharing and caching Strings is safe.",
        depth: `
- **Immutability** gives thread safety, safe use as HashMap keys, a cached hashCode and security (e.g. file paths cannot be altered after validation).
- **String pool**: literals are interned; §"a" == "a"§ is true, but §new String("a") == "a"§ is false. Always compare with §equals()§.
- **§StringBuilder§** is mutable and not thread-safe; **§StringBuffer§** is synchronised (rarely needed).
- Concatenating in a loop with §+§ creates a new String each iteration: O(n^2). Use §StringBuilder§.
- §substring§ copies in modern Java (O(k)).
- Convert to char array for in-place algorithms: §char[] c = s.toCharArray();§.

~~~java
String reverse(String s) {
    StringBuilder sb = new StringBuilder(s.length());
    for (int i = s.length() - 1; i >= 0; i--) sb.append(s.charAt(i));
    return sb.toString();
}
boolean isAnagram(String a, String b) {
    if (a.length() != b.length()) return false;
    int[] cnt = new int[26];
    for (char ch : a.toCharArray()) cnt[ch - 'a']++;
    for (char ch : b.toCharArray()) if (--cnt[ch - 'a'] < 0) return false;
    return true;
}
~~~`,
        mistakes: ["Comparing strings with §==§.", "Concatenating inside loops.", "Forgetting that §char§ arithmetic yields §int§."],
        questions: {
            basic: ["Why is String immutable?", "== vs equals() for Strings?"],
            intermediate: ["What does intern() do?", "StringBuilder vs StringBuffer?"],
            advanced: ["How do immutable Strings help HashMap performance?", "What happens to the string pool in memory (heap vs permgen)?"],
            scenario: ["A report endpoint builds a 5 MB string via += and gets slow. Diagnose and fix."],
        },
        task: "Solve Valid Anagram and Longest Common Prefix using a counter array and StringBuilder respectively.",
        recall: ["List three benefits of String immutability.", "Explain the string pool aloud."],
        minutes: 30,
    }),

    m({
        id: "sql-basics", phase: 1, area: "SQL", title: "SQL fundamentals: SELECT, joins, grouping",
        why: "Almost every backend interview has a SQL round, and many production bugs are bad joins or missing indexes.",
        intuition: "A table is a set of rows. SQL describes the result you want (declarative); the database plans how to compute it.",
        depth: `
### Logical order of evaluation
§FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT§. That is why you cannot use a SELECT alias in WHERE.

### Joins
- §INNER JOIN§: only matching rows.
- §LEFT JOIN§: all left rows, NULLs when no match (use it to find 'customers with no orders': §WHERE o.id IS NULL§).
- §RIGHT§ is just mirrored LEFT; §FULL OUTER§ keeps both sides; §CROSS§ is every pair.

### Grouping
- §WHERE§ filters rows before grouping, §HAVING§ filters groups after.
- Every non-aggregated column in SELECT must appear in GROUP BY.
- §COUNT(*)§ counts rows, §COUNT(col)§ ignores NULLs.

~~~sql
-- Customers with more than 3 orders in the last 30 days, with total spend
SELECT c.id, c.name, COUNT(o.id) AS orders, SUM(o.amount) AS spend
FROM customers c
JOIN orders o ON o.customer_id = c.id
WHERE o.created_at >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY c.id, c.name
HAVING COUNT(o.id) > 3
ORDER BY spend DESC;

-- Customers who never ordered
SELECT c.* FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.id IS NULL;
~~~

### NULL rules
NULL = NULL is not true; use §IS NULL§. §NOT IN§ with a NULL in the list returns no rows; prefer §NOT EXISTS§.`,
        mistakes: ["Putting a filter on the right table in WHERE after a LEFT JOIN, turning it into an INNER JOIN (move it to ON).", "SELECT * in production queries.", "Using §NOT IN§ with nullable subquery results."],
        questions: {
            basic: ["INNER vs LEFT JOIN?", "WHERE vs HAVING?"],
            intermediate: ["Find the second highest salary.", "Delete duplicate rows keeping one."],
            advanced: ["What is the logical order of SQL execution?", "NOT IN vs NOT EXISTS with NULLs?"],
            scenario: ["Report of 'orders with no shipment' is returning too many rows after a join. How do you debug?"],
        },
        task: "Using your own Order-Shipment schema, write: orders per customer, customers with no orders, and the latest order per customer.",
        recall: ["Explain the logical evaluation order.", "Explain when a LEFT JOIN behaves like an INNER JOIN."],
    }),

    m({
        id: "git-workflow", phase: 1, area: "Tools", title: "Git and pull-request workflow",
        why: "Interviewers expect a mid-level engineer to branch, rebase, resolve conflicts and recover from mistakes without panic.",
        intuition: "Git stores snapshots as a graph of commits; branches are just movable labels on that graph.",
        depth: `
- **Branching**: feature branches off §main§; small PRs with one purpose.
- **merge vs rebase**: merge keeps history and adds a merge commit; rebase replays your commits on top of the target for a linear history. Never rebase shared/public branches.
- **Undo toolkit**: §git restore§ (discard changes), §git reset --soft/--mixed/--hard§, §git revert <sha>§ (safe on shared branches), §git reflog§ (recover 'lost' commits), §git stash§.
- **Conflict**: Git marks both versions; you edit, §git add§, then continue the merge/rebase.
- **Good commits**: one logical change, imperative message ('Add idempotency key to order API').
- **PR hygiene**: describe why, link the ticket, include test evidence, keep it reviewable (< ~400 lines).
- **cherry-pick** moves one commit; **bisect** finds the commit that introduced a bug.`,
        mistakes: ["Force-pushing to a shared branch.", "Huge commits mixing refactors and features.", "Using reset --hard without checking reflog first."],
        questions: {
            basic: ["merge vs rebase?", "What is a detached HEAD?"],
            intermediate: ["How do you undo a pushed commit safely?", "What does git reflog do?"],
            advanced: ["When would you squash merge versus a merge commit?", "Explain how git bisect works."],
            scenario: ["You committed a secret to a public branch. What are your steps?"],
        },
        task: "Create a throwaway repo, make a conflict between two branches, resolve it with both merge and rebase, then recover a 'lost' commit via reflog.",
        recall: ["Explain reset vs revert aloud.", "Describe your PR checklist."],
        minutes: 30,
    }),

    m({
        id: "interview-communication", phase: 1, area: "Communication", title: "Thinking aloud and communicating in interviews",
        why: "Many rejections happen to people who can solve the problem but cannot show their reasoning.",
        intuition: "An interviewer cannot read your mind. They hire the engineer whose thinking they can follow, challenge and trust.",
        depth: `
### A repeatable speaking structure for coding rounds
1. **Clarify** (30 s): inputs, sizes, duplicates, edge cases, expected output.
2. **Examples**: walk one small example; add an edge case.
3. **Brute force** + complexity, even if you know better.
4. **Optimise**: name the bottleneck and the idea that removes it.
5. **Confirm** the approach with the interviewer before coding.
6. **Code** while narrating intent, not syntax ("I use a map from value to index so lookup is O(1)").
7. **Test** with your example and an edge case; fix bugs calmly.
8. **Summarise** time/space and possible improvements.

### When you are stuck
Say what you know, what you tried and what is blocking you. Ask for a hint as a collaborator, not a defeat. Silence for two minutes is the worst option.

### Daily 10-minute speaking drill
Record yourself explaining the day's concept in 90 seconds. Listen for filler words, rambling and missing structure. Re-record once.

### Phrases that help
- "Let me restate the problem to confirm I understand."
- "The brute force is O(n^2); the repeated work is X, so I can use Y."
- "I have two options; I would choose A because of this trade-off."
- "Let me trace through an example to verify."`,
        mistakes: ["Starting to code before confirming the approach.", "Explaining syntax rather than intent.", "Going silent when stuck."],
        questions: {
            basic: ["Tell me about yourself (90 seconds).", "How do you approach a problem you have never seen?"],
            intermediate: ["Explain your last project's architecture in 3 minutes.", "How do you handle an interviewer's hint?"],
            advanced: ["Walk me through how you would explain a trade-off to a non-technical stakeholder.", "How do you handle a wrong answer mid-interview?"],
            scenario: ["You realise halfway through coding that your approach is wrong. What do you do?"],
        },
        task: "Record a 90-second 'Tell me about yourself' and a 2-minute explanation of the HashMap put() flow. Listen back and write down three fixes.",
        recall: ["Recite the 8-step coding-round structure."],
        minutes: 30,
    }),
];
