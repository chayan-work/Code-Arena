import { buildTopic } from "./schema";

export const topics = [
    buildTopic({
        id: "case-study-url-shortener",
        module: "case-studies-hld",
        order: 1401,
        title: "Case Study: URL Shortener (TinyURL / bit.ly)",
        track: "Case Study",
        prerequisites: ["capacity-estimation", "databases-sql-vs-nosql", "caching-strategies", "load-balancing"],
        relatedTopics: ["case-study-pastebin", "consistency-cap-theorem"],
        estimatedMinutes: 50,
        theory: {
            definition: `Design a service that takes a long URL and returns a short alias (e.g. \`short.ly/aZ9kQ\`) which, when visited, redirects the browser to the original long URL.

This is the canonical first system-design interview problem. It forces you through every layer — requirements, capacity math, ID generation, storage, caching, redirect performance — with a small enough surface area to actually finish in 45 minutes.`,
            whyItExists: `This case study is worth studying not because URL shortening itself is hard, but because it's the smallest possible system that legitimately requires you to reason about a handful of core concerns at once:

- **Unique ID generation at scale**, without a single point of coordination.
- **Read-vs-write ratio** — this system is read-heavy, since a link is created once and clicked thousands of times.
- **Redirect strategy** — choosing the right HTTP status code and cache strategy for performance.

It's the "hello world" of HLD interviews for exactly that reason.`,
            coreConcepts: [
                "**Functional requirements**: shorten a long URL, redirect a short URL to the original, optionally support custom aliases and expiration.",
                "**Non-functional requirements**: extremely read-heavy (100:1 read:write is typical), redirects must be low-latency, links must not collide, and high availability matters more than strong consistency.",
                "**Capacity estimation**: back-of-envelope math on writes/sec, reads/sec, and storage over 5 years drives every downstream decision, like which database to use and how much to cache.",
                "**ID generation strategies**: base62 encoding of an auto-incrementing counter, a pre-generated key pool (`Key Generation Service`), or hashing the long URL — each with different collision and coordination trade-offs.",
                "**Redirect mechanics**: `HTTP 301` (permanent) vs `302` (temporary) redirect — this single choice trades browser-side caching (fewer hits to your server, but you lose click analytics) against always hitting your server (full analytics, more load)."
            ],
            howItWorks: `A typical solution walks through the same steps every time:

1. **Clarify requirements and scale.** For example, 100M new URLs/month with a 100:1 read:write ratio.
2. **Estimate capacity.** Roughly 40 writes/sec average and 4,000 reads/sec average (with peak multipliers). At about 500 bytes per record, 5 years of data is only a few hundred GB — small enough that a single well-indexed database plus caching handles it.
3. **Design the write path.** \`POST /shorten {longUrl}\` generates a unique short key, stores \`{shortKey, longUrl, createdAt, expiresAt}\`, and returns the short URL.
4. **Design the read path.** \`GET /{shortKey}\` looks up \`longUrl\` (cache first, then the database) and returns an HTTP redirect.
5. **Choose an ID generation strategy** that avoids a central bottleneck at write time.
6. **Add caching and edge delivery.** Put a cache in front of the now read-heavy lookup table, and a CDN/edge layer for the redirect itself where possible.`,
            internalMechanics: `The most interesting internal decision is ID generation.

Naively auto-incrementing an integer primary key and base62-encoding it (\`0-9a-zA-Z\`, 62 symbols) gives a 6-7 character code that maps 1:1 to a global counter. This is simple, but a single auto-increment counter becomes a write bottleneck and a single point of contention across the whole fleet.

Production designs instead use a **Key Generation Service (KGS)**: a separate service pre-generates and stores millions of unique, unused base62 keys in batches. When an app server needs a new key, it fetches an unused batch (e.g. 1,000 keys) from the KGS and hands them out locally without any additional coordination, marking them used in bulk later.

This turns "generate a globally unique key" from a per-request coordination problem into an infrequent batch-fetch problem.`,
            analogy: "Coat check at a large venue: instead of a single clerk handing out ticket numbers one at a time to a huge line (the bottleneck of a single auto-increment counter), the venue pre-prints ten booklets of 1,000 sequential tickets and gives one whole booklet to each of ten clerks, who then hand out tickets locally with zero coordination between them."
        },
        mentalModel: "Every HLD case study interview is really testing one thing: can you notice which single characteristic of the workload (here: overwhelmingly read-heavy, write-once) should drive every other decision — caching, redirect code choice, even which database to pick — instead of treating reads and writes as symmetric.",
        examples: {
            realWorld: ["bit.ly, TinyURL, and t.co (Twitter's link shortener) are all production instances of exactly this design, with click analytics layered on top of the redirect path."],
            code: {
                language: "java",
                snippet: "@RestController\nclass UrlShortenerController {\n    private final KeyGenerationService keyService;\n    private final UrlRepository repository; // e.g. backed by a key-value or SQL store\n    private final Cache<String, String> cache; // shortKey -> longUrl\n\n    @PostMapping(\"/shorten\")\n    ShortenResponse shorten(@RequestBody ShortenRequest req) {\n        String key = keyService.nextKey(); // pre-generated, base62, no coordination needed\n        repository.save(key, req.longUrl(), req.expiresAt());\n        return new ShortenResponse(\"https://short.ly/\" + key);\n    }\n\n    @GetMapping(\"/{key}\")\n    ResponseEntity<Void> redirect(@PathVariable String key) {\n        String longUrl = cache.get(key);\n        if (longUrl == null) {\n            longUrl = repository.findLongUrl(key)\n                .orElseThrow(() -> new NotFoundException(key));\n            cache.put(key, longUrl, Duration.ofHours(24));\n        }\n        return ResponseEntity.status(HttpStatus.FOUND) // 302: keep hitting our server for click analytics\n            .location(URI.create(longUrl)).build();\n    }\n}",
                explanation: "The write path (`/shorten`) never coordinates a shared counter — it just asks the pre-generated `KeyGenerationService` for the next locally-available key. The read path (`/{key}`) is cache-first because this endpoint is called far more often than it's written, and uses a 302 redirect (not 301) specifically so every click keeps hitting the server for analytics, trading a small amount of browser caching efficiency for visibility into usage."
            }
        },
        diagram: {
            kind: "flowchart",
            mermaid: "flowchart TD\n    Client -->|POST /shorten| LB[Load Balancer]\n    Client -->|GET /shortKey| LB\n    LB --> App[App Server]\n    App -->|write| KGS[Key Generation Service]\n    App -->|read shortKey to longUrl| Cache[(Redis Cache)]\n    Cache -->|miss| DB[(URL Database)]\n    DB --> Cache\n    App -->|302 redirect| Client",
            caption: "Write path fetches a pre-generated key with no shared-counter bottleneck; read path is cache-first because traffic is overwhelmingly reads."
        },
        application: {
            whenToUse: ["As a warm-up interview problem to demonstrate you can move through requirements -> estimation -> API -> data model -> scaling -> trade-offs within time, before tackling a harder case study.", "As a template for any 'write a record once, read it many times by a short key' system (short links, invite codes, discount codes)."],
            whenNotToUse: ["Don't over-engineer this into a multi-region, strongly-consistent, exactly-once system in an interview unless asked — the interviewer is testing structured reasoning under a read-heavy workload, not distributed-consensus depth."],
            comparisons: [
                { vs: "Pastebin", note: "Structurally almost identical (short key -> stored content), except Pastebin stores and serves the content itself instead of redirecting, so storage size per entry matters far more and there's no HTTP redirect status code decision." },
                { vs: "Auto-increment + base62 (no KGS)", note: "Simpler to reason about, but the single counter becomes a write bottleneck and single point of failure at scale — acceptable to mention as a first pass, but you should proactively propose the Key Generation Service as the scaled-up version." }
            ],
            advantages: ["Pre-generated key batches (KGS) eliminate write-time coordination entirely.", "Read-heavy caching gives sub-millisecond redirects for the overwhelming majority of traffic.", "The whole system is small enough in storage terms (a few hundred GB over years) that it doesn't need sharding for a long time."],
            disadvantages: ["A poorly chosen redirect code (301 cached by browsers) makes click analytics unreliable since the browser stops hitting your server at all.", "If the KGS itself isn't replicated, it becomes a single point of failure for all new link creation, even though reads keep working.", "Custom aliases (user-chosen short codes) reintroduce a uniqueness-check bottleneck the KGS approach was designed to avoid."],
            tradeoffs: ["301 vs 302 redirect: 301 is faster for repeat visitors (browser caches it, never calls your server again) but destroys your ability to count every click; 302 always hits your server, giving accurate analytics at the cost of some latency and load.", "SQL vs NoSQL for the mapping table: a simple key-value access pattern (get longUrl by shortKey) fits a NoSQL store's strengths, but SQL is equally fine at this data volume and adds easy uniqueness constraints."],
            commonMistakes: [
                "Jumping straight to 'use a hash of the URL' for the short key without addressing hash collisions and without discussing the write-coordination problem at all.",
                "Never mentioning capacity estimation, so the interviewer can't tell if the candidate understands the actual scale being designed for.",
                "Choosing 301 redirects without realizing it silently disables server-side click tracking.",
                "Designing a fully sharded, multi-region, strongly-consistent system for a problem whose real constraint is 'read-heavy and eventually-consistent is fine' — over-engineering relative to the stated requirements."
            ]
        },
        practice: {
            think: "Before designing anything, write down the read:write ratio and what happens if two users request a short link for the same long URL at the same moment — does your ID generation strategy handle concurrent writes without any shared point of coordination?",
            attempt: "Extend the design to support custom aliases (a user can request `short.ly/my-brand` instead of a random key) and link expiration, without reintroducing a global bottleneck on every write.",
            hint: "A custom alias is a uniqueness check against the same table the KGS-issued keys live in — you can't avoid checking, but you can localize the check to a single fast lookup (indexed on shortKey) rather than serializing all writes through one counter. Expiration can be a `expiresAt` column checked lazily on read plus a background sweep job.",
            solution: "For custom aliases: attempt an `INSERT ... WHERE NOT EXISTS` (or rely on a unique index and catch the constraint-violation exception) against the shortKey column — this is a single indexed lookup per request, not a global serialization point, so it scales independently of the KGS path. For expiration: store `expiresAt` on each record; the read path checks it and treats an expired key as a 404 (with the record cleaned up lazily or via a periodic background job), avoiding the need to synchronously delete records the moment they expire.",
            explanation: "Both extensions preserve the core design principle: never introduce a single shared counter or lock that every request must pass through. A unique index turns 'is this alias taken' into a normal indexed database operation that scales horizontally with the database itself, and lazy expiration avoids needing a perfectly-timed distributed job to enforce expiry."
        },
        interviewQuestions: {
            beginner: ["What are the functional and non-functional requirements for a URL shortener?", "Why is this system read-heavy, and why does that matter for the design?", "What does base62 encoding mean and why 62 symbols specifically?"],
            intermediate: ["Compare auto-increment+base62, a Key Generation Service, and hashing the long URL as ID generation strategies.", "Why would you choose a 302 redirect over a 301 for this system?", "Where would you put caching in this design, and what would you cache?"],
            advanced: ["How would you scale the Key Generation Service itself so it isn't a single point of failure?", "How would you support analytics (click counts, geography) without slowing down the redirect path?", "How would you shard the URL mapping table once it outgrows a single database, and what does that do to your caching layer?"],
            followUps: ["What happens if the same long URL is submitted twice — do you return the same short key or generate a new one, and why?", "How would your capacity estimate change if this were an internal link shortener for a company of 500 employees instead of a public product?"]
        },
        videos: [{ title: "System Design: URL Shortener -- Introduction", creator: "LucidProgramming", url: "https://www.youtube.com/watch?v=_ANBR698D7c" }],
        revisionCheatSheet: [
            "Read:write ratio is the single fact that should drive most design decisions here — cache aggressively, optimize the read path.",
            "ID generation: prefer a pre-generated Key Generation Service over a single auto-increment counter to avoid a write bottleneck.",
            "302 redirect = accurate click analytics, hits your server every time; 301 = browser-cached, faster repeat visits, but you lose visibility.",
            "Custom aliases and expiration are common follow-ups — solve them with an indexed uniqueness check and lazy expiry, not a global lock.",
            "Always state capacity estimates out loud before designing components."
        ],
        assessment: {
            questions: [
                { q: "Why is a single auto-incrementing counter a problem for ID generation at scale?", options: ["It produces IDs that are too short", "It becomes a write-time coordination bottleneck and single point of contention", "It can't be encoded in base62", "It uses too much storage"], correctIndex: 1, explanation: "Every write must serialize through the same counter, which becomes a bottleneck and single point of failure as write throughput grows — this is exactly what a Key Generation Service avoids by pre-issuing batches of keys." },
                { q: "What is the main trade-off between a 301 and a 302 redirect for this system?", options: ["301 is more secure", "302 always hits your server (accurate analytics, more load); 301 is browser-cached (less load, but no analytics on repeat visits)", "There is no meaningful difference", "301 requires HTTPS and 302 does not"], correctIndex: 1, explanation: "Browsers cache 301 (permanent) redirects and may never re-request your server for that link again, while 302 (temporary) is re-checked every time, preserving click tracking at the cost of extra server hits." },
                { q: "What does a Key Generation Service (KGS) fundamentally change about ID generation?", options: ["It makes IDs longer", "It turns a per-request coordination problem into an infrequent batch-fetch problem", "It removes the need for a database entirely", "It guarantees strong consistency across regions"], correctIndex: 1, explanation: "App servers fetch a batch of pre-generated unique keys occasionally instead of coordinating on every single write, eliminating the shared-counter bottleneck." },
                { q: "Why does this system's read-heavy nature justify aggressive caching?", options: ["Because writes are more important than reads", "Because the same short key is looked up far more often than it's created, so caching the lookup removes the overwhelming majority of database load", "Because caching is required for HTTP redirects to work", "Because the database can't handle any reads at all"], correctIndex: 1, explanation: "With a read:write ratio like 100:1, caching the read path (shortKey -> longUrl) removes almost all load from the database, which only needs to handle the much rarer writes directly." }
            ]
        }
    })
];
