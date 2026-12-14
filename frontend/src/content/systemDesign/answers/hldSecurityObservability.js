import { a } from "./util";

// Model answers for the "Security & Observability" module.
// § = backtick, ~~~ = code fence.
export const answers = {
    "security-fundamentals": a({
        beginner: [
            `- **Authentication (AuthN):** *who are you?* Verifying identity (password, token, certificate, MFA).
- **Authorization (AuthZ):** *what may you do?* Checking permissions for that identity.

**Example:** a user logs in with valid credentials (**passes authentication**) and requests §GET /admin/users§, but has the "customer" role, so they get **403 Forbidden** (**fails authorization**). The reverse also exists (**401 Unauthorized** means "not authenticated"; 403 means "authenticated but not allowed"). Authorisation should also include **object-level** checks (is this *your* order?).`,
            `Passwords must be **verified, never recovered**. **Encryption is reversible**: whoever holds the key (or steals it with the database) can recover every password. A **hash** is one-way: you store the hash, hash the login attempt and compare, so even a database leak doesn't directly expose passwords.

Use **slow, adaptive, salted** password hashes (**bcrypt, scrypt, Argon2**), not fast hashes (MD5/SHA-256) that GPUs can brute force quickly. Users reuse passwords across sites, so leaked plaintext is catastrophic.`,
            `A **salt** is a **random, unique value per password** added before hashing (§hash(salt + password)§) and stored alongside the hash.

It defeats **precomputed attacks (rainbow tables)** and ensures that **identical passwords produce different hashes**, so an attacker can't crack many accounts at once or spot users sharing a password. The attacker must brute-force each hash separately. (A "pepper" is a secret value stored outside the DB for extra protection.)`,
        ],
        intermediate: [
            `A JWT is three Base64URL parts: **header.payload.signature**.

- **Header:** algorithm and token type (§{"alg":"HS256","typ":"JWT"}§).
- **Payload (claims):** §sub§, §exp§, §iat§, roles, etc. **Readable by anyone**: it's encoded, not encrypted.
- **Signature:** §HMAC(secret, header + "." + payload)§ (or an RSA/ECDSA signature).

If an attacker **modifies the payload** (e.g. sets §role: admin§) without the secret/private key, the **signature no longer matches** when the server recomputes it, so the token is **rejected**. (Watch for the §alg: none§ and algorithm-confusion attacks: always pin the expected algorithm.)`,
            `| | Session (server-side) | Token (JWT, stateless) |
|---|---|---|
| State | Session store on the server; cookie holds an id | Self-contained token; server stores nothing |
| Scalability | Needs a shared session store or sticky sessions | **Scales easily**: any instance verifies the signature |
| Revocation | **Easy**: delete the session | **Hard**: valid until expiry (needs denylist/short TTL) |
| Size | Small cookie | Larger per request |

Use **short-lived access tokens + revocable refresh tokens** to get most of both. Sessions suit classic web apps; tokens suit APIs and multi-service systems.`,
            `With a **parameterised (prepared) query** the SQL text and the data travel **separately**: the database first **parses and compiles the statement with placeholders** (§WHERE name = ?§), building its execution plan, and the values are then **bound as data**. The parameter value can **never be re-interpreted as SQL syntax**, because parsing is already finished.

So even §'; DROP TABLE users; --§ is just a string compared to the column. Escaping/sanitising tries to neutralise dangerous characters in a string that will be parsed as code; parameterisation **removes the ability to mix data with code**.`,
        ],
        advanced: [
            `Keep the benefits of stateless tokens but add a **small amount of state**:

- **Short expiry (5-15 min)** limits exposure; revocation of the **refresh token** (stored server-side) stops renewal.
- A **denylist of revoked token ids (§jti§)** in Redis with TTL equal to the token's remaining life: only the few revoked tokens are stored, not every session.
- A per-user **token version / "not-before" timestamp** claim compared to a value in a fast cache; bump it to invalidate all of a user's tokens.
- Rotate signing keys only for mass invalidation.

Trade-off: each choice adds a lookup, but the state is tiny compared to a session store.`,
            `**Authorization-code flow:**

1. The browser redirects the user to the **authorization server** (client_id, redirect_uri, scope, state).
2. The user **logs in and consents** there (the app never sees the password).
3. The server redirects back with a short-lived **authorization code**.
4. The client's **backend** calls the **token endpoint** (server-to-server), sending the code **plus its client secret** (or PKCE verifier), and receives the **access token** (and refresh token).

**Why not return the token in the browser?** The redirect goes through the **browser (URL, history, logs, referrers, extensions, scripts)**, where tokens can leak. The code is **useless on its own**: it is single-use, short-lived and must be redeemed by the authenticated client over a **back channel**, which keeps the token out of the browser's exposed surface.`,
            `Enforce isolation in **multiple layers** so a leaked id or a bug in one layer can't cross tenants:

1. **Token carries the tenant id** (§tenant_id§ claim, signed). The tenant is **derived from the token, never from a request parameter**.
2. **Every query is scoped:** §WHERE tenant_id = :tenantFromToken AND id = :id§; implement it in a **central data-access layer / ORM filter** so developers can't forget it.
3. **Database-level enforcement:** **row-level security** (PostgreSQL RLS with a per-request §SET app.tenant§), or schema/database-per-tenant for strong isolation.
4. Return **404** (not 403) for out-of-tenant ids, use unguessable ids as defence in depth, and keep **tenant-scoped caches and keys** (§tenant:{id}:...§).
5. **Automated tests** that try cross-tenant access on every endpoint, and audit logs.`,
        ],
        followUps: [
            `A **public client** (mobile app, SPA) can't keep a secret (it can be extracted from the binary), so it cannot authenticate itself with a client secret. Use **Authorization Code flow with PKCE**: the app generates a random **code_verifier** and sends its hash (**code_challenge**) with the authorisation request; when redeeming the code it sends the original verifier, which the server checks. A stolen code is useless without it.

Also: use the **system browser / app-claimed redirect URIs** (not embedded webviews), store tokens in the platform's **secure storage** (Keychain/Keystore), use **short-lived access tokens with refresh-token rotation**, and consider certificate pinning/attestation.`,
            `Credential stuffing uses **leaked username/password pairs** spread across **thousands of IPs (botnets)**, each trying only a few logins, so **per-IP limits never trigger**.

Add signals beyond IP: **per-account** failure counters and lockouts/step-up (**MFA, CAPTCHA**), **device fingerprints**, behavioural/velocity analysis, **breached-password checks** (reject known leaked passwords), credential-stuffing detection services/bot management, global anomaly detection (spike in failed logins overall), login risk scoring (new device/geography), and **passkeys/MFA** to make stolen passwords insufficient. Notify users of suspicious logins.`,
        ],
    }),

    "observability": a({
        beginner: [
            `- **Logs:** timestamped event records with detail; best for **"what exactly happened"** in a specific case (debugging, audit).
- **Metrics:** numeric time-series (rates, errors, latency, saturation); best for **dashboards, trends and alerting**: cheap and aggregatable, tells you *something is wrong*.
- **Traces:** the end-to-end path of a request across services as timed spans; best for **"where is the time going / which hop failed"** in distributed systems.

Typical flow: a metric alerts, a trace locates the service, logs explain the cause.`,
            `- A **counter** is a **monotonically increasing** value that only goes up (resets on restart): e.g. §http_requests_total§, §errors_total§. You analyse its **rate of change** (requests per second).
- A **gauge** is a value that can **go up and down**: the current state, e.g. §memory_in_use_bytes§, §queue_depth§, §active_connections§.

(Histograms/summaries record **distributions**, such as latency buckets, for percentiles.)`,
            `Averages **hide the tail**. If 99 requests take 50 ms and one takes 5 seconds, the mean is ~100 ms and looks fine, yet one in a hundred users has a terrible experience. **p99** is the value below which 99% of requests fall, so it exposes slow outliers.

Also, one page view fans out to many calls, so a user is much **more likely to hit a slow one** (tail amplification), and heavy users make the most requests. Track p50, p95, p99 (and set SLOs on them). Note that percentiles cannot be averaged across instances; use histograms.`,
        ],
        intermediate: [
            `1. The first service (edge) creates a **trace id** (a unique id for the whole request) and a **root span** with its own **span id**.
2. When it calls another service it passes the **trace context** (trace id + current span id as the parent) in headers (**W3C §traceparent§**) or message headers.
3. Each downstream service creates a **child span** (new span id, parent = caller's span id) recording operation name, start time, duration, and attributes/status.
4. Every service **exports its spans asynchronously** to a collector/backend (OpenTelemetry → Jaeger/Tempo).
5. The backend **groups spans by trace id** and reconstructs the **tree via parent ids**, showing the call graph and timing.

Context must propagate through async boundaries (queues, thread pools) too.`,
            `- **SLI (Service Level Indicator):** a **measured quantity** of service quality, e.g. "fraction of requests that succeed in under 300 ms".
- **SLO (Service Level Objective):** the **internal target** for an SLI over a window, e.g. "99.9% of requests succeed in under 300 ms over 30 days".
- **SLA (Service Level Agreement):** a **contractual promise** to customers, usually looser than the SLO, with **consequences** (credits/penalties) if missed.

Relationship: SLIs measure, SLOs set goals (and error budgets), SLAs are the external commitments (SLO stricter than SLA, to leave a safety margin).`,
            `Users care about **symptoms** (errors, slowness), not internal causes. High CPU may be completely **harmless** (batch job, efficient code), yielding **false alarms and alert fatigue**; conversely a serious problem can occur with normal CPU (a deadlock, bad dependency) and cause **no alert**.

Symptom-based alerts (error rate, latency SLO burn) are **actionable and tied to user impact**: if they fire, users are hurting. Cause metrics are for **dashboards and diagnosis**, not paging (with exceptions such as imminent disk full).`,
        ],
        advanced: [
            `Use **head + tail (smart) sampling**:

- **Head-based sampling** at the entry point: sample a small fixed percentage (e.g. 1-5%), propagating the decision so a whole trace is kept or dropped consistently. Cheap but may miss rare errors.
- **Tail-based sampling** in a collector: buffer completed traces and **keep all with errors or high latency** (above p95/p99) plus a small random baseline. Preserves visibility into rare failures at the cost of collector memory/complexity.
- **Always sample** critical flows (payments) and error responses, enable **debug flags** for targeted tracing, use **adaptive rates** per service/endpoint, and rely on **metrics with exemplars** (links from a metric spike to a trace) so aggregate monitoring stays complete.`,
            `An **SLO** (99.9%) implies an **error budget**: the allowed unreliability (0.1% ≈ 43 minutes per 30 days). Teams spend the budget on risk: releases, experiments, incidents.

**Gating releases:** if budget remains, ship freely; track **burn rate**. If the budget is **exhausted** (or burning too fast), the operating policy kicks in: **freeze feature releases**, prioritise reliability work, only ship fixes, require extra review/canary, until the SLO recovers. It makes the **reliability vs velocity** trade-off objective, shared between product and engineering, instead of an argument.`,
            `**Cardinality** is the number of unique label combinations (time series) a metric produces. Putting **high-cardinality values as labels** (user id, request id, full URL with ids, email, container id with churn) creates **millions of series**, exploding memory, storage and query cost, and can crash the metrics system.

**Redesign:** keep labels **bounded** (service, route *template* like §/orders/{id}§, status class, region); move high-cardinality detail to **logs and traces** (with exemplars to link); pre-aggregate/drop labels in the collector; use histograms with fixed buckets; set limits and alert on series count growth.`,
        ],
        followUps: [
            `It means the alerts are **noisy and not tied to user impact**. Fix the design:

- **Move paging to symptom-based SLO alerts** (burn rate on user-facing error/latency), demote cause alerts (CPU, memory) to **dashboards or tickets**.
- **Delete or tune** alerts that have no required action; require every page to be **actionable** with a runbook.
- Add **hysteresis/duration** (for N minutes), **grouping and deduplication** to avoid alert storms.
- Review pages regularly (what fraction needed action?), track **pages per shift** as a health metric, and fix the underlying flakiness.`,
            `With **20 parallel calls**, the trace becomes **wide**, not deep: you care about which call was the **critical path** (the slowest of the parallel set determines latency).

Adjust: ensure **context propagation to every parallel branch** (thread pools/async), use **span links/attributes** to keep traces readable, rely on **tail sampling** (since failures in any one of 20 calls matter), **limit span volume** (aggregate trivial calls or sample child spans), visualise **critical path analysis**, and use metrics (per-dependency latency histograms) alongside to spot a slow downstream. Watch trace size and cost.`,
        ],
    }),
};
