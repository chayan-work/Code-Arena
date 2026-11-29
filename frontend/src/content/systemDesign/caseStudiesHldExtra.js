import { buildTopic } from "./schema";

export const topics = [
    buildTopic({
        id: "case-study-pastebin",
        module: "case-studies-hld",
        order: 1402,
        title: "Case Study: Pastebin",
        track: "Case Study",
        difficulty: "Easy",
        prerequisites: ["case-study-url-shortener", "object-storage", "caching-strategies"],
        relatedTopics: ["case-study-url-shortener", "case-study-file-storage", "capacity-estimation"],
        estimatedMinutes: 40,
        theory: {
            definition: `Design a service where a user pastes a block of text — a code snippet, a log, a config file — and receives a unique short URL.

Visiting that URL renders the raw pasted content back to any viewer, optionally with syntax highlighting and an expiration time, instead of redirecting them anywhere else.`,
            whyItExists: `Pastebin is deliberately assigned right after **URL Shortener** because it reuses the exact same short-key generation skeleton while forcing one genuinely new decision: the payload itself is now a variable-size blob of content, not a fixed handful of bytes.

That single change ripples into storage architecture, caching strategy, and even what a "read" means (render content, not redirect). It teaches you to recognize when a familiar pattern needs to be extended rather than reused unchanged.`,
            coreConcepts: [
                "**Functional requirements**: create a paste (optionally with a language tag for syntax highlighting), retrieve a paste by its key, and support optional expiration (\"burn after reading\" or a fixed TTL).",
                "**Non-functional requirements**: still read-heavy like URL Shortener, but paste size now varies from a few bytes to several megabytes, unlike a URL's near-constant payload size.",
                "**Short-key generation** is identical to URL Shortener: reuse a `Key Generation Service` issuing pre-generated base62 keys in batches, avoiding a single shared write-time counter.",
                "**Size-threshold storage split**: small pastes are stored inline in the database row for a single round trip; large pastes are stored in object storage with only a pointer kept in the row.",
                "**Read-heavy caching** of popular pastes, whose popularity follows a power law — a paste shared on a forum or in a chat gets a hugely disproportionate share of all reads."
            ],
            howItWorks: `A typical solution walks through the same steps every time:

1. **Clarify requirements.** Is there a max paste size? Is syntax highlighting required? Is "burn after reading" in scope?
2. **Estimate capacity.** Paste sizes vary wildly, so estimate an average (say 10KB) and a retention window (say 6 months). At 1M new pastes/day, that's roughly a few TB/year — orders of magnitude more storage than URL Shortener's few-hundred-GB estimate, which is exactly why storage tiering matters here and didn't there.
3. **Design the write path.** \`POST /paste {content, language, expiresAt}\` fetches a key from the same Key Generation Service as URL Shortener, decides inline vs object storage based on content size, and persists metadata (key, size, language, expiresAt, and either the inline content or an object-storage pointer).
4. **Design the read path.** \`GET /{key}\` is a cache-first lookup. If the paste is inline, it's returned directly from cache/DB; if it's in object storage, either the app server streams it or — better — issues the client a redirect to a pre-signed object-storage URL so bytes never transit the app tier.
5. **Handle expiration.** Check it lazily on read (treat an expired key as 404) plus run a periodic background sweep to reclaim storage.`,
            internalMechanics: `The one interesting decision is the **size-threshold storage split**.

Every relational database can technically store a large \`TEXT\`/\`BLOB\` column, but a hot table containing rows of wildly different sizes has real costs: giant rows consume disproportionate buffer-pool/page-cache space relative to how often they're actually read, and writes to a table mixing tiny and huge rows slow down replication and backups.

The fix is a threshold (say 10-50KB): pastes under it are stored inline in the row, so a read is one indexed lookup with zero extra network hops. Pastes over it are stored as an object in a dedicated blob store, with the database row holding only a size and a pointer key.

This is precisely the same "hot metadata vs bulk bytes" split that a full file-storage system (see the Dropbox-style design) generalizes with chunking and content-hash dedup — Pastebin is the simplest possible version of that idea, with exactly one size cutoff and no chunking at all.`,
            analogy: "Like a post office that hand-delivers postcards directly (small pastes, inline in the row) but for anything box-sized just hands the recipient a claim ticket to pick up at the warehouse dock (object storage) instead of carrying every box on the delivery route."
        },
        mentalModel: "The one design fork Pastebin adds on top of URL Shortener is 'what happens when the payload itself is heavy and variable-sized instead of a fixed few bytes' — every downstream decision (storage tier, whether a CDN can help, how caching behaves) flows from the size of what you're storing, not just how often it's requested.",
        examples: {
            realWorld: ["pastebin.com, GitHub Gist, and dpaste are production instances of this design; Gist additionally versions every paste's content on edit, which a basic pastebin does not."],
            code: {
                language: "java",
                snippet: "@RestController\nclass PasteController {\n    private static final int INLINE_THRESHOLD_BYTES = 10_000;\n    private final KeyGenerationService keyService;\n    private final PasteRepository repository;\n    private final ObjectStorageClient blobStore;\n    private final Cache<String, String> cache;\n\n    @PostMapping(\"/paste\")\n    PasteResponse create(@RequestBody PasteRequest req) {\n        String key = keyService.nextKey();\n        byte[] content = req.content().getBytes(StandardCharsets.UTF_8);\n        if (content.length <= INLINE_THRESHOLD_BYTES) {\n            repository.saveInline(key, req.content(), req.language(), req.expiresAt());\n        } else {\n            String blobKey = blobStore.put(key, content);\n            repository.savePointer(key, blobKey, content.length, req.language(), req.expiresAt());\n        }\n        return new PasteResponse(\"https://paste.ly/\" + key);\n    }\n\n    @GetMapping(\"/{key}\")\n    ResponseEntity<String> read(@PathVariable String key) {\n        String content = cache.get(key);\n        if (content == null) {\n            Paste paste = repository.find(key).orElseThrow(() -> new NotFoundException(key));\n            if (paste.isExpired()) throw new NotFoundException(key);\n            content = paste.isInline() ? paste.inlineContent() : blobStore.get(paste.blobKey());\n            cache.put(key, content, Duration.ofHours(6));\n        }\n        return ResponseEntity.ok(content);\n    }\n}",
                explanation: "The write path decides, purely based on payload size, whether to store content inline in the row (single round trip on read) or as a blob with only a pointer kept in the database (keeps the hot table small). The read path is cache-first exactly like URL Shortener, because paste reads vastly outnumber writes, but unlike URL Shortener it must also branch on where the content actually lives before it can return anything."
            }
        },
        diagram: {
            kind: "flowchart",
            mermaid: "flowchart TD\n    Client -->|POST /paste| LB[Load Balancer]\n    Client -->|GET /key| LB\n    LB --> App[App Server]\n    App -->|write key| KGS[Key Generation Service]\n    App -->|size <= threshold| DB[(Paste DB - inline)]\n    App -->|size > threshold| Blob[(Object Storage)]\n    App -->|read| Cache[(Redis Cache)]\n    Cache -->|miss| DB\n    Cache -->|miss, pointer| Blob",
            caption: "Write path branches on payload size into an inline DB row or an object-storage blob with a pointer; read path is cache-first because pastes are read far more often than written."
        },
        application: {
            whenToUse: ["As a natural follow-up to URL Shortener in an interview to show you can extend a known pattern instead of just repeating it.", "As a template for any 'user submits variable-size content, gets back a shareable key' system (shared logs, code snippets, one-time secrets)."],
            whenNotToUse: ["Don't design full versioning, real-time collaborative editing, or access-control sharing here — those belong to a fuller document/file system, not this scoped-down case study."],
            comparisons: [
                { vs: "URL Shortener", note: "Structurally almost identical (short key -> stored content, same Key Generation Service), except Pastebin stores and serves the content itself instead of redirecting, so storage size per entry drives real design decisions that URL Shortener never has to make." },
                { vs: "File Storage (Dropbox-style)", note: "Pastebin's inline-vs-object-storage threshold is the simplest possible version of the metadata/blob split that a full file-sync system generalizes with chunking and content-hash deduplication across many versions of many files." }
            ],
            advantages: ["Reuses a proven, uncoordinated ID-generation approach instead of reinventing one.", "Size-based storage tiering keeps the hot database small and fast regardless of how large individual pastes get.", "Caching absorbs the power-law read pattern where a small number of pastes account for most traffic."],
            disadvantages: ["'Burn after reading' complicates caching — the cache must respect deletion after first read, or a cached copy could be served after the canonical copy is gone.", "Large pastes still cost real bandwidth even when served from object storage instead of the app tier.", "Syntax highlighting done server-side at write time adds write latency; done client-side it's cheaper to write but repeats the work on every view."],
            tradeoffs: ["Inline threshold too high bloats the hot table with oversized rows; too low pushes even medium-size pastes through an extra object-storage network hop on every read.", "Lazy expiration (checked on read) is simple but leaves expired rows occupying storage until a background sweep runs; eager expiration needs a precisely-timed job that adds operational complexity for little benefit."],
            commonMistakes: [
                "Storing every paste inline in the SQL row regardless of size, which is the single most common mistake candidates make on this problem.",
                "Forgetting to design expiration/TTL cleanup at all, treating pastes as permanent by default.",
                "Missing the race condition in 'burn after reading': two concurrent reads of the same key can both succeed unless the read-and-delete is atomic (e.g. a conditional UPDATE marking it consumed).",
                "Assuming the same caching strategy that worked for URL Shortener applies uniformly here, without accounting for wildly different paste sizes."
            ]
        },
        practice: {
            think: "Before designing 'burn after reading,' write down what happens if two requests for the same key arrive at nearly the same instant — does your design guarantee exactly one of them sees the content and the other sees 404, or can both succeed?",
            attempt: "Extend the design to support 'burn after reading' (a paste is deleted after its first successful view) and server-side syntax highlighting computed once and cached, without introducing a race condition or redoing highlighting on every view.",
            hint: "Burn-after-reading needs an atomic read-and-mark operation — a conditional UPDATE that flips a 'consumed' flag from false to true and returns the content only if the flag was false, so only one concurrent request can win. Syntax highlighting can be computed once at write time (or lazily on first read) and cached alongside the inline content or blob pointer, keyed by the paste's language tag.",
            solution: "For burn-after-reading: run `UPDATE pastes SET consumed = true WHERE key = ? AND consumed = false` and only return the content if the update affected exactly one row; any other concurrent request sees zero rows affected and returns 404, giving exactly-once-read semantics without a separate lock. For highlighting: add a `highlightedHtml` column computed once (either at write time synchronously for small pastes, or asynchronously via a background job for large ones) and served straight from cache thereafter, instead of re-running a highlighter on every view.",
            explanation: "Both extensions follow the same principle as URL Shortener's custom-alias extension: turn a concurrency-sensitive operation into a single atomic, indexed database operation rather than adding an explicit lock, and do expensive work once instead of repeating it on the hot read path."
        },
        interviewQuestions: {
            beginner: ["How does Pastebin's design differ from URL Shortener's given they share the same key-generation approach?", "Why does paste size (not just read frequency) matter for this system's storage design?", "What does it mean for a paste to be stored 'inline' versus in object storage?"],
            intermediate: ["How would you choose the inline-vs-object-storage size threshold, and what happens if you set it too high or too low?", "How would you implement 'burn after reading' without a race condition?", "Where would you compute syntax highlighting, and when should it happen relative to write and read?"],
            advanced: ["How would this design change if pastes needed to support edit history like GitHub Gist?", "How would you shard the paste metadata table once storage volume outgrows a single database, and how does that interact with the object-storage tier?", "How would you prevent abuse (e.g. someone using Pastebin as free unlimited file hosting) without hurting legitimate small pastes?"],
            followUps: ["If a paste is requested from object storage thousands of times a minute, how would you avoid the app server becoming a bandwidth bottleneck?", "How would your capacity estimate change if average paste size were 50KB instead of 10KB?"]
        },
        videos: [{ title: "System Design: Pastebin", creator: "System Design Fight Club", url: "https://www.youtube.com/watch?v=9wAj-5IMdyU" }],
        revisionCheatSheet: [
            "Reuse URL Shortener's Key Generation Service for short keys — don't reinvent ID generation here.",
            "The one new decision: size-threshold storage split — inline in the DB row for small pastes, object storage with a pointer for large ones.",
            "Burn-after-reading needs an atomic conditional update (read-and-mark in one operation), not a separate check-then-delete.",
            "Cache aggressively; paste popularity follows a power law just like URL Shortener's read traffic.",
            "Lazy expiration (checked on read, swept periodically) avoids needing a perfectly-timed deletion job."
        ],
        assessment: {
            questions: [
                { q: "What is the main new design decision Pastebin introduces on top of URL Shortener's design?", options: ["A different ID generation strategy", "Where to store variable, potentially large content bodies (inline vs object storage)", "The need for a load balancer", "A requirement for strong consistency"], correctIndex: 1, explanation: "URL Shortener stores a near-constant-size long URL; Pastebin must store and serve arbitrarily large content, which forces a storage-tiering decision URL Shortener never needed." },
                { q: "Why might storing every paste inline in a single database row regardless of size be a mistake?", options: ["It makes reads faster", "It requires more ID generation capacity", "Oversized rows in a hot table disproportionately consume buffer-pool/cache space and slow replication and backups", "SQL databases cannot store text at all"], correctIndex: 2, explanation: "A table mixing tiny and huge rows makes the whole table's operational characteristics worse; splitting large content into object storage keeps the metadata table small and fast." },
                { q: "How should 'burn after reading' be implemented to avoid a race condition under concurrent requests?", options: ["Check if the paste exists, then delete it in a separate step", "Use an atomic conditional update that flips a consumed flag only if it was previously false, in one operation", "Rely on the cache to expire the entry after one read", "It cannot be implemented correctly with a relational database"], correctIndex: 1, explanation: "A check-then-delete sequence is a classic race condition — two concurrent reads can both pass the check before either deletes. An atomic conditional update ensures only one request can successfully flip the flag." },
                { q: "Why does caching still matter for Pastebin even though payload sizes vary widely, unlike URL Shortener?", options: ["Caching only matters for small, fixed-size payloads", "Paste popularity follows a power law, so a small number of pastes still account for most read traffic", "Object storage cannot be read directly", "Caching is unnecessary once object storage is introduced"], correctIndex: 1, explanation: "Just like URL Shortener's read-heavy workload, a handful of popular pastes (e.g. shared widely on social media) receive a disproportionate share of reads, so caching still removes the bulk of load regardless of individual paste size." }
            ]
        }
    }),
    buildTopic({
        id: "case-study-chat-application",
        module: "case-studies-hld",
        order: 1403,
        title: "Case Study: Chat Application (WhatsApp-style)",
        track: "Case Study",
        difficulty: "Hard",
        prerequisites: ["idempotency", "distributed-systems-fundamentals", "load-balancing", "messaging-event-driven"],
        relatedTopics: ["case-study-notification-system", "distributed-locks", "consistency-cap-theorem"],
        estimatedMinutes: 55,
        theory: {
            definition: `Design a real-time one-to-one and group messaging system (WhatsApp/Messenger-style): clients maintain persistent connections so messages are delivered instantly when the recipient is online, queued and pushed when they're offline, ordered correctly per conversation, and synced consistently across a user's multiple devices.`,
            whyItExists: `Every other case study in this track is built on stateless request/response HTTP, where any server instance can handle any request. Chat breaks that assumption completely: a client's live connection is pinned to one specific server for its entire session, which changes what "scaling out" even means.

This case study exists specifically to teach that a **stateful connection layer** is a fundamentally different scaling problem from a stateless API layer, on top of at-least-once delivery and per-conversation ordering.`,
            coreConcepts: [
                "**Functional requirements**: 1:1 and group messaging, delivery status (sent/delivered/read), online/offline presence, offline push notification, and message history synced across a user's multiple devices.",
                "**Non-functional requirements**: low-latency delivery (sub-second when both parties are online), durability (a message must never silently disappear), eventual consistency is fine for presence, and at-least-once delivery is acceptable as long as clients can deduplicate.",
                "The **WebSocket connection layer is stateful**: unlike an HTTP API a load balancer can round-robin arbitrarily, a specific user's live socket lives on exactly one gateway server process, so routing a message to them requires knowing which server currently holds their connection.",
                "**Message ordering** is scoped per-conversation via a per-conversation sequence number, not a single global sequencer — avoiding the same shared-counter bottleneck the Key Generation Service was designed to avoid in URL Shortener.",
                "**At-least-once delivery plus idempotency**: network retries can redeliver the same message, so the client attaches a client-generated message ID and both the server and receiving clients deduplicate on it rather than assuming exactly-once delivery.",
                "**Group fan-out**: one sent message to a group of N members must reach N-1 others, which is a smaller-scale version of the same fan-out problem a social feed faces for followers."
            ],
            howItWorks: `A typical solution walks through these steps:

1. **Clarify requirements.** 1:1 and group chat, delivery receipts, offline push, multi-device sync — and note this is fundamentally a connection-management problem, not a CRUD problem.
2. **Estimate capacity.** For example, 50M daily active users at ~40 messages/user/day gives a modest ~2,000 messages/sec average. The real capacity question is concurrent open connections (up to tens of millions), not message throughput.
3. **Design the protocol.** The client opens a persistent WebSocket to a gateway server; each message envelope carries \`{messageId, conversationId, senderId, seqNo, body, sentAt}\`.
4. **Design the data model.** Messages are partitioned/sharded by \`conversationId\` so a single conversation's history stays contiguous and easy to page through in order; a separate per-user sync-state tracks the last message each device has seen.
5. **Walk through the architecture.** A stateful connection-gateway tier (holds WebSockets) sits behind a presence/connection registry mapping \`userId\` to the gateway node currently holding their socket. A stateless chat/business-logic service looks up the recipient's gateway via that registry and forwards the message. If the recipient is offline, the message is durably enqueued and a push notification (APNs/FCM) is triggered instead.`,
            internalMechanics: `The one interesting internal decision is how to route a message to a specific user's live connection when that connection could be on any one of thousands of gateway server instances.

A stateless REST API sidesteps this entirely — any instance can serve any request — but a WebSocket connection is a long-lived TCP session pinned to whichever gateway process accepted it. The fix is a **connection registry** (commonly backed by something like Redis) that maps \`userId -> gatewayNodeId\`, updated the instant a client connects or disconnects.

When the chat service needs to deliver a message to a user, it looks up their current gateway node in this registry and forwards the message to that specific node over an internal channel (or publishes to a per-node topic on a message bus that only that node subscribes to), rather than broadcasting to every gateway node and hoping one of them has the connection.

This single registry lookup is also why load balancers in front of the gateway tier often use sticky routing for reconnects, and why horizontal scaling here means "shard connections across more gateway nodes and keep the registry accurate," not the usual "add more identical stateless replicas."`,
            analogy: "Like an old hotel switchboard: in the stateless world any operator can pick up any call because nothing is remembered between calls, but once a guest's line is patched through to a specific operator's console, every future call for that guest must route to that same console until they hang up — so the switchboard keeps a live directory of exactly which operator currently holds which guest's line."
        },
        mentalModel: "Everywhere else in HTTP-based system design assumes any server can handle any request; chat breaks that assumption for the connection layer specifically, and the single question that reframes the whole design is 'which physical server currently holds this user's live connection' — every delivery decision routes through answering that first.",
        examples: {
            realWorld: ["WhatsApp's original architecture (built on Erlang/ejabberd-style infrastructure prized for holding millions of concurrent connections per node), Slack, and Facebook Messenger all separate a stateful connection/gateway tier from stateless business-logic services for exactly this reason."],
            code: {
                language: "java",
                snippet: "@Component\nclass ChatDeliveryService {\n    private final ConnectionRegistry registry; // userId -> gatewayNodeId, backed by Redis\n    private final GatewayNodeClient gatewayClient; // forwards to a specific node\n    private final MessageRepository messages; // partitioned by conversationId\n    private final PushNotificationService push;\n\n    void deliver(ChatMessage message) {\n        long seqNo = messages.nextSeqNo(message.conversationId());\n        messages.append(message.conversationId(), seqNo, message);\n\n        for (String recipientId : message.recipientIds()) {\n            Optional<String> gatewayNode = registry.currentNode(recipientId);\n            if (gatewayNode.isPresent()) {\n                gatewayClient.forward(gatewayNode.get(), recipientId, message); // recipient is online\n            } else {\n                push.notifyOffline(recipientId, message); // recipient offline: push + durable queue\n            }\n        }\n    }\n}",
                explanation: "Ordering is scoped per-conversation via `nextSeqNo(conversationId)`, not a single global counter, keeping ordering coordination local to one conversation instead of serializing every message in the whole system. Delivery is routed by looking up the recipient's current gateway node in the connection registry rather than broadcasting to every gateway instance — and offline recipients fall back to a push notification instead of blocking the send."
            }
        },
        diagram: {
            kind: "flowchart",
            mermaid: "flowchart TD\n    ClientA[Client A] -->|WebSocket| GatewayA[Gateway Node 1]\n    ClientB[Client B] -->|WebSocket| GatewayB[Gateway Node 2]\n    GatewayA --> ChatService[Chat Service]\n    ChatService -->|lookup recipient node| Registry[(Connection Registry - Redis)]\n    ChatService -->|forward if online| GatewayB\n    GatewayB --> ClientB\n    ChatService -->|append, ordered per conversation| MsgDB[(Message Store, partitioned by conversationId)]\n    ChatService -->|if recipient offline| Push[Push Notification Service]",
            caption: "Connection gateway tier is stateful and holds each client's live socket; a connection registry tells the stateless chat service which gateway node to forward a message to, with offline recipients falling back to push."
        },
        application: {
            whenToUse: ["When an interview specifically wants to test reasoning about stateful connections, ordering, and delivery guarantees rather than plain CRUD scaling.", "As a template for any bidirectional, low-latency, connection-oriented system (live collaboration tools, multiplayer game state sync)."],
            whenNotToUse: ["Don't reach for a full custom protocol and connection-gateway architecture for something that's genuinely just server-to-client fire-and-forget notifications — that's the simpler Notification System case study."],
            comparisons: [
                { vs: "Notification System", note: "Chat needs bidirectional, low-latency, stateful connections and strict per-conversation ordering; a notification system is one-directional, fire-and-forget, and tolerates being fully asynchronous and unordered across channels." },
                { vs: "Social Media Feed", note: "Group chat fan-out to N participants is structurally similar to feed fan-out to followers, but at a vastly smaller N and with a hard real-time delivery requirement feed fan-out doesn't have." }
            ],
            advantages: ["Separating the stateful gateway tier from stateless business logic lets each scale independently.", "Per-conversation sequence numbers give strict ordering without any global coordination bottleneck.", "Client-side deduplication via message IDs makes at-least-once delivery safe without needing exactly-once complexity in the transport layer."],
            disadvantages: ["The connection registry is now a critical-path dependency for every message delivery to an online user.", "Sticky routing (or registry lookups) adds operational complexity absent from stateless HTTP load balancing.", "Multi-device sync means the same message must be tracked as delivered/read independently per device, multiplying state per message."],
            tradeoffs: ["At-least-once delivery with client-side dedup is simpler to build than true exactly-once delivery, but pushes deduplication responsibility onto every client.", "Sticky sessions at the load balancer reduce registry lookups but make gateway-node failures harder to handle gracefully than a stateless retry-any-instance model."],
            commonMistakes: [
                "Designing the gateway tier as if it were a stateless HTTP service that any load balancer algorithm can freely route to.",
                "Using a single global message counter for ordering instead of scoping sequence numbers per conversation.",
                "Assuming TCP/WebSocket delivery guarantees eliminate the need for application-level acknowledgment and deduplication.",
                "Forgetting offline delivery entirely — designing only for the case where both parties are connected at the same time."
            ]
        },
        practice: {
            think: "Before extending the design, write down what happens when the same account is logged in on a phone and a laptop simultaneously — does a new incoming message need to reach both devices, and does read-status need to sync between them?",
            attempt: "Extend the design to support multi-device sync: the same account is logged in on two devices, both need the full message history and any new message, and marking a message read on one device should reflect on the other.",
            hint: "Treat each device as its own logical recipient of the fan-out (its own entry in the connection registry, its own last-synced sequence number per conversation), and treat 'read' as a separate synced state per user (not per device) that any device can update and all devices then observe.",
            solution: "Register each active device connection separately in the connection registry, keyed by (userId, deviceId), so message delivery fans out to every currently-connected device for that user, not just one. Track a per-device 'last delivered seqNo' per conversation for catch-up sync on reconnect (a device that was offline requests everything since its last-seen seqNo). Track 'read' as a single per-user, per-conversation watermark rather than per-device, and broadcast a small 'read updated' event to all of that user's connected devices whenever it advances, so read-status stays consistent across devices without duplicating it per device.",
            explanation: "The key insight is separating delivery state (per-device, since each device independently needs to catch up on missed messages) from read state (per-user, since 'have I read this' is a single fact about the person, not about which device they used) — conflating the two either duplicates read receipts awkwardly across devices or fails to deliver messages to a device that was briefly offline."
        },
        interviewQuestions: {
            beginner: ["Why can't a chat system's connection layer be scaled the same way a stateless REST API is scaled?", "What is the difference between at-least-once and exactly-once message delivery, and which does this system rely on?", "Why is presence (online/offline) usually treated as eventually consistent rather than strongly consistent?"],
            intermediate: ["How does a connection registry decide where to route a message to an online user?", "Why are message sequence numbers scoped per-conversation instead of global?", "How would you design delivery receipts (sent/delivered/read) without adding significant latency to the send path?"],
            advanced: ["How would you handle a gateway node crashing while holding thousands of active connections?", "How would you scale group chat fan-out for a group with tens of thousands of members?", "How would you support end-to-end encryption without breaking server-side features like search or push-notification previews?"],
            followUps: ["What happens if a message is sent while the recipient's device is mid-reconnect — how do you avoid both losing it and delivering it twice?", "How would your design change for a broadcast-only channel with millions of subscribers but no expectation of two-way conversation?"]
        },
        videos: [{ title: "Chat App | WhatsApp | Facebook Messenger | System Design", creator: "ByteMonk", url: "https://www.youtube.com/watch?v=xyLO8ZAk2KE" }],
        revisionCheatSheet: [
            "The connection layer is stateful — a user's WebSocket lives on exactly one gateway node, unlike stateless HTTP.",
            "A connection registry (userId -> gatewayNodeId) is how a stateless chat service finds where to route a message.",
            "Order messages per-conversation with a local sequence number, never with one global counter.",
            "At-least-once delivery + client-side message-ID deduplication is the standard, simpler alternative to true exactly-once delivery.",
            "Offline recipients fall back to durable queuing plus a push notification, not a blocked or dropped send."
        ],
        assessment: {
            questions: [
                { q: "Why does a chat system's WebSocket connection layer scale differently from a stateless REST API?", options: ["WebSockets are slower than HTTP", "A user's live connection is pinned to one specific server, so a load balancer cannot freely route follow-up messages to any instance", "WebSockets cannot handle more than one message per connection", "REST APIs cannot be load balanced at all"], correctIndex: 1, explanation: "Unlike stateless HTTP where any server instance can handle any request, a WebSocket connection lives on exactly one gateway process for its lifetime, so delivering a message to a specific user requires knowing which node holds their connection." },
                { q: "What problem does a connection registry solve in this design?", options: ["It stores message content for search", "It maps a userId to the gateway node currently holding their live connection, so the chat service knows where to forward a message", "It replaces the need for a database entirely", "It generates unique message IDs"], correctIndex: 1, explanation: "The registry is the lookup that turns 'deliver this message to user X' into 'forward it to gateway node Y,' avoiding a broadcast to every gateway instance." },
                { q: "Why are message sequence numbers scoped per-conversation instead of using one global counter across the whole system?", options: ["Per-conversation numbers are shorter", "A global counter would become a single write-time coordination bottleneck across all conversations in the system", "Global counters cannot be stored in a database", "Per-conversation numbers are required by the WebSocket protocol"], correctIndex: 1, explanation: "This mirrors the Key Generation Service lesson from URL Shortener: scoping coordination to the smallest necessary unit (one conversation) avoids serializing unrelated traffic through a single shared point." },
                { q: "Why does this system rely on at-least-once delivery with client-side deduplication rather than guaranteeing exactly-once delivery in the transport layer?", options: ["Exactly-once delivery is impossible in any distributed system, so it is never attempted", "It is simpler to build reliably: retries after network failures are allowed to duplicate, and the client discards duplicates using a client-generated message ID", "At-least-once delivery means messages can be silently dropped", "Client-side deduplication is only needed for group chats, not 1:1 chats"], correctIndex: 1, explanation: "Building true exactly-once delivery end-to-end is significantly harder than allowing retries to occasionally duplicate and having the client discard duplicates by message ID, which is why most production chat systems choose the latter." }
            ]
        }
    }),
    buildTopic({
        id: "case-study-notification-system",
        module: "case-studies-hld",
        order: 1404,
        title: "Case Study: Notification System",
        track: "Case Study",
        difficulty: "Medium",
        prerequisites: ["queues-vs-streams", "rate-limiting-and-throttling", "reliability-and-availability"],
        relatedTopics: ["case-study-chat-application", "messaging-event-driven", "microservices"],
        estimatedMinutes: 45,
        theory: {
            definition: `Design a shared internal platform that other services call to notify a user across multiple channels (push, SMS, email).

It is decoupled from the triggering business logic by a queue, with template rendering, retries, dead-letter handling, and per-user rate limiting — so no single flaky third-party provider can block or slow the service that triggered the notification.`,
            whyItExists: `This case study exists to teach **decoupling-via-queue** as a reliability pattern and **provider-abstraction** as a maintainability pattern — different lessons from the request/response-heavy case studies.

The entire point of a dedicated notification system is that "something happened" and "the user was told about it" must never be the same synchronous operation, because the second half depends on unreliable third parties you don't control.`,
            coreConcepts: [
                "**Functional requirements**: accept a notification request (recipient, event type, channel or channel preference), render it from a template, send via the appropriate provider, track delivery status, and respect user opt-out preferences and rate limits.",
                "**Non-functional requirements**: must never become a bottleneck or failure point for the calling service — an order service placing an order must not fail or slow down because the email provider happens to be down.",
                "A unified **NotificationService** sits behind a queue: producer services publish notification events, and independent channel-specific consumers pick them up and send.",
                "**Retry with exponential backoff plus a Dead Letter Queue**: failed sends are retried a bounded number of times with increasing delay, and anything still failing after the retry budget moves to a DLQ instead of being silently dropped or retried forever.",
                "**Per-user rate limiting** prevents notification spam (e.g. capping marketing pushes per user per day), a direct application of the rate-limiting-and-throttling topic.",
                "**Provider abstraction**: one internal interface (e.g. `NotificationProvider`) implemented by separate adapters for APNs, FCM, Twilio, and SendGrid, so adding or swapping a provider never touches business-logic code."
            ],
            howItWorks: `A typical solution walks through these steps:

1. **Clarify requirements.** Which channels are needed? Is delivery-status feedback required? Do users have channel preferences or opt-outs?
2. **Estimate capacity.** For example, 10M notifications/day as a baseline — but the real capacity driver is burst ratio. A flash sale or breaking-news event can fire tens of millions of notifications in minutes, a spike far larger than any steady-state average, which is why the queue must absorb bursts rather than the producer or the channel workers.
3. **Design the API.** An internal \`POST /notify {userId, templateId, params, channels}\` that the producer calls and gets an immediate "accepted" response, with actual delivery happening asynchronously.
4. **Design the data model.** A notification log (id, userId, channel, status, attempts, templateId) supports auditing and delivery-status queries.
5. **Walk through the architecture.** Producer services publish to a queue, typically with separate topics/partitions per channel. A router/dispatcher determines which channel(s) apply to a given user per their preferences. Independent worker pools per channel (push workers, SMS workers, email workers) each call their provider adapter, and delivery status is written back and optionally surfaced to the producer via webhook or polling.`,
            internalMechanics: `The one interesting decision is **fan-out on write per channel** combined with the retry/DLQ design.

When an event fires (e.g. "order shipped"), fanning out on write means immediately creating a distinct delivery task per applicable channel (a push task and an email task) at write time. This is chosen over deciding channels at read/send time because channel workers must scale and fail independently: separating by channel via distinct queue topics means an SMS-provider outage only backs up the SMS queue and only slows SMS delivery. It must never delay or block email delivery for the same event, and it absolutely must never propagate back to block the order service that triggered it in the first place.

Layered on top, an exponential-backoff retry policy (e.g. 1 minute, then 5, then 30, then 2 hours) bounds how long a genuinely failing send is retried before it's moved to a **Dead Letter Queue** for manual inspection or automated reprocessing. This keeps the primary queue from being flooded with endless retries of a send that is simply never going to succeed (e.g. an invalid phone number), while still not silently discarding failures that might succeed on a later attempt (e.g. a provider having a brief outage).`,
            analogy: "Like a hotel's multi-department concierge desk: a single guest request ('get me a taxi and a wake-up call') is immediately split into two independent tickets handed to two different departments at intake time, so a broken phone line in the wake-up-call department never delays dispatching the taxi."
        },
        mentalModel: "A notification system's entire value is decoupling 'something happened' from 'the user was told' — the moment a flaky third-party provider's latency or downtime is allowed to propagate back and block the service that triggered the notification, the whole point of building this system separately has been defeated.",
        examples: {
            realWorld: ["Netflix's, Uber's, and Amazon's internal notification platforms are documented to follow this producer-queue-channel-worker-provider-adapter shape, and the open-source Novu project implements the same pattern explicitly."],
            code: {
                language: "java",
                snippet: "@Component\nclass NotificationDispatcher {\n    private final Map<Channel, NotificationProvider> providers; // one adapter per channel\n    private final RateLimiter rateLimiter;\n    private final DeadLetterQueue dlq;\n\n    @KafkaListener(topics = \"notifications.push\")\n    void handlePush(NotificationEvent event) {\n        if (!rateLimiter.allow(event.userId(), Channel.PUSH)) return; // respect per-user cap\n        try {\n            String body = templates.render(event.templateId(), event.params());\n            providers.get(Channel.PUSH).send(event.userId(), body);\n            log.recordSent(event.id(), Channel.PUSH);\n        } catch (ProviderException e) {\n            if (event.attempts() >= MAX_ATTEMPTS) {\n                dlq.push(event); // stop retrying, surface for inspection instead of dropping\n            } else {\n                retryQueue.scheduleWithBackoff(event.withAttempt(event.attempts() + 1));\n            }\n        }\n    }\n}",
                explanation: "Each channel consumes from its own dedicated queue topic, so a provider failure or slowdown on one channel never blocks another. Rate limiting is checked before any send attempt, and failures retry with backoff up to a bounded attempt count before moving to the Dead Letter Queue instead of retrying forever or silently dropping the notification."
            }
        },
        diagram: {
            kind: "flowchart",
            mermaid: "flowchart TD\n    Producer[Producer Service] -->|publish event| Queue[(Queue - per channel topics)]\n    Queue --> Router[Router / Dispatcher]\n    Router --> PushWorkers[Push Workers] --> APNs[APNs / FCM]\n    Router --> SmsWorkers[SMS Workers] --> Twilio[Twilio]\n    Router --> EmailWorkers[Email Workers] --> SendGrid[SendGrid]\n    PushWorkers -->|failure exceeds retry budget| DLQ[(Dead Letter Queue)]\n    SmsWorkers -->|failure exceeds retry budget| DLQ\n    EmailWorkers -->|failure exceeds retry budget| DLQ",
            caption: "Producers publish once; independent per-channel workers behind separate queue topics call provider adapters, so one channel's outage never blocks another, with a Dead Letter Queue catching sends that exhaust their retry budget."
        },
        application: {
            whenToUse: ["Whenever multiple internal services need to notify users across channels and you want to avoid every service independently integrating with APNs/Twilio/SendGrid.", "As a template for any 'decouple an unreliable external dependency from the critical path' problem."],
            whenNotToUse: ["Don't use this pattern for genuinely synchronous, must-see-immediately UI updates (that's what the Chat Application's real-time connection layer is for) — this system explicitly trades immediacy for reliability and decoupling."],
            comparisons: [
                { vs: "Chat Application", note: "Notification is one-directional and fire-and-forget through a queue; chat is bidirectional, low-latency, and stateful over a persistent connection — a notification system would be the wrong choice for real-time back-and-forth messaging." }
            ],
            advantages: ["A provider outage on one channel never blocks another channel or the triggering service.", "Centralizing templates, rate limits, and provider logic avoids every producer service reimplementing the same integration.", "Retry-with-backoff plus a DLQ balances not giving up too early against not retrying forever."],
            disadvantages: ["Adds an extra asynchronous hop, meaning the producer generally cannot get a synchronous 'was it actually delivered' answer.", "A misconfigured rate limiter can silently suppress notifications a user actually wanted.", "The DLQ requires an operational process (someone/something monitoring and acting on it), or failures pile up unnoticed."],
            tradeoffs: ["Fan-out-on-write per channel (simple, independently scalable, chosen here) versus fan-out-on-read (decide channels at send time — cheaper to write, but couples every send to a synchronous preference lookup and removes the independent-failure-isolation benefit).", "Acknowledging the producer immediately on enqueue (fast, but the producer can't know final delivery status without a separate query) versus waiting for a delivery confirmation (slower, defeats part of the purpose of decoupling)."],
            commonMistakes: [
                "Letting a synchronous call to a third-party provider sit directly in the critical path of the triggering business service instead of going through a queue.",
                "Retrying failed sends forever instead of capping attempts and using a Dead Letter Queue.",
                "Building one send path that mixes push, SMS, and email logic together instead of isolating each channel so one provider's failure can't affect the others.",
                "Not designing per-user rate limiting up front, then discovering users are being spammed once multiple producer services start calling the same notification platform."
            ]
        },
        practice: {
            think: "Before adding a user preference center, write down what happens today if a user wants to opt out of marketing notifications but still receive transactional ones (e.g. 'your order shipped') — does your current design have any place to encode that distinction?",
            attempt: "Extend the design to support a user preference center (opt in/out per notification category and per channel) without adding a synchronous lookup that slows down every single send on the hot path.",
            hint: "Cache each user's resolved preferences (a small, infrequently-changing map of category+channel -> allowed) close to the dispatcher, refreshed on write or via a short TTL, rather than querying a preferences database synchronously on every notification send.",
            solution: "Store preferences in a dedicated, low-write-volume preferences store, but have the dispatcher consult a local or Redis-backed cache of each user's resolved preferences (invalidated or refreshed whenever the user changes a setting) instead of hitting the preferences database on every send. Transactional categories (order confirmations, security alerts) are marked non-opt-outable at the template/category level, so the preference check only ever applies to categories actually eligible for opt-out, keeping the check itself cheap and rare in the critical path.",
            explanation: "The same principle from the internal-mechanics section applies again: never let an occasional, low-frequency-changing piece of state (user preferences) become a synchronous dependency of a high-frequency hot path (every single notification send) — cache it and only invalidate on actual change."
        },
        interviewQuestions: {
            beginner: ["Why should a notification system be built as a separate service behind a queue instead of each producer service calling providers directly?", "What is a Dead Letter Queue and why is it needed?", "Why does per-user rate limiting matter for a notification system specifically?"],
            intermediate: ["Why is fan-out-on-write per channel preferred over deciding channels at send time?", "How would you design retry-with-backoff so it doesn't retry a permanently-failing send forever?", "How would you abstract multiple third-party providers behind one interface, and why does that matter operationally?"],
            advanced: ["How would you guarantee at-least-once delivery to a channel worker without risking duplicate notifications reaching the user?", "How would you handle a sudden 100x spike in notification volume (e.g. a breaking news push to all users) without overwhelming the queue or the providers?", "How would you add delivery-status feedback back to the producer service without reintroducing a synchronous dependency?"],
            followUps: ["What happens if the same event is accidentally published twice by the producer — does the user get duplicate notifications, and how would you prevent that?", "How would your design change if SMS delivery had a per-message cost that made naive retries expensive?"]
        },
        videos: [{ title: "System Design 15: Design Scalable Notifications System | SMS | OTP | Email & Push | HLD | LLD", creator: "InterviewWithBunny", url: "https://www.youtube.com/watch?v=Yv9q8d11Y7k" }],
        revisionCheatSheet: [
            "Decouple the triggering service from actual delivery with a queue — a provider outage must never block the business service.",
            "Fan out on write, per channel, into separate queue topics so one channel's failures can't block another.",
            "Retry with exponential backoff, capped, then move to a Dead Letter Queue instead of retrying forever or dropping silently.",
            "Abstract providers (APNs/FCM/Twilio/SendGrid) behind one interface so adding a provider never touches business logic.",
            "Cache resolved user preferences and rate-limit state near the dispatcher instead of querying synchronously on every send."
        ],
        assessment: {
            questions: [
                { q: "Why must a notification system be decoupled from the business service that triggers it, via a queue?", options: ["Queues are required by law for messaging systems", "So a slow or failing third-party provider cannot block or fail the triggering service's own operation", "Queues make templates render faster", "It is only needed for SMS, not push or email"], correctIndex: 1, explanation: "The entire purpose of a dedicated notification platform is that an external provider's unreliability never becomes the triggering service's problem — that requires an asynchronous boundary, which a queue provides." },
                { q: "What is the purpose of a Dead Letter Queue in this design?", options: ["To permanently store all successfully sent notifications", "To hold notifications that exhausted their retry budget, so failures are surfaced for inspection instead of retried forever or silently dropped", "To rate-limit notifications per user", "To render notification templates"], correctIndex: 1, explanation: "A DLQ prevents two bad outcomes: infinite retries of a send that will never succeed, and silently losing a notification that genuinely failed — both are avoided by capping retries and diverting to the DLQ." },
                { q: "Why does this design fan out to separate queue topics per channel (push, SMS, email) rather than one shared queue?", options: ["Separate topics are required by all message brokers", "So an outage or slowdown in one channel's provider only backs up that channel's queue, without affecting other channels", "It reduces the number of templates needed", "It eliminates the need for rate limiting"], correctIndex: 1, explanation: "Isolating channels by topic means an SMS provider outage only delays SMS delivery — it cannot cascade into delaying or blocking email or push delivery for the same event." },
                { q: "Why cache a user's resolved notification preferences near the dispatcher instead of querying a preferences database synchronously on every send?", options: ["Preferences never change, so caching has no downside", "Preferences change infrequently relative to how often notifications are sent, so a synchronous per-send lookup would add unnecessary latency to a very hot path", "Databases cannot store user preferences", "Caching is required by rate-limiting algorithms"], correctIndex: 1, explanation: "Preferences are low-frequency-changing state; querying them synchronously on every single notification send (a high-frequency hot path) adds avoidable latency, so caching with invalidation on change is the better trade-off." }
            ]
        }
    }),
    buildTopic({
        id: "case-study-file-storage",
        module: "case-studies-hld",
        order: 1405,
        title: "Case Study: File Storage (Dropbox-style)",
        track: "Case Study",
        difficulty: "Hard",
        prerequisites: ["object-storage", "databases-sql-vs-nosql", "case-study-pastebin"],
        relatedTopics: ["case-study-pastebin", "capacity-estimation", "consistency-cap-theorem"],
        estimatedMinutes: 55,
        theory: {
            definition: `Design a cloud file storage and sync service (Dropbox/Google Drive-style): users upload files and folders that sync across all their devices, with version history, sharing with permissions, and efficient handling of both very large files and files that share substantial content with other files.`,
            whyItExists: `This case study generalizes the metadata/blob storage split introduced in Pastebin into a full system: chunking large files, deduplicating repeated content by hash, uploading and downloading directly against object storage instead of through the app tier, and resolving conflicts when the same file is edited offline on two devices.

It's the canonical "huge blob plus rich, fast-changing metadata" problem.`,
            coreConcepts: [
                "**Functional requirements**: upload/download files, sync a folder hierarchy across multiple devices, share files/folders with permission levels, and keep version history.",
                "**Non-functional requirements**: files can be gigabytes in size, so raw bytes must never be proxied unnecessarily through the app tier; metadata (file tree, versions, permissions) needs strong consistency for a user's own edits, while propagation to other devices can be eventually consistent.",
                "**Chunking**: split large files into fixed-size blocks (e.g. 4MB) so upload/download can be parallelized, resumed after a failure, and deduplicated at the chunk level rather than requiring the whole file to match another file byte-for-byte.",
                "**Metadata database kept separate from blob storage**: the file tree, version history, and sharing permissions live in a fast, richly-queryable database, while the actual bytes live in cheap, durable object storage — the single most important structural decision in this design.",
                "**Content-hash-based deduplication**: hash each chunk (e.g. SHA-256); if a chunk with that hash already exists in the object store, reference the existing copy instead of storing a duplicate, which dramatically reduces storage for common files and for versions that differ by only a few chunks.",
                "**Signed URLs**: the client uploads and downloads chunks directly to/from object storage using a short-lived, pre-signed URL issued by the app server, so raw file bytes never transit the app server at all — it only ever handles metadata requests.",
                "**Sync-conflict resolution**: default to last-write-wins by version/timestamp, but detect genuine conflicts (two devices both modified the same file while offline) and preserve the losing version as a renamed \"conflicted copy\" instead of silently discarding it."
            ],
            howItWorks: `A typical solution walks through these steps:

1. **Clarify requirements.** Multi-device sync, sharing, version history, and the expected max file size.
2. **Estimate capacity.** For example, 500M users averaging 10GB each puts total storage in the exabyte range — a scale that by itself rules out storing raw bytes in a relational database and mandates object storage as the baseline, not an optimization added later.
3. **Design the API.** \`POST /files/{id}/upload-url\` returns one pre-signed URL per chunk; the client PUTs chunk bytes directly to object storage; \`POST /files/{id}/commit\` finalizes a new version once all chunk hashes are known.
4. **Design the data model.** A Files table (fileId, path, ownerId, currentVersionId), a FileVersions table (versionId, fileId, ordered list of chunk hashes, createdAt), and a Chunks table (hash -> storage pointer plus a reference count for safe deduplication).
5. **Walk through scaling.** Sync clients keep a local index and subscribe to a lightweight per-account "change journal," so a device pulls only the deltas since its last-seen version instead of re-scanning the whole account. A remote change triggers a small "something changed, pull the delta" signal to other devices rather than pushing the actual bytes to them.`,
            internalMechanics: `The one interesting decision is how **chunking** and **content-hash deduplication** work together.

Splitting a file into fixed-size chunks and hashing each one independently means that when a user edits one paragraph of a 200MB document, only the handful of chunks whose bytes actually changed get new hashes. Every other chunk is byte-identical to the previous version and already exists in the object store under its existing hash, so the sync client only needs to upload the changed chunks (often a tiny fraction of the file) instead of re-uploading the whole file.

Chunk size is a real design lever here: too large and a one-byte edit still forces re-uploading a whole oversized chunk; too small and the per-chunk metadata overhead (one hash plus one storage pointer per chunk) balloons relative to the file's actual size.

The object store additionally maintains a reference count per chunk hash, so deleting a file or an old version never deletes bytes some other file or version is still referencing. This is what makes deduplication safe rather than just a storage optimization that occasionally corrupts unrelated files.`,
            analogy: "Like a shipping warehouse for modular furniture: instead of packing an entirely new crate every time a customer's order changes by one part, the warehouse tracks which individual components are already in stock by their exact spec, and only pulls and ships the handful of new parts, referencing the rest from existing inventory it already has on hand."
        },
        mentalModel: "The single decision that makes a file-sync system tractable at scale is separating 'what changed' (small, metadata, needs strong consistency) from 'the bytes themselves' (huge, mostly-immutable, content-addressed blobs) into fundamentally different storage systems with different consistency and cost requirements — chunking, deduplication, signed URLs, and delta sync all follow directly from that one split.",
        examples: {
            realWorld: ["Dropbox's original architecture (before its custom Magic Pocket storage layer) and Google Drive both separate a metadata service from block/object storage, and both use content-hash-based chunking for exactly the bandwidth and deduplication reasons described above."],
            code: {
                language: "java",
                snippet: "@Service\nclass FileUploadService {\n    private final ObjectStorageClient objectStorage;\n    private final ChunkRepository chunks; // hash -> storagePointer, refCount\n    private final FileVersionRepository versions;\n\n    List<UploadUrl> requestUploadUrls(List<String> chunkHashes) {\n        return chunkHashes.stream()\n            .filter(hash -> !chunks.existsByHash(hash)) // skip chunks already stored (dedup)\n            .map(hash -> new UploadUrl(hash, objectStorage.presignedPutUrl(hash, Duration.ofMinutes(15))))\n            .toList();\n    }\n\n    void commitVersion(String fileId, List<String> orderedChunkHashes) {\n        for (String hash : orderedChunkHashes) {\n            chunks.incrementRefCount(hash); // new version references this chunk\n        }\n        versions.createVersion(fileId, orderedChunkHashes, Instant.now());\n    }\n}",
                explanation: "The app server never touches file bytes: it only decides which chunks are genuinely new (via a hash lookup) and issues pre-signed URLs for those, so the client uploads directly to object storage. Committing a version is purely a metadata operation that references existing or newly-uploaded chunks by hash and bumps their reference counts."
            }
        },
        diagram: {
            kind: "flowchart",
            mermaid: "flowchart TD\n    Client -->|metadata requests| App[App Server]\n    App --> MetaDB[(Metadata DB - files, versions, permissions)]\n    App -->|issue signed URL| Client\n    Client -->|upload/download chunk bytes directly| ObjStore[(Object Storage)]\n    App -->|hash lookup for dedup| ChunkDB[(Chunk Index - hash to pointer, refcount)]\n    App -->|change journal| OtherDevice[Other Devices - pull delta]",
            caption: "The app server only ever handles metadata; file bytes flow directly between the client and object storage via signed URLs, and chunk-level content hashing drives deduplication and delta sync."
        },
        application: {
            whenToUse: ["When an interview wants to test reasoning about huge-blob-plus-rich-metadata systems specifically, beyond the simpler inline/object-storage split of Pastebin.", "As a template for any large-file, multi-device, versioned-content system (media asset management, backup services)."],
            whenNotToUse: ["Don't design real-time collaborative co-editing (like Google Docs' operational-transform/CRDT merging) here unless explicitly asked — that's a materially harder, different problem than file sync with occasional conflicts."],
            comparisons: [
                { vs: "Pastebin", note: "Both split hot metadata from bulk bytes, but Pastebin uses one size threshold and no chunking at all, while file storage generalizes the same idea into fixed-size chunks, content-hash deduplication across many versions, and multi-device delta sync." }
            ],
            advantages: ["Signed URLs keep the app tier completely off the file-bytes hot path, so it scales independently of total storage traffic.", "Chunk-level deduplication and delta sync dramatically reduce both storage and bandwidth for incremental edits.", "Reference counting makes deduplication safe to delete against, rather than just an optimization that risks corrupting shared data."],
            disadvantages: ["Chunk size is a single global tuning knob that trades metadata overhead against re-upload efficiency, and it's hard to change retroactively for already-stored files.", "Last-write-wins conflict resolution can surprise users when their genuinely-intended edit becomes a 'conflicted copy' instead of the primary version.", "Tracking a reference count correctly under concurrent chunk creation/deletion is itself a non-trivial concurrency problem."],
            tradeoffs: ["Smaller chunks improve deduplication and delta-sync efficiency but increase metadata volume and the number of signed-URL round trips per file.", "Last-write-wins is simple to implement and reason about but loses information compared to a full CRDT-based merge, which is far more complex to build correctly."],
            commonMistakes: [
                "Proxying file bytes through the app server instead of using signed URLs for direct client-to-storage transfer.",
                "Hashing and deduplicating whole files instead of individual chunks, which misses the far more common case where only part of a file changed.",
                "Forgetting reference counts on chunks, leading to either storage leaks (never-deleted orphan chunks) or data corruption (deleting a chunk still referenced by another file).",
                "Silently overwriting a conflicting edit instead of preserving it as a renamed conflicted copy."
            ]
        },
        practice: {
            think: "Before designing folder sharing, write down what happens to storage cost if two different users each own a copy of the exact same large file — does your chunk-hash deduplication already handle this across different owners, or only within one user's own version history?",
            attempt: "Extend the design to support sharing a folder with another user at a specific permission level (view-only or edit), without duplicating the underlying chunk storage for files inside that folder.",
            hint: "Permissions belong entirely in the metadata layer (a Sharing/ACL table referencing a fileId or folderId), completely separate from the chunk storage layer, since two users 'having access to the same file' should mean two metadata entries pointing at the same underlying chunks, not two copies of the bytes.",
            solution: "Add a Sharing table (resourceId, granteeUserId, permissionLevel) that references existing Files/Folders entries; a shared file still has exactly one FileVersions and Chunks lineage — granting access never copies chunk data, it only adds an ACL entry and, on read, the app server checks that ACL before issuing a signed download URL for the existing chunks. Because deduplication already keys chunks by content hash (not by owner), two different users' files that happen to contain identical chunks are automatically deduplicated regardless of sharing at all.",
            explanation: "This extension reinforces the core mental model: permissions and sharing are purely a metadata-layer concern (who may reference which fileId), while storage efficiency is purely a chunk-layer concern (deduplication by content hash, independent of ownership) — keeping these two layers cleanly separated is what let the extension avoid touching chunk storage at all."
        },
        interviewQuestions: {
            beginner: ["Why are file bytes and file metadata stored in two completely different systems?", "What problem does splitting a large file into chunks solve?", "What is a signed URL and why does it matter for this design?"],
            intermediate: ["How does content-hash-based deduplication reduce storage cost, and at what granularity should hashing happen?", "What is the trade-off in choosing a chunk size?", "How would you design delta sync so a device only pulls what actually changed?"],
            advanced: ["How would you handle a genuine sync conflict where two devices edited the same file while both were offline?", "How would you safely delete a chunk that might be referenced by multiple files or versions?", "How would this design change to support real-time collaborative editing instead of occasional-conflict sync?"],
            followUps: ["What happens if a chunk upload succeeds but the subsequent commit-version call fails or times out — is storage left in an inconsistent state?", "How would your capacity estimate and chunk-size choice change for a product aimed specifically at large video files instead of general documents?"]
        },
        videos: [{ title: "System Design: Dropbox (5+ Approaches)", creator: "System Design Fight Club", url: "https://www.youtube.com/watch?v=b1xqGj-SYB0" }],
        revisionCheatSheet: [
            "Separate metadata (file tree, versions, permissions — fast, strongly consistent) from blob storage (huge, mostly-immutable bytes) as the foundational decision.",
            "Chunk large files into fixed-size blocks so edits only require re-uploading the changed chunks, not the whole file.",
            "Deduplicate by content hash at the chunk level, with reference counts so deletes are safe.",
            "Use signed URLs so the app server never proxies raw file bytes — it only issues short-lived direct-to-storage URLs.",
            "Default to last-write-wins for conflicts, but preserve the losing version as a renamed conflicted copy instead of discarding it."
        ],
        assessment: {
            questions: [
                { q: "Why is file metadata stored in a separate database from the actual file bytes?", options: ["Databases cannot store binary data at all", "Metadata needs fast, strongly-consistent querying while bytes are huge, mostly-immutable, and best served directly from cheap object storage", "It is required for signed URLs to work", "It has no real benefit and is done only by convention"], correctIndex: 1, explanation: "Metadata (file tree, versions, permissions) has very different access patterns and consistency needs than raw bytes; separating them lets each be optimized independently." },
                { q: "Why does chunking a file into fixed-size blocks improve sync efficiency for incremental edits?", options: ["Chunking makes files smaller overall", "Only the chunks whose bytes actually changed get new hashes, so a sync client re-uploads a small fraction of the file instead of the whole thing", "Chunking is required by all object storage systems", "Chunking eliminates the need for a metadata database"], correctIndex: 1, explanation: "Because each chunk is hashed independently, an edit to one part of a file only changes the hash of the chunks that actually contain that part, letting delta sync upload just those chunks." },
                { q: "What is the purpose of a reference count on each stored chunk?", options: ["To track how many times a chunk has been downloaded for analytics", "To ensure a chunk is only deleted once no file or version still references it, making deduplication safe", "To determine the chunk's upload priority", "To generate the chunk's content hash"], correctIndex: 1, explanation: "Since multiple files or versions can reference the same deduplicated chunk, a reference count prevents deleting bytes that are still needed elsewhere, avoiding data corruption." },
                { q: "Why does the client upload and download file bytes directly to/from object storage via signed URLs instead of through the app server?", options: ["Signed URLs are more secure than any other authentication method", "So the app server is never a bandwidth bottleneck on the hot path for potentially huge file transfers", "Object storage cannot be accessed by app servers at all", "It removes the need for a metadata database"], correctIndex: 1, explanation: "Proxying gigabytes of file bytes through the app tier would make it the scaling bottleneck for the whole system; signed URLs let the client talk directly to object storage while the app server only ever handles small metadata requests." }
            ]
        }
    }),
    buildTopic({
        id: "case-study-social-media-feed",
        module: "case-studies-hld",
        order: 1406,
        title: "Case Study: Social Media Feed (news feed)",
        track: "Case Study",
        difficulty: "Hard",
        prerequisites: ["caching-strategies", "databases-sql-vs-nosql", "case-study-chat-application"],
        relatedTopics: ["case-study-notification-system", "queues-vs-streams", "case-study-real-time-analytics"],
        estimatedMinutes: 55,
        theory: {
            definition: `Design the system behind a personalized feed of posts from the accounts a user follows — the mechanic behind Twitter/X's home timeline, Instagram's feed, and Facebook's News Feed.

The core problem: how does a single post get from one author to potentially millions of followers' feeds fast enough that loading a feed never has to compute anything expensive on the spot?`,
            whyItExists: `Chat taught you that a stateful connection layer is a different scaling problem from stateless HTTP; this case study teaches the sibling lesson for **fan-out**.

When one write can need to reach a wildly variable number of readers (a normal user's few hundred followers versus a celebrity's tens of millions), the question of *when* that fan-out work happens — at post time or at read time — becomes the single decision every other part of the design depends on.`,
            coreConcepts: [
                "**Functional requirements**: a user follows other users; their home feed shows recent posts from everyone they follow, ranked or reverse-chronological; a new post must eventually reach every follower's feed.",
                "**Non-functional requirements**: the system overall is extremely read-heavy (feed loads vastly outnumber posts), but the *write* cost of a single post varies by orders of magnitude depending on the author's follower count.",
                "**Fan-out-on-write (push)**: the moment someone posts, immediately write the post's ID into every follower's precomputed timeline — reads become a single fast lookup, but a celebrity's post triggers a massive, expensive burst of writes.",
                "**Fan-out-on-read (pull)**: store nothing extra at post time; assemble a user's feed at load time by fetching recent posts from everyone they follow and merging them — writes stay cheap and constant, but a heavy feed load (following thousands of accounts) becomes expensive and repeats the same merge work on every visit.",
                "**Hybrid fan-out**: push for the vast majority of normal accounts (fast reads, affordable writes), but skip push entirely for accounts above a follower-count threshold and instead pull-and-merge their posts into a viewer's feed at read time — isolating the expensive case instead of letting it dominate the whole design.",
                "**Timeline storage and ranking**: a per-user timeline is typically a materialized list of post IDs (not full post content) so it stays cheap to store and update; a lightweight ranking/re-sort pass over the candidate set at read time is a realistic first step, well short of a full ML ranker."
            ],
            howItWorks: `A typical solution walks through these steps:

1. **Clarify requirements.** Reverse-chronological or ranked? Does the feed need to reflect new posts within seconds? Are edits/deletes in scope?
2. **Estimate capacity.** For example, 200M daily active users averaging 200 follows each and 1 post/day/user. The resulting fan-out write volume (posts x average follower count) is the number that determines whether push-for-everyone is even affordable, which is exactly why it isn't for celebrity accounts.
3. **Design the API.** \`POST /posts\` creates a post; \`GET /feed\` loads a user's home feed.
4. **Design the data model.** A Posts table (postId, authorId, content, createdAt) plus a per-user Timeline/Inbox table of postIds that fan-out writes populate for normal accounts.
5. **Design the hybrid write path.** On \`POST /posts\`, check the author's follower count. Below the threshold, enqueue a fan-out job that asynchronously appends the postId to every follower's Timeline row (so the post API itself returns immediately regardless of follower count). At or above the threshold, skip fan-out entirely and simply mark the post as belonging to a "pull" author.
6. **Design the read path.** \`GET /feed\` fetches the viewer's own precomputed Timeline (fast, already merged) plus a live fetch of recent posts from any pull-authors they follow, merges the two by recency, applies a light ranking pass, and returns the result.`,
            internalMechanics: `The one interesting decision is the push/pull/hybrid trade-off itself, and specifically why neither extreme survives contact with real follower-count distributions.

Pure push is simple and gives every read a single fast lookup, but a celebrity account with 50 million followers turns one post into 50 million timeline writes fired at once — a thundering herd that can overwhelm the fan-out workers and, worse, spends enormous write capacity on followers who may never even open the app before the post scrolls off relevance.

Pure pull avoids that entirely (a post never triggers extra writes) but pushes the cost onto every single feed load: a user following 2,000 accounts must fetch and merge recent posts from all 2,000 sources on every visit, repeating that expensive merge over and over for the same request pattern.

The hybrid fix isolates the expensive case rather than eliminating it: push handles the overwhelming majority of accounts where fan-out is cheap and reads stay fast, while a follower-count threshold routes the rare celebrity case into a pull-and-merge path applied only for those specific accounts, at read time, only for the viewers who actually follow them.`,
            analogy: "Like the difference between a small newsletter and a national newspaper: a niche newsletter (a normal account) gets hand-delivered directly into every subscriber's mailbox the moment it's printed, because there aren't many subscribers to reach; a newspaper with millions of subscribers would collapse the postal system if delivered the same way, so instead copies wait at newsstands and each subscriber picks theirs up on their own schedule, merged with the rest of their personal reading pile."
        },
        mentalModel: "The one fork this system pivots on is whether fan-out work happens at post time (push, fast reads, expensive writes for large audiences) or at load time (pull, cheap writes, expensive reads) -- everything else, including how celebrities get special-cased, follows from deciding where that cost gets paid.",
        examples: {
            realWorld: ["Twitter/X's publicly documented timeline architecture and Facebook's News Feed backend both describe exactly this hybrid model, explicitly special-casing very-high-follower accounts to avoid the write-amplification of pure push."],
            code: {
                language: "java",
                snippet: "@Service\nclass FeedFanOutService {\n    private static final int PULL_THRESHOLD_FOLLOWERS = 1_000_000;\n    private final FollowerRepository followers;\n    private final TimelineRepository timelines; // per-user materialized postId list\n    private final Queue fanOutQueue;\n\n    void onPostCreated(Post post) {\n        long followerCount = followers.countFollowers(post.authorId());\n        if (followerCount < PULL_THRESHOLD_FOLLOWERS) {\n            fanOutQueue.enqueue(new FanOutJob(post.id(), post.authorId())); // async, doesn't block the post API\n        } else {\n            timelines.markAsPullAuthor(post.authorId()); // celebrity: skip push, merge at read time instead\n        }\n    }\n\n    @QueueConsumer\n    void processFanOut(FanOutJob job) {\n        for (String followerId : followers.streamFollowers(job.authorId())) {\n            timelines.appendPostId(followerId, job.postId());\n        }\n    }\n}",
                explanation: "The follower-count check at post time is the entire hybrid decision: below the threshold, fan-out happens asynchronously through a queue so the posting user never waits on it regardless of how many followers they have; at or above it, no fan-out writes happen at all, and the read path is responsible for merging that author's posts in at load time instead."
            }
        },
        diagram: {
            kind: "flowchart",
            mermaid: "flowchart TD\n    Author -->|POST /posts| PostService[Post Service]\n    PostService -->|check follower count| FollowerDB[(Follower Graph)]\n    PostService -->|below threshold| Queue[(Fan-Out Queue)]\n    Queue --> FanOutWorker[Fan-Out Worker]\n    FanOutWorker -->|append postId| TimelineDB[(Per-User Timeline)]\n    PostService -->|above threshold, mark pull author| PostsDB[(Posts DB)]\n    Client -->|GET /feed| FeedService[Feed Service]\n    FeedService -->|precomputed| TimelineDB\n    FeedService -->|live merge for pull authors| PostsDB\n    FeedService -->|rank and return| Client",
            caption: "Fan-out happens asynchronously at post time for normal accounts (push); celebrity accounts skip fan-out and are merged in live at read time (pull), keeping both the post API and feed loads fast."
        },
        application: {
            whenToUse: ["When an interview wants to test reasoning about asymmetric fan-out and follower-count-driven scaling decisions rather than plain CRUD.", "As a template for any 'one writer, many readers, wildly variable audience size' system (subscription content, broadcast channels)."],
            whenNotToUse: ["Don't design a full ML-based ranking model here unless explicitly asked -- a lightweight recency-plus-simple-score pass over the candidate set is the expected depth for this case study."],
            comparisons: [
                { vs: "Chat Application", note: "Both fan out a message to multiple recipients, but chat's group size is small (dozens to thousands) and demands real-time low-latency delivery, while a feed's celebrity fan-out can be tens of millions of recipients and tolerates being asynchronous and eventually consistent." },
                { vs: "Notification System", note: "A notification system fans out one event to one user across channels; a social feed fans out one post to potentially millions of users across a single channel (the feed itself) -- the scaling pressure is on breadth of fan-out, not channel diversity." }
            ],
            advantages: ["Push keeps the overwhelmingly common case (normal accounts) fast on both the write and read path.", "Routing celebrity accounts to pull isolates the one case that would otherwise dominate fan-out cost for the entire system.", "Materializing only postIds (not full content) in the per-user timeline keeps that table cheap to write and update."],
            disadvantages: ["The follower-count threshold is a single global tuning knob that has to be revisited as the platform's follower-count distribution shifts over time.", "Fan-out workers becoming backlogged means some followers see a post later than others, which is invisible most of the time but occasionally noticeable.", "Pull-and-merge for celebrity accounts repeats the same merge work on every viewer's feed load, which can add up if many viewers follow the same celebrity."],
            tradeoffs: ["A lower pull threshold protects more accounts from expensive fan-out but pushes more merge work onto every affected viewer's read path; a higher threshold does the opposite.", "Asynchronous fan-out via a queue means a post's fan-out completion time is not guaranteed instantly, trading strict freshness for a post API that never blocks on follower count."],
            commonMistakes: [
                "Designing fan-out-on-write for every account uniformly, without accounting for the celebrity case, and then being surprised when a single post from a huge account overwhelms the fan-out workers.",
                "Storing full post content (rather than just postIds) in every follower's materialized timeline, multiplying storage cost by follower count for no benefit.",
                "Forgetting that a newly-followed account's older posts aren't retroactively pushed into the new follower's timeline, and not designing any fallback for that gap.",
                "Treating ranking as an afterthought bolted onto a reverse-chronological feed instead of a deliberate, separately-reasoned-about pass over the candidate set."
            ]
        },
        practice: {
            think: "Before extending the design, write down what happens the moment a user follows a brand-new account: does that account's entire post history now need to be pushed into the new follower's timeline, and if not, how does the new follower ever see that account's older posts?",
            attempt: "Extend the design to handle a user following a new account without retroactively fanning out that account's entire post history into the new follower's timeline.",
            hint: "Treat a freshly-followed account the same way a celebrity/pull-author is already treated for existing followers: don't backfill history into the push timeline at all; instead, merge a short recent-post window from newly-followed accounts at read time until the timeline naturally accumulates enough of that account's *new* posts through ordinary push fan-out.",
            solution: "On follow, do not backfill the new follower's Timeline table with the followed account's historical postIds -- that would require re-running fan-out for every past post, which is exactly the write-amplification problem this design is built to avoid. Instead, the read path additionally pulls a small recent-post window (e.g. the last few days) directly from any account followed for less than some short grace period, merging it in alongside the precomputed timeline; once enough time has passed that ordinary push fan-out has populated the timeline with that account's new posts going forward, the temporary pull window is no longer needed for that follow relationship.",
            explanation: "This reuses the exact same push/pull decision the whole design is built on, just triggered by 'follow recency' instead of 'follower count' -- both are really the same underlying question of when it's worth paying an upfront fan-out cost versus deferring the work to read time for a case that's temporary or rare."
        },
        interviewQuestions: {
            beginner: ["What is fan-out-on-write, and why is it fast for readers but potentially expensive for writers?", "What is fan-out-on-read, and what does it trade away compared to fan-out-on-write?", "Why can't a single fan-out strategy be optimal for every account on a social platform?"],
            intermediate: ["How would you choose the follower-count threshold that decides whether an account uses push or pull, and what happens if you set it too high or too low?", "Why is a per-user timeline typically stored as a list of post IDs rather than full post content?", "How would you keep the post-creation API fast regardless of how many followers the poster has?"],
            advanced: ["How would you handle a formerly-celebrity account whose follower count drops back below the pull threshold -- do you retroactively start pushing again?", "How would you add basic ranking on top of a reverse-chronological candidate set without building a full ML pipeline?", "How would ordering guarantees change if fan-out workers process followers out of order or with variable delay?"],
            followUps: ["What happens to a user's feed if they follow 5,000 accounts, several of which are celebrity/pull accounts -- how expensive does a single feed load become?", "How would your capacity estimate change if the platform introduced 'stories' that expire after 24 hours alongside the permanent feed?"]
        },
        videos: [{ title: "Designing INSTAGRAM: System Design of News Feed", creator: "Gaurav Sen", url: "https://www.youtube.com/watch?v=QmX2NPkJTKg" }],
        revisionCheatSheet: [
            "Fan-out-on-write (push): fast reads, expensive writes for high-follower accounts -- default choice for normal accounts.",
            "Fan-out-on-read (pull): cheap writes, expensive reads -- necessary escape hatch for celebrity accounts.",
            "Hybrid: push below a follower-count threshold, pull-and-merge above it, isolating the expensive case instead of letting it dominate the design.",
            "Materialize only postIds in a per-user timeline, not full post content, to keep fan-out writes cheap.",
            "A newly-followed account's history isn't backfilled into the push timeline -- bridge the gap with a short-lived read-time pull instead."
        ],
        assessment: {
            questions: [
                { q: "What is the core problem fan-out-on-write solves, and what does it cost in return?", options: ["It reduces total storage cost for posts", "It makes feed reads a fast precomputed lookup, at the cost of expensive writes when an author has many followers", "It eliminates the need for a database", "It guarantees strong consistency across all followers instantly"], correctIndex: 1, explanation: "Push precomputes each follower's timeline at post time, making reads cheap, but that same precomputation becomes very expensive when a single post must fan out to millions of followers." },
                { q: "Why do most designs route celebrity accounts through fan-out-on-read instead of fan-out-on-write?", options: ["Celebrity accounts post less often", "Pushing a post to millions of followers at once would create an enormous write-time burst that a uniform push strategy can't absorb affordably", "Fan-out-on-read is always faster than fan-out-on-write", "Celebrity accounts don't need to appear in feeds"], correctIndex: 1, explanation: "The hybrid model isolates the one case (very high follower count) where push's write cost becomes disproportionate, deferring that specific case to read-time merging instead." },
                { q: "Why is a per-user timeline typically stored as a list of post IDs rather than full post content?", options: ["Post content cannot be stored in a database", "Storing only IDs keeps the per-follower fan-out write cheap and avoids duplicating full content across potentially millions of followers' timelines", "IDs are required for HTTP routing", "It makes ranking impossible"], correctIndex: 1, explanation: "Duplicating full post content into every follower's timeline would multiply storage cost by follower count; storing just the postId and fetching content separately keeps fan-out writes lightweight." },
                { q: "What happens by default when a user follows a brand-new account, given that fan-out only pushes new posts as they're created?", options: ["The new follower automatically receives that account's entire post history via fan-out", "The new follower does not retroactively receive the account's historical posts through the push mechanism, requiring a separate mechanism to bridge the gap", "The follow request fails", "The account's follower count resets"], correctIndex: 1, explanation: "Backfilling full history on every new follow would reintroduce the same write-amplification problem fan-out-on-write is designed to avoid, so a short-lived read-time pull is typically used to bridge new follows instead." }
            ]
        }
    }),
    buildTopic({
        id: "case-study-ecommerce",
        module: "case-studies-hld",
        order: 1407,
        title: "Case Study: E-commerce Platform",
        track: "Case Study",
        difficulty: "Hard",
        prerequisites: ["search-systems", "transactions-acid-vs-base", "databases-sql-vs-nosql"],
        relatedTopics: ["case-study-payment-gateway", "case-study-booking-system", "caching-strategies"],
        estimatedMinutes: 55,
        theory: {
            definition: `Design an e-commerce platform (Amazon/Flipkart-style): a product catalog with browse and search, a shopping cart, and a checkout flow that creates and tracks orders.

The one genuinely hard problem: how does inventory stay correct when many customers try to buy the last few units of the same product at nearly the same instant?`,
            whyItExists: `This case study exists to combine two lessons that, up to now, have been studied separately: search-systems' read-heavy, eventually-consistent catalog browsing, and transactions-ACID-vs-BASE's need for strong correctness at the exact moment money and inventory change hands.

It also adds a new lesson on top: modeling a long-lived business process (an order) as an **explicit state machine** instead of a single row that just gets updated in place.`,
            coreConcepts: [
                "**Functional requirements**: browse/search the catalog, maintain a cart, check out into an order, track order status, and let sellers manage their own catalog and stock.",
                "**Non-functional requirements**: catalog browsing and search are read-heavy and can tolerate a few seconds of staleness; inventory decrement at checkout needs strong consistency, because overselling a product is a customer-facing failure, not just a display glitch.",
                "**Catalog and search** are served from a dedicated search index (see search-systems), refreshed asynchronously from the authoritative product/inventory database — browsing never needs to reflect an inventory change within milliseconds.",
                "**The cart is not authoritative for inventory**: adding an item to a cart reserves nothing; stock is only actually contended for the moment a customer proceeds to checkout.",
                "**Inventory concurrency control**: optimistic locking (a version-checked `UPDATE` that fails and retries on conflict) versus a reservation/hold-with-TTL pattern (temporarily decrementing available stock for a bounded window during checkout, auto-released if payment doesn't complete).",
                "**The order lifecycle** is modeled as an explicit state machine (`created` -> `payment_pending` -> `paid` -> `inventory_reserved` -> `shipped` -> `delivered`, with cancelled/refunded branches), and checkout itself spans inventory, payment, and order-creation as a multi-step workflow — a natural fit for the `Saga` pattern."
            ],
            howItWorks: `A typical solution walks through these steps:

1. **Clarify requirements.** Single-seller or multi-seller marketplace? Expected catalog size? Are flash sales/limited-stock promotions in scope?
2. **Estimate capacity.** Catalog browsing and search traffic is orders of magnitude higher than actual checkout traffic, but checkout's correctness matters far more than its volume — a single oversold flash-sale item is a worse outcome than a slow search page.
3. **Design the API.** \`GET /search\`, \`GET /products/{id}\`, \`POST /cart\`, \`POST /checkout\`.
4. **Design the data model.** Products (catalog metadata), Inventory (productId, availableQty, version), Orders and OrderItems (the state-machine-driven record of what was actually purchased).
5. **Design the checkout flow.** Create an order in the \`created\` state, attempt an inventory hold for each item using the chosen concurrency strategy, and call the Payment Gateway to charge the customer. On success, convert the hold into a permanent decrement and mark the order \`paid\`; on payment failure or hold-TTL expiry, release the hold and mark the order \`cancelled\` instead.`,
            internalMechanics: `The central decision is how to prevent overselling under concurrent checkout attempts for the same product, and the two realistic approaches make different bets.

**Optimistic locking** issues an \`UPDATE inventory SET qty = qty - 1, version = version + 1 WHERE id = ? AND version = ? AND qty > 0\` at the exact moment of purchase. It's simple and adds no cost when contention is low, but under high contention (a flash sale on one popular SKU) many customers' checkouts race for the same row, and most of them fail the version check and must retry or be told the item just sold out — discovered late, after they've already gone through much of checkout.

**Reservation-with-TTL** instead decrements *available* stock into a \`held\` state the instant checkout begins, giving that specific customer a firm, time-bounded guarantee (e.g. 10 minutes) that the item is theirs to complete paying for, while a background sweeper releases any hold whose TTL expires without a completed payment, returning that stock to the available pool.

This is why reservation-with-TTL is generally preferred for a customer-facing storefront specifically: it turns "did I get it" into an answer the customer receives immediately at the start of checkout, rather than a rejection that can surface only at the very end.`,
            analogy: "Like a small number of concert seats going on sale. Optimistic locking is everyone rushing to click 'buy' at once, and whoever's purchase posts to the system first wins while everyone else is told 'sorry, that one's gone' only after they tried. Reservation-with-TTL is a box office that says 'I'll hold this specific seat under your name for 10 minutes while you go pay' -- a real, bounded commitment that automatically returns to the pool if you never show up to pay."
        },
        mentalModel: "The one decision inventory correctness pivots on is *when* a customer finds out someone else got there first: at the moment of the final database write (optimistic, resolved via retries or late rejection) or at the moment checkout begins (reservation-with-TTL, resolved via a time-bounded hold) -- and that single choice shapes how checkout failures, payment timeouts, and cart abandonment all have to be handled downstream.",
        examples: {
            realWorld: ["Large-scale flash-sale events (e.g. Flipkart's Big Billion Days, Amazon's lightning deals) are widely documented to rely on reservation-based holds specifically because a purely optimistic approach produces an unacceptably high rate of late-stage checkout failures under extreme concurrent demand on a handful of SKUs."],
            code: {
                language: "java",
                snippet: "@Service\nclass InventoryService {\n    private final InventoryRepository repository; // productId -> availableQty, heldQty\n    private static final Duration HOLD_TTL = Duration.ofMinutes(10);\n\n    HoldResult reserve(String productId, int quantity) {\n        int updated = repository.tryHold(productId, quantity, HOLD_TTL);\n        // conditional UPDATE: only succeeds if availableQty >= quantity, decrements available, increments held\n        if (updated == 0) {\n            return HoldResult.outOfStock();\n        }\n        String holdId = repository.recordHold(productId, quantity, Instant.now().plus(HOLD_TTL));\n        return HoldResult.held(holdId);\n    }\n\n    void confirm(String holdId) {\n        repository.commitHold(holdId); // moves held quantity to a permanent decrement\n    }\n\n    void release(String holdId) {\n        repository.releaseHold(holdId); // returns held quantity back to available\n    }\n}",
                explanation: "`tryHold` is a single conditional UPDATE that only succeeds if enough stock is actually available, giving the customer an immediate, firm answer instead of a late rejection; `confirm` and `release` are the two ways a hold resolves -- converted to a permanent sale on successful payment, or returned to the available pool on payment failure or (via a background sweeper) TTL expiry."
            }
        },
        diagram: {
            kind: "flowchart",
            mermaid: "flowchart TD\n    Client -->|browse/search| SearchIndex[(Search Index)]\n    Client -->|cart| CartService[Cart Service]\n    Client -->|checkout| CheckoutService[Checkout Service]\n    CheckoutService -->|hold stock| InventoryService[Inventory Service]\n    InventoryService -->|conditional update| InventoryDB[(Inventory DB)]\n    CheckoutService -->|charge| PaymentGateway[Payment Gateway]\n    CheckoutService -->|create/update order state| OrdersDB[(Orders DB - state machine)]\n    InventoryService -->|TTL expired, no payment| Sweeper[Hold Sweeper] --> InventoryDB",
            caption: "Checkout coordinates an inventory hold, a payment charge, and an order state transition; a background sweeper releases holds that expire without a completed payment, keeping stock accurate without a blocking lock."
        },
        application: {
            whenToUse: ["When an interview wants to test reasoning about inventory correctness under concurrency, not just catalog CRUD.", "As a template for any 'limited quantity, many simultaneous buyers' system."],
            whenNotToUse: ["Don't design the full payment-processing internals here -- that's delegated to the Payment Gateway case study; focus on how checkout orchestrates inventory, payment, and order state together."],
            comparisons: [
                { vs: "Booking System", note: "Both solve 'don't let two customers claim the same limited resource,' but e-commerce inventory is a simple quantity counter per SKU while booking must additionally reason about date-range or seat-identity overlap, not just a raw count." },
                { vs: "Payment Gateway", note: "Checkout delegates the actual money movement to the Payment Gateway case study entirely; this case study's job is coordinating inventory and order state around that external call, not reimplementing payment processing." }
            ],
            advantages: ["Reservation-with-TTL gives customers an immediate, firm answer at the start of checkout instead of a late rejection.", "Separating the search index from the transactional inventory database lets browsing scale independently of checkout correctness.", "Modeling the order as an explicit state machine makes illegal transitions (e.g. shipping an unpaid order) structurally impossible to represent."],
            disadvantages: ["A hold that's never explicitly released (abandoned checkout) ties up inventory until its TTL expires, temporarily understating real availability.", "The Saga-based checkout workflow requires every step to have a working compensating action, which is real design and testing effort beyond a single local transaction.", "Search-index staleness means a product can briefly appear in stock in search results moments after it actually sold out."],
            tradeoffs: ["A longer hold TTL is friendlier to slow customers but keeps stock unavailable to others longer; a shorter TTL frees stock faster but risks expiring on a customer who was still legitimately paying.", "Optimistic locking is simpler to implement than reservation-with-TTL but produces worse customer experience (late rejection) under high contention on popular items."],
            commonMistakes: [
                "Letting the shopping cart decrement inventory just by containing an item, rather than only at checkout.",
                "Using a single UPDATE without any version check or hold mechanism at all, allowing straightforward overselling under concurrent requests.",
                "Treating checkout as one big local transaction spanning inventory, payment, and order creation, instead of an explicit multi-step Saga with compensating actions.",
                "Forgetting to release abandoned holds, silently starving available stock over time as checkouts are started but never completed or explicitly cancelled."
            ]
        },
        practice: {
            think: "Before designing failure handling, write down what happens if the payment charge succeeds but the subsequent step (converting the inventory hold into a permanent sale, or marking the order paid) then fails or crashes -- does your design risk charging a customer for an order the system otherwise has no record of confirming?",
            attempt: "Extend the design to handle a mid-checkout failure after payment has already succeeded, without either losing track of the successful payment or leaving inventory in an inconsistent state.",
            hint: "Model checkout as a Saga: a sequence of local steps (hold inventory, charge payment, confirm order) each with a defined compensating action (release hold, refund payment) that an orchestrator can run in reverse if a later step fails, rather than attempting one distributed transaction across services.",
            solution: "Run checkout as an orchestrated Saga: (1) hold inventory -- compensate by releasing the hold; (2) charge payment via the Payment Gateway, using an idempotency key so a retried charge attempt is safe -- compensate by issuing a refund; (3) confirm the order and commit the inventory decrement as the final step. If step 3 fails after step 2 succeeded, the orchestrator runs the compensating action for step 2 (refund the payment) and step 1 (release the hold), returning the system to a consistent state instead of leaving a customer charged for an order that was never actually confirmed. Persisting the orchestrator's current step lets it resume or compensate correctly even if the process itself crashes mid-workflow.",
            explanation: "The Saga pattern is the standard answer whenever a single logical operation spans multiple services with no shared database transaction: each step's compensating action is designed up front, so a failure partway through unwinds cleanly instead of leaving inconsistent state that has to be fixed manually."
        },
        interviewQuestions: {
            beginner: ["Why doesn't adding an item to a cart reserve inventory for that customer?", "What is the difference between optimistic locking and reservation-with-TTL for preventing overselling?", "Why can the product search index tolerate being a few seconds stale when the inventory database can't?"],
            intermediate: ["Why would a customer-facing storefront generally prefer reservation-with-TTL over pure optimistic locking?", "What should happen to an inventory hold if a customer starts checkout but never completes payment?", "Why is the order lifecycle modeled as an explicit state machine instead of a single mutable status field?"],
            advanced: ["How would you handle a payment that succeeds but whose confirmation callback is lost or delayed, given the Saga-based checkout flow?", "How would you design checkout for a flash sale on a single SKU with extremely high concurrent demand?", "How would this design change for a multi-seller marketplace where different sellers manage their own inventory independently?"],
            followUps: ["What happens if a customer has two browser tabs open and tries to check out the same cart twice at nearly the same instant?", "How would your capacity estimate change during a planned flash sale versus average daily traffic?"]
        },
        videos: [{ title: "System Design Interview: Architecture of Amazon, Flipkart like e-commerce system with @gkcs", creator: "sudoCODE", url: "https://www.youtube.com/watch?v=2BWr0fsDSs0" }],
        revisionCheatSheet: [
            "Cart contents don't reserve stock -- inventory is only contended for at checkout.",
            "Optimistic locking (version-checked update) resolves contention via retries/late rejection; reservation-with-TTL resolves it via an immediate, time-bounded hold.",
            "Model the order lifecycle as an explicit state machine, not a single status field that can be set to anything at any time.",
            "Checkout spans inventory, payment, and order creation -- treat it as a Saga with a compensating action defined for every step.",
            "Keep the search index and the transactional inventory database separate; browsing tolerates staleness, checkout correctness cannot."
        ],
        assessment: {
            questions: [
                { q: "Why doesn't placing an item in a shopping cart reserve inventory for that customer?", options: ["Carts are stored only on the client and the server never sees them", "Inventory is only genuinely contended for at checkout, so reserving it earlier would tie up stock for customers who may never complete a purchase", "Reserving inventory at cart-add time is technically impossible", "Carts always expire within one minute"], correctIndex: 1, explanation: "Treating cart contents as a reservation would let browsing alone starve available stock; contention is deferred to checkout, when a customer is actually attempting to buy." },
                { q: "What is the main advantage of reservation-with-TTL over pure optimistic locking for checkout?", options: ["It requires less code to implement", "It gives the customer an immediate, firm answer at the start of checkout instead of a late rejection discovered after most of checkout is complete", "It removes the need for a database transaction entirely", "It guarantees the item can never sell out"], correctIndex: 1, explanation: "Optimistic locking only resolves contention at the final write, which can reject a customer late in the flow; a reservation hold answers 'did I get it' immediately when checkout begins." },
                { q: "Why is checkout modeled as a Saga (a sequence of steps with compensating actions) rather than a single distributed transaction across inventory, payment, and order services?", options: ["Sagas are required by all payment processors", "A single ACID transaction can't span independent services with separate databases, so each step needs its own compensating action (like a refund) to undo it if a later step fails", "Sagas make checkout faster under all conditions", "It removes the need for an order state machine"], correctIndex: 1, explanation: "Inventory, payment, and order services typically have separate databases with no shared transaction boundary, so consistency across them is achieved by defining compensating actions for each step instead of one atomic commit." },
                { q: "Why can the product search index tolerate a few seconds of staleness while the inventory database cannot?", options: ["Search results are never actually read by users", "Search/browse is a read-heavy, non-transactional view of the catalog, while inventory changes must be correct at the exact moment a purchase is confirmed to avoid overselling", "Search indexes cannot be updated more than once a day", "Inventory data is not stored in a database at all"], correctIndex: 1, explanation: "Browsing tolerates eventual consistency because a slightly stale product listing is a minor inconvenience, whereas an inventory miscount at the moment of purchase directly causes overselling." }
            ]
        }
    }),
    buildTopic({
        id: "case-study-booking-system",
        module: "case-studies-hld",
        order: 1408,
        title: "Case Study: Booking System (hotel/ticket booking)",
        track: "Case Study",
        difficulty: "Medium",
        prerequisites: ["distributed-locks", "transactions-acid-vs-base", "databases-sql-vs-nosql"],
        relatedTopics: ["case-study-ecommerce", "case-study-payment-gateway", "idempotency"],
        estimatedMinutes: 45,
        theory: {
            definition: `Design a system for booking a shared, limited resource — a hotel room for a date range, or a specific seat on a flight or at an event.

The central challenge: guarantee that no two customers are ever confirmed for the same resource at an overlapping time, while still supporting fast availability search across huge inventory.`,
            whyItExists: `**E-commerce's inventory problem is a single counter** — how many units of this SKU are left. Booking generalizes that into a **range or identity conflict problem**: is this specific room free for these specific dates, or is this specific seat still unclaimed?

That change in what "conflict" even means forces a genuine comparison between three concurrency strategies: blocking (**pessimistic**), non-blocking-with-retry (**optimistic**), and time-bounded (**reservation**).`,
            coreConcepts: [
                "**Functional requirements**: search availability by location/date-range or by event+seat, place a hold, confirm/pay to finalize, and cancel an existing booking.",
                "**Non-functional requirements**: availability search must be fast and can tolerate slight staleness (occasionally showing a room that turns out just-booked is an acceptable rare edge case resolved at confirm time); the actual booking confirmation must be strongly consistent — double-booking the same resource is not acceptable.",
                "**Pessimistic locking**: acquire a lock (a row-level `SELECT ... FOR UPDATE` or a distributed lock keyed by the resource) before confirming a booking, blocking any concurrent competing attempt until the lock is released. Correctness is simple to reason about, but a popular resource serializes every booking attempt through that one lock, and a crashed client can wedge it until a lock timeout fires.",
                "**Optimistic locking**: attempt the booking via an overlap check plus an atomic insert protected by a uniqueness or exclusion constraint on `(resourceId, dateRange)`, letting contention resolve through retries or rejection rather than blocking. Scales better under low contention but can reject a customer late, after they believed they had the resource.",
                "**Reservation-with-TTL**: create an explicit, short-lived hold the instant checkout begins, giving the customer a firm, time-bounded promise on the resource without a fully blocking lock; a background sweeper releases any hold whose TTL expires without a completed payment.",
                "**Availability-search query design**: an efficient range-overlap check — is there any existing confirmed booking or active hold for this resource whose date range intersects the requested range — backed by an index or dedicated availability-calendar table, not a scan over every historical booking."
            ],
            howItWorks: `A typical solution walks through these steps:

1. **Clarify requirements.** Is this a single resource type with a date range (hotel rooms), or a seat map (flights/events)? Seat maps add a spatial/identity dimension on top of time.
2. **Estimate capacity.** Search traffic vastly exceeds actual confirmed bookings — a search:book ratio of 1000:1 or higher is typical. That means the availability-search path needs to scale horizontally and cache aggressively, while the confirmation path needs correctness far more than raw throughput.
3. **Design the API.** \`GET /search?location&checkin&checkout\`, \`POST /bookings/hold\`, \`POST /bookings/{id}/confirm\`.
4. **Design the data model.** Resources (rooms/seats), Bookings (resourceId, dateRange or seatId, status, holdExpiresAt), and an availability index/calendar supporting fast range queries.
5. **Design the booking flow.** The user searches against a fast, possibly slightly-stale availability index, then requests a hold. At that point the server performs a genuine overlap check against confirmed bookings and active holds using the chosen concurrency strategy, and if clear, creates a short-TTL hold. The user pays (delegating to the Payment Gateway); on success the hold converts to a confirmed booking, and on failure or TTL expiry it's released back to the pool.`,
            internalMechanics: `The central decision is choosing between pessimistic locking, optimistic locking, and reservation-with-TTL for a date-range resource:

| Strategy | How it works | Weakness |
|---|---|---|
| **Pessimistic locking** | Lock the specific resource (e.g. a distributed lock or \`SELECT ... FOR UPDATE\`) for the duration of the booking attempt, blocking any competing attempt until released — the simplest way to guarantee correctness. | Serializes every attempt on a popular resource through one lock, and a client that crashes while holding it can wedge that resource for everyone else until a lock timeout fires. |
| **Optimistic locking** | Run an overlap check plus an atomic insert guarded by a database constraint (e.g. an exclusion constraint on the date range); never blocks anyone. | Under real contention, a customer can proceed through most of checkout only to be rejected right at the final confirmation step. |
| **Reservation-with-TTL** | Turn the "am I safe" answer into a real, time-bounded commitment available immediately at hold time — the resource genuinely can't be taken by anyone else during that window. | Needs a background sweeper to reclaim holds that expire without a completed payment. |

This is why reservation-with-TTL is the most common real-world choice for consumer-facing booking flows: it gives the customer a clear, bounded-time promise instead of either an open-ended wait or a late rejection.`,
            analogy: "Like reserving a table at a popular restaurant. Pessimistic locking is the host physically holding a 'reserved' sign over the table for whoever calls first, refusing every other caller until that one caller either confirms or hangs up. Optimistic locking is letting several callers all believe they got the table, only telling the losers when they actually show up. Reservation-with-TTL is the host saying 'I'll hold it 15 minutes just for you' -- a real, bounded commitment that automatically releases back to the pool if you don't show."
        },
        mentalModel: "Booking generalizes e-commerce's single-counter inventory problem into a range/identity conflict problem, and the concurrency-control choice is really a choice about *when* a customer finds out someone beat them to the resource -- immediately and blocked, late and rejected, or immediately and time-bounded.",
        examples: {
            realWorld: ["Consumer booking flows like Booking.com and OpenTable are commonly described as using a short-lived hold at the start of checkout specifically so a customer sees a room or table as reserved-for-them while they enter payment details, rather than discovering a conflict only after submitting payment."],
            code: {
                language: "java",
                snippet: "@Service\nclass BookingService {\n    private static final Duration HOLD_TTL = Duration.ofMinutes(15);\n    private final AvailabilityRepository availability; // overlap-checked inserts\n\n    HoldResult hold(String resourceId, DateRange range) {\n        boolean noConflict = availability.tryInsertHold(resourceId, range, Instant.now().plus(HOLD_TTL));\n        // tryInsertHold performs the overlap check and insert atomically, guarded by an exclusion constraint\n        if (!noConflict) {\n            return HoldResult.unavailable();\n        }\n        return HoldResult.held(availability.lastHoldId());\n    }\n\n    void confirm(String holdId) {\n        availability.convertHoldToBooking(holdId); // finalizes; hold no longer expires\n    }\n\n    void release(String holdId) {\n        availability.releaseHold(holdId); // used by cancellation, payment failure, or TTL sweeper\n    }\n}",
                explanation: "`tryInsertHold` performs the overlap check and the insert as one atomic operation guarded by a database constraint, so two concurrent hold attempts for overlapping ranges can't both succeed; `release` is a single shared code path invoked by cancellation, payment failure, or a background TTL sweeper, so availability is restored the same way regardless of why the hold ended."
            }
        },
        diagram: {
            kind: "flowchart",
            mermaid: "flowchart TD\n    Client -->|search| SearchService[Search Service]\n    SearchService --> AvailIndex[(Availability Index/Cache)]\n    Client -->|request hold| BookingService[Booking Service]\n    BookingService -->|overlap check, conditional insert| AvailDB[(Availability DB)]\n    BookingService -->|charge| PaymentGateway[Payment Gateway]\n    PaymentGateway -->|success| BookingService\n    BookingService -->|confirm| BookingsDB[(Bookings DB)]\n    AvailDB -->|TTL expired| Sweeper[Hold Sweeper] --> AvailDB",
            caption: "Search reads from a fast, slightly-stale availability index; placing a hold is a single atomic overlap-checked insert, giving the customer an immediate answer, and a sweeper releases holds that expire without completed payment."
        },
        application: {
            whenToUse: ["When an interview wants to test reasoning about resource-conflict concurrency for a range or identity, not just a simple counter.", "As a template for any 'shared, limited, time-or-identity-scoped resource' system (equipment rental, appointment scheduling)."],
            whenNotToUse: ["Don't design airline-style deliberate overbooking strategies or dynamic seat-map pricing here unless explicitly asked -- the core scope is preventing accidental double-booking, not revenue-optimization overbooking."],
            comparisons: [
                { vs: "E-commerce Platform", note: "E-commerce inventory is a simple quantity counter per SKU; booking must additionally reason about date-range or seat-identity overlap, which is why a plain version-checked counter update isn't sufficient here." },
                { vs: "Payment Gateway", note: "A booking hold is conceptually similar to a payment authorization hold -- both reserve something (a resource, or funds) for a bounded time before a final commit or release." }
            ],
            advantages: ["Reservation-with-TTL gives customers an immediate, firm commitment without indefinitely blocking other customers.", "A dedicated availability index keeps search fast and horizontally scalable, separate from the stricter consistency needs of confirmation.", "A single shared release code path (cancellation, payment failure, TTL expiry) keeps availability-restoration logic consistent regardless of cause."],
            disadvantages: ["An abandoned hold still occupies the resource until its TTL expires, temporarily understating true availability.", "Pessimistic locking, if used instead, can wedge a popular resource for all other customers if a holding client crashes.", "Search staleness means a resource can briefly appear available in search results after it has actually just been held or booked."],
            tradeoffs: ["A longer hold TTL is friendlier to slow customers but keeps a contested resource unavailable to others for longer; a shorter TTL frees it faster but risks expiring on a customer who was still legitimately paying.", "Pessimistic locking is simpler to reason about than reservation-with-TTL but scales worse under contention and risks being wedged by a crashed client."],
            commonMistakes: [
                "Checking availability and inserting the booking as two separate steps instead of one atomic overlap-checked operation, reintroducing a race condition.",
                "Modeling availability as a simple boolean per resource instead of an actual date-range overlap check, which breaks the moment a resource can be booked for different, non-overlapping ranges by different customers.",
                "Forgetting to release abandoned holds, silently starving availability over time as checkouts are started but never completed or explicitly cancelled.",
                "Using a single global lock across all resources instead of scoping locking/holds to the specific resource being booked, serializing unrelated bookings for no reason."
            ]
        },
        practice: {
            think: "Before designing cancellation, write down what happens to a hold that a user abandons mid-checkout (never pays, never explicitly cancels) -- does availability recover on its own, and after how long?",
            attempt: "Extend the design to support cancellations that issue a refund and immediately reopen availability, and make sure abandoned holds are cleaned up the same way.",
            hint: "Treat cancellation as a state transition (confirmed -> cancelled) that both restores availability and triggers a compensating payment action, and route hold-TTL expiry through that same 'restore availability' code path instead of a separate one triggered only by explicit user cancellation.",
            solution: "Unify 'release a resource back to availability' as a single idempotent operation invoked by three distinct triggers: an explicit user cancellation (which also triggers a refund via the Payment Gateway), a hold's TTL expiring without completed payment (via a background sweeper), and a failed payment attempt. Each path ends in the same operation -- mark the hold/booking as released and restore it into the availability index -- keyed so that a double-release (e.g. the sweeper and an explicit cancellation racing against each other) is a safe no-op rather than an error.",
            explanation: "Consolidating release logic into one shared path keeps behavior consistent regardless of *why* a resource became available again, avoiding subtly different restoration logic for 'abandoned,' 'explicitly cancelled,' and 'payment failed' that could otherwise drift out of sync with each other over time."
        },
        interviewQuestions: {
            beginner: ["Why is booking a harder concurrency problem than a simple inventory counter?", "What does it mean for two bookings on the same resource to 'overlap,' and why does that definition matter?", "Why can availability search tolerate slight staleness while booking confirmation cannot?"],
            intermediate: ["Compare pessimistic locking, optimistic locking, and reservation-with-TTL for preventing double-booking.", "Why is reservation-with-TTL generally preferred for consumer-facing booking flows specifically?", "How would you design the availability-search query so a range-overlap check is fast rather than a full table scan?"],
            advanced: ["How would you handle a distributed lock held by a client that crashes before releasing it, if using pessimistic locking?", "How would this design change for a seat map (flights/events) versus a single-unit resource per date range (hotel rooms)?", "How would you support a 'waitlist' feature that automatically offers a resource to the next customer if a confirmed booking is cancelled?"],
            followUps: ["What happens if two holds for barely-overlapping date ranges (e.g. one ends the same day the other begins) are requested simultaneously -- does your overlap check handle boundary conditions correctly?", "How would your capacity estimate change for a single wildly popular event (e.g. a concert) selling out in minutes versus steady-state hotel bookings?"]
        },
        videos: [{ title: "System Design: Hotel Booking", creator: "System Design Fight Club", url: "https://www.youtube.com/watch?v=Ale7Fn921GQ" }],
        revisionCheatSheet: [
            "Booking generalizes a simple inventory counter into a date-range or seat-identity overlap problem.",
            "Pessimistic locking blocks and is simple but can wedge a resource if a client crashes; optimistic locking never blocks but can reject late; reservation-with-TTL gives an immediate, time-bounded commitment.",
            "Perform the overlap check and the hold insert as a single atomic operation, never as two separate steps.",
            "Route cancellation, payment failure, and hold-TTL expiry through one shared, idempotent 'release availability' code path.",
            "Keep availability search fast and slightly-stale-tolerant, separate from the strongly-consistent confirmation path."
        ],
        assessment: {
            questions: [
                { q: "Why is a hotel/ticket booking system's concurrency problem harder than e-commerce's simple inventory counter?", options: ["Booking systems have fewer customers", "Booking must check for overlap between date ranges or seat identities, not just decrement a single quantity", "Booking systems don't need a database", "Payment is not involved in booking"], correctIndex: 1, explanation: "Two bookings for the same resource only conflict if their date ranges (or seat identities) actually overlap, which is a fundamentally richer check than a simple quantity-remaining counter." },
                { q: "What is the main advantage of reservation-with-TTL over pessimistic locking for booking confirmation?", options: ["It eliminates the need for a database", "It gives the customer an immediate, time-bounded commitment without indefinitely blocking other customers the way a held lock can if a client crashes", "It guarantees the resource is available forever once held", "It is required by all booking platforms by law"], correctIndex: 1, explanation: "Reservation-with-TTL avoids the risk of pessimistic locking wedging a resource indefinitely if a client crashes mid-hold, while still giving the customer a real, bounded guarantee." },
                { q: "Why must the overlap check and the hold insertion happen as a single atomic operation rather than two separate steps?", options: ["Atomic operations are always faster", "Splitting them into check-then-insert creates a race condition where two concurrent requests can both pass the check before either inserts", "Databases do not support atomic inserts", "It has no effect on correctness"], correctIndex: 1, explanation: "A check-then-insert sequence is a classic race condition; performing both as one atomic operation (e.g. guarded by a database exclusion constraint) ensures only one of two conflicting concurrent requests can succeed." },
                { q: "Why should hold-TTL expiry, explicit cancellation, and payment failure all route through the same 'release availability' code path?", options: ["It reduces the number of database tables needed", "It keeps availability-restoration behavior consistent regardless of why the resource became free again, and makes double-release safe as a no-op", "Only one of these three cases actually needs to restore availability", "It removes the need for a background sweeper"], correctIndex: 1, explanation: "Using one shared, idempotent release path avoids subtly different restoration logic for each cause drifting out of sync, and makes it safe if two triggers (e.g. a sweeper and an explicit cancel) race against each other." }
            ]
        }
    }),
    buildTopic({
        id: "case-study-payment-gateway",
        module: "case-studies-hld",
        order: 1409,
        title: "Case Study: Payment Gateway",
        track: "Case Study",
        difficulty: "Hard",
        prerequisites: ["idempotency", "messaging-event-driven", "security-fundamentals"],
        relatedTopics: ["case-study-ecommerce", "case-study-booking-system", "distributed-systems-fundamentals"],
        estimatedMinutes: 55,
        theory: {
            definition: `Design the service that sits between a merchant's checkout flow and an external payment processor (Stripe/PayPal/Razorpay-style). It accepts a charge request, talks to the processor, and tracks a payment through its full lifecycle from authorization to settlement.

The hard requirement: it must never double-charge a card, even when the merchant's client retries the exact same request.`,
            whyItExists: `This is the one case study where a single design flaw directly costs real money. It exists to make **idempotency**, the **Saga pattern**, and **asynchronous webhook confirmation** feel non-negotiable rather than theoretical.

Every other case study in this track can tolerate an occasional retry-related duplicate somewhere. A payment system cannot.`,
            coreConcepts: [
                "**Functional requirements**: accept a payment request tied to a client-generated idempotency key, authorize funds, `capture` (actually move money) either immediately or later, settle, and support full or partial refunds.",
                "**Non-functional requirements**: correctness dominates every other concern — extremely strong consistency around 'has this charge already happened,' full auditability of every state transition, and resilience to the external processor being slow or temporarily unavailable.",
                "**Idempotency keys**: the client generates one unique key per logical payment attempt and resends it with every retry of that attempt. The gateway persists a mapping from idempotency key to result *before* calling the external processor, so a retried request with the same key returns the original result instead of charging again.",
                "**Payment state machine**: `initiated` -> `authorized` -> `captured` -> `settled` -> `refunded`, plus a `failed`/`declined` branch, with every transition validated so a payment can't, for example, be captured twice or refunded before it was ever captured.",
                "**Asynchronous webhooks**: settlement and some fraud/risk holds complete on the processor's own timeline rather than synchronously in the API response, so the gateway exposes a webhook endpoint the processor calls back to advance the state machine. Since webhook delivery itself is at-least-once, webhook handlers must be idempotent too.",
                "**The Saga pattern** for the multi-step order+payment+inventory workflow: since payment success and, e.g., inventory confirmation live in separate services with no shared database transaction, checkout is modeled as a sequence of local steps, each with a compensating action (a refund compensates a charge), instead of one distributed transaction.",
                "**PCI-DSS awareness**: raw card numbers are never stored in, or even transit through, the gateway's own database. Card details are tokenized by the external processor (or a PCI-compliant vault), and the gateway only ever stores and passes around an opaque token — drastically shrinking its own compliance surface."
            ],
            howItWorks: `A typical solution walks through these steps:

1. **Clarify requirements.** Which external processors are supported? Synchronous auth-then-capture, or auth-only with capture deferred to shipment (common in e-commerce)?
2. **Estimate capacity.** Payment volume is usually modest relative to browsing traffic elsewhere in the wider platform, but peak load (flash sales) and the sheer cost of ever getting this wrong dominate the design far more than raw throughput does.
3. **Design the API.** \`POST /payments {idempotencyKey, amount, token}\` returns a payment in \`authorized\` or \`failed\` state; \`POST /payments/{id}/capture\`; \`POST /payments/{id}/refund\`.
4. **Design the data model.** Payments (id, idempotencyKey unique, state, amount, processorRef) plus an append-only PaymentEvents/ledger table recording every state transition for audit.
5. **Design the request flow.** On \`POST /payments\`, first check the idempotency-key table — if a result already exists for this key, return it immediately without contacting the processor again. Otherwise, call the external processor, persist the result keyed by that idempotency key, and only then respond to the caller.`,
            internalMechanics: `The central mechanism is that the idempotency-key check-and-record must happen as one atomic sequence, and specifically must account for the case where the process crashes *between* calling the processor and recording the result.

Concretely: the gateway first inserts the idempotency key with status \`in_progress\` (a unique constraint on the key column prevents a concurrent duplicate insert from a simultaneous retry), then calls the external processor, then updates that same row with the final outcome. If the process dies after the processor call but before the update, a retry with the same key finds the row still \`in_progress\` — and must not simply call the processor again blindly. It has to **reconcile** by querying the processor for the actual outcome of that attempt, since the charge may well have already gone through.

This is the one edge case naive idempotency-key implementations miss, and it's exactly why the stored row needs to carry enough state to know whether the external call was ever actually made.

The payment itself moves through a strict state machine, and each stage means something specific:

| Stage | What it means | What typically triggers it |
|---|---|---|
| \`initiated\` | Payment request received and recorded; nothing has happened with the processor yet. | Client calls \`POST /payments\`. |
| \`authorized\` | The processor has confirmed funds are available and held, but money hasn't moved yet. | Successful response from the processor's authorize call. |
| \`captured\` | Money has actually been moved from the customer. | Explicit capture call, immediately or deferred (e.g. to shipment). |
| \`settled\` | Funds have cleared with the processor, on the processor's own timeline. | Asynchronous settlement webhook from the processor. |
| \`refunded\` | Some or all of the captured amount has been returned. | Refund request, validated against the captured amount. |
| \`failed\` / \`declined\` | The attempt was rejected at authorization or capture. | Processor decline, fraud hold, or expired authorization. |

Layered on top, the **Saga pattern** handles the cross-service half of the same problem: a failure after payment succeeds but before the order is marked paid must trigger a compensating refund, rather than leaving a customer charged for an order the rest of the system otherwise has no record of.`,
            analogy: "Like a bank teller who, before cashing any check, first writes its serial number into a ledger under 'processing' -- if the same check is presented again while that entry still says 'processing' or 'already paid,' the teller consults the ledger instead of blindly paying out a second time, and the ledger itself becomes the definitive record of exactly which checks were ever actually cashed."
        },
        mentalModel: "Everything in this design serves one non-negotiable invariant: the same logical payment attempt, no matter how many times it's retried over an unreliable network, must result in exactly one real charge -- idempotency keys, the state machine, and the Saga pattern are three different layers all defending that same invariant at different points in the request's life.",
        examples: {
            realWorld: ["Stripe's own public API documentation describes idempotency keys nearly identically to this design, explicitly recommending clients generate one UUID per logical operation and retry with the same key on any network failure or timeout."],
            code: {
                language: "java",
                snippet: "@Service\nclass PaymentService {\n    private final IdempotencyStore idempotency; // key -> {status, result}\n    private final PaymentProcessorClient processor;\n    private final PaymentRepository payments;\n\n    PaymentResult charge(String idempotencyKey, ChargeRequest req) {\n        Optional<PaymentResult> existing = idempotency.findCompleted(idempotencyKey);\n        if (existing.isPresent()) {\n            return existing.get(); // safe replay: no second call to the processor\n        }\n        if (!idempotency.tryMarkInProgress(idempotencyKey)) {\n            // a concurrent request already started this same key; reconcile instead of double-charging\n            return idempotency.reconcile(idempotencyKey, processor);\n        }\n        PaymentResult result;\n        try {\n            result = processor.charge(req.amount(), req.token());\n        } catch (ProcessorException e) {\n            result = PaymentResult.failed(e.getMessage());\n        }\n        idempotency.recordResult(idempotencyKey, result);\n        payments.save(req, result);\n        return result;\n    }\n}",
                explanation: "The idempotency store is checked before ever contacting the processor, and a unique constraint on the key prevents two concurrent requests with the same key from both reaching the processor; a request that finds the key already `in_progress` reconciles the real outcome instead of assuming it's safe to call the processor again."
            }
        },
        diagram: {
            kind: "flowchart",
            mermaid: "flowchart TD\n    Merchant[Merchant Checkout] -->|POST /payments with idempotencyKey| PaymentGateway[Payment Gateway]\n    PaymentGateway -->|check/record key| IdempotencyStore[(Idempotency Store)]\n    PaymentGateway -->|charge| Processor[External Processor - Stripe/PayPal]\n    Processor -->|async webhook| PaymentGateway\n    PaymentGateway -->|update state machine| Ledger[(PaymentEvents Ledger)]\n    PaymentGateway -->|compensate on failure| OrderService[Order Service - Saga]",
            caption: "Every charge attempt checks and atomically records its idempotency key before contacting the external processor; asynchronous webhooks advance the payment's state machine, and a Saga-based compensating action (refund) unwinds a charge if a later checkout step fails."
        },
        application: {
            whenToUse: ["Whenever any checkout flow needs to move real money and must survive client retries without double-charging.", "As a template for any 'external, unreliable, money-moving dependency' problem where idempotency is mandatory rather than optional."],
            whenNotToUse: ["Don't build a full in-house card-processing/PCI-scope system here -- the realistic design tokenizes card details via an external processor or vault and keeps raw card numbers out of this service entirely."],
            comparisons: [
                { vs: "E-commerce Platform", note: "The e-commerce case study delegates the actual money movement to this Payment Gateway design; this case study's job is charge correctness and lifecycle tracking, not catalog or cart logic." },
                { vs: "Booking System", note: "A payment authorization hold and a booking's reservation-with-TTL hold are conceptually the same idea applied to different resources -- funds versus a room/seat -- both giving a bounded, real commitment before final confirmation." }
            ],
            advantages: ["Idempotency keys make retries safe by default, which is essential given how often clients legitimately retry after a timeout.", "An explicit state machine plus an append-only ledger gives full auditability of exactly what happened to every payment.", "Tokenization via the external processor keeps raw card data out of the gateway's own systems, shrinking its PCI-DSS compliance burden dramatically."],
            disadvantages: ["Reconciling an `in_progress` idempotency-key row after a mid-call crash adds real implementation complexity beyond the simple check-then-call-then-record happy path.", "Relying on asynchronous webhooks means the gateway must tolerate a window where a payment's true state and its locally recorded state can briefly disagree.", "The Saga pattern requires every step in the broader checkout workflow to have a correctly-implemented compensating action, which is easy to design incompletely."],
            tradeoffs: ["Synchronous auth-then-capture is simpler to reason about but ties up authorized funds longer than necessary for flows where capture legitimately happens later (e.g. at shipment).", "Treating webhooks as the source of truth for settlement is more resilient to processor timing than trying to get a synchronous final answer, but adds eventual-consistency handling the gateway's own state must accommodate."],
            commonMistakes: [
                "Checking for an idempotency key's existence and calling the processor as two separate, non-atomic steps, allowing a race where two concurrent retries both reach the processor.",
                "Blindly retrying the external processor call whenever an idempotency key is found already `in_progress`, instead of reconciling the real outcome first.",
                "Storing raw card numbers anywhere in the gateway's own database instead of relying on tokenization from the start.",
                "Designing webhook handlers as if webhook delivery were exactly-once, without making them idempotent against duplicate webhook deliveries."
            ]
        },
        practice: {
            think: "Before designing refunds, write down whether a refund should be modeled as a brand-new payment record or as a state transition on the existing charge, and what should happen if the same refund request is itself retried.",
            attempt: "Extend the design to support partial refunds and idempotent refund retries, without needing a human to manually check whether a previous retry already refunded the payment.",
            hint: "Apply the exact same idempotency-key pattern used for charges to refunds: a refund request also carries a client-generated idempotency key, checked and recorded atomically before calling the processor's refund API, with the running total of already-refunded amount tracked so a partial refund can never exceed the original charge.",
            solution: "Add a Refunds table (paymentId, idempotencyKey unique, amount, state) using the identical insert-`in_progress`-then-call-then-update pattern already used for charges. Before allowing a new refund, sum existing successful refunds for that payment and reject any request that would push the cumulative total above the original charge amount. A retried refund request carrying the same idempotency key short-circuits to the previously recorded result exactly like a retried charge does, so no manual reconciliation is ever needed.",
            explanation: "Refunds are structurally a mirror image of charges -- money moving the other direction -- so the same idempotency mechanism applies unchanged; the only genuinely new invariant is bounding cumulative refunds by the original charge amount, which is a simple aggregate check layered on top of the existing pattern rather than a new mechanism entirely."
        },
        interviewQuestions: {
            beginner: ["Why can't a client simply retry a payment request without an idempotency key whenever it doesn't receive a response?", "What does it mean for a payment to move through states like authorized, captured, and settled?", "Why does this system avoid storing raw card numbers at all?"],
            intermediate: ["Walk through what the gateway does, step by step, when it receives a payment request with an idempotency key it has never seen before versus one it has.", "Why must webhook handlers be idempotent, given that webhook delivery is at-least-once?", "How does the Saga pattern let checkout recover cleanly if payment succeeds but a later step in the workflow fails?"],
            advanced: ["How would you handle a crash that occurs after the gateway calls the external processor but before it records the result locally?", "How would you design reconciliation between the gateway's locally recorded payment states and the processor's actual records, run periodically as a safety net?", "How would this design change to support multiple payment processors simultaneously, with automatic failover if one is down?"],
            followUps: ["What happens if a merchant's client generates a new idempotency key for what is actually a retry of the same logical payment, due to a bug -- what failure mode does that reintroduce?", "How would your capacity and reliability requirements change for a payment gateway used exclusively for high-value B2B transactions versus high-volume low-value consumer purchases?"]
        },
        videos: [{ title: "System Design 17: Design Payment Gateway | Payment System | Stripe | Paypal | Razorpay | HLD | LLD", creator: "InterviewWithBunny", url: "https://www.youtube.com/watch?v=7EnqCwQOddY" }],
        revisionCheatSheet: [
            "Idempotency keys are non-negotiable: check-and-atomically-record before ever calling the external processor.",
            "A crash between calling the processor and recording the result must be handled by reconciling the real outcome, not by blindly retrying the call.",
            "Model payments as an explicit state machine (initiated -> authorized -> captured -> settled -> refunded) with an append-only audit ledger.",
            "Treat webhook delivery as at-least-once; webhook handlers must be idempotent just like the charge API itself.",
            "Never store raw card numbers -- tokenize via the external processor to keep the gateway's own PCI-DSS scope minimal."
        ],
        assessment: {
            questions: [
                { q: "Why is an idempotency key essential for a payment gateway's charge API?", options: ["It makes the API response faster", "It lets a client safely retry the same logical payment attempt after a network failure without risking a second real charge", "It is required to encrypt the request", "It replaces the need for a payment state machine"], correctIndex: 1, explanation: "Network failures make client retries inevitable; an idempotency key ensures a retried request with the same key returns the original result instead of charging the customer again." },
                { q: "What must happen if the gateway crashes after calling the external processor but before recording the result locally, and a retry with the same idempotency key then arrives?", options: ["The retry should be rejected outright", "The retry should call the processor again unconditionally", "The gateway must reconcile by querying the processor for the actual outcome of the original attempt, since the charge may have already succeeded", "The retry should always be treated as a new, separate payment"], correctIndex: 2, explanation: "Blindly retrying the processor call in this scenario risks a double charge if the original call actually succeeded; the safe approach is to check the processor for the real outcome before deciding what to do." },
                { q: "Why does the payment gateway rely on asynchronous webhooks from the external processor rather than getting a fully synchronous final answer for every operation?", options: ["Webhooks are faster than any synchronous API call", "Some operations, like settlement, complete on the processor's own timeline rather than instantly, so the gateway needs a callback mechanism to learn about state changes that happen later", "Synchronous responses are not supported by any payment processor", "Webhooks eliminate the need for a payment state machine"], correctIndex: 1, explanation: "Settlement and certain fraud/risk holds are processed asynchronously by the external processor, so the gateway's state machine advances via webhook callbacks rather than a single synchronous response." },
                { q: "Why does the gateway store only a token (not the raw card number) after a card is entered?", options: ["Tokens are faster to look up in a database", "Storing raw card numbers would put the gateway's own systems in scope for the full PCI-DSS compliance burden, which tokenization via the external processor avoids", "Tokens are required for idempotency keys to work", "Card numbers cannot be transmitted over HTTPS"], correctIndex: 1, explanation: "Tokenizing card details through the external processor (or a PCI-compliant vault) means the gateway never handles raw card numbers, drastically shrinking its own compliance scope." }
            ]
        }
    }),
    buildTopic({
        id: "case-study-ride-sharing",
        module: "case-studies-hld",
        order: 1410,
        title: "Case Study: Ride Sharing (Uber-style)",
        track: "Case Study",
        difficulty: "Hard",
        prerequisites: ["queues-vs-streams", "distributed-systems-fundamentals", "load-balancing"],
        relatedTopics: ["case-study-real-time-analytics", "case-study-chat-application", "scalability-and-performance"],
        estimatedMinutes: 55,
        theory: {
            definition: `Design a ride-hailing platform (Uber/Lyft-style). Riders request a trip; the system matches them with a nearby available driver in real time, tracks the trip's live location, computes pricing including demand-based surge, and manages the trip through its full lifecycle.

All of this is built on top of a continuous, extremely high-volume stream of driver location updates.`,
            whyItExists: `This case study is deliberately the one where **sheer write throughput**, not read traffic or storage size, is the dominant scaling challenge.

Every active driver's phone pings its location every few seconds, regardless of whether a match is happening. So the system must ingest and index a constantly-moving dataset at massive scale before it can even attempt to answer "who's the nearest available driver."`,
            coreConcepts: [
                "**Functional requirements**: request a ride, match to a nearby available driver, track live location of driver and rider during a trip, compute a fare including surge pricing, and complete or cancel a trip.",
                "**Non-functional requirements**: location ingestion is the highest-throughput write path in the whole system; matching must be low-latency (riders expect a match within seconds); trip state must remain durable and consistent even if a driver's connection drops mid-trip.",
                "**Geospatial indexing for nearby-driver matching**: rather than scanning all drivers and computing distance to each one, driver locations are indexed by `geohashing` (encoding lat/lng into a string prefix so nearby locations share a prefix, enabling a fast prefix-range lookup) or a `quad-tree` (recursively subdividing the map into cells with roughly even driver density). This turns 'find drivers near X' into a fast indexed lookup instead of a full scan.",
                "**Real-time location pipeline**: driver apps stream location updates through a high-throughput ingestion path (a log/queue like Kafka) into a location service that continuously maintains the current spatial index, decoupling the sheer volume of location writes from the rest of the system.",
                "**Matching-algorithm trade-offs**: pure nearest-driver matching minimizes a single rider's wait time but can starve some drivers of rides while over-concentrating demand on others. Matching that also weighs driver idle time or fairness alongside proximity trades a slightly longer wait for some riders against a more even distribution of trips across the driver pool.",
                "**Surge pricing (basic concept)**: a per-zone, per-time-window multiplier computed from the live ratio of open ride requests to available nearby drivers in that zone, recalculated on a short interval. It raises price both to reduce demand and to incentivize more drivers into that zone.",
                "**Trip state machine**: `requested` -> `matched` -> `driver_en_route` -> `in_progress` -> `completed`, with a `cancelled` branch reachable from several of those states, and live location tracking scoped strictly to the currently active trip."
            ],
            howItWorks: `A typical solution walks through these steps:

1. **Clarify requirements.** What matching radius and radius-expansion behavior should apply? Are surge pricing and ride-pooling/multi-stop trips in scope?
2. **Estimate capacity.** For example, 5 million active drivers pinging every 4 seconds is well over a million location writes per second sustained — far exceeding the actual ride-request rate. That number, not the request rate, should drive the whole ingestion-path design.
3. **Design the API.** \`POST /location\` (driver ping), \`POST /rides/request\`, \`PATCH /rides/{id}/status\`.
4. **Design the data model.** A fast, in-memory/spatial-index store for current driver locations (this data is inherently ephemeral and high-churn, unlike most other state in this track's case studies), plus a durable Trips table for the trip state machine and history.
5. **Design the matching flow.** A rider requests a ride; the matching service queries the spatial index for available drivers within an expanding radius; it ranks candidates by a combination of proximity and driver idle-time/fairness; it sends a ride offer to the top candidate with a short accept timeout, falling through to the next candidate on timeout or decline. On accept, both parties get a matched trip and begin exchanging live location updates for the trip's duration.`,
            internalMechanics: `The central question is why location data needs an indexing structure entirely different from how every other case study in this track models "where is this record." A relational index on raw (lat, lng) columns can't efficiently answer "who's within 2km of this point" — that requires a structure purpose-built for proximity:

| Approach | How it works | Trade-off |
|---|---|---|
| **Geohashing** | Encode lat/lng into a string prefix (a Z-order-curve-style encoding) truncated to a fixed length, so a radius search becomes a small set of prefix-range queries against neighboring geohash cells. | Simple and widely supported, but cell shape and size vary awkwardly near the poles and at cell boundaries. |
| **Quad-tree** | Recursively split the map so each leaf cell holds a roughly bounded number of drivers — cell size adapts to driver density. | Handles uneven density well (dense urban cells stay small, sparse rural cells stay large), but is a heavier structure to maintain. |

Both convert "find nearby points" from an O(n) scan into an indexed lookup, and both need constant, cheap re-indexing as drivers move every few seconds. That's exactly why this index is typically held in a fast in-memory store (or a database extension purpose-built for geospatial queries) rather than in the same durable relational store used for trip history — the write rate and churn characteristics are simply incompatible with a heavier durable index.`,
            analogy: "Like an air traffic controller who doesn't compare every plane in the sky against every other plane's position pairwise, but instead divides the sky into sectors and only ever looks at planes within a controller's own sector (and its immediate neighbors) to answer 'what's near this specific plane right now' -- the sectoring is what turns an otherwise impossibly expensive comparison into a fast, local lookup."
        },
        mentalModel: "Every other case study in this track treats 'requests per second' as the headline scaling number; ride sharing is the one system where the headline number is actually 'location updates per second across a fleet that's never idle,' and that single fact is why it needs a fundamentally different indexing structure (geospatial) than anything else studied so far.",
        examples: {
            realWorld: ["Uber's public engineering blog has documented moving from a naive geohash-based approach to a custom hexagonal-grid indexing system (H3) specifically because geohash cells vary awkwardly in shape and size near the poles and at cell boundaries -- a real production evolution of exactly this 'which spatial index' decision."],
            code: {
                language: "java",
                snippet: "@Service\nclass MatchingService {\n    private final GeospatialIndex locationIndex; // geohash-backed, in-memory\n    private final DriverStateRepository driverState;\n\n    Optional<String> findNearestAvailableDriver(GeoPoint riderLocation) {\n        double radiusKm = 1.0;\n        while (radiusKm <= 10.0) {\n            List<String> candidates = locationIndex.withinRadius(riderLocation, radiusKm);\n            List<String> available = candidates.stream()\n                .filter(driverState::isAvailable)\n                .sorted(Comparator.comparingDouble(id -> rank(id, riderLocation)))\n                .toList();\n            if (!available.isEmpty()) return Optional.of(available.get(0));\n            radiusKm *= 2; // expand search radius if no one nearby is free\n        }\n        return Optional.empty();\n    }\n\n    private double rank(String driverId, GeoPoint riderLocation) {\n        double distance = locationIndex.distanceTo(driverId, riderLocation);\n        double idleBonus = driverState.idleMinutes(driverId) * -0.01; // slightly favor longer-idle drivers\n        return distance + idleBonus;\n    }\n}",
                explanation: "The spatial index turns 'find drivers near this point' into a fast radius lookup instead of a full scan; the ranking step layers driver fairness (idle time) on top of raw distance, and the radius expands automatically if no available driver is found nearby."
            }
        },
        diagram: {
            kind: "flowchart",
            mermaid: "flowchart TD\n    DriverApp -->|location ping every few sec| LocationQueue[(Location Stream - Kafka)]\n    LocationQueue --> LocationService[Location Service - spatial index]\n    RiderApp -->|request ride| MatchingService[Matching Service]\n    MatchingService -->|nearby query| LocationService\n    MatchingService -->|ranked offer| DriverApp\n    MatchingService --> TripsDB[(Trips DB - state machine)]\n    TripsDB --> SurgeService[Surge Pricing Service]\n    SurgeService -->|periodic recompute| SurgeCache[(Surge Multiplier Cache)]",
            caption: "Driver location updates stream through a high-throughput queue into a spatial index; matching queries that index for nearby available drivers, and surge pricing is recomputed periodically per zone rather than on every request."
        },
        application: {
            whenToUse: ["When an interview wants to test reasoning about geospatial indexing and extreme write-throughput ingestion, not just request/response scaling.", "As a template for any 'continuously moving, high-frequency-updating entities matched by proximity' system (delivery/logistics dispatch, fleet tracking)."],
            whenNotToUse: ["Don't design a full dynamic-pricing revenue-optimization model here unless explicitly asked -- a basic supply/demand-ratio surge multiplier per zone is the expected depth."],
            comparisons: [
                { vs: "Chat Application", note: "Both need real-time, low-latency delivery to specific parties, but ride sharing's dominant cost is sheer location-ingest volume across an always-active fleet, not connection-routing to a specific online user." },
                { vs: "Real-Time Analytics Dashboard", note: "Both process a continuous, high-volume stream, but ride sharing needs point-in-time freshest-location correctness for matching, while analytics needs windowed aggregation over time, not a single current value." }
            ],
            advantages: ["Geospatial indexing turns 'find nearby drivers' into a fast indexed lookup instead of an O(n) scan across the entire fleet.", "Decoupling location ingestion through a queue keeps the sheer volume of location writes from overwhelming the matching path.", "Periodic, cached surge computation amortizes an expensive supply/demand calculation across many ride requests instead of repeating it per request."],
            disadvantages: ["The spatial index holds highly ephemeral, constantly-changing state, which is architecturally a very different animal from the durable data modeled elsewhere in this track.", "Expanding the search radius when no nearby driver is available adds latency exactly when demand already exceeds supply in that area.", "Fairness-aware ranking (favoring idle drivers) can occasionally assign a rider a driver who is meaningfully farther away than the truly nearest one."],
            tradeoffs: ["Pure nearest-driver matching minimizes any single rider's wait but can concentrate rides unevenly across the driver pool; fairness-aware ranking spreads rides more evenly at the cost of occasionally longer individual wait times.", "A shorter surge-recompute interval reflects real-time supply/demand more accurately but costs more compute; a longer interval is cheaper but can leave prices stale during fast-moving demand spikes."],
            commonMistakes: [
                "Trying to answer proximity queries with a plain relational index on raw latitude/longitude columns instead of a purpose-built geospatial index.",
                "Recomputing the surge multiplier synchronously on every single ride request instead of periodically in the background and reading a cached value.",
                "Treating driver location as durable state requiring the same consistency guarantees as trip history, instead of recognizing it as ephemeral, high-churn data suited to a different store.",
                "Matching purely by distance with no fallback, so a rider in a temporarily driver-sparse area gets no match instead of an automatically expanding search radius."
            ]
        },
        practice: {
            think: "Before designing surge pricing, write down what happens if the surge multiplier is recalculated so infrequently that a zone's price is still low even after all its nearby drivers have already been matched to other riders -- what would that do to the remaining riders' wait time?",
            attempt: "Extend the design to recompute surge pricing frequently enough to reflect real supply/demand without recalculating it inline on every single ride request.",
            hint: "Decouple surge computation from the request path entirely -- run it as a background job on a short fixed interval per geographic zone, computing a multiplier from the current ratio of open requests to available nearby drivers, and have the ride-request path simply read the zone's current cached multiplier instead of computing it inline.",
            solution: "A background surge-pricing worker periodically (e.g. every 30 seconds) queries, per zone, the count of currently unmatched ride requests versus available drivers from the same spatial index the matching service uses, computes a multiplier, and writes it to a fast cache keyed by zone. The ride-request path reads that cached multiplier when quoting a fare, so surge computation is amortized across many requests instead of being recomputed synchronously and redundantly for every single one.",
            explanation: "This mirrors a pattern seen elsewhere in this track: a quantity that changes relatively slowly relative to how often it's read should be computed periodically in the background and cached, not recomputed synchronously on every hot-path request."
        },
        interviewQuestions: {
            beginner: ["Why can't driver location data be efficiently queried with a plain index on latitude and longitude columns?", "What makes location-update volume the dominant scaling challenge in this system, rather than ride-request volume?", "What is the basic idea behind surge pricing?"],
            intermediate: ["Compare geohashing and quad-trees as approaches to geospatial indexing for nearby-driver matching.", "Why might pure nearest-driver matching be a worse choice than fairness-aware matching for overall driver satisfaction?", "Why is surge pricing computed periodically in the background rather than inline on every ride request?"],
            advanced: ["How would you design the trip state machine to handle a driver's connection dropping mid-trip?", "How would you scale the location-ingestion pipeline if the number of active drivers grew by 10x?", "How would ride-pooling (matching multiple riders with overlapping routes to one driver) change the matching algorithm's design?"],
            followUps: ["What happens if two riders in the same sparse area are matched to the same nearest driver's offer at nearly the same instant?", "How would your capacity estimate and indexing choice change for a dense, small city versus a sprawling, low-density region?"]
        },
        videos: [{ title: "Grokking the Uber System Design Interview - Ride Sharing Service Design | OLA System Design", creator: "Think Software", url: "https://www.youtube.com/watch?v=AAMLzNaDkjk" }],
        revisionCheatSheet: [
            "Location-update volume, not ride-request volume, is the dominant write-throughput challenge in this system.",
            "Use geohashing or a quad-tree to turn 'find nearby drivers' into a fast indexed lookup instead of a full scan.",
            "Driver location is ephemeral, high-churn state -- hold it in a fast in-memory/spatial store, separate from durable trip history.",
            "Matching trades pure proximity against driver-fairness (idle time); pick a rank function, don't just sort by distance.",
            "Compute surge pricing periodically per zone and cache it -- never recompute it inline on every ride request."
        ],
        assessment: {
            questions: [
                { q: "Why is location-update volume typically the dominant scaling challenge in a ride-sharing system, rather than ride-request volume?", options: ["Ride requests are more frequent than location pings", "Every active driver's app pings its location every few seconds regardless of whether a match is happening, producing far more writes than actual ride requests", "Location data doesn't need to be stored at all", "Matching never actually queries location data"], correctIndex: 1, explanation: "A large fleet of continuously active drivers pinging every few seconds produces sustained write volume that vastly exceeds the rate at which riders actually request trips." },
                { q: "Why can't a plain relational index on raw latitude/longitude columns efficiently answer 'which drivers are within 2km of this point'?", options: ["Relational databases cannot store decimal numbers", "A standard index isn't structured for proximity queries, so answering that question requires a geospatial structure like geohashing or a quad-tree that groups nearby points together", "Latitude and longitude values change too rarely to index", "Proximity queries are impossible in any system"], correctIndex: 1, explanation: "A geospatial index groups nearby locations so a radius search becomes a small set of indexed lookups; a plain column index has no such grouping and would require scanning and computing distance for every row." },
                { q: "Why is surge pricing typically computed periodically in the background and cached, rather than recalculated inline for every single ride request?", options: ["Surge pricing must never change during a request", "Recomputing supply/demand ratios per request would be redundant and wasteful given how much more often requests arrive than the underlying ratio meaningfully changes", "Inline computation is technically impossible", "Caching removes the need for a spatial index"], correctIndex: 1, explanation: "The supply/demand ratio in a zone changes relatively slowly compared to how often ride requests arrive, so periodic background computation with a cached read amortizes the cost across many requests." },
                { q: "Why is driver location data typically stored in a different kind of store than trip history?", options: ["Trip history is not stored durably at all", "Location data is ephemeral and extremely high-churn (updated every few seconds per driver), while trip history needs durable, consistent long-term storage -- different characteristics call for different stores", "Location data cannot be represented as structured data", "Both are always stored in exactly the same table for consistency"], correctIndex: 1, explanation: "Location data's constant churn and ephemeral nature suit a fast in-memory or purpose-built spatial store, while trip history needs the durability and consistency of a traditional database." }
            ]
        }
    }),
    buildTopic({
        id: "case-study-real-time-analytics",
        module: "case-studies-hld",
        order: 1411,
        title: "Case Study: Real-Time Analytics Dashboard",
        track: "Case Study",
        difficulty: "Hard",
        prerequisites: ["queues-vs-streams", "messaging-event-driven", "databases-sql-vs-nosql"],
        relatedTopics: ["case-study-ride-sharing", "observability", "scalability-and-performance"],
        estimatedMinutes: 50,
        theory: {
            definition: `Design a dashboard that shows live, continuously-updating metrics — active users right now, events per second, top trending items — computed from a massive, unbounded stream of incoming events.

The central challenge: produce fast, always-fresh aggregate numbers without either querying raw events on every dashboard load, or waiting for a slow batch job to catch up.`,
            whyItExists: `This case study exists to introduce **stream-processing architecture** as a fundamentally different computation model from every request/response case study earlier in this track.

There's no single request that "is" the computation. Instead, a continuous, never-ending stream of events is aggregated incrementally over time — and the dashboard itself never touches the raw event stream at all.`,
            coreConcepts: [
                "**Functional requirements**: display live counters/aggregates (current active users, events per minute, top-N items) that update continuously as new events arrive, typically with drill-down into recent time windows.",
                "**Non-functional requirements**: the read path (a dashboard load) must be extremely fast regardless of total event volume; exactness is often not required — an approximate count that's fresh is more useful than an exact count that's stale or requires scanning billions of raw events on demand.",
                "**Stream-processing architecture**: events are ingested into a durable, ordered log (e.g. Kafka), then consumed continuously by a stream processor (e.g. Flink/Spark Streaming/ksqlDB) that computes aggregates incrementally as events arrive, rather than a batch job periodically re-scanning historical data.",
                "**Windowed aggregation**: a `tumbling window` (fixed, non-overlapping time buckets, e.g. 'events per minute' computed once per distinct minute) versus a `sliding window` (a continuously moving range, e.g. 'events in the last 5 minutes,' recomputed on every new event or at a fine-grained interval). Tumbling windows are cheaper and simpler; sliding windows give smoother, more continuously fresh numbers at higher computational cost.",
                "**Approximate algorithms at scale**: `HyperLogLog` estimates the number of distinct elements (e.g. unique active users) in a stream using a small, fixed amount of memory regardless of stream size, trading a small bounded error rate for the ability to compute cardinality over billions of events without storing every distinct value seen. `Count-Min Sketch` estimates the frequency of items (e.g. top trending search terms) in a similarly small, fixed memory footprint, trading a small overestimation risk (from hash collisions) for the ability to track frequency for an unbounded number of distinct keys.",
                "**Lambda versus kappa architecture**: lambda runs a fast, approximate real-time (stream) path alongside a slower, exact batch path that periodically reconciles the real-time numbers, at the cost of maintaining two separate codebases for essentially the same computation. Kappa treats the stream as the single source of truth and, when a full recompute is needed, simply replays the durable log from the beginning through the same stream-processing code, avoiding a second batch codebase entirely.",
                "**Materialized views for the read path**: the stream processor writes its continuously-updated aggregates into a fast key-value or columnar store (a materialized view) that the dashboard reads directly, so a dashboard load is always a cheap point lookup against pre-aggregated numbers, never a query against raw events."
            ],
            howItWorks: `A typical solution walks through these steps:

1. **Clarify requirements.** Which metrics matter, and how fresh do they need to be (sub-second versus a few seconds is a very different cost)? Do any specific metrics require exact counts (billing-relevant numbers usually do; engagement dashboards usually don't)?
2. **Estimate capacity.** For example, 500,000 events/sec sustained system-wide immediately rules out computing any aggregate by scanning raw events per dashboard load — pre-aggregation via streaming is a baseline requirement, not an optional optimization.
3. **Design ingestion.** Producers publish events to a durable, partitioned log; partitioning by a key relevant to the aggregation (e.g. by region or metric type) keeps related events co-located for the stream processor.
4. **Design stream processing.** A stream job consumes the log, maintains windowed aggregates (tumbling for per-minute counters, sliding for 'last N minutes' style metrics) and approximate structures (HyperLogLog per window for unique counts, Count-Min Sketch for top-N frequency), and writes results continuously into a fast materialized-view store.
5. **Design the read path.** The dashboard simply polls or subscribes to the materialized-view store — a cheap, constant-time lookup regardless of how many raw events fed into that number.`,
            internalMechanics: `The central question is why approximate algorithms are what makes this tractable at all, not just an optimization layered on top of an already-working exact design.

Computing an exact count of distinct active users over a large time window naively requires storing every distinct user ID seen — a set that can grow to the size of the entire user base per window, and multiplies further across dimensions like region or platform.

| Structure | Estimates | Trade-off |
|---|---|---|
| **HyperLogLog** | Distinct counts (cardinality) — e.g. unique active users. | A small, fixed-size sketch (a few KB) gives an estimate with a well-understood error bound (typically under 2%), regardless of whether the true count is a thousand or a billion. |
| **Count-Min Sketch** | Item frequency — e.g. top trending search terms. | A small, fixed grid of counters updated via multiple hash functions, trading a bounded risk of overestimating a given key's frequency (from hash collisions) for a memory footprint that stays flat no matter how many distinct items are tracked. |

Both make "how many unique users in the last hour, broken down by region" (or "what are the top trending items right now") a computation whose cost doesn't scale with the answer's actual size at all.`,
            analogy: "Like a pollster estimating an election result from a well-designed sample instead of literally counting every ballot in the country before reporting any number -- the sampled estimate is available immediately and accurate enough for the decision at hand, while waiting for an exact full count would make the number useless by the time it was ready."
        },
        mentalModel: "Everywhere else in this track, 'how do we compute the answer' and 'how do we serve the answer fast' are basically the same question answered by an index or a cache; here they are two genuinely separate systems -- a stream processor continuously computing approximate, windowed aggregates, and a materialized-view store the dashboard reads from -- and conflating them (e.g. querying raw events directly on dashboard load) is the single most common way this design goes wrong.",
        examples: {
            realWorld: ["Real-time analytics platforms at companies operating large-scale streaming and social products are widely documented to use a Kafka-plus-stream-processor pipeline feeding pre-aggregated dashboards, and Redis's own HyperLogLog and Count-Min-Sketch-style module implementations are commonly used specifically to back this kind of live-counter use case in production."],
            code: {
                language: "java",
                snippet: "@Component\nclass MetricsStreamJob {\n    private final Map<String, HyperLogLog> uniqueUserSketches; // keyed by windowId\n    private final Map<String, CountMinSketch> topItemSketches;\n    private final MaterializedViewStore views;\n\n    void onEvent(AnalyticsEvent event) {\n        String windowId = TumblingWindow.currentMinute(event.timestamp());\n        uniqueUserSketches.computeIfAbsent(windowId, w -> new HyperLogLog()).add(event.userId());\n        topItemSketches.computeIfAbsent(windowId, w -> new CountMinSketch()).increment(event.itemId());\n    }\n\n    @Scheduled(fixedRate = 5000) // re-derive the read-facing view every 5 seconds, not per event\n    void flushToMaterializedView() {\n        String currentWindow = TumblingWindow.currentMinute(Instant.now());\n        views.writeUniqueUsers(currentWindow, uniqueUserSketches.get(currentWindow).estimate());\n        views.writeTopItems(currentWindow, topItemSketches.get(currentWindow).topN(10));\n    }\n}",
                explanation: "Every incoming event cheaply updates an in-memory sketch (O(1) per event, fixed memory regardless of stream size); the more expensive step of deriving a ranked top-10 list or a final estimate is done periodically on a short interval rather than per event, and only the derived result is written to the materialized view the dashboard actually reads."
            }
        },
        diagram: {
            kind: "flowchart",
            mermaid: "flowchart TD\n    Producers[Event Producers] -->|events| Log[(Kafka - partitioned log)]\n    Log --> StreamProcessor[Stream Processor - windowed aggregation]\n    StreamProcessor -->|update per event| Sketches[(HyperLogLog / Count-Min Sketch)]\n    StreamProcessor -->|periodic flush| MaterializedView[(Materialized View Store)]\n    Dashboard[Dashboard] -->|point lookup| MaterializedView",
            caption: "Events flow through a durable log into a stream processor that maintains approximate sketches per window; a periodic flush derives read-facing aggregates into a materialized view, which is all the dashboard ever queries."
        },
        application: {
            whenToUse: ["When an interview wants to test reasoning about stream-processing architecture and approximate algorithms, not just request/response scaling.", "As a template for any 'continuous unbounded stream, need fast fresh aggregates' system (monitoring/observability dashboards, live leaderboard systems)."],
            whenNotToUse: ["Don't use approximate algorithms for metrics that must be exact for legal, billing, or financial-reporting purposes -- those need an exact-counting path (or a lambda-style batch reconciliation layer) instead."],
            comparisons: [
                { vs: "Ride Sharing", note: "Both process a continuous high-volume stream, but ride sharing needs the single freshest current location per driver for matching, while analytics needs aggregated statistics over a time window, not one current value." },
                { vs: "Notification System", note: "Both consume from a durable queue, but a notification system processes each event once to trigger a side effect (a send), while analytics continuously folds every event into an aggregate that's read independently of any single event." }
            ],
            advantages: ["Materialized views keep every dashboard load a cheap point lookup, completely decoupled from total event volume.", "Approximate sketches keep memory usage flat regardless of how many distinct users or items are actually being tracked.", "The kappa architecture avoids maintaining two separate codebases (stream and batch) for what is conceptually the same aggregation logic."],
            disadvantages: ["Approximate counts are, by definition, not exact -- unsuitable for any metric where a wrong number has real consequences (e.g. billing).", "Sliding windows are noticeably more computationally expensive than tumbling windows for the same freshness requirement.", "A stream-processing job itself becomes a new piece of critical infrastructure that must be monitored, scaled, and recovered correctly after failures."],
            tradeoffs: ["Tumbling windows are cheaper and simpler but only refresh at fixed boundaries; sliding windows are smoother and more continuously fresh but cost more to maintain.", "Lambda architecture provides an exact reconciliation path at the cost of a second codebase; kappa architecture is simpler to maintain but requires the stream-processing code itself to be trustworthy enough to be the only source of truth."],
            commonMistakes: [
                "Querying raw events directly to compute a dashboard metric on every page load instead of reading from a pre-aggregated materialized view.",
                "Trying to maintain an exact distinct-count (storing every distinct ID seen) instead of using HyperLogLog, and running into memory limits at scale.",
                "Recomputing an expensive derived value (like a ranked top-N list) on every single incoming event instead of periodically on a short interval.",
                "Using approximate algorithms for a metric that actually needs to be exact, such as a billing-relevant count."
            ]
        },
        practice: {
            think: "Before choosing tumbling versus sliding windows for a specific metric, write down whether that metric is ever displayed as 'in the last N minutes' (implying continuous freshness) or as a fixed per-minute/per-hour bucket (implying a natural tumbling boundary) -- does your choice actually match how the number is going to be read?",
            attempt: "Extend the design to support a 'top 10 trending items in the last 5 minutes' metric that updates continuously, without recomputing a full ranking over all items on every single incoming event.",
            hint: "Maintain a per-item Count-Min Sketch-based frequency estimate within a sliding window, but only recompute the top-10 ranking periodically (e.g. every few seconds) from the current sketch state rather than on every event -- separating 'update the running estimate' (cheap, per-event) from 're-derive the ranked list' (more expensive, done on a short interval).",
            solution: "Update each item's approximate frequency count in the Count-Min Sketch on every incoming event, an O(1) per-event operation. Run a separate periodic job (e.g. every 5-10 seconds) that queries the current sketch state for the current candidate set of frequently-seen items and produces a freshly ranked top-10 list, writing that ranked list to the materialized-view store the dashboard reads from -- the expensive ranking step is decoupled from the high-frequency event stream and only pays its cost on the much lower-frequency re-rank interval.",
            explanation: "This is the same 'separate the cheap continuous update from the more expensive periodic derivation' principle used elsewhere in this track (e.g. surge pricing recomputed periodically rather than per-request) -- keeping the hot per-event path as close to O(1) as possible is what lets this design keep up with genuinely high event volume."
        },
        interviewQuestions: {
            beginner: ["Why can't a live dashboard simply query raw events every time it loads?", "What is the difference between a tumbling window and a sliding window?", "Why might an approximate count be more useful than an exact one for a live dashboard?"],
            intermediate: ["How does HyperLogLog estimate the number of distinct elements in a stream without storing every distinct value?", "How does Count-Min Sketch estimate item frequency, and what's the trade-off it makes?", "Why does the stream processor write to a materialized view instead of the dashboard querying the stream processor directly?"],
            advanced: ["Compare lambda and kappa architecture for this system, and explain when you'd choose one over the other.", "How would you support a metric that must be exact (e.g. billing) alongside metrics that can tolerate approximation?", "How would you scale the stream-processing layer if event volume increased by 10x?"],
            followUps: ["What happens to a sliding-window metric's accuracy if the stream processor falls behind and has to catch up on a backlog of events?", "How would your windowing choice change for a metric displayed as 'per calendar day' versus one displayed as 'in the last 60 seconds'?"]
        },
        videos: [{ title: "Facebook System Design Interview: Design an Analytics Platform (Metrics & Logging)", creator: "Aced (formerly Exponent)", url: "https://www.youtube.com/watch?v=kIcq1_pBQSY" }],
        revisionCheatSheet: [
            "Stream processing computes aggregates incrementally as events arrive -- never scan raw events to answer a dashboard query.",
            "Tumbling windows are cheap and bucket-aligned; sliding windows are smoother but costlier to maintain continuously.",
            "HyperLogLog approximates distinct counts in fixed memory; Count-Min Sketch approximates item frequency in fixed memory -- both trade small, bounded error for scale.",
            "Kappa architecture (stream as sole source of truth, replay to recompute) avoids maintaining a separate batch codebase that lambda architecture requires.",
            "The dashboard only ever reads from a materialized view -- the expensive aggregation work happens continuously in the background, not on page load."
        ],
        assessment: {
            questions: [
                { q: "Why can't a live analytics dashboard simply query raw events directly every time it loads?", options: ["Raw events are deleted immediately after being received", "Scanning potentially billions of raw events on every dashboard load would be far too slow; pre-aggregated results must be computed continuously in advance instead", "Dashboards are not allowed to query databases", "Raw events don't contain enough information to compute any metric"], correctIndex: 1, explanation: "At high event volume, computing an aggregate by scanning raw events on demand doesn't scale; a stream processor continuously maintains the aggregate ahead of time so a dashboard load is a cheap lookup." },
                { q: "What trade-off does HyperLogLog make to estimate the number of distinct elements in a massive stream?", options: ["It stores every distinct element seen but compresses them", "It uses a small, fixed amount of memory regardless of stream size, in exchange for a small, bounded estimation error instead of an exact count", "It only works for streams under one million events", "It requires exact deduplication before counting"], correctIndex: 1, explanation: "HyperLogLog maintains a compact sketch whose memory footprint doesn't grow with the true cardinality, trading a small well-understood error rate for the ability to estimate cardinality over arbitrarily large streams." },
                { q: "What is the key difference between a tumbling window and a sliding window in stream aggregation?", options: ["Tumbling windows overlap while sliding windows never overlap", "Tumbling windows are fixed, non-overlapping time buckets; sliding windows are a continuously moving range recomputed much more frequently", "Sliding windows can only be used with HyperLogLog", "There is no meaningful difference between them"], correctIndex: 1, explanation: "A tumbling window computes a value once per fixed bucket (e.g. once per minute); a sliding window continuously recomputes a moving range (e.g. 'last 5 minutes'), which is smoother but more computationally expensive." },
                { q: "What is the main advantage of a kappa architecture over a lambda architecture for this kind of system?", options: ["Kappa architecture is always more accurate than lambda architecture", "Kappa architecture avoids maintaining two separate codebases (a fast stream path and a slower batch path) by treating the stream as the sole source of truth and replaying it when a full recompute is needed", "Lambda architecture cannot use approximate algorithms at all", "Kappa architecture does not require a durable event log"], correctIndex: 1, explanation: "Lambda architecture runs both a real-time and a batch path for essentially the same computation, doubling maintenance effort; kappa architecture uses only the stream, replaying the durable log through the same code when an exact or corrected recompute is needed." }
            ]
        }
    })
];
