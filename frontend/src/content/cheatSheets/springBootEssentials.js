import { sheet } from "./util";

// Cheat sheet 3 of 3 for "Spring Boot". Facts are for Spring Boot 3.x (Java 17+, Spring 6, jakarta.*)
// unless a version is named. § = backtick, ~~~ = code fence.
export const springBootEssentials = sheet({
    id: "spring-boot-essentials",
    module: "Spring Boot (3 of 3)",
    title: "Spring Boot Essentials: Auto-configuration, Config, REST, Testing & Production",
    blurb: "What Boot adds on top of Spring: starters, auto-configuration and conditions, externalised config and profiles, MVC/REST request flow, validation and error handling, testing slices, Actuator and deployment.",
    minutes: 55,

    sections: [
        {
            no: 1, id: "overview", title: "Module overview", view: "full", type: "md",
            body: `**What it is:** Spring Boot is an **opinionated layer on Spring** that gets a production-grade application running with minimal setup: **starters** (curated dependencies), **auto-configuration** (beans created from the classpath and properties), an **embedded server**, **externalised configuration**, **Actuator** (operations endpoints) and an **executable jar**.

**Why it exists:** classic Spring needed pages of XML/Java config for every app. Boot supplies sensible defaults you can override.

**Where it's used:** it is the default way to build Java microservices and REST backends.

**Why interviewers care:** "How does auto-configuration work?", "how is config resolved?", "how do you test and deploy it?" separate people who *use* Boot from those who understand it. It also drives the practical questions: why won't it start, why is it slow, how do I secure and monitor it.

**What a 3-5 year developer must know:** the §@SpringBootApplication§ composition, how conditions drive auto-config (and how to override/debug it), property precedence and profiles, the MVC request flow, validation and error handling, test slices, Actuator/health probes, and packaging/shutdown behaviour.

### Subtopic map (study in this order)

| # | Subtopic | Priority |
|---|---|---|
| A | Starters, §@SpringBootApplication§, auto-configuration and conditions | 🔴 P0 |
| B | Externalised config, §@ConfigurationProperties§, profiles | 🔴 P0 |
| C | Spring MVC request flow, REST controllers | 🔴 P0 |
| D | Validation and global error handling | 🔴 P0 |
| E | Data access defaults: DataSource, Hikari, JPA settings | 🟡 P1 |
| F | Testing: §@SpringBootTest§, slices, Testcontainers | 🔴 P0 |
| G | Actuator, logging, health probes | 🟡 P1 |
| H | Packaging, containers, graceful shutdown, Boot 3 migration | 🟡 P1 |

> Sheet 1 covers **IoC/DI**; sheet 2 covers **AOP and transactions**.`
        },
        {
            no: 2, id: "concepts", title: "Fundamental concepts", view: "full", type: "md",
            body: `| Concept | Simple definition | Why it matters | Key detail | 💡 Example |
|---|---|---|---|---|
| 🔴 **Starter** | A curated dependency bundle | One dependency instead of ten, with compatible versions | versions managed by the Boot BOM | §spring-boot-starter-web§ |
| 🔴 **Auto-configuration** | Beans created automatically from classpath + properties | "Just works" defaults | guarded by conditions; backs off when you define your own | §DataSourceAutoConfiguration§ |
| 🔴 **@SpringBootApplication** | Meta-annotation on the main class | Entry point | = §@SpringBootConfiguration§ + §@EnableAutoConfiguration§ + §@ComponentScan§ | |
| 🔴 **Conditions** | Rules deciding if a configuration applies | How auto-config is selective | §@ConditionalOnClass§, §@ConditionalOnMissingBean§, §@ConditionalOnProperty§ | |
| 🔴 **Externalised config** | Settings outside the code | Same artifact in every environment | many sources with precedence | env var overrides file |
| 🔴 **Profile** | Named environment configuration | dev/test/prod differences | §spring.profiles.active§ | §application-prod.yml§ |
| 🔴 **DispatcherServlet** | Front controller of Spring MVC | Every web request flows through it | handler mapping → adapter → controller | |
| 🟡 **@ConfigurationProperties** | Typed binding of a property group | Validated, structured config | relaxed binding | §app.payment.timeout§ |
| 🟡 **Actuator** | Production endpoints | Health, metrics, diagnostics | secure and expose selectively | §/actuator/health§ |
| 🟡 **Test slice** | Partial context for focused tests | Fast tests | §@WebMvcTest§, §@DataJpaTest§ | |
| 🟡 **Embedded server** | Tomcat/Jetty/Undertow inside the jar | No external app server | Tomcat default | §java -jar app.jar§ |
| 🟢 **FailureAnalyzer** | Turns startup exceptions into readable messages | Faster diagnosis | "Description / Action" block | port in use |`
        },
        {
            no: 3, id: "core", title: "Core knowledge", view: "full", type: "md",
            body: `### Boot building blocks 🔴
- **§@SpringBootApplication§** = §@SpringBootConfiguration§ + §@EnableAutoConfiguration§ + §@ComponentScan§ (scans the main class's package **and below**).
- **Starters** pull in libraries; the **BOM** (§spring-boot-dependencies§ via §spring-boot-starter-parent§) manages compatible versions so you rarely specify them.
- **Auto-configuration classes** are listed in §META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports§ (earlier versions: §spring.factories§) and loaded **after your own configuration**.
- They're guarded by **conditions**: §@ConditionalOnClass§ (library present), §@ConditionalOnMissingBean§ (**your bean wins**), §@ConditionalOnProperty§, §@ConditionalOnWebApplication§.
- **Override/exclude:** define your own bean of that type; §@SpringBootApplication(exclude=…)§ / §spring.autoconfigure.exclude§; tune via properties.
- **Debug:** run with §--debug§ (conditions evaluation report) or actuator §/conditions§.

### Externalised configuration 🔴
**Precedence (high → low):** command-line args → §SPRING_APPLICATION_JSON§ → JVM system properties (§-D§) → OS environment variables → profile-specific files (§application-{profile}.yml§) → §application.yml/properties§ → §@PropertySource§ → defaults. **External files beat packaged ones.**
- File locations (later wins): §classpath:/§, §classpath:/config/§, §./§, §./config/§. Import more with §spring.config.import§.
- **Relaxed binding:** §app.max-size§, §app.maxSize§, §APP_MAXSIZE§ (env) all map to the same property.
- **Profiles:** §spring.profiles.active=prod§; profile groups; §@Profile§; multi-document YAML with §spring.config.activate.on-profile§.
- **§@ConfigurationProperties("app.payment")§:** typed, validated (§@Validated§), constructor-bound (records, Boot 3) config; enable with §@ConfigurationPropertiesScan§ or §@EnableConfigurationProperties§. Prefer it over scattered §@Value§.
- **Secrets** belong in env vars/secret managers, never in the jar or repo.

### Spring MVC flow 🔴
~~~
 HTTP -> (servlet Filters, e.g. security) -> DispatcherServlet
      -> HandlerMapping (which controller method?) -> HandlerAdapter
      -> HandlerInterceptor.preHandle -> argument resolution (@PathVariable, @RequestParam, @RequestBody via HttpMessageConverter/Jackson, @Valid)
      -> controller method -> return value handling (HttpMessageConverter -> JSON, or ViewResolver for views)
      -> HandlerInterceptor.postHandle/afterCompletion -> response
 exceptions -> HandlerExceptionResolver (@ExceptionHandler / @ControllerAdvice)
~~~
- **§@RestController§** = §@Controller§ + §@ResponseBody§. Use §ResponseEntity§ when you need status/headers.
- Mapping: §@GetMapping§, §@PostMapping§…; input: §@PathVariable§, §@RequestParam§, §@RequestBody§, §@RequestHeader§.
- **Filter** (servlet level, before MVC, e.g. security/logging) vs **HandlerInterceptor** (MVC, knows the handler) vs **AOP** (service method level).

### Validation and error handling 🔴
- Bean Validation (§jakarta.validation§): §@NotNull§, §@Size§, §@Email§, §@Min§… with §@Valid§ on §@RequestBody§ → failure throws **§MethodArgumentNotValidException§** (400). §@Validated§ on class enables parameter validation (→ §ConstraintViolationException§).
- **Global handling:** §@RestControllerAdvice§ + §@ExceptionHandler§ mapping exceptions to a **consistent error body**. Spring 6 supports **§ProblemDetail§** (RFC 7807/9457); enable for built-ins with §spring.mvc.problemdetails.enabled=true§.
- Never return stack traces or entities with lazy relations; use **DTOs**.

### Data defaults 🟡
- **HikariCP** is the default pool: §maximum-pool-size§ **10**, connection timeout 30 s. Size it from DB capacity, not thread count.
- §spring.jpa.hibernate.ddl-auto§: **don't use §update§/§create§ in prod**; use **Flyway/Liquibase** migrations (§validate§/§none§).
- §spring.jpa.open-in-view§ defaults to **true** (warns at startup): consider §false§.
- Spring Data repositories: derived queries, §@Query§, §Pageable§; transaction rules from sheet 2.
- Boot 3.2+: §RestClient§ (sync fluent HTTP client), §JdbcClient§; §RestTemplate§ is in maintenance mode; **always set timeouts** on HTTP clients.

### Embedded server 🟡
Tomcat default: §server.tomcat.threads.max§ **200**, §max-connections§ 8192, §accept-count§ 100. Switch via starters (Jetty/Undertow). Boot 3.2 + Java 21: **§spring.threads.virtual.enabled=true§** runs request handling on virtual threads.

### Testing 🔴
| Annotation | Loads | Use |
|---|---|---|
| §@SpringBootTest§ | full context (MOCK or §RANDOM_PORT§) | integration/end-to-end |
| §@WebMvcTest§ | MVC layer only (+ §MockMvc§) | controller/validation/serialisation |
| §@DataJpaTest§ | JPA + embedded DB, rolls back each test | repositories |
| §@JsonTest§, §@RestClientTest§ | slices | JSON/clients |
- Mock beans: §@MockBean§ (Boot 3.4+ prefers §@MockitoBean§).
- **Testcontainers** with §@ServiceConnection§ (Boot 3.1+) for real DBs/Kafka.
- The **context is cached** across tests with identical config: avoid §@DirtiesContext§ and random properties that bust the cache.

### Actuator and operations 🟡
- Only **§/health§** is exposed over the web by default; expose more with §management.endpoints.web.exposure.include§. **Secure** them; consider a separate management port.
- Useful: §health§, §info§, §metrics§, §prometheus§ (Micrometer), §loggers§ (change levels at runtime), §env§, §configprops§, §conditions§, §beans§, §threaddump§.
- **Kubernetes probes:** §/actuator/health/liveness§ (restart me?) and §/actuator/health/readiness§ (send traffic?). Don't make liveness depend on the database.
- **Logging:** SLF4J + Logback; §logging.level.com.app=DEBUG§; structured JSON logging in Boot 3.4+. Use MDC/correlation ids.

### Packaging and lifecycle 🟡
- §spring-boot-maven-plugin§ builds an executable "fat" jar; layered jars and §spring-boot:build-image§ (buildpacks) for containers; GraalVM native images supported in Boot 3.
- **Graceful shutdown:** §server.shutdown=graceful§ + §spring.lifecycle.timeout-per-shutdown-phase§ so in-flight requests finish on SIGTERM.

### Boot 3 migration notes 🟢
Java 17 minimum; **§javax.*§ → §jakarta.*§**; Spring Security 6 (§SecurityFilterChain§ bean, no §WebSecurityConfigurerAdapter§); Hibernate 6; Sleuth replaced by Micrometer Tracing; trailing-slash matching off by default.`
        },
        {
            no: 4, id: "internals", title: "Internal working (under the hood)", view: "full", type: "md",
            body: `### What SpringApplication.run does 🔴
~~~
 main() -> SpringApplication.run(App.class, args)
   1. determine app type (servlet / reactive / none), load initializers & listeners
   2. prepare Environment: command-line, env vars, property sources, active profiles (application.yml, profile files)
   3. print banner, create ApplicationContext
   4. load bean definitions: your @Configuration/@Component (scan) THEN auto-configurations
   5. refresh the context  (BeanFactoryPostProcessors -> instantiate singletons -> start embedded server)
   6. publish ApplicationStartedEvent -> run CommandLineRunner / ApplicationRunner -> ApplicationReadyEvent
 failure at any step -> FailureAnalyzer prints "Description / Action"
~~~

### How auto-configuration is selected 🔴
~~~
 @EnableAutoConfiguration -> AutoConfigurationImportSelector
   reads AutoConfiguration.imports from all jars on the classpath (~150 candidates)
   removes excluded ones, orders them (@AutoConfiguration(before/after))
   each candidate is a @Configuration guarded by conditions:
        @ConditionalOnClass(DataSource.class)            -> only if the library is on the classpath
        @ConditionalOnMissingBean(DataSource.class)      -> only if YOU haven't defined one  (back-off)
        @ConditionalOnProperty("spring.datasource.url")  -> only if configured
~~~
User configuration is processed **first**, so your beans always win via §@ConditionalOnMissingBean§. §--debug§ prints **Positive matches** and **Negative matches** with the reason.

### Writing your own starter (shape) 🟡
~~~
 acme-spring-boot-autoconfigure   @AutoConfiguration class + @ConfigurationProperties + conditions
                                  + META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports
 acme-spring-boot-starter         empty module depending on the autoconfigure module + libraries
~~~
Name it §acme-spring-boot-starter§ (the §spring-boot-starter-*§ prefix is reserved).

### Property binding 🟡
~~~
 PropertySources (ordered) -> Environment -> Binder (relaxed names, type conversion, validation) -> @ConfigurationProperties bean
~~~
The first source that defines a key wins; that's why an environment variable can override a value in §application.yml§.

### MVC internals 🟡
~~~
 DispatcherServlet.doDispatch
   mappedHandler = HandlerMapping.getHandler(request)        // RequestMappingHandlerMapping: URL + method -> handler method
   adapter       = getHandlerAdapter(handler)                // RequestMappingHandlerAdapter
   interceptors.preHandle
   result = adapter.handle(...)                              // resolve args, invoke, handle return value
   interceptors.postHandle / afterCompletion
   on exception: HandlerExceptionResolvers (ExceptionHandlerExceptionResolver -> your @ExceptionHandler)
~~~
Jackson (§HttpMessageConverter§) turns the body into objects and back; content negotiation uses §Accept§/§Content-Type§.

### Test context caching 🟡
Spring caches the application context keyed by configuration (classes, properties, active profiles, mocks). Same key → reuse (fast). Different §@MockBean§ sets or §@DirtiesContext§ → a **new context** (slow). Keep test configurations uniform.

### Health, liveness, readiness 🟡
~~~
 /actuator/health  -> aggregates HealthIndicators (db, diskSpace, redis, custom)
 liveness  : is the process fundamentally OK?     failing -> orchestrator RESTARTS the container
 readiness : can it serve traffic right now?      failing -> removed from load balancer, NOT restarted
~~~
Putting the database in **liveness** turns a DB blip into a restart storm.

### Embedded server and threads 🟡
~~~
 request -> Tomcat acceptor -> worker thread (max 200) -> DispatcherServlet -> your code (blocking)
 all workers busy -> connections wait in accept queue (100) -> then refused
~~~
Blocking calls to a slow dependency pin workers; limit with timeouts/bulkheads, or use virtual threads (3.2+/Java 21).`
        },
        {
            no: 5, id: "comparisons", title: "Comparison tables", view: "full", type: "md",
            body: `### Spring vs Spring Boot 🔴
| Feature | Spring Framework | Spring Boot |
|---|---|---|
| Purpose | IoC/AOP/MVC/data building blocks | opinionated setup on top |
| Configuration | manual | auto-configuration + defaults |
| Server | external container (WAR) | embedded (JAR) |
| Dependencies | pick versions yourself | starters + BOM |
| Ops | none built in | Actuator |

### Filter vs HandlerInterceptor vs AOP 🔴
| Feature | Servlet Filter | HandlerInterceptor | Aspect (AOP) |
|---|---|---|---|
| Level | container, before MVC | MVC, around handler | method on a bean |
| Knows the controller method | ❌ | ✅ | ✅ |
| Can modify raw request/response | ✅ | limited | ❌ |
| Typical use | security, CORS, request logging | auth checks, correlation id | transactions, metrics, caching |

### @Controller vs @RestController 🔴
| | §@Controller§ | §@RestController§ |
|---|---|---|
| Return value | view name (HTML) | body serialised (JSON) |
| §@ResponseBody§ | needed per method | implied |

### @Value vs @ConfigurationProperties 🔴
| Feature | §@Value§ | §@ConfigurationProperties§ |
|---|---|---|
| Binding | single value, SpEL | structured group |
| Validation | ❌ | ✅ (§@Validated§) |
| Relaxed names | limited | ✅ |
| Immutability | ❌ | ✅ constructor/records |
| **Use** | one-off values | any real configuration |

### application.properties vs YAML 🟡
| | Properties | YAML |
|---|---|---|
| Structure | flat keys | hierarchical, lists |
| Multi-profile in one file | ✗ | ✅ (§---§ documents) |
| Pitfall | repetition | indentation errors, §@PropertySource§ can't load YAML |

### Test annotations 🔴
| Annotation | Speed | What's real | **When to choose** |
|---|---|---|---|
| plain JUnit + Mockito | fastest | nothing | business logic |
| §@WebMvcTest§ | fast | MVC layer | controllers/validation/JSON |
| §@DataJpaTest§ | medium | JPA + DB | queries, mappings |
| §@SpringBootTest§ | slow | everything | a few end-to-end flows |

### RestTemplate vs RestClient vs WebClient 🟡
| | RestTemplate | RestClient (3.2+) | WebClient |
|---|---|---|---|
| Style | blocking, template | blocking, fluent | non-blocking/reactive |
| Status | maintenance mode | **preferred sync** | reactive stacks |
| Timeouts | configure on factory | configure on factory | configure on connector |

### Liveness vs readiness 🔴
| | Liveness | Readiness |
|---|---|---|
| Question | "is it alive?" | "can it take traffic?" |
| On failure | container restarted | removed from rotation |
| Include DB? | ❌ | ✅ |

### Fat jar vs WAR vs native image 🟡
| | Executable JAR | WAR | Native image |
|---|---|---|---|
| Server | embedded | external container | embedded |
| Startup | seconds | container dependent | milliseconds |
| Trade-off | default | legacy deployments | reflection limits, long builds |`
        },
        {
            no: 6, id: "rules", title: "Rules and facts to memorise", view: "full", type: "md",
            body: `### Critical 🔴
- **§@SpringBootApplication§ = configuration + auto-configuration + component scan (main package and below).**
- **Auto-config is conditional and backs off when you define your own bean.** Debug with §--debug§.
- **Config precedence:** command line → system props → env vars → profile files → §application.yml§ → defaults; external beats packaged.
- **Use §@ConfigurationProperties§ (validated, typed) over scattered §@Value§.**
- **Never put secrets in the repo/jar;** use env vars or a secret manager.
- **§ddl-auto§ must not be §update/create§ in production;** use Flyway/Liquibase.
- **§@Valid§ on §@RequestBody§ → 400 via §MethodArgumentNotValidException§;** handle globally with §@RestControllerAdvice§.
- **Return DTOs, not entities;** never leak stack traces.
- **Liveness must not depend on external systems; readiness may.**
- **Expose Actuator selectively and secure it.**
- **Set timeouts on every outbound HTTP/DB call.**
- **Boot 3 = Java 17+, §jakarta.*§, Spring Framework 6.**

### Important 🟡
- Tomcat defaults: 200 threads, 8192 connections, accept-count 100. Hikari default pool **10**.
- §spring.jpa.open-in-view§ defaults to **true**: consider disabling.
- §server.shutdown=graceful§ for zero-drop deploys (not default).
- Test context caching: uniform config = fast suite; §@DirtiesContext§ = slow.
- §@DataJpaTest§ replaces the DB with an embedded one unless told otherwise; use Testcontainers for production parity.
- §@MockBean§ → §@MockitoBean§ in newer versions (Boot 3.4+).
- §@Scheduled§ runs on **one scheduler thread** by default and on **every instance**; use a lock (ShedLock) for single execution.
- Multiple instances ⇒ in-memory caches/sessions diverge; externalise state.
- §WebSecurityConfigurerAdapter§ is gone; define a §SecurityFilterChain§ bean.
- Port in use, bad DataSource config and ambiguous beans are the classic startup failures.

### Good to know 🟢
- §spring-boot-devtools§ restarts on class changes (dev only).
- §spring.main.lazy-initialization=true§ speeds startup but delays errors.
- §BuildProperties§/§info.*§ expose version info in §/actuator/info§.
- Health groups let you compose liveness/readiness indicators.
- Layered jars improve Docker layer caching.`
        },
        {
            no: 7, id: "complexity", title: "Complexity and performance", view: "full", type: "md",
            body: `### Cost model 🔴
| Cost | Driver | Implication |
|---|---|---|
| **Startup time** | classpath scanning, ~hundreds of conditions, many beans, JPA bootstrapping | seconds to tens of seconds; matters for autoscaling |
| **Memory** | Tomcat threads, Hikari pool, caches, Hibernate metadata | container limits must include non-heap |
| **Request latency** | time in controllers + DB + downstream calls | dominated by I/O, not Spring overhead |
| **Throughput** | Tomcat workers (200), DB pool (10), downstream limits | the smallest pool binds |
| **Serialization** | Jackson on large payloads | page results, DTO projections |

### Backend view 🟡
| Dimension | What drives it |
|---|---|
| **CPU** | JSON (de)serialisation, TLS, logging volume, GC |
| **Memory** | heap + metaspace + thread stacks + direct buffers |
| **Latency** | slow downstream without timeouts, lazy-loading N+1, large responses |
| **Throughput** | worker threads vs connection pool vs downstream capacity |
| **Failure** | thread exhaustion, pool exhaustion, readiness flapping, retry storms |

### Tuning checklist 🟡
- **Bottleneck first:** compare Tomcat threads (200) vs Hikari pool (10): usually the DB pool binds; raising threads alone only queues.
- Set **timeouts** (client, DB, server) and **circuit breakers/bulkheads** for dependencies.
- **Pagination** and projections; avoid returning large entity graphs.
- **Cache** read-heavy data (Caffeine/Redis) with TTL/eviction.
- Container sizing: §-XX:MaxRAMPercentage§, CPU requests/limits; watch GC and thread counts.
- Startup: trim starters, lazy init, AOT/native/CDS if needed.
- Observe: Micrometer metrics (http.server.requests, hikari.*, jvm.*), traces and thread dumps.`
        },
        {
            no: 8, id: "code", title: "Code cheat sheet", view: "full", type: "md",
            body: `### 1. Main class and layering 🔴
~~~java
@SpringBootApplication                       // keep it in the ROOT package so scanning covers everything
public class OrdersApplication {
    public static void main(String[] args) { SpringApplication.run(OrdersApplication.class, args); }
}
~~~

### 2. Typed configuration 🔴
~~~java
@ConfigurationProperties(prefix = "app.payment")
@Validated
public record PaymentProperties(@NotBlank String baseUrl,
                                @DefaultValue("2s") Duration timeout,
                                @Min(1) int maxRetries) { }

@SpringBootApplication
@ConfigurationPropertiesScan
class App { }
// application.yml:  app.payment.base-url: https://pay.example   timeout: 3s   max-retries: 3
~~~
Env override: §APP_PAYMENT_BASEURL§ (relaxed binding).

### 3. Profile-specific YAML 🟡
~~~yaml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/shop
---
spring:
  config:
    activate:
      on-profile: prod
  datasource:
    url: \${DB_URL}          # injected by the environment, never committed
~~~

### 4. REST controller with validation 🔴
~~~java
@RestController
@RequestMapping("/api/orders")
class OrderController {
    private final OrderService service;
    OrderController(OrderService service) { this.service = service; }

    @PostMapping
    ResponseEntity<OrderDto> create(@Valid @RequestBody CreateOrderRequest req) {
        OrderDto created = service.create(req);
        return ResponseEntity.created(URI.create("/api/orders/" + created.id())).body(created);   // 201 + Location
    }

    @GetMapping("/{id}")
    OrderDto get(@PathVariable long id) { return service.get(id); }       // NotFoundException -> 404 via advice
}

record CreateOrderRequest(@NotNull Long customerId, @NotEmpty List<@Valid ItemDto> items) { }
~~~

### 5. Global error handling with ProblemDetail 🔴
~~~java
@RestControllerAdvice
class ApiExceptionHandler {
    @ExceptionHandler(NotFoundException.class)
    ProblemDetail notFound(NotFoundException ex) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        pd.setTitle("Resource not found");
        return pd;
    }
    @ExceptionHandler(MethodArgumentNotValidException.class)
    ProblemDetail invalid(MethodArgumentNotValidException ex) {
        ProblemDetail pd = ProblemDetail.forStatus(HttpStatus.BAD_REQUEST);
        pd.setProperty("errors", ex.getBindingResult().getFieldErrors().stream()
            .map(e -> Map.of("field", e.getField(), "message", String.valueOf(e.getDefaultMessage()))).toList());
        return pd;
    }
}
~~~

### 6. Own bean overrides auto-configuration 🔴
~~~java
@Bean
ObjectMapper objectMapper() { return JsonMapper.builder().findAndAddModules().build(); }   // auto-config backs off
// prefer a customizer to keep Boot's defaults:
@Bean Jackson2ObjectMapperBuilderCustomizer jsonCustomizer() { return b -> b.simpleDateFormat("yyyy-MM-dd"); }
~~~

### 7. Controller slice test 🔴
~~~java
@WebMvcTest(OrderController.class)
class OrderControllerTest {
    @Autowired MockMvc mvc;
    @MockBean OrderService service;                       // @MockitoBean in newer versions

    @Test void rejectsEmptyItems() throws Exception {
        mvc.perform(post("/api/orders").contentType(APPLICATION_JSON)
                .content("{\\"customerId\\":1,\\"items\\":[]}"))
           .andExpect(status().isBadRequest());
    }
}
~~~

### 8. Integration test with a real database 🟡
~~~java
@SpringBootTest
@Testcontainers
class OrderIT {
    @Container @ServiceConnection                          // Boot 3.1+: wires the datasource automatically
    static PostgreSQLContainer<?> pg = new PostgreSQLContainer<>("postgres:16");
    // @Autowired repositories/services and assert real behaviour
}
~~~

### 9. Production-ready properties 🔴
~~~yaml
server:
  shutdown: graceful
spring:
  lifecycle.timeout-per-shutdown-phase: 30s
  jpa:
    open-in-view: false
    hibernate.ddl-auto: validate          # schema owned by Flyway
  datasource.hikari.maximum-pool-size: 20
management:
  endpoints.web.exposure.include: health,info,metrics,prometheus
  endpoint.health.probes.enabled: true
~~~

### 10. Triage commands 🔴
~~~
java -jar app.jar --debug                      # conditions report (positive/negative matches)
curl localhost:8080/actuator/conditions        # same, at runtime (if exposed)
curl localhost:8080/actuator/env/server.port   # where a property value came from
curl -X POST localhost:8080/actuator/loggers/com.app -H 'Content-Type: application/json' -d '{"configuredLevel":"DEBUG"}'
~~~`
        },
        {
            no: 9, id: "questions", title: "Common interview questions", view: "full", type: "qa",
            groups: [
                {
                    title: "Level 1: Fundamentals",
                    items: [
                        { q: "What is Spring Boot and why use it over plain Spring?", a: "An opinionated layer on Spring: starters bundle compatible dependencies, auto-configuration creates beans from the classpath/properties, an embedded server runs the app as a jar, and Actuator provides ops endpoints. It removes boilerplate configuration while still allowing overrides.", follow: ["What does it not do for you?"] },
                        { q: "What does @SpringBootApplication do?", a: "It combines §@SpringBootConfiguration§ (a configuration class), §@EnableAutoConfiguration§ (turn on auto-config) and §@ComponentScan§ (scan the main class's package and sub-packages).", follow: ["What if a bean is outside that package?"] },
                        { q: "What is a starter?", a: "A dependency descriptor that pulls a set of compatible libraries for a feature (e.g. web, data-jpa); versions come from the Boot BOM. The starter has no logic; auto-configuration activates when its classes are present.", follow: ["How do you write your own?"] },
                        { q: "How do you configure a Boot app per environment?", a: "Externalised config: §application.yml§ plus profile files (§application-prod.yml§), env vars and command-line args override; activate with §spring.profiles.active§. Secrets via env/secret manager, same jar everywhere.", follow: ["Which source wins?"] },
                        { q: "What does the embedded server give you?", a: "A self-contained executable jar (Tomcat by default) with no external app server to install; server settings (port, threads) are properties; switchable to Jetty/Undertow.", follow: ["Default Tomcat thread count?"] },
                        { q: "What is Actuator?", a: "Production endpoints for health, metrics, env, loggers, thread dumps, etc. Only health is exposed over the web by default; expose others deliberately and secure them.", follow: ["Liveness vs readiness?"] }
                    ]
                },
                {
                    title: "Level 2: Intermediate",
                    items: [
                        { q: "How does auto-configuration work?", a: "§@EnableAutoConfiguration§ imports candidate configuration classes listed in §AutoConfiguration.imports§ from all jars. Each is guarded by conditions (§@ConditionalOnClass§, §@ConditionalOnMissingBean§, §@ConditionalOnProperty§) and loaded after your own config, so defining your own bean makes the auto-configured one back off.", follow: ["How do you see what matched?", "How do you exclude one?"] },
                        { q: "Property precedence in Boot?", a: "Roughly: command-line args > system properties > env vars > profile-specific files > application.yml/properties > @PropertySource > defaults; external files override packaged ones. First source that defines the key wins.", follow: ["How does relaxed binding work?"] },
                        { q: "@Value vs @ConfigurationProperties?", a: "§@Value§ injects single values (SpEL allowed) with no validation. §@ConfigurationProperties§ binds a structured group with relaxed names, type conversion, validation and immutability (records), and is easier to test and document.", follow: ["How do you validate properties at startup?"] },
                        { q: "Describe the Spring MVC request flow.", a: "Filters → DispatcherServlet → HandlerMapping finds the controller method → HandlerAdapter resolves arguments (path/query/body via message converters, validation) and invokes it → return value converted (Jackson) or view resolved → interceptors' post phases → response; exceptions go to HandlerExceptionResolvers (§@ExceptionHandler§).", follow: ["Filter vs interceptor?"] },
                        { q: "How do you handle validation and errors globally?", a: "Bean Validation annotations plus §@Valid§ on request bodies (→ §MethodArgumentNotValidException§ → 400), and a §@RestControllerAdvice§ with §@ExceptionHandler§ methods returning a consistent body (ProblemDetail/RFC 7807). Never expose stack traces or entities.", follow: ["ConstraintViolationException vs MethodArgumentNotValidException?"] },
                        { q: "@SpringBootTest vs @WebMvcTest vs @DataJpaTest?", a: "§@SpringBootTest§ loads the full context (slow, end-to-end). §@WebMvcTest§ loads only the MVC layer with §MockMvc§ and mocked services. §@DataJpaTest§ loads JPA with an embedded DB and rolls back each test. Prefer slices and plain unit tests; keep few full-context tests.", follow: ["Why is the context cached?"] }
                    ]
                },
                {
                    title: "Level 3: Advanced",
                    items: [
                        { q: "How would you debug 'why wasn't my bean/auto-configuration applied?'", a: "Run with §--debug§ or call actuator §/conditions§ to see positive/negative matches and reasons; check §/beans§, active profiles (§/env§), classpath contents and user beans that make §@ConditionalOnMissingBean§ back off; check the component scan package.", follow: ["How do you exclude an auto-config?"] },
                        { q: "How would you write a custom starter?", a: "Two modules: an autoconfigure module with an §@AutoConfiguration§ class, conditional beans (§@ConditionalOnMissingBean§ so users can override), a §@ConfigurationProperties§ class, registered in §AutoConfiguration.imports§, plus configuration metadata; and a starter module that only declares dependencies. Test with §ApplicationContextRunner§.", follow: ["Why must beans back off?"] },
                        { q: "What happens during SpringApplication.run()?", a: "Detect app type, prepare the Environment (property sources, profiles), create the context, load definitions (your config, then auto-config), refresh the context (post-processors, singletons, start the embedded server), publish started/ready events and run runners; FailureAnalyzers turn startup exceptions into readable messages.", follow: ["Where do you hook post-startup logic?"] },
                        { q: "Liveness vs readiness: how do you design them?", a: "Liveness answers 'is the process stuck/broken?' and triggers restarts; keep it internal (no DB/remote calls). Readiness answers 'can I serve traffic?' and can include dependencies and warm-up; failing removes the pod from the load balancer without restarting. Mixing them causes restart storms.", follow: ["What about startup probes?"] },
                        { q: "Why is your throughput capped even though Tomcat has 200 threads?", a: "The smallest pool binds: Hikari defaults to 10 connections, downstream limits, or blocking locks. Extra threads just queue on the pool. Size the DB pool from DB capacity, set timeouts, add bulkheads, use async/virtual threads where appropriate.", follow: ["How would you prove it?"] },
                        { q: "How do you do zero-downtime deployments with Boot?", a: "Graceful shutdown (§server.shutdown=graceful§), readiness probes, rolling/blue-green deploys, connection draining at the load balancer, and backward-compatible DB migrations (expand/contract with Flyway).", follow: ["What about in-flight async jobs?"] },
                        { q: "What changed in Spring Boot 3?", a: "Java 17 minimum, Spring Framework 6, Jakarta EE namespace (§javax.*§ → §jakarta.*§), Hibernate 6, Spring Security 6 (§SecurityFilterChain§ beans), Micrometer Tracing replacing Sleuth, native image support, and later features like virtual-thread support (3.2) and Testcontainers service connections (3.1).", follow: ["How would you migrate?"] }
                    ]
                },
                {
                    title: "Level 4: Scenario-based",
                    items: [
                        { q: "App fails to start: 'Failed to configure a DataSource: no url specified'.", a: "A JDBC/JPA starter is on the classpath so auto-config wants a DataSource, but no URL/embedded DB is configured (or the profile with the URL isn't active). Set the datasource properties/env vars, activate the right profile, or exclude the auto-config if not needed.", follow: ["How do you confirm which profile is active?"] },
                        { q: "It works locally but uses the wrong database in production.", a: "Property precedence surprise: an env var, system property or external file overrides, or the wrong profile is active. Check §/actuator/env§ for the winning source, the startup 'active profiles' line, and Kubernetes ConfigMap/Secret values.", follow: ["How would you prevent drift?"] },
                        { q: "Pods restart repeatedly during a DB outage.", a: "Liveness probe depends on the DB, so failures trigger restarts. Make liveness internal-only, put dependencies in readiness, add startup probes and timeouts, and use backoff/circuit breakers.", follow: ["What should readiness do during an outage?"] },
                        { q: "The test suite takes 25 minutes.", a: "Too many full-context tests and context cache misses (different §@MockBean§ sets, §@DirtiesContext§, random properties). Use plain unit tests and slices, consolidate test configs, share Testcontainers, avoid restarting contexts.", follow: ["How do you measure context reuse?"] }
                    ]
                }
            ]
        },
        {
            no: 10, id: "scenarios", title: "Scenario-based engineering problems", view: "full", type: "scenarios",
            items: [
                {
                    title: "Application fails to start in production but works locally",
                    body: `**Problem:** startup crashes (DataSource, bean wiring, port) only in the deployed environment.

**Possible causes**
- Different active profile or missing env var/secret.
- Property precedence: an env var or external file overrides the value.
- Missing driver/starter, port already in use, insufficient permissions.
- Conditions evaluate differently (properties absent).

**Investigation**
- Read the **FailureAnalyzer** Description/Action block; the startup "active profiles" line.
- §--debug§ for conditions; §/actuator/env§ (if reachable) or print config sources; compare ConfigMaps/Secrets.

**Solutions**
- Set the correct profile and required properties; fail fast with validated §@ConfigurationProperties§.
- Keep one artifact and externalise differences; add a startup config smoke test in CI.

**Trade-offs:** validation fails early (good) but blocks deploys on small misconfigurations; keeping defaults hides missing settings.`
                },
                {
                    title: "Configuration value differs from what's in application.yml",
                    body: `**Problem:** the app behaves as if a property has another value.

**Possible causes**
- Higher-precedence source (env var §SERVER_PORT§, system property, command-line, ConfigMap).
- Profile-specific file overriding the base file; relaxed-binding name collision.
- Value read by §@Value§ with a default silently used because the key name is wrong.

**Investigation**
- §/actuator/env/<key>§ shows each source's value and which wins; §/actuator/configprops§; search the deployment manifest.

**Solutions**
- Remove the stray override or fix the key; use §@ConfigurationProperties§ with validation so missing/wrong keys fail loudly.

**Trade-offs:** actuator env exposure needs protection (it can leak secrets); sanitising rules apply.`
                },
                {
                    title: "Kubernetes keeps restarting the pod during traffic spikes or dependency blips",
                    body: `**Problem:** pod restarts, 5xx during rollout, flapping readiness.

**Possible causes**
- Liveness checks hit the DB/remote services and time out under load.
- Probe timeouts/thresholds too tight; slow startup killed by liveness (no startup probe).
- Memory limit exceeded (OOMKilled) because non-heap isn't budgeted.

**Investigation**
- §kubectl describe pod§ (events, last state), probe settings, container memory metrics, health endpoint latency.

**Solutions**
- Separate liveness (internal) from readiness (dependencies); add a startup probe; relax thresholds.
- Set §-XX:MaxRAMPercentage§, review thread/pool sizes; graceful shutdown and preStop delay.

**Trade-offs:** lenient liveness delays recovery from true deadlocks; strict readiness can drain all pods during shared outages (consider fallbacks).`
                },
                {
                    title: "Inconsistent API errors and leaked stack traces",
                    body: `**Problem:** clients receive HTML error pages, stack traces or varied JSON shapes.

**Possible causes**
- No global handler; exceptions bubble to the default error controller.
- Entities/internal messages returned directly; validation errors unformatted.

**Investigation**
- Reproduce invalid input and not-found cases; inspect §/error§ responses and server logs.

**Solutions**
- §@RestControllerAdvice§ with mapped exceptions → consistent ProblemDetail; log once with a correlation id; hide internals (§server.error.include-stacktrace=never§).

**Trade-offs:** richer error detail helps clients but can leak implementation details; version error contracts like any API.`
                },
                {
                    title: "Test suite is slow and flaky",
                    body: `**Problem:** CI takes tens of minutes; random failures.

**Possible causes**
- Many §@SpringBootTest§ classes with differing configs → repeated context startup.
- §@DirtiesContext§, §@MockBean§ variations, random ports/properties.
- Shared mutable DB state between tests; time/ordering dependencies.

**Investigation**
- Look at test logs for "Started ... in" counts; enable context cache statistics; find tests that dirty contexts.

**Solutions**
- Push logic into plain unit tests; use slices; standardise a few base configurations; share Testcontainers (singleton pattern); isolate data with transactions/cleanup.

**Trade-offs:** slices can miss wiring bugs (keep a few end-to-end tests); shared containers need careful cleanup.`
                },
                {
                    title: "Latency spikes and timeouts under load though CPU is low",
                    body: `**Problem:** p99 explodes; Tomcat accepts requests but responses stall.

**Possible causes**
- Hikari pool (default 10) exhausted; long transactions; lazy loading with open-in-view.
- Tomcat workers blocked on a slow dependency without timeouts.
- Thread starvation from blocking calls on shared pools.

**Investigation**
- Metrics: §hikaricp.connections.pending§, §tomcat.threads.busy§, http.server.requests percentiles; thread dumps; slow query logs.

**Solutions**
- Timeouts, circuit breakers, bulkheads; right-size pools; shorten transactions; disable open-in-view; paginate/project; consider virtual threads (Boot 3.2 + Java 21) with explicit concurrency limits.

**Trade-offs:** larger pools can overload the database; virtual threads remove thread limits so you must cap downstream concurrency.`
                }
            ]
        },
        {
            no: 11, id: "mistakes", title: "Common mistakes and misconceptions", view: "full", type: "md",
            body: `| ⚠️ Mistake / misconception | ✅ Correct understanding |
|---|---|
| "Boot is a different framework." | It's Spring plus auto-configuration and conventions; the same container, AOP and MVC. |
| "Auto-configuration is magic." | It's conditional configuration classes; §--debug§ shows exactly what applied and why. |
| "My bean is ignored." | Check component-scan scope; auto-config backs off for **your** beans, not vice versa. |
| "Put the main class anywhere." | Beans outside its package aren't scanned. Keep it in the root package. |
| "§application.yml§ always wins." | Env vars, system props and command-line args override it. |
| "Use §@Value§ everywhere." | Use §@ConfigurationProperties§ for validated, typed config. |
| "§ddl-auto=update§ is fine in prod." | Use Flyway/Liquibase; update can silently alter/skip changes. |
| "Return entities from controllers." | Use DTOs; entities leak internals, trigger lazy-loading issues and couple the API to the schema. |
| "Validation just works on any parameter." | §@Valid§ on bodies; §@Validated§ on classes for parameters; handle the right exception types. |
| "Liveness should check the database." | That causes restart storms; use readiness for dependencies. |
| "Expose all Actuator endpoints." | They leak data (env, heapdump); expose selectively and secure. |
| "Increase Tomcat threads to scale." | The DB pool/downstream usually binds; threads only queue. |
| "§@SpringBootTest§ for every test." | Slow; use unit tests and slices, few full tests. |
| "§@Scheduled§ runs once in a cluster." | It runs on every instance; add a distributed lock. |
| "Interview mistake: reciting annotations." | Explain the mechanism (conditions, precedence, request flow) and how you'd verify it. |`
        },
        {
            no: 12, id: "framework", title: "Interview answer framework", view: "full", type: "md",
            body: `### Structure
**What Boot does → Mechanism → Override/Debug path → Production concern**

Boot answers are strongest when you cover **how to override it** and **how to see what it did**.

### Example: "How does Spring Boot auto-configuration work?"
**⛔ Weak answer**
> "Spring Boot automatically configures things based on the dependencies you add, like if you add web it sets up Tomcat."

Why weak: restates the marketing line; no mechanism, no override, no debugging.

**✅ Strong answer**
> "§@EnableAutoConfiguration§ imports candidate configuration classes listed in §AutoConfiguration.imports§ from every jar on the classpath. Each is guarded by conditions: §@ConditionalOnClass§ checks that a library is present, §@ConditionalOnProperty§ checks configuration, and §@ConditionalOnMissingBean§ makes it back off if I've defined my own bean. They're processed after my configuration, so my beans win. To see what applied I run with §--debug§ (positive and negative matches) or hit actuator §/conditions§, and I can exclude a specific class or tune it through properties. For a custom starter I'd follow the same pattern with an autoconfigure module and properties class."

### Drills
- **Name the mechanism** (conditions, property sources, DispatcherServlet) before the example.
- **Always mention how you'd verify:** §--debug§, §/actuator/env§, §/beans§, TRACE logging.
- **Production angle:** timeouts, probes, graceful shutdown, secrets.
- **Scenario answers:** *symptom → likely mechanism → the one command/log that proves it → fix → trade-off*.`
        },
        {
            no: 13, id: "usecases", title: "Real-world engineering use cases", view: "full", type: "md",
            body: `### Backend use cases 🔴
- **REST APIs:** controllers + services + repositories, validation, global error handling, pagination, DTO mapping.
- **Integration:** clients (RestClient/WebClient), Kafka/RabbitMQ listeners, scheduled jobs, caching.
- **Config management:** typed properties, per-environment profiles, secrets from the platform.

### Production use cases 🟡
- **Observability:** Actuator health/metrics → Prometheus/Grafana, structured logs with correlation ids, tracing.
- **Kubernetes:** liveness/readiness probes, graceful shutdown, resource limits, ConfigMaps/Secrets.
- **Release safety:** Flyway migrations, feature flags via properties, canary rollouts.

### Architectural use cases 🟡
- Microservices with externalised config and service discovery; modular monoliths with feature-based packages and slices for tests.
- Custom starters to share platform conventions (logging, security, HTTP clients) across teams.

### Performance use cases 🟡
- Pool sizing (Tomcat vs Hikari), caching, projections, async/virtual threads, startup optimisation (lazy init, AOT/native).

### Failure scenarios ⚠️
- Misconfigured profiles/properties, probe-induced restart loops, exhausted pools/threads, leaked stack traces, unsecured Actuator, schema drift from §ddl-auto§, tests that don't reflect production (embedded DB vs real DB).`
        },
        {
            no: 14, id: "quick", title: "Quick revision (5-10 minutes)", view: "quick", type: "md",
            body: `### ⚡ Boot basics
§@SpringBootApplication§ = config + auto-config + component scan (main package down). Starters + BOM. Embedded Tomcat, fat jar. Boot 3: Java 17, jakarta, Spring 6.

### ⚡ Auto-configuration
Candidates in §AutoConfiguration.imports§ → guarded by conditions (**OnClass, OnMissingBean (back-off), OnProperty**) → loaded after your config. Debug: §--debug§ / §/conditions§. Exclude via §exclude§ or property.

### ⚡ Config
Precedence: **args > system props > env vars > profile files > application.yml > defaults**; external beats packaged. Relaxed binding. §@ConfigurationProperties§ (typed, validated, records) > §@Value§. Profiles: §spring.profiles.active§. Secrets via env/secret manager.

### ⚡ MVC / REST
Filter → DispatcherServlet → HandlerMapping → HandlerAdapter → controller → message converter (Jackson). §@RestController§; §@Valid§ → §MethodArgumentNotValidException§ (400); §@RestControllerAdvice§ + ProblemDetail; DTOs not entities.

### ⚡ Data defaults
Hikari pool 10; Tomcat 200 threads / accept 100; open-in-view true (disable); §ddl-auto§ validate/none + Flyway.

### ⚡ Testing
Unit > §@WebMvcTest§ / §@DataJpaTest§ slices > few §@SpringBootTest§; Testcontainers + §@ServiceConnection§; context caching; avoid §@DirtiesContext§.

### ⚡ Ops
Actuator (expose selectively, secure). Liveness (internal, restart) vs readiness (deps, traffic). Graceful shutdown. Timeouts everywhere. Micrometer metrics.

### ⚡ Traps
beans outside scan package · env var overriding yml · ddl-auto update in prod · liveness checks DB · exposing all actuator endpoints · returning entities · bigger Tomcat pool vs small Hikari pool · @Scheduled on every instance.

### 🎯 Critical questions
1. How does auto-configuration work? 2. Property precedence. 3. MVC request flow. 4. Slices vs @SpringBootTest. 5. Liveness vs readiness. 6. Why can't I scale by adding threads? 7. What changed in Boot 3?`
        },
        {
            no: 15, id: "onepage", title: "One-page ultra-quick revision", view: "quick", type: "md",
            body: `~~~
SPRING BOOT: ONE-PAGE SHEET (Boot 3: Java 17+, Spring 6, jakarta.*)
==============================================================================
@SpringBootApplication  = @SpringBootConfiguration + @EnableAutoConfiguration + @ComponentScan (main pkg DOWN)
STARTERS     curated deps + BOM versions (spring-boot-starter-parent)
AUTOCONFIG   AutoConfiguration.imports -> conditions: OnClass | OnMissingBean (YOUR bean wins) | OnProperty
             loaded AFTER user config | debug: --debug, /actuator/conditions | exclude: exclude= / spring.autoconfigure.exclude
CONFIG       args > -D > env vars > application-{profile}.yml > application.yml > @PropertySource > defaults
             external beats packaged | relaxed binding (app.max-size = APP_MAXSIZE)
             @ConfigurationProperties (typed, @Validated, records)  >  @Value
PROFILES     spring.profiles.active | @Profile | application-{profile}.yml | multi-doc yaml on-profile
MVC          Filter -> DispatcherServlet -> HandlerMapping -> HandlerAdapter -> (interceptors) -> controller
             -> HttpMessageConverter (Jackson) | errors -> @RestControllerAdvice / ProblemDetail
VALIDATION   @Valid @RequestBody -> MethodArgumentNotValidException (400) | @Validated params -> ConstraintViolationException
DEFAULTS     Tomcat 200 threads / 8192 conn / accept 100 | Hikari pool 10 | open-in-view true | virtual threads 3.2+
DATA         Flyway/Liquibase | ddl-auto validate/none in prod
TESTING      unit > @WebMvcTest/@DataJpaTest > few @SpringBootTest | Testcontainers @ServiceConnection | context cache
ACTUATOR     expose selectively + secure | liveness (internal, restart) vs readiness (deps, traffic)
SHUTDOWN     server.shutdown=graceful + timeout-per-shutdown-phase
PACKAGE      fat jar | layered jar | buildpacks | GraalVM native

CRITICAL MISTAKES
  - bean outside scan pkg          - env var silently overrides yml
  - ddl-auto=update in prod        - liveness depends on DB
  - all actuator endpoints open    - entities returned from controllers
  - more Tomcat threads, tiny Hikari pool    - @Scheduled running on every instance
~~~`
        },
        {
            no: 18, id: "priority", title: "Topic priority", view: "full", type: "md",
            body: `### 🔴 P0: Must know
- §@SpringBootApplication§, starters, embedded server.
- Auto-configuration via conditions, back-off, debugging.
- Externalised config, precedence, profiles, §@ConfigurationProperties§.
- MVC request flow, REST controllers, validation and global error handling.
- Test slices vs §@SpringBootTest§.

### 🟡 P1: Strongly recommended
- Actuator, health groups, liveness vs readiness.
- Datasource/Hikari/JPA defaults, Flyway, open-in-view.
- Graceful shutdown, packaging, containers.
- Logging and correlation ids; HTTP client timeouts.
- Boot 3 changes (jakarta, Security 6, Java 17).

### 🟢 P2: Advanced differentiators
- Writing custom starters/auto-configs and testing them.
- SpringApplication lifecycle, listeners, FailureAnalyzer.
- Test context caching, Testcontainers service connections.
- Virtual threads (3.2+) and concurrency limits; startup optimisation (AOT/CDS/native).

### ⚪ P3: Specialised
- Reactive stack (WebFlux), custom Environment post-processors.
- Custom Actuator endpoints, multi-module builds, buildpack customisation.
- Spring Cloud (config server, discovery, gateway) and observability stacks.`
        }
    ],

    flashcards: [
        { q: "What does @SpringBootApplication combine?", a: "@SpringBootConfiguration, @EnableAutoConfiguration and @ComponentScan (main class package and below)." },
        { q: "How is auto-configuration discovered?", a: "Classes listed in META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports from jars on the classpath (spring.factories in older versions)." },
        { q: "Which conditions drive auto-config?", a: "@ConditionalOnClass, @ConditionalOnMissingBean (back-off), @ConditionalOnProperty, @ConditionalOnWebApplication." },
        { q: "How do you see why an auto-config applied or not?", a: "Run with --debug or call actuator /conditions: positive and negative matches with reasons." },
        { q: "How do you override an auto-configured bean?", a: "Define your own bean of that type (it backs off), or exclude the auto-config / tune properties." },
        { q: "Property precedence (high to low)?", a: "Command-line args, system properties, env vars, profile-specific files, application.yml, @PropertySource, defaults. External beats packaged." },
        { q: "What is relaxed binding?", a: "Different property name styles map to the same key: app.max-size, app.maxSize, APP_MAXSIZE." },
        { q: "@Value vs @ConfigurationProperties?", a: "@Value: single values, no validation. @ConfigurationProperties: structured, validated, relaxed, immutable binding." },
        { q: "How do you activate a profile?", a: "spring.profiles.active=prod (property/env/arg); profile files application-prod.yml; @Profile on beans." },
        { q: "What is the Spring MVC request flow?", a: "Filters → DispatcherServlet → HandlerMapping → HandlerAdapter (args, validation) → controller → message converter/view → interceptors → response; exceptions via resolvers." },
        { q: "@RestController equals what?", a: "@Controller + @ResponseBody." },
        { q: "Filter vs HandlerInterceptor?", a: "Filter: servlet level before MVC (security, CORS). Interceptor: MVC level around the handler, knows the controller method." },
        { q: "Which exception does @Valid @RequestBody throw?", a: "MethodArgumentNotValidException (400). @Validated parameters throw ConstraintViolationException." },
        { q: "How do you standardise error responses?", a: "@RestControllerAdvice with @ExceptionHandler methods returning ProblemDetail (RFC 7807)." },
        { q: "Default Tomcat threads and Hikari pool size?", a: "Tomcat 200 worker threads (accept-count 100, max-connections 8192); Hikari maximum-pool-size 10." },
        { q: "Why not ddl-auto=update in production?", a: "Unreviewed, unreliable schema changes; use Flyway/Liquibase migrations with validate/none." },
        { q: "What is open-in-view?", a: "Keeps the JPA session open for the whole web request (default true): convenient but holds a connection and hides lazy-loading/N+1." },
        { q: "@WebMvcTest vs @SpringBootTest?", a: "@WebMvcTest loads only the MVC layer with MockMvc and mocked services; @SpringBootTest loads the whole context (slow)." },
        { q: "What does @DataJpaTest do?", a: "Configures JPA + an embedded DB (by default), rolls back each test; use Testcontainers for real DB parity." },
        { q: "Why is the test context cached and what breaks it?", a: "Contexts are reused for identical configuration; differing @MockBean sets, properties, profiles or @DirtiesContext force a new one." },
        { q: "Liveness vs readiness?", a: "Liveness: restart if failing, keep internal. Readiness: gate traffic, may include dependencies." },
        { q: "Which Actuator endpoints are exposed by default over the web?", a: "Only health; expose others explicitly with management.endpoints.web.exposure.include and secure them." },
        { q: "How do you do graceful shutdown?", a: "server.shutdown=graceful plus spring.lifecycle.timeout-per-shutdown-phase; combine with readiness and LB draining." },
        { q: "What changed in Boot 3?", a: "Java 17 minimum, Spring 6, jakarta.* namespace, Hibernate 6, Security 6 (SecurityFilterChain), Micrometer Tracing, native support." },
        { q: "Does @Scheduled run once in a cluster?", a: "No: on every instance, on a single scheduler thread by default. Use a distributed lock such as ShedLock." },
        { q: "How do you enable virtual threads in Boot?", a: "spring.threads.virtual.enabled=true (Boot 3.2+, Java 21); still limit downstream concurrency." }
    ],

    checklist: {
        Beginner: [
            "I can create a Boot REST app and explain @SpringBootApplication.",
            "I know what starters and the embedded server do.",
            "I can use application.yml and profiles.",
            "I can write a controller, service and repository."
        ],
        Intermediate: [
            "I can explain auto-configuration and conditions, and override a bean.",
            "I know property precedence and use @ConfigurationProperties.",
            "I can validate requests and handle errors globally.",
            "I can write slice tests with MockMvc and DataJpaTest.",
            "I can expose and secure Actuator endpoints."
        ],
        "Interview-ready": [
            "I can explain SpringApplication.run and the MVC request flow in detail.",
            "I can debug startup/auto-config issues with --debug and actuator.",
            "I can design liveness/readiness probes and graceful shutdown.",
            "I can reason about pools (Tomcat, Hikari) and find the real bottleneck.",
            "I can explain Boot 3 changes and a migration plan."
        ],
        Strong: [
            "I can write and test a custom starter.",
            "I can design a fast, reliable test strategy with Testcontainers and context reuse.",
            "I can optimise startup and memory for containers (lazy init, AOT, CDS, native).",
            "I can run a Boot service in production with observability, safe deploys and incident playbooks."
        ]
    }
});
