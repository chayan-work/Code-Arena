import { m } from "./util";

// Phases 4-5 (Days 64-90): system design, production engineering, platform, interviews.
export const materials = [
    m({
        id: "hld-framework", phase: 4, area: "System Design", title: "HLD framework: requirements to trade-offs",
        why: "A system design round is a structured conversation. A framework stops you rambling and shows senior-level thinking.",
        intuition: "You are not drawing the 'right' architecture. You are showing how you discover requirements, estimate scale, make decisions and defend trade-offs.",
        depth: `
### The 45-minute framework
1. **Requirements (5 min)**: functional (what the system does), non-functional (latency, availability, consistency, durability, scale), out-of-scope.
2. **Estimation (5 min)**: users, QPS (average and peak), storage per year, bandwidth, read:write ratio. Round numbers; show the arithmetic.
3. **API (5 min)**: a few key endpoints with request/response, idempotency, pagination.
4. **Data model (5 min)**: entities, primary keys, relationships, SQL vs NoSQL choice with reasons, access patterns, indexes, sharding key.
5. **High-level design (10 min)**: clients → LB/gateway → services → cache/DB/queue/object store; follow one write path and one read path.
6. **Deep dive (10 min)**: the one or two hard parts (hot keys, fan-out, consistency, ID generation).
7. **Reliability, scale, trade-offs (5 min)**: failure modes, retries/idempotency, monitoring, what you would do next.

### Back-of-envelope numbers
1 day ≈ 86,400 s ≈ 10^5 s. 1M requests/day ≈ 12 QPS. 100M/day ≈ 1,200 QPS average, peak ×3-5. Memory read ≈ 100 ns, SSD ≈ 100 µs, same-datacentre round trip ≈ 0.5 ms, cross-region ≈ 100+ ms.

### Example: URL shortener (deep dive)
- Writes 100M URLs/month ≈ 40 writes/s; reads 100:1 ≈ 4,000 reads/s.
- ID generation: base62 of a counter/Snowflake id (no collisions) vs hashing + collision check.
- Store §code → longUrl§ in a key-value store; cache hot codes in Redis; 301 vs 302 redirect (analytics).
- Handle abuse: rate limiting, malicious URL checks, expiry/TTL.

### Habits that impress
State assumptions; compare two options and pick one; mention what breaks first when load grows ×10; talk about failure, not only the happy path.`,
        mistakes: ["Jumping to Kafka and microservices before requirements.", "Skipping estimation.", "Drawing boxes without following a request through them."],
        questions: {
            basic: ["Functional vs non-functional requirements?", "How do you estimate QPS and storage?"],
            intermediate: ["SQL vs NoSQL for this workload?", "Where would you add a cache and what is the invalidation strategy?"],
            advanced: ["How do you shard the data and avoid hot partitions?", "How do you guarantee ordering and exactly-once effects?"],
            scenario: ["Traffic grows 10x next quarter. What breaks first in your design and how do you respond?"],
        },
        task: "Design a URL shortener on paper following all 7 steps within 45 minutes, then record yourself explaining it and list the 3 weakest moments.",
        recall: ["Recite the framework steps and the latency numbers."],
        minutes: 60,
    }),

    m({
        id: "scaling-caching-queues", phase: 4, area: "System Design", title: "Scaling, caching, queues, reliability and consistency",
        why: "These building blocks appear in every HLD design; you must know when and why to use each.",
        intuition: "Scale by removing bottlenecks one at a time: stateless services behind a load balancer, cache reads, queue spikes, partition data, replicate for availability.",
        depth: `
- **Horizontal vs vertical scaling**: vertical is simple but capped; horizontal needs stateless services (session in a store, not memory).
- **Load balancing**: L4 (TCP) vs L7 (HTTP); algorithms round-robin, least connections, consistent hashing; health checks.
- **Caching layers**: browser/CDN → API gateway → application cache (Redis) → DB buffer pool. Define TTL and invalidation.
- **Databases**: read replicas for read scale (replication lag!), **sharding** for write/data scale (choose a key that spreads load and matches queries; avoid cross-shard joins), **consistent hashing** reduces data movement when nodes change.
- **Queues / streams**: absorb spikes, decouple producers and consumers, enable retries; consider ordering, back-pressure and DLQs.
- **CAP & PACELC**: during a network partition choose consistency or availability; otherwise trade latency vs consistency. Money/inventory lean CP; feeds/likes lean AP.
- **Consistency models**: strong, read-your-writes, eventual.
- **Reliability**: redundancy, multi-AZ, health checks, graceful degradation, timeouts, retries with jitter, circuit breakers, idempotency keys, rate limiting (token bucket) and load shedding.
- **Fan-out patterns**: fan-out on write (precompute feeds, expensive for celebrities) vs on read (compute at request time); hybrid.
- **Unique ID generation**: UUID, DB sequence, Snowflake (time + machine + sequence).
- **Search / blobs / media**: Elasticsearch for text search, S3 + CDN for files (pre-signed upload URLs).
- **Security & privacy**: authN/Z, encryption in transit/at rest, secrets, PII handling.`,
        mistakes: ["Adding a cache without a plan for invalidation.", "Sharding too early.", "Ignoring replication lag in read-after-write flows."],
        questions: {
            basic: ["Why do we need load balancers?", "What is a CDN?"],
            intermediate: ["Replication vs sharding?", "How does consistent hashing work?"],
            advanced: ["Explain CAP with a real example.", "Fan-out on write vs read for a news feed?"],
            scenario: ["Your order DB hits 80% CPU on writes. Walk through options in order of cost and complexity."],
        },
        task: "Take the Order Management project and write a one-page scaling plan: first 3 bottlenecks, what you would change and why, with numbers.",
        recall: ["Explain CAP and PACELC in two minutes."],
        minutes: 60,
    }),

    m({
        id: "observability-debugging", phase: 4, area: "Production", title: "Observability and production debugging",
        why: "Senior engineers are trusted because they can find the cause of an incident calmly and systematically.",
        intuition: "You cannot fix what you cannot see. Logs say what happened, metrics say how much, traces say where the time went.",
        depth: `
### The three pillars
- **Logs**: structured (JSON), with correlation id, level discipline, no secrets/PII.
- **Metrics**: RED (Rate, Errors, Duration) for services; USE (Utilisation, Saturation, Errors) for resources. Prometheus scrapes, Grafana visualises, Micrometer instruments Spring apps. Alert on symptoms (error rate, latency SLO), not causes.
- **Traces**: OpenTelemetry spans across services reveal which hop is slow.

### Incident method
1. **Stabilise**: roll back or disable the feature if the cause is recent; communicate.
2. **Scope**: what is broken, since when, for whom? Correlate with deploys/config/traffic.
3. **Hypothesise and test**: check metrics → logs → traces → code. Change one thing at a time.
4. **Root cause & prevention**: regression test, alert, runbook, blameless postmortem.

### Scenario playbook
- **Slow API**: trace to find the slow span; check DB query time/plan, N+1, downstream latency, thread pool queueing, GC pauses.
- **High CPU**: §top -H§ + §jstack§ (thread dump, match hex thread id), look for hot loops, regex, serialization, GC.
- **Memory leak**: heap dump, dominator tree, growing collections, GC logs.
- **Connection pool exhaustion**: threads waiting on Hikari; long transactions, leaked connections, N+1; look at pool metrics.
- **Thread pool exhaustion**: all threads blocked on I/O; thread dump shows the same stack; add timeouts, bulkheads.
- **Kafka lag**: slow consumer, poison message loop, rebalance storms, too few partitions.
- **Duplicate processing**: at-least-once without idempotency; retries; double click.
- **500 errors after deploy**: diff config/env, check dependency versions, logs for the first error, roll back.

### Linux toolbox
§tail -f§, §grep§, §awk§, §top/htop§, §ps§, §df -h§, §free -m§, §netstat/ss§, §curl -v§, §lsof§, §jstack§, §jmap§, §jcmd§.`,
        mistakes: ["Changing several things at once while debugging.", "Alerting on every error instead of user impact.", "Logging passwords/tokens."],
        questions: {
            basic: ["Logs vs metrics vs traces?", "What is a correlation id?"],
            intermediate: ["How would you debug a slow endpoint?", "RED vs USE methods?"],
            advanced: ["How do you read a thread dump to find a deadlock or blocked pool?", "What makes a good alert?"],
            scenario: ["It is 2am: error rate is 30% since the last deploy. Walk me through the first 15 minutes."],
        },
        task: "Add Micrometer + Prometheus + a Grafana panel (or just /actuator/prometheus) to the sample app, generate load, and write a short runbook for 'p95 latency high'.",
        recall: ["Recite the incident method and 3 scenario playbooks."],
        minutes: 60,
    }),

    m({
        id: "docker-cicd", phase: 4, area: "DevOps", title: "Docker, Compose and CI/CD",
        why: "You are expected to build, ship and run your service, not only write it.",
        intuition: "A container packages an app with its dependencies and runs it as an isolated process sharing the host kernel (lighter than a VM).",
        depth: `
- **Image vs container**: image is an immutable layered template; container is a running instance. Layers are cached, so order Dockerfile steps from least to most frequently changing.
- **Multi-stage build**: build with JDK/Maven in stage 1, copy the jar into a slim JRE image in stage 2; run as a non-root user.
- **Volumes** persist data, **networks** let containers talk by service name, **Compose** defines multi-container stacks with health checks and §depends_on§ conditions.
- **Config**: environment variables / secrets; never bake secrets into images.
- **JVM in containers**: set §-XX:MaxRAMPercentage§ so heap respects container limits.
- **CI/CD**: on each PR run build + unit/integration tests + static analysis; on merge build and push a versioned image, deploy to staging, run smoke tests, promote to production. Strategies: rolling, blue/green, canary; always plan **rollback** and database migrations that are backward compatible (expand → migrate → contract).
- **Git flow**: trunk-based with short-lived branches + feature flags is common in product teams.

~~~dockerfile
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q dependency:go-offline
COPY src ./src
RUN mvn -q package -DskipTests

FROM eclipse-temurin:21-jre
RUN useradd -r app
USER app
COPY --from=build /app/target/*.jar /app.jar
HEALTHCHECK CMD curl -f http://localhost:8080/actuator/health || exit 1
ENTRYPOINT ["java","-XX:MaxRAMPercentage=75","-jar","/app.jar"]
~~~`,
        mistakes: ["Running as root in the container.", "Huge images with build tools included.", "Running DB migrations that break the previous app version during a rolling deploy."],
        questions: {
            basic: ["Image vs container?", "What is Docker Compose for?"],
            intermediate: ["Why use multi-stage builds?", "Blue/green vs canary?"],
            advanced: ["How do you do zero-downtime deployments with schema changes?", "How does the JVM behave inside container memory limits?"],
            scenario: ["A deploy broke production and the rollback also fails because of a DB migration. What should have been done?"],
        },
        task: "Write a multi-stage Dockerfile and docker-compose.yml (app + Postgres + Redis + Kafka) with health checks. Add a GitHub Actions workflow that builds and tests on every PR.",
        recall: ["Explain layer caching and why the Dockerfile order matters."],
    }),

    m({
        id: "aws-essentials", phase: 4, area: "Cloud", title: "AWS essentials for backend engineers",
        why: "Most hiring companies run on AWS; you need to place your services on it and reason about security and cost.",
        intuition: "Map each building block you already know (compute, storage, database, queue, load balancer, monitoring) to its AWS service.",
        depth: `
| Need | Service | Know this |
|---|---|---|
| Virtual machines | **EC2** | instance types, AMIs, security groups, key pairs |
| Object storage | **S3** | buckets, pre-signed URLs, storage classes, lifecycle, versioning |
| Managed relational DB | **RDS / Aurora** | Multi-AZ (failover) vs read replicas (scale), backups, parameter groups |
| Identity & permissions | **IAM** | users, roles, policies, **least privilege**, instance/task roles instead of access keys |
| Network | **VPC** | public vs private subnets, route tables, NAT gateway, security groups (stateful, instance level) vs NACLs (stateless, subnet level) |
| Load balancing | **ALB / NLB** | L7 vs L4, target groups, health checks |
| Scaling | **Auto Scaling** | scale on CPU/request count; min/desired/max |
| Messaging | **SQS / SNS** | SQS queue (standard vs FIFO, visibility timeout, DLQ), SNS fan-out |
| Containers | **ECS / Fargate** | task definition, service, rolling deploy; EKS for Kubernetes |
| Monitoring | **CloudWatch** | logs, metrics, alarms, dashboards |
| Secrets | **Secrets Manager / SSM** | rotate secrets, never in code |

### Typical reference architecture
Route 53 → CloudFront → ALB (public subnet) → ECS/EC2 services (private subnets, in 2+ AZs, auto-scaled) → RDS Multi-AZ + ElastiCache; async work through SQS; static assets on S3; logs/metrics in CloudWatch; IAM roles per service; secrets in Secrets Manager.

Cost awareness: right-size instances, use S3 lifecycle rules, avoid cross-AZ chatter, turn off non-prod at night.`,
        mistakes: ["Embedding access keys in code or images.", "Placing databases in public subnets.", "Confusing Multi-AZ (availability) with read replicas (read scaling)."],
        questions: {
            basic: ["What is S3 used for?", "What is an IAM role?"],
            intermediate: ["Security group vs NACL?", "RDS Multi-AZ vs read replica?"],
            advanced: ["How does SQS visibility timeout interact with consumer failures?", "Design a highly available web tier on AWS."],
            scenario: ["Your app on EC2 must read an S3 bucket securely without storing credentials. How?"],
        },
        task: "Draw the AWS architecture for your Order Management system with VPC, subnets, ALB, ECS, RDS, ElastiCache, SQS and IAM roles, and explain each arrow.",
        recall: ["Map 8 AWS services to their purpose from memory."],
    }),

    m({
        id: "os-networking-security", phase: 4, area: "CS Fundamentals", title: "OS, networking and web security essentials",
        why: "These fundamentals explain real production behaviour and appear as short rapid-fire questions.",
        intuition: "Everything your service does sits on processes, memory and sockets. Knowing the basics lets you reason about slowness and attacks.",
        depth: `
### Operating systems
- Process (own address space) vs thread (shared memory); context switch cost; user vs kernel mode.
- Stack vs heap; **virtual memory** (paging, page faults, swapping); memory-mapped files.
- **CPU scheduling** (round robin, priority), **deadlock** conditions (same four as threads), **synchronization** primitives (mutex, semaphore).

### Networking
- **HTTP/1.1 vs HTTP/2 vs HTTP/3**: keep-alive, multiplexing, QUIC. **HTTPS = HTTP over TLS**: handshake negotiates keys, certificate proves identity.
- **TCP**: reliable, ordered, 3-way handshake (SYN, SYN-ACK, ACK), flow/congestion control. **UDP**: unreliable, low overhead (DNS, streaming, QUIC).
- **DNS**: name → IP via resolvers, caching with TTL. **Proxy vs reverse proxy**: forward proxy hides clients; reverse proxy (Nginx, ALB) fronts servers.
- **Connection pooling** avoids repeated handshakes (HikariCP, HTTP client pools). **WebSockets** for bidirectional push; SSE for server push; long polling as a fallback.
- **Status codes**, **cookies vs sessions vs tokens**.
- What happens when you type a URL: DNS → TCP/TLS → HTTP request → LB → app → DB → response → render.

### Security basics
- **Injection**: parameterised queries. **XSS**: encode output, CSP. **CSRF**: SameSite cookies + CSRF tokens. **CORS**: browser-enforced origin policy. **SSRF**: validate outbound URLs.
- **Password hashing** with bcrypt/argon2 + salt; **TLS everywhere**; **least privilege**; **input validation**; **secrets management**; **no sensitive data in logs**; dependency scanning; rate limiting and lockouts.`,
        mistakes: ["Confusing CORS with server-side security.", "Thinking HTTPS protects against XSS.", "Treating the browser as trusted."],
        questions: {
            basic: ["TCP vs UDP?", "What is DNS?"],
            intermediate: ["Explain the TLS handshake at a high level.", "Process vs thread?"],
            advanced: ["What happens when you type a URL and press enter?", "How does virtual memory work?"],
            scenario: ["Users report intermittent 'connection reset' errors only during peak traffic. What do you check?"],
        },
        task: "Use §curl -v§ and browser dev tools to trace one HTTPS request and annotate DNS, TCP, TLS, HTTP timings.",
        recall: ["Explain 'what happens when you open a URL' in 2 minutes."],
        minutes: 45,
    }),

    m({
        id: "behavioural-star", phase: 5, area: "Interview", title: "Behavioural answers with STAR (without sounding rehearsed)",
        why: "Many offers are decided in the behavioural round: it shows ownership, judgement and communication.",
        intuition: "Interviewers want a specific story where you made decisions and had impact, not a generic virtue.",
        depth: `
### STAR
**S**ituation (1-2 sentences) → **T**ask (your responsibility) → **A**ction (what *you* did and why, most of the time here) → **R**esult (measurable outcome + lesson).

### Build a story bank (6-8 real stories, reused across questions)
1. A production incident you handled (detection, mitigation, root cause, prevention).
2. A technical challenge you solved (trade-offs considered).
3. A mistake you made and what you changed afterwards.
4. A disagreement with a teammate/manager and how it resolved.
5. Delivering under a tight deadline (what you cut and why).
6. Handling unclear requirements.
7. Mentoring / helping someone, or improving a process.
8. A project you are proud of (impact, your exact contribution).

### Rules
- Use "I" for your actions and "we" for team context. Do not fabricate or inflate.
- Quantify when honest numbers exist (latency, error rate, time saved); otherwise describe qualitative impact.
- Practise bullet points, not scripts, so it sounds natural.

### Standard questions
Tell me about yourself (present → past → why this role); Why are you switching (growth/learning/scope, never complaints about people); Biggest challenge; Production issue; Mistake; Disagreement; Deadlines; Unclear requirements; Why should we hire you; Strengths/weaknesses (a real weakness + what you are doing); How do you use AI as an engineer (as an accelerator you verify, never a substitute for understanding).

### Compensation conversations
Research ranges, share expectations after you understand the role, give a range anchored on market value, negotiate total compensation, and be professional.`,
        mistakes: ["Rambling without a result.", "Blaming previous employers.", "Memorising a script word for word."],
        questions: {
            basic: ["Tell me about yourself.", "Why are you leaving your current company?"],
            intermediate: ["Describe a production issue you handled.", "Tell me about a time you disagreed with a teammate."],
            advanced: ["Tell me about a decision you made that turned out wrong.", "How do you prioritise when everything is urgent?"],
            scenario: ["You are asked to ship a feature with a known risk. What do you do?"],
        },
        task: "Write bullet outlines (not scripts) for all 8 stories, then record yourself telling three of them in under two minutes each.",
        recall: ["Tell the production-incident story aloud in STAR form."],
        minutes: 45,
    }),

    m({
        id: "project-walkthrough", phase: 5, area: "Interview", title: "Project deep dive: explaining your real work",
        why: "Project rounds are where interviewers test depth. Surface-level answers expose gaps instantly.",
        intuition: "Be ready to go three levels deep on any decision: what you did, why you did it, what the alternatives were and what failed.",
        depth: `
### Walkthrough template (use for Order-Shipment, Procurement and Quotation Generator)
1. **Business problem & users** (30 s).
2. **Architecture**: components, data flow, tech choices.
3. **Your contribution**: features, modules, decisions you owned.
4. **Request flow**: trace one critical request from API to DB and back.
5. **Data model**: key tables, relationships, indexes, constraints.
6. **Hard problems**: concurrency, consistency, performance, integrations.
7. **Production bugs**: what broke, how you found it, how you fixed and prevented it.
8. **Performance & scale**: numbers, bottlenecks, optimisations.
9. **Trade-offs & failure scenarios**: what if the payment/ERP/queue is down?
10. **Testing & deployment**.
11. **Impact & improvements**: what you would redesign today.

### Prepare "why" answers
Why this DB? Why REST over events here? Why this transaction boundary? Why did you cache X? What would you change at 10x scale?

### Honesty
Do not claim technologies or achievements you did not own. If you only used a component, describe your actual involvement and what you learned about its internals.

### Capstone project deliverables
Architecture diagram, schema, API docs, README, design decisions + trade-offs, failure scenarios, testing strategy, resume bullets, and a 10-minute walkthrough script.`,
        mistakes: ["Describing the tech stack instead of the decisions.", "Not knowing numbers (traffic, data size, latency).", "Claiming credit for team work."],
        questions: {
            basic: ["Describe your most significant project.", "What was your role?"],
            intermediate: ["Why did you choose this design?", "What was the hardest bug?"],
            advanced: ["How would you redesign it for 100x traffic?", "What failure modes did you not handle?"],
            scenario: ["The interviewer says 'this design would break under concurrent updates'. How do you respond?"],
        },
        task: "Write a 1-page walkthrough for each of your 3 real projects using the template, then answer five tough follow-ups aloud for each.",
        recall: ["Trace one request end to end through your best project without notes."],
        minutes: 60,
    }),

    m({
        id: "resume-job-search", phase: 5, area: "Career", title: "Resume, LinkedIn, referrals and application strategy",
        why: "Strong skills do not help if no one calls you. Start applying before you feel ready.",
        intuition: "Hiring is a funnel: resume → recruiter → technical rounds → offer. Improve each stage and track it like a project.",
        depth: `
### Resume (one page for ~4 years)
- Header with links (GitHub, LinkedIn). 3-line summary of what you build.
- Experience bullets: **action + technology + measurable impact** ("Reduced order-listing API p95 from 1.8 s to 220 ms by replacing N+1 queries with fetch joins and a Redis cache").
- Projects: only those you can defend deeply. Skills: grouped (Languages, Frameworks, Data, Cloud/DevOps).
- Tailor keywords to each JD; never list a skill you cannot discuss.

### LinkedIn & GitHub
Clear headline (Backend Engineer | Java, Spring Boot, Kafka), summary, featured project; a clean README for the capstone with architecture diagram.

### Channels (ranked by response rate)
1. **Referrals** (ask former colleagues, alumni, connections; give them a short blurb + resume).
2. **Direct recruiter/hiring-manager outreach** (short, specific message).
3. Company careers pages, then portals (LinkedIn, Naukri, Instahyre, Wellfound, Cutshort).

### Target list tiers
Stretch (top product/fintech companies), Strong (growth-stage product/SaaS), Realistic (mid-size product/GCC), Backup (service/startups with solid engineering). Apply to all tiers in parallel; use realistic-tier interviews as practice early.

### Tracking
Maintain a table: company, role, source, date, stage, next step, feedback, prep needed. After every interview, write what was asked and what you missed, then update your weak-topic list.

### Calendar guidance
Start applications around **Day 45-50** (basics + one project done), increase from Day 60, and treat every interview as training. Use the JD to build a focused plan when an interview is scheduled.

Check current Indian market data (salary bands, in-demand skills) from fresh sources before negotiating; do not rely on old numbers.`,
        mistakes: ["Waiting until 'perfect' to apply.", "Sending the same resume to everyone.", "No tracking of feedback."],
        questions: {
            basic: ["Walk me through your resume.", "Why this company?"],
            intermediate: ["What are your salary expectations?", "Which of your achievements is most relevant to this role?"],
            advanced: ["How do you evaluate multiple offers?", "How will you ramp up in the first 90 days?"],
            scenario: ["A recruiter asks your current CTC and expectations on the first call. How do you answer?"],
        },
        task: "Rewrite five resume bullets in action + tech + impact form (with honest numbers), and build your application tracker with 20 companies across the four tiers.",
        recall: ["State your 30-second pitch."],
        minutes: 45,
    }),
];
