import { sheet } from "./util";

// Cheat sheet 1 of 3 for "Spring Boot". Facts are for Spring Framework 6 / Spring Boot 3.x
// (Java 17+, jakarta.* namespace) unless a version is named. § = backtick, ~~~ = code fence.
export const springCoreIoc = sheet({
    id: "spring-core-ioc-di",
    module: "Spring Boot (1 of 3)",
    title: "Spring Core: IoC, Dependency Injection & Bean Lifecycle",
    blurb: "The container, bean definitions, injection styles and resolution rules, scopes, lifecycle callbacks, circular dependencies, configuration classes, profiles and events.",
    minutes: 50,

    sections: [
        {
            no: 1, id: "overview", title: "Module overview", view: "full", type: "md",
            body: `**What it is:** Spring's core is an **Inversion of Control (IoC) container** that creates your objects (**beans**), wires their dependencies and manages their lifecycle. You declare *what* you need; the container decides *how* to build and connect it.

**Why it exists:** hand-wired object graphs (§new§ everywhere) are tightly coupled, hard to test and hard to swap. Dependency injection (DI) makes components depend on **abstractions** supplied from outside.

**Where it's used:** every Spring and Spring Boot application. Controllers, services, repositories, configuration, security, messaging listeners are all beans.

**Why it matters for interviews:** DI/IoC, bean lifecycle, scopes and "why did my app fail to start?" questions appear in almost every Java backend interview. Everything else in Spring (AOP, transactions, Boot auto-configuration) is built on this.

**What a 3-5 year developer must know:** how the container starts, injection styles and why constructor injection wins, how ambiguity is resolved, singleton vs prototype (and the pitfalls), the bean lifecycle order, how circular dependencies are handled, and how to debug startup failures.

### Subtopic map (study in this order)

| # | Subtopic | Priority |
|---|---|---|
| A | IoC vs DI, BeanFactory vs ApplicationContext | 🔴 P0 |
| B | Defining beans: stereotypes, §@Configuration§/§@Bean§, component scan | 🔴 P0 |
| C | Injection styles, resolution rules, §@Qualifier§/§@Primary§ | 🔴 P0 |
| D | Scopes and the singleton-with-prototype trap | 🔴 P0 |
| E | Bean lifecycle and post-processors | 🔴 P0 |
| F | Circular dependencies | 🟡 P1 |
| G | Profiles, conditions, properties, events | 🟡 P1 |

> Sheet 2 covers **AOP, proxies and transactions**; sheet 3 covers **Spring Boot essentials**.`
        },
        {
            no: 2, id: "concepts", title: "Fundamental concepts", view: "full", type: "md",
            body: `| Concept | Simple definition | Why it matters | Key detail | 💡 Example |
|---|---|---|---|---|
| 🔴 **IoC** | The framework controls object creation and wiring, not your code | Decoupling, testability | A design principle | container calls constructors |
| 🔴 **Dependency Injection** | Dependencies are supplied to an object | The mechanism of IoC | constructor / setter / field | §OrderService(PaymentGateway g)§ |
| 🔴 **Bean** | An object created and managed by the container | Unit of everything in Spring | defined by a §BeanDefinition§ | §@Service class UserService§ |
| 🔴 **ApplicationContext** | The full container | Where beans live | adds events, i18n, resources, eager singletons | §SpringApplication.run§ returns one |
| 🔴 **BeanDefinition** | Recipe: class, scope, deps, init/destroy | Container works on recipes first | built from scanning/@Bean/XML | |
| 🔴 **Scope** | How many instances / how long they live | Thread-safety and state | singleton default | §@Scope("prototype")§ |
| 🔴 **BeanPostProcessor** | Hook that sees every bean before/after init | How AOP, @Autowired, @PostConstruct work | proxies are created here | §AutowiredAnnotationBeanPostProcessor§ |
| 🟡 **@Configuration / @Bean** | Java config: methods that define beans | Third-party classes, explicit wiring | full mode uses a CGLIB proxy | §@Bean DataSource ds()§ |
| 🟡 **Component scanning** | Auto-detect annotated classes | Less boilerplate | scans the main class's package and below | §@ComponentScan§ |
| 🟡 **@Qualifier / @Primary** | Disambiguate several candidates | Fixes §NoUniqueBeanDefinitionException§ | name vs default | |
| 🟡 **Circular dependency** | A needs B, B needs A | Startup failure or design smell | constructor cycles fail | |
| 🟢 **FactoryBean** | A bean that produces another object | Complex creation | §&name§ returns the factory itself | |`
        },
        {
            no: 3, id: "core", title: "Core knowledge", view: "full", type: "md",
            body: `### Container 🔴
- **BeanFactory:** basic container (lazy). **ApplicationContext:** the one you use. Adds events, i18n, resource loading, environment/profiles, AOP integration and **eager instantiation of singletons at startup** (so wiring errors fail **fast**).
- Startup in one line: **read definitions → run BeanFactoryPostProcessors → instantiate singletons → apply BeanPostProcessors → context ready**.

### Defining beans 🔴
- **Stereotypes:** §@Component§ (generic), §@Service§, §@Repository§ (adds persistence **exception translation**), §@Controller§/§@RestController§. Functionally similar; they document the layer.
- **§@Configuration§ + §@Bean§:** for third-party classes or explicit wiring. §@Configuration§ classes are CGLIB-proxied (**full mode**, §proxyBeanMethods = true§) so calling one §@Bean§ method from another returns the **same singleton**. §proxyBeanMethods = false§ ("lite") is faster and used by Boot's auto-configs.
- Default bean name: decapitalised class name (§userService§) or the §@Bean§ method name.
- **Component scan:** §@SpringBootApplication§ scans the main class's package and sub-packages. Beans outside it need §@ComponentScan§/§@Import§.

### Injection styles 🔴
| Style | Notes |
|---|---|
| **Constructor** | **Preferred.** §final§ fields, required deps explicit, easy unit tests, detects cycles; one constructor needs no §@Autowired§ (Spring 4.3+). |
| Setter | Optional/re-configurable dependencies. |
| Field (§@Autowired§ on a field) | Hides dependencies, needs reflection/Spring in tests, can't be §final§: avoid. |

### Resolution rules 🔴
1. Find candidate beans by **type**.
2. More than one → **§@Primary§** wins, else **§@Qualifier§** match, else fall back to matching the **field/parameter name** against the bean name.
3. Still ambiguous → §NoUniqueBeanDefinitionException§. None found → §NoSuchBeanDefinitionException§ (use §@Autowired(required=false)§, §Optional<T>§ or §ObjectProvider<T>§ for optional deps).
- Inject **all** implementations with §List<T>§ (ordered by §@Order§) or §Map<String, T>§ (bean name → bean): a neat Strategy registry.
- §@Value("\${key:default}")§ injects a property; §@ConfigurationProperties§ binds a group (sheet 3).

### Scopes 🔴
| Scope | Instances | Notes |
|---|---|---|
| §singleton§ (default) | one **per container** (not per JVM) | must be stateless/thread-safe |
| §prototype§ | new on every injection/lookup | container doesn't call destroy callbacks |
| §request§, §session§, §application§, §websocket§ | web-scoped | need a scoped proxy when injected into a singleton |
⚠️ **Prototype injected into a singleton** is created **once** (at singleton creation). Fix with §ObjectProvider<T>§, §@Lookup§, a scoped proxy (§proxyMode = TARGET_CLASS§) or §ApplicationContext.getBean§.

### Lifecycle 🔴
1. Instantiate (constructor/factory method)
2. Populate dependencies
3. Aware callbacks (§BeanNameAware§, §ApplicationContextAware§…)
4. §BeanPostProcessor.postProcessBeforeInitialization§
5. §@PostConstruct§ → §InitializingBean.afterPropertiesSet()§ → custom §initMethod§
6. §BeanPostProcessor.postProcessAfterInitialization§ (**AOP proxies are created here**)
7. Bean in use
8. On shutdown: §@PreDestroy§ → §DisposableBean.destroy()§ → custom §destroyMethod§ (singletons only)

### Circular dependencies 🟡
- **Constructor** cycle (A↔B): **fails** with §BeanCurrentlyInCreationException§.
- **Setter/field** cycle between singletons: historically resolved using early references from a three-level cache; **prohibited by default since Spring Boot 2.6** (§spring.main.allow-circular-references=false§).
- It is a **design smell**: extract a third component, use events, or inject lazily (§@Lazy§) as a last resort.

### Profiles, conditions, events 🟡
- §@Profile("prod")§ registers beans only for active profiles (§spring.profiles.active§).
- §@Conditional*§ (class/property/missing-bean) drive Boot's auto-configuration.
- Events: §ApplicationEventPublisher.publishEvent§, §@EventListener§. **Synchronous** by default (same thread, same transaction). §@TransactionalEventListener§ runs after commit by default.
- Startup hooks: §CommandLineRunner§/§ApplicationRunner§, §ApplicationReadyEvent§, §SmartLifecycle§.`
        },
        {
            no: 4, id: "internals", title: "Internal working (under the hood)", view: "full", type: "md",
            body: `### Container startup 🔴
~~~
 scan @Component / process @Configuration / @Bean / @Import
        |
        v   BeanDefinitions registered (recipes only, nothing instantiated yet)
 BeanDefinitionRegistryPostProcessor  (ConfigurationClassPostProcessor: processes @Configuration)
 BeanFactoryPostProcessor             (property placeholders, e.g. resolves \${...})
        |
        v   register BeanPostProcessors (instantiated early)
 instantiate non-lazy singletons  -->  populate  -->  initialise  -->  post-process
        |
        v
 ContextRefreshedEvent -> (Boot) runners -> ApplicationReadyEvent
~~~

### Single bean creation 🔴
~~~
 getBean("orderService")
   |-- cached singleton? -> return
   |-- create instance (choose constructor; resolve its dependencies recursively)
   |-- populateBean      (@Autowired fields/setters via AutowiredAnnotationBeanPostProcessor)
   |-- initializeBean    (Aware -> BPP before -> @PostConstruct/afterPropertiesSet/init -> BPP after)
   '-- register as singleton (and destroy callbacks)
~~~

### Where annotations are actually handled 🟡
| Annotation | Processed by |
|---|---|
| §@Autowired§, §@Value§ | §AutowiredAnnotationBeanPostProcessor§ |
| §@PostConstruct§, §@PreDestroy§, §@Resource§ | §CommonAnnotationBeanPostProcessor§ |
| §@Configuration§, §@Bean§, §@ComponentScan§ | §ConfigurationClassPostProcessor§ |
| §@Transactional§, §@Async§, §@Cacheable§, aspects | auto-proxy creators (BPPs) |
Everything is a post-processor: that's the extension model.

### Why @Configuration is proxied 🟡
~~~java
@Configuration
class Cfg {
    @Bean A a() { return new A(b()); }     // b() is intercepted by the CGLIB subclass
    @Bean B b() { return new B(); }        // so the same singleton B is returned, not a new one
}
~~~
With §@Component§ or §proxyBeanMethods=false§ ("lite"), §b()§ is a plain method call and creates **a second B**. Pass dependencies as method parameters instead (§A a(B b)§).

### Circular references (three-level cache) 🟢
~~~
 singletonObjects         fully initialised singletons
 earlySingletonObjects    early references to beans still being created
 singletonFactories       factories able to produce an early reference
~~~
Allows A (field-injected) to receive an early reference to B while B is still mid-creation. It cannot work for **constructor** injection because the instance doesn't exist yet. Early references must also respect proxying, which is part of why it's discouraged.

### Why singleton ≠ thread-safe 🔴
The container gives every caller the **same instance**, so any mutable instance field is shared across all request threads. Keep singleton beans **stateless** (inject immutable collaborators; keep per-request state in method parameters/locals).

### BeanPostProcessor ordering gotcha 🟢
BPPs are created before ordinary beans, so a bean they depend on is **not** processed by every other BPP (Spring logs "not eligible for getting processed by all BeanPostProcessors"), e.g. an injected dependency may miss its AOP proxy.`
        },
        {
            no: 5, id: "comparisons", title: "Comparison tables", view: "full", type: "md",
            body: `### Constructor vs setter vs field injection 🔴
| Feature | Constructor | Setter | Field |
|---|---|---|---|
| §final§ / immutable | ✅ | ❌ | ❌ |
| Required deps explicit | ✅ | ❌ | ❌ |
| Unit test without Spring | ✅ | ✅ | ❌ (reflection) |
| Detects circular deps early | ✅ | ❌ | ❌ |
| Optional deps | awkward | ✅ | ✅ |
| **When to choose** | **default** | optional / reconfigurable | avoid (tests only) |

### BeanFactory vs ApplicationContext 🔴
| Feature | BeanFactory | ApplicationContext |
|---|---|---|
| Singleton creation | lazy | **eager at startup** |
| Events, i18n, resources | ❌ | ✅ |
| AOP / BPP auto-registration | manual | automatic |
| **Use** | rarely directly | always |

### Scopes 🔴
| Scope | Instances | State allowed | Destroy callback |
|---|---|---|---|
| singleton | 1 per container | no (stateless) | ✅ |
| prototype | new per lookup | yes | ❌ |
| request | per HTTP request | yes | ✅ |
| session | per HTTP session | yes | ✅ |

### @Component vs @Bean 🔴
| Feature | §@Component§ (scanned) | §@Bean§ method |
|---|---|---|
| Applies to | your own classes | any class, incl. third-party |
| Wiring | class-level annotation | explicit code |
| Conditional creation logic | limited | full Java logic |
| **When to choose** | your classes | libraries, complex construction |

### @Autowired vs @Resource vs @Inject 🟡
| | §@Autowired§ | §@Resource§ (JSR-250) | §@Inject§ (JSR-330) |
|---|---|---|---|
| Resolution | **type** first | **name** first | type |
| Optional | §required=false§ | n/a | needs §Optional§ |
| Qualifier | §@Qualifier§ | name attribute | §@Named§ |

### @Primary vs @Qualifier 🔴
| | §@Primary§ | §@Qualifier§ |
|---|---|---|
| Where | on the preferred bean | on the injection point (and bean) |
| Effect | default choice | explicit choice |
| Precedence | lower | **higher** (explicit wins) |

### @Configuration (full) vs lite 🟡
| | Full (§proxyBeanMethods=true§) | Lite (§@Component§ / §false§) |
|---|---|---|
| Inter-bean method calls | return the singleton | create new objects |
| CGLIB proxy | yes (startup cost) | no |
| **Use** | when beans call each other | auto-configs, params-based wiring |

### BeanPostProcessor vs BeanFactoryPostProcessor 🟡
| | BeanFactoryPostProcessor | BeanPostProcessor |
|---|---|---|
| Works on | bean **definitions** | bean **instances** |
| Runs | before instantiation | around initialisation |
| Examples | placeholder resolution | AOP proxies, @Autowired |`
        },
        {
            no: 6, id: "rules", title: "Rules and facts to memorise", view: "full", type: "md",
            body: `### Critical 🔴
- **Prefer constructor injection**; a single constructor needs no §@Autowired§.
- **Singleton is the default scope** and is **per container**; keep singletons **stateless**.
- **Lifecycle order:** constructor → inject → Aware → BPP before → §@PostConstruct§ → §afterPropertiesSet§ → init-method → BPP after (proxy) → use → §@PreDestroy§ → §destroy§.
- **AOP proxies are created in the "BPP after" step.**
- **Prototype beans: Spring doesn't call destroy callbacks.**
- **Prototype into singleton = one instance only** (use §ObjectProvider§).
- **Ambiguity resolution:** §@Qualifier§ > §@Primary§ > name match; otherwise §NoUniqueBeanDefinitionException§.
- **Constructor cycles fail; field/setter cycles are disallowed by default since Boot 2.6.**
- **Component scan covers the main class's package and below.**
- **Spring Boot 3 / Spring 6:** Java 17+, §jakarta.*§ (not §javax.*§).

### Important 🟡
- §@Repository§ enables **exception translation** to §DataAccessException§.
- §@Value("\${a.b:default}")§ for simple values; §@ConfigurationProperties§ for structured config.
- §List<T>§/§Map<String,T>§ injection collects all beans of a type.
- §@Lazy§ on a bean delays creation; on an injection point injects a lazy proxy.
- §@DependsOn§ controls creation order for implicit dependencies.
- §@Order§ orders injected lists and aspects/filters.
- Bean-definition **overriding is disabled** in Boot by default.
- §@PostConstruct§ runs before proxying completes: **don't rely on §@Transactional§/§@Async§ inside it**.
- Application events are **synchronous** unless an async executor is configured; a listener exception propagates to the publisher.
- §@TransactionalEventListener§ default phase is **AFTER_COMMIT**.

### Good to know 🟢
- §FactoryBean<T>§: §getBean("x")§ returns the product; §getBean("&x")§ the factory.
- §SmartLifecycle§ gives ordered start/stop phases (consumers, schedulers).
- Constructor injection of §ApplicationContext§ is a smell; inject what you need.
- Boot registers a shutdown hook so §@PreDestroy§ runs on SIGTERM.
- §ObjectProvider<T>§ supports §getIfAvailable§, §getIfUnique§, §stream()§.`
        },
        {
            no: 7, id: "complexity", title: "Complexity and performance", view: "full", type: "md",
            body: `### Cost model 🔴
| Cost | Driver | Implication |
|---|---|---|
| **Startup time** | number of beans, classpath scanning, auto-config conditions, CGLIB proxies | grows with app size; matters for serverless/scale-out |
| **Memory** | bean definitions + proxies + singletons | prototype beans per request add GC pressure |
| **Runtime** | bean lookup is a map hit; injected references are plain fields | DI itself is essentially free at runtime |
| **Proxy overhead** | an extra method call per advised call | negligible unless extremely hot |

### Backend view 🟡
| Dimension | What drives it |
|---|---|
| **CPU** | startup scanning and reflection; none during steady state |
| **Memory** | many singletons, large caches held in beans |
| **Latency** | first-request lazy initialisation (§@Lazy§ shifts cost to the first call) |
| **Throughput** | stateless singletons scale across threads; shared mutable state doesn't |

### Startup optimisation 🟡
- Narrow component scan packages; remove unused starters/auto-configs (§exclude§).
- §spring.main.lazy-initialization=true§ (faster start, slower first use, errors surface late).
- Use §proxyBeanMethods=false§ in your own config classes where inter-bean calls aren't needed.
- Spring AOT/native image and CDS (class-data sharing) for cold-start-sensitive workloads.
- Measure with the startup actuator endpoint or §--debug§ condition report.`
        },
        {
            no: 8, id: "code", title: "Code cheat sheet", view: "full", type: "md",
            body: `### 1. Constructor injection 🔴
~~~java
@Service
public class OrderService {
    private final PaymentGateway gateway;
    private final OrderRepository repo;

    public OrderService(PaymentGateway gateway, OrderRepository repo) {   // no @Autowired needed
        this.gateway = gateway;
        this.repo = repo;
    }
}
~~~
Test without Spring: §new OrderService(mockGateway, fakeRepo)§.

### 2. Defining a third-party bean 🔴
~~~java
@Configuration
class HttpConfig {
    @Bean
    RestClient paymentClient(RestClient.Builder builder, @Value("\${payment.url}") String url) {
        return builder.baseUrl(url).build();       // dependencies as parameters, not method calls
    }
}
~~~

### 3. Resolving ambiguity 🔴
~~~java
interface PaymentGateway { }
@Component @Primary class StripeGateway implements PaymentGateway { }
@Component("paypal") class PaypalGateway implements PaymentGateway { }

@Service class Checkout {
    Checkout(PaymentGateway defaultGw, @Qualifier("paypal") PaymentGateway alt) { }   // explicit wins
}
~~~

### 4. Strategy registry via injection 🟡
~~~java
@Service
class PaymentRouter {
    private final Map<String, PaymentGateway> gateways;      // bean name -> bean
    PaymentRouter(Map<String, PaymentGateway> gateways) { this.gateways = gateways; }
    PaymentGateway forType(String type) { return gateways.get(type); }
}
~~~
Adding a gateway = adding a bean, no router change (Open/Closed).

### 5. Prototype inside a singleton 🔴
~~~java
@Component @Scope("prototype") class ReportBuilder { }

@Service class ReportService {
    private final ObjectProvider<ReportBuilder> builders;
    ReportService(ObjectProvider<ReportBuilder> builders) { this.builders = builders; }
    Report build() { return builders.getObject().build(); }    // fresh instance each call
}
~~~

### 6. Lifecycle callbacks 🟡
~~~java
@Component
class CacheWarmer {
    @PostConstruct void init() { /* dependencies are injected; proxies not guaranteed */ }
    @PreDestroy  void close() { /* release resources on shutdown */ }
}
~~~

### 7. Profiles and conditions 🟡
~~~java
@Bean @Profile("dev")  DataSource h2()  { /* embedded */ }
@Bean @Profile("prod") DataSource pg()  { /* real */ }
@Bean @ConditionalOnProperty(name = "feature.x", havingValue = "true") XFeature x() { return new XFeature(); }
~~~

### 8. Events 🟡
~~~java
record OrderPlaced(long orderId) { }
publisher.publishEvent(new OrderPlaced(42));

@Component class Mailer {
    @TransactionalEventListener            // after the surrounding transaction commits
    void on(OrderPlaced e) { send(e.orderId()); }
}
~~~

### 9. Optional dependency 🟢
~~~java
Mailer(ObjectProvider<MetricsClient> metrics) { this.metrics = metrics.getIfAvailable(NoopMetrics::new); }
~~~

### 10. Startup failure triage 🔴
~~~
read the "APPLICATION FAILED TO START" block: Description + Action
UnsatisfiedDependencyException -> missing/ambiguous bean (check scan package, @Profile, conditions)
BeanCurrentlyInCreationException -> circular dependency
run with --debug  -> conditions evaluation report (which auto-config matched / backed off)
~~~`
        },
        {
            no: 9, id: "questions", title: "Common interview questions", view: "full", type: "qa",
            groups: [
                {
                    title: "Level 1: Fundamentals",
                    items: [
                        { q: "What is IoC and Dependency Injection?", a: "IoC means the framework (container) controls object creation and wiring instead of your code. DI is the technique: dependencies are supplied via constructor/setter/field rather than created with §new§. Benefits: loose coupling to interfaces, easy testing and swapping implementations.", follow: ["How do they relate to the Dependency Inversion Principle?", "What did you gain on your last project?"] },
                        { q: "BeanFactory vs ApplicationContext?", a: "§BeanFactory§ is the basic lazy container. §ApplicationContext§ adds events, i18n, resource loading, environment/profiles, automatic BPP/AOP registration and eager singleton creation (failing fast at startup). You always use an ApplicationContext.", follow: ["Why fail fast?"] },
                        { q: "Why prefer constructor injection?", a: "Dependencies are required and explicit, fields can be §final§ (immutability), objects are never half-initialised, unit tests need no Spring/reflection, and circular dependencies fail early. Field injection hides dependencies and complicates tests.", follow: ["When is setter injection right?"] },
                        { q: "What are the bean scopes?", a: "singleton (default, one per container), prototype (new each lookup), and web scopes request, session, application, websocket.", follow: ["Is a singleton bean thread-safe?"] },
                        { q: "@Component vs @Service vs @Repository vs @Controller?", a: "All are stereotypes picked up by component scanning. They express the layer; §@Repository§ also enables persistence exception translation; §@Controller§ is recognised by Spring MVC. Behaviourally mostly equivalent otherwise.", follow: ["What does exception translation do?"] },
                        { q: "What does @Autowired do and what if no bean matches?", a: "It asks the container to inject a bean by type. No match → §NoSuchBeanDefinitionException§ (startup failure) unless §required=false§/§Optional§/§ObjectProvider§; several matches → §NoUniqueBeanDefinitionException§ unless disambiguated.", follow: ["How is ambiguity resolved?"] }
                    ]
                },
                {
                    title: "Level 2: Intermediate",
                    items: [
                        { q: "Walk through the bean lifecycle.", a: "Instantiate → populate dependencies → Aware callbacks → BPP before-init → §@PostConstruct§ → §afterPropertiesSet§ → custom init → BPP after-init (AOP proxy created) → ready → on shutdown §@PreDestroy§ → §destroy§ → custom destroy. Prototypes skip the destruction phase.", follow: ["Where are proxies created?", "What can't you do in @PostConstruct?"] },
                        { q: "How does Spring resolve which bean to inject?", a: "By type; if several: §@Primary§, §@Qualifier§ (explicit wins over primary), then field/parameter name matching the bean name; otherwise §NoUniqueBeanDefinitionException§. You can also inject §List<T>§/§Map<String,T>§ to get all.", follow: ["How do you order an injected list?"] },
                        { q: "What happens when a prototype bean is injected into a singleton?", a: "Injection happens once when the singleton is created, so the singleton keeps the same prototype instance forever. Use §ObjectProvider<T>§, §@Lookup§, a scoped proxy or §getBean§ to get a fresh instance each time.", follow: ["How do request-scoped beans work in a singleton?"] },
                        { q: "What's the difference between @Bean and @Component?", a: "§@Component§ marks your class for scanning; §@Bean§ is a factory method in a §@Configuration§ class for explicit/conditional construction and third-party types. Use §@Component§ for your classes, §@Bean§ for libraries or complex setup.", follow: ["What is proxyBeanMethods?"] },
                        { q: "How are circular dependencies handled?", a: "Constructor cycles fail with §BeanCurrentlyInCreationException§. Field/setter cycles among singletons used to be resolved via early references (three-level cache) but are disabled by default since Boot 2.6. It's a design smell: extract a third class, use events, or as a last resort §@Lazy§.", follow: ["How would you refactor it?"] },
                        { q: "What is a BeanPostProcessor?", a: "An extension hook invoked for every bean around initialisation. Much of Spring is built on them: §@Autowired§, §@PostConstruct§, AOP auto-proxying (§@Transactional§, §@Async§). A BeanFactoryPostProcessor, by contrast, edits bean definitions before instantiation.", follow: ["Why can a dependency of a BPP miss proxying?"] }
                    ]
                },
                {
                    title: "Level 3: Advanced",
                    items: [
                        { q: "Explain how the container starts, from main() to ready.", a: "Register bean definitions (scan, §@Configuration§, imports) → run BeanFactoryPostProcessors (config class processing, placeholders) → register BPPs → instantiate non-lazy singletons (create, populate, initialise, post-process) → publish ContextRefreshedEvent → (Boot) runners and ApplicationReadyEvent.", follow: ["What does lazy-initialization change?"] },
                        { q: "Why is a @Configuration class proxied with CGLIB?", a: "So calls between §@Bean§ methods are intercepted and return the existing singleton instead of creating a new object each time. With lite mode (§proxyBeanMethods=false§ or §@Component§) those calls create duplicates, so pass dependencies as method parameters.", follow: ["Why do auto-configs use lite mode?"] },
                        { q: "How does Spring solve circular setter injection, and why avoid it?", a: "A three-level cache (singleton objects, early references, singleton factories) exposes a half-built bean so the partner can be injected. It hides tight coupling, complicates proxies (early reference must be the proxy), and makes initialisation order subtle, so Boot 2.6+ forbids it by default.", follow: ["What does allow-circular-references do?"] },
                        { q: "How would you inject a different implementation per environment?", a: "§@Profile§ on beans/config classes with §spring.profiles.active§, or §@ConditionalOnProperty§, or inject §Map<String,T>§ and select by key at runtime. Avoid if/else on environment names in code.", follow: ["How do profile groups work?"] },
                        { q: "What's the difference between @PostConstruct, InitializingBean and init-method?", a: "All run after dependency injection, in that order: §@PostConstruct§ (JSR-250, via BPP), then §afterPropertiesSet§ (Spring interface), then the custom §initMethod§. Prefer §@PostConstruct§ (no Spring coupling) or §@Bean(initMethod)§ for third-party classes. None of them run inside a fully proxied bean.", follow: ["Can @Transactional work in @PostConstruct?"] },
                        { q: "Are Spring application events synchronous? What about transactions?", a: "Yes by default: listeners run on the publisher's thread, in its transaction, and an exception propagates back. For after-commit behaviour use §@TransactionalEventListener§ (default AFTER_COMMIT); for async use §@Async§/an async multicaster, remembering that context doesn't propagate.", follow: ["What if the listener fails after commit?"] },
                        { q: "How would you debug 'No qualifying bean of type X'?", a: "Check the class is a bean (annotation and **inside the scan package**), profiles/conditions that exclude it, §@ConditionalOnMissingBean§ back-off, multiple context definitions, and generics. Use §--debug§ (conditions report) and the actuator §/beans§ endpoint.", follow: ["How do generics affect matching?"] }
                    ]
                },
                {
                    title: "Level 4: Scenario-based",
                    items: [
                        { q: "App fails at startup: NoUniqueBeanDefinitionException for PaymentGateway.", a: "Two implementations match. Mark one §@Primary§, inject with §@Qualifier§, inject all via §Map§/§List§, or use §@Profile§/conditions so only one exists. Choose based on whether the choice is static or per request.", follow: ["Which would you pick for per-request selection?"] },
                        { q: "A singleton service keeps returning the same 'new' object you expected to be fresh each call.", a: "A prototype/request-scoped dependency was injected directly into the singleton and resolved once. Use §ObjectProvider§, §@Lookup§ or a scoped proxy; or restructure so the stateful object is created per call by a factory.", follow: ["How do you test it?"] },
                        { q: "Users see each other's data intermittently in a service bean.", a: "Mutable state in a singleton (instance field) shared by all request threads. Make beans stateless, move state into method parameters/locals or a request-scoped bean; audit non-thread-safe helpers like §SimpleDateFormat§ and §ThreadLocal§ leaks.", follow: ["How would you prove it in a test?"] },
                        { q: "Two beans depend on each other and you must ship today.", a: "Quick fix: §@Lazy§ on one constructor parameter. Real fix: extract the shared behaviour into a third bean or invert with an event/callback. Record tech debt and don't enable allow-circular-references globally.", follow: ["What are the risks of the quick fix?"] }
                    ]
                }
            ]
        },
        {
            no: 10, id: "scenarios", title: "Scenario-based engineering problems", view: "full", type: "scenarios",
            items: [
                {
                    title: "Application won't start: UnsatisfiedDependencyException / NoSuchBeanDefinitionException",
                    body: `**Problem:** startup fails with "Error creating bean… No qualifying bean of type …".

**Possible causes**
- Class not annotated, or outside the component-scan package.
- Excluded by §@Profile§/§@Conditional*§ (wrong active profile).
- Auto-configuration backed off or a required starter is missing.
- Wrong generic type or interface vs implementation mismatch.

**Investigation**
- Read the failure analyzer text (Description/Action).
- Run with §--debug§ for the conditions report; check §spring.profiles.active§; list beans via actuator §/beans§ or a debugger on §getBeanNamesForType§.

**Solutions**
- Move the class under the main package or add §@ComponentScan§/§@Import§.
- Set the right profile; add the missing starter/bean.
- Use §@Autowired(required=false)§/§ObjectProvider§ only if the dependency is truly optional.

**Trade-offs:** widening scans slows startup; optional injection can hide misconfiguration until runtime.`
                },
                {
                    title: "NoUniqueBeanDefinitionException after adding a second implementation",
                    body: `**Problem:** previously working injection now fails ambiguity.

**Possible causes**
- Two beans of the same type (new gateway/strategy implementation).

**Investigation**
- Exception lists candidate bean names; check which injection points use the interface.

**Solutions**
- §@Primary§ for the default, §@Qualifier§ for explicit picks, or inject §Map<String,T>§ and select at runtime.
- Use §@Profile§/conditions if only one should exist per environment.

**Trade-offs:** §@Primary§ is implicit (surprising later); a Map registry is explicit and extensible but pushes selection logic into code.`
                },
                {
                    title: "'Same' prototype bean is shared across requests",
                    body: `**Problem:** a bean declared §@Scope("prototype")§ behaves like a singleton inside a service.

**Possible causes**
- It was injected into a singleton: resolved once at creation.

**Investigation**
- Print §System.identityHashCode§ of the injected instance per call; check the owner's scope.

**Solutions**
- Inject §ObjectProvider<T>§ (or §Provider<T>§) and call §getObject()§; use §@Lookup§; or a scoped proxy for web scopes.

**Trade-offs:** provider injection makes creation explicit; scoped proxies add a proxy hop and can hide scope issues.`
                },
                {
                    title: "Cross-request data leak in a Spring service",
                    body: `**Problem:** responses occasionally contain another user's values.

**Possible causes**
- Mutable fields on singleton beans (caches, builders, §SimpleDateFormat§).
- §ThreadLocal§ not cleared on pooled threads.

**Investigation**
- Search for non-final instance fields in §@Service§/§@Component§ classes; write a concurrent test; review filters/interceptors for ThreadLocal use.

**Solutions**
- Make beans stateless; use method-local variables; thread-safe types (§DateTimeFormatter§, §ConcurrentHashMap§); clear ThreadLocals in finally.

**Trade-offs:** stateless design may need explicit parameter passing; request-scoped beans carry per-request state safely but add proxy complexity.`
                },
                {
                    title: "Slow startup in a large Spring application",
                    body: `**Problem:** cold start takes minutes; scale-out and deployments are sluggish.

**Possible causes**
- Wide component scans and many auto-configurations.
- Heavy work in §@PostConstruct§ or eager singletons (cache warm-up, remote calls).
- Many CGLIB proxies and large entity models.

**Investigation**
- Startup actuator endpoint / §ApplicationStartup§ timeline, debug logs, profiler on startup.

**Solutions**
- Narrow scanning, exclude unused auto-configs, defer heavy init to async/ready events.
- §spring.main.lazy-initialization§, AOT/native image or CDS where appropriate.

**Trade-offs:** lazy init moves failures and latency to first use; native images limit reflection and add build complexity.`
                },
                {
                    title: "@PostConstruct code can't use @Transactional/@Async behaviour",
                    body: `**Problem:** a method called from §@PostConstruct§ doesn't run in a transaction or asynchronously.

**Possible causes**
- The bean isn't fully proxied yet during initialisation; self-invocation also bypasses the proxy.

**Investigation**
- Log §TransactionSynchronizationManager.isActualTransactionActive()§; check the call path.

**Solutions**
- Move the work to an §ApplicationReadyEvent§/§ContextRefreshedEvent§ listener or a §CommandLineRunner§ calling a separate bean, or use §TransactionTemplate§ explicitly.

**Trade-offs:** event-based init runs slightly later but behaves like normal beans.`
                }
            ]
        },
        {
            no: 11, id: "mistakes", title: "Common mistakes and misconceptions", view: "full", type: "md",
            body: `| ⚠️ Mistake / misconception | ✅ Correct understanding |
|---|---|
| "Singleton beans are thread-safe." | The *container* shares one instance; **you** must keep it stateless/thread-safe. |
| "Spring singleton = GoF singleton." | Singleton **per container** (per bean definition), not per JVM or classloader. |
| "Field injection is fine, it's shorter." | Hidden dependencies, no §final§, needs Spring/reflection in tests, no early cycle detection. |
| "Inject a prototype into a singleton and get fresh ones." | You get one instance; use §ObjectProvider§/§@Lookup§/scoped proxy. |
| "§@Component§ and §@Bean§ are interchangeable." | §@Bean§ is for explicit/third-party/conditional creation; §@Configuration§ proxying affects inter-bean calls. |
| "§@PostConstruct§ gives me proxied behaviour." | AOP proxies are created after init; transactions/async don't apply yet. |
| "Circular dependencies are fine, Spring handles them." | Disabled by default in Boot 2.6+; constructor cycles always fail; it's a design smell. |
| "Scanning finds beans anywhere." | Only the main class's package and sub-packages by default. |
| "§@Autowired§ is required for constructors." | A single constructor is autowired implicitly (Spring 4.3+). |
| "§@Qualifier§ and §@Primary§ do the same." | §@Qualifier§ at the injection point overrides §@Primary§. |
| "Prototype beans get destroyed by the container." | Spring doesn't call their destroy callbacks. |
| "Events run in the background." | Synchronous, same thread and transaction, unless configured async. |
| "ApplicationContext creates beans lazily." | Non-lazy singletons are created eagerly at startup. |
| "Interview mistake: reciting annotations." | Explain the mechanism (BeanDefinition → BPP → proxy) and the failure it prevents. |`
        },
        {
            no: 12, id: "framework", title: "Interview answer framework", view: "full", type: "md",
            body: `### Structure
**What problem → Mechanism → Concrete example → Pitfall → How I'd verify/debug**

Spring answers land best when you name the **mechanism** (e.g. "a BeanPostProcessor creates the proxy after initialisation") and the **pitfall** it explains.

### Example: "What is dependency injection and why use it?"
**⛔ Weak answer**
> "It's when Spring injects objects automatically using @Autowired so we don't need to create them."

Why weak: restates the annotation; no why, no mechanism, no trade-offs.

**✅ Strong answer**
> "DI means a class receives its collaborators instead of creating them, which decouples it from concrete implementations and makes it testable. In Spring the container builds BeanDefinitions, instantiates the singletons at startup and injects dependencies, ideally through the constructor so fields are final and required dependencies are explicit. For example, §OrderService§ depends on a §PaymentGateway§ interface; production wires Stripe, tests pass a fake with a plain §new§. The pitfalls I watch for are ambiguity (resolved with §@Primary§/§@Qualifier§), circular dependencies, and singletons holding mutable state."

### Drills
- **"Walk through…" questions:** give the ordered steps (lifecycle, startup), then one gotcha.
- **"Why did this fail?" questions:** read the error, name the mechanism, give the verification step (§--debug§, actuator §/beans§).
- **Compare:** two differences that change a decision + "I'd choose X when…".
- Keep to 60-90 seconds, then invite a deeper dive.`
        },
        {
            no: 13, id: "usecases", title: "Real-world engineering use cases", view: "full", type: "md",
            body: `### Backend use cases 🔴
- **Layered services:** controller → service → repository wired by constructor injection.
- **Strategy registries:** inject §Map<String, Handler>§ for payment/notification/message handlers.
- **Per-environment wiring:** profiles for H2 vs PostgreSQL, fake vs real gateways.
- **Third-party clients:** §@Bean§ factory methods for HTTP clients, serializers, thread pools.

### Production use cases 🟡
- **Startup validation:** fail fast on missing config/beans; readiness gated on §ApplicationReadyEvent§.
- **Graceful shutdown:** §@PreDestroy§/§SmartLifecycle§ stop consumers and close resources.
- **Feature toggles:** conditional beans per property.

### Architectural use cases 🟡
- Ports/adapters: core interfaces with adapters as beans.
- Modular monolith: package-scoped configuration classes and events between modules.
- Testing seams: replace beans with fakes in slice/integration tests.

### Performance use cases 🟡
- Lazy init for rarely used heavy beans; narrow scans; avoid creating heavy objects per request (prototype misuse).

### Failure scenarios ⚠️
- Startup failures from missing/ambiguous beans; stateful singletons leaking data; circular dependency refactors; proxies missing for early-created beans; blocking work in §@PostConstruct§ delaying startup.`
        },
        {
            no: 14, id: "quick", title: "Quick revision (5-10 minutes)", view: "quick", type: "md",
            body: `### ⚡ Top concepts
- IoC = container controls creation; DI = dependencies supplied. **Constructor injection** is the default.
- ApplicationContext creates non-lazy singletons at startup (fail fast).
- Beans from stereotypes (scan main package and below) or §@Bean§ methods.
- Resolution: type → §@Qualifier§ → §@Primary§ → name → else error.

### ⚡ Scopes
singleton (default, per container, stateless) · prototype (new each lookup, no destroy callbacks) · request/session/application/websocket. **Prototype in singleton = one instance** → §ObjectProvider§.

### ⚡ Lifecycle
construct → inject → Aware → BPP before → §@PostConstruct§ → §afterPropertiesSet§ → init-method → BPP after (**proxy**) → use → §@PreDestroy§ → §destroy§.

### ⚡ Internals
BeanDefinitions → BeanFactoryPostProcessors → BeanPostProcessors → instantiate → events. §@Configuration§ is CGLIB-proxied so §@Bean§ calls return singletons; lite mode doesn't.

### ⚡ Circular
Constructor cycle fails; setter/field cycles disallowed by default (Boot 2.6+); refactor.

### ⚡ Other
§@Profile§, §@Conditional*§, §@Value§/§@ConfigurationProperties§; events are synchronous (§@TransactionalEventListener§ = after commit); Boot 3 = Java 17, jakarta.

### ⚡ Traps
stateful singleton · prototype-in-singleton · §@PostConstruct§ + §@Transactional§ · bean outside scan package · field injection in tests · ambiguity after adding an implementation.

### 🎯 Critical questions
1. Constructor vs field injection. 2. Bean lifecycle order. 3. Resolve ambiguity. 4. Prototype into singleton. 5. How are circular deps handled? 6. What is a BeanPostProcessor?`
        },
        {
            no: 15, id: "onepage", title: "One-page ultra-quick revision", view: "quick", type: "md",
            body: `~~~
SPRING CORE: ONE-PAGE SHEET (Spring 6 / Boot 3: Java 17+, jakarta.*)
==============================================================================
CONTAINER    ApplicationContext = BeanFactory + events/i18n/env/AOP; singletons created EAGERLY at startup
STARTUP      register BeanDefinitions -> BeanFactoryPostProcessors -> BeanPostProcessors -> instantiate -> events
DEFINE       stereotypes (@Component/@Service/@Repository/@Controller) scanned from main package down
             @Configuration + @Bean for third-party / explicit (CGLIB-proxied: bean-method calls return singleton)
INJECT       constructor (default, final, single ctor needs no @Autowired) | setter (optional) | field (avoid)
RESOLVE      by type -> @Qualifier -> @Primary -> param/field name -> NoUnique / NoSuch exceptions
             List<T> / Map<String,T> inject ALL beans | ObjectProvider<T> for optional/lazy/prototype
SCOPES       singleton(default, per container, stateless) prototype(no destroy) request session application
LIFECYCLE    ctor -> inject -> Aware -> BPP.before -> @PostConstruct -> afterPropertiesSet -> init-method
             -> BPP.after (AOP PROXY HERE) -> use -> @PreDestroy -> destroy
CIRCULAR     ctor cycle fails | setter/field disallowed by default since Boot 2.6 | fix design, @Lazy last resort
EVENTS       synchronous | @TransactionalEventListener (AFTER_COMMIT default)
PROFILES     @Profile + spring.profiles.active | @Conditional* | @Value("\${k:def}") | @ConfigurationProperties

CRITICAL MISTAKES
  - mutable state in singleton            - prototype injected into singleton
  - transactional/async in @PostConstruct - bean outside the scan package
  - relying on circular deps              - @Primary hides an ambiguity you later regret
~~~`
        },
        {
            no: 18, id: "priority", title: "Topic priority", view: "full", type: "md",
            body: `### 🔴 P0: Must know
- IoC/DI; constructor injection and why.
- Defining beans (stereotypes, §@Bean§), component scanning basics.
- Resolution rules, §@Qualifier§/§@Primary§, optional injection.
- Scopes and the prototype-in-singleton problem; stateless singletons.
- Bean lifecycle order.

### 🟡 P1: Strongly recommended
- BeanPostProcessor vs BeanFactoryPostProcessor; where proxies are created.
- §@Configuration§ full vs lite mode.
- Circular dependency behaviour and refactoring.
- Profiles, conditions, §@Value§, events (sync vs transactional).
- Startup failure triage (§--debug§, actuator beans).

### 🟢 P2: Advanced differentiators
- Container startup phases and three-level cache.
- §FactoryBean§, §SmartLifecycle§, §@DependsOn§, ordering.
- Startup optimisation: lazy init, AOT, CDS.
- Custom BPPs/registrars and §ImportSelector§.

### ⚪ P3: Specialised
- XML/legacy configuration, BeanDefinition programmatic registration.
- Custom scopes, hierarchical contexts.
- Spring AOT internals, GraalVM native hints.`
        }
    ],

    flashcards: [
        { q: "What is IoC?", a: "The container controls object creation and wiring instead of your code (§new§)." },
        { q: "Why prefer constructor injection?", a: "final fields, required dependencies explicit, no half-built objects, plain-Java unit tests, early cycle detection." },
        { q: "BeanFactory vs ApplicationContext?", a: "BeanFactory: basic lazy container. ApplicationContext: adds events, i18n, resources, env, AOP/BPP support, eager singletons." },
        { q: "What is the default bean scope?", a: "singleton: one instance per container (not per JVM). Keep it stateless." },
        { q: "What happens to a prototype injected into a singleton?", a: "It's resolved once at singleton creation. Use ObjectProvider, @Lookup or a scoped proxy." },
        { q: "Does Spring call @PreDestroy on prototype beans?", a: "No. The container doesn't manage the destruction of prototypes." },
        { q: "Bean lifecycle order?", a: "Constructor, inject, Aware, BPP before, @PostConstruct, afterPropertiesSet, init-method, BPP after (proxy), use, @PreDestroy, destroy." },
        { q: "Where are AOP proxies created?", a: "In BeanPostProcessor.postProcessAfterInitialization." },
        { q: "How is ambiguity resolved?", a: "@Qualifier, then @Primary, then bean-name match; else NoUniqueBeanDefinitionException." },
        { q: "How do you inject all implementations of an interface?", a: "Inject List<T> (ordered by @Order) or Map<String,T> (bean name to bean)." },
        { q: "What does @Repository add?", a: "Persistence exception translation to DataAccessException (plus stereotype semantics)." },
        { q: "Which packages does @SpringBootApplication scan?", a: "The main class's package and its sub-packages." },
        { q: "@Component vs @Bean?", a: "@Component marks your class for scanning; @Bean is a factory method for third-party or conditional/explicit construction." },
        { q: "Why is @Configuration proxied?", a: "So calls between @Bean methods return the same singleton. Lite mode (@Component/proxyBeanMethods=false) would create new objects." },
        { q: "Constructor circular dependency result?", a: "BeanCurrentlyInCreationException at startup." },
        { q: "Are setter/field circular dependencies allowed in Boot?", a: "Disabled by default since Boot 2.6 (spring.main.allow-circular-references=false); fix the design." },
        { q: "BeanPostProcessor vs BeanFactoryPostProcessor?", a: "BFPP edits bean definitions before instantiation; BPP wraps/modifies bean instances around initialisation." },
        { q: "Which BPP processes @Autowired?", a: "AutowiredAnnotationBeanPostProcessor (and CommonAnnotationBeanPostProcessor for @PostConstruct/@Resource)." },
        { q: "Are application events synchronous?", a: "Yes, same thread and transaction, unless configured async. A listener exception propagates." },
        { q: "Default phase of @TransactionalEventListener?", a: "AFTER_COMMIT." },
        { q: "Can you rely on @Transactional inside @PostConstruct?", a: "No: proxies aren't applied yet. Use an ApplicationReady event, a runner, or TransactionTemplate." },
        { q: "How do you make a dependency optional?", a: "@Autowired(required=false), Optional<T>, @Nullable, or ObjectProvider<T>." },
        { q: "What does @Lazy do?", a: "Delays bean creation until first use (or injects a lazy proxy at an injection point)." },
        { q: "How do you debug 'no qualifying bean'?", a: "Check scan package, profiles/conditions, auto-config back-off; run --debug and look at actuator /beans." },
        { q: "What does Boot 3 require?", a: "Java 17+ and Spring Framework 6; jakarta.* instead of javax.*." },
        { q: "What does a FactoryBean return from getBean(\"name\")?", a: "Its product; use \"&name\" to get the factory itself." }
    ],

    checklist: {
        Beginner: [
            "I can explain IoC and DI and why they help testing.",
            "I know the stereotype annotations and what component scanning does.",
            "I can inject dependencies with constructor injection.",
            "I know the bean scopes and the default."
        ],
        Intermediate: [
            "I can explain how ambiguity is resolved and use @Qualifier/@Primary.",
            "I can list the bean lifecycle callbacks in order.",
            "I can handle the prototype-in-singleton problem.",
            "I know @Bean vs @Component and when to use each.",
            "I can configure profiles and properties for environments."
        ],
        "Interview-ready": [
            "I can explain container startup and the role of BeanPostProcessors.",
            "I can explain why @Configuration is proxied and lite mode.",
            "I can explain circular dependencies and how to refactor them.",
            "I can explain why proxies don't exist in @PostConstruct.",
            "I can triage a startup failure using --debug and actuator."
        ],
        Strong: [
            "I can design stateless, testable components and justify DI choices.",
            "I can write a custom BeanPostProcessor/registrar for a real need.",
            "I can reduce startup time with measured changes (scans, lazy, AOT).",
            "I can explain how Spring's design extends from IoC to AOP, transactions and Boot auto-configuration."
        ]
    }
});
