# E-Commerce Microservices App (`ecom-ms-app`)

> A Spring Boot 4 / Spring Cloud e-commerce microservices demo with centralized configuration (Spring Cloud Config + Git), Eureka service discovery, an API gateway, Spring Data REST services, OpenFeign-based billing aggregation, and an Angular client for products, customers and bills.

This repository is an educational JEE project (`tp-jee`) built commit by commit as a Maven multi-module application. It demonstrates externalized configuration, service registration, static and dynamic gateway routing, Spring Data REST repositories, inter-service HTTP calls with OpenFeign, and change detection with a modern Angular client.

---

## Table of contents

- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Services and ports](#services-and-ports)
- [Screenshots](#screenshots)
- [Prerequisites](#prerequisites)
- [Getting started](#getting-started)
- [Configuration server](#configuration-server)
- [API reference](#api-reference)
- [Data seeded at startup](#data-seeded-at-startup)
- [Angular client](#angular-client)
- [Testing](#testing)
- [Project structure](#project-structure)
- [Security and limitations](#security-and-limitations)
- [Known issues](#known-issues)
- [Possible improvements](#possible-improvements)
- [Git history](#git-history)

---

## Architecture

```mermaid
flowchart LR
    UI["Angular SPA<br/>localhost:4200"]
    GW["API Gateway<br/>localhost:8888"]
    EU["Eureka Server<br/>localhost:8761"]
    CFG["Config Server<br/>localhost:9999"]
    CS["customer-service<br/>localhost:8081<br/>H2: customers-db"]
    IS["inventory-service<br/>localhost:8082<br/>H2: products-db"]
    BS["billing-service<br/>localhost:8083<br/>H2: bill-db"]
    GIT["GitHub config repo<br/>mohamedYoussfi/config-ecom-app"]

    UI -->|"/products, /customers, /bills, /fullBill"| GW
    GW -->|"static routes"| CS
    GW --> IS
    GW --> BS
    BS -->|"OpenFeign /customers"| CS
    BS -->|"OpenFeign /products"| IS
    CFG -->|"serves properties"| CS
    CFG --> IS
    CFG --> BS
    CFG -->|"clone on start"| GIT
    CS -.->|"register"| EU
    IS -.-> EU
    BS -.-> EU
    GW -.-> EU
    CFG -.-> EU
```

Request flow:

1. The Angular app calls the gateway on `http://localhost:8888` using simple paths such as `/customers`, `/products`, `/bills/search/byCustomerId` and `/fullBill/{id}`.
2. The gateway forwards them through **static routes** to the three business services (`8081`, `8082`, `8083`); a `DiscoveryClientRouteDefinitionLocator` bean is also registered for dynamic Eureka routes.
3. Customer and inventory expose their data through **Spring Data REST** repositories backed by separate in-memory H2 databases.
4. Billing aggregates a bill with customer and product details at request time using two OpenFeign clients; the Angular "Bill Details" page consumes that aggregate from `/fullBill/{id}`.
5. The config server clones a GitHub repository at startup and serves `application.properties` plus per-service/per-profile properties to the three business services.

---

## Tech stack

| Technology | Version / usage |
|---|---|
| Java | 21 |
| Spring Boot | 4.1.1 (all six modules) |
| Spring Cloud | 2025.1.3 (Config, Eureka, Gateway, OpenFeign) |
| Spring Data REST + JPA + H2 | auto-generated CRUD REST repositories, in-memory databases |
| Spring Cloud Config | Git backend, `clone-on-start=true`, `optional:configserver:` imports |
| Lombok | entity/model boilerplate in the data services |
| Angular | 21.2.x (NgModule-based, standalone: false) |
| Bootstrap | 5.2 + Bootstrap Icons |
| RxJS / HttpClient | direct calls to the gateway from components |
| Vitest | frontend unit tests |

No message broker, Spring Security, circuit breaker, Docker or CI configuration is present.

---

## Services and ports

| Module | Spring application name | Port | Responsibility |
|---|---|---|---|
| `config-service` | `config-service` | 9999 | Spring Cloud Config Server backed by a GitHub repository |
| `discovery-service` | *(not set explicitly)* | 8761 | Eureka service registry and dashboard |
| `gateway-service` | `gateway-service` | 8888 | HTTP entry point, static routes, dynamic locator, CORS |
| `customer-service` | `customer-service` | 8081 | Customer Spring Data REST API, H2 `customers-db`, config client |
| `inventory-service` | `inventory-service` | 8082 | Product Spring Data REST API, H2 `products-db`, config client |
| `billing-service` | `billing-service` | 8083 | Bill/product-item REST API, Feign clients, H2 `bill-db` |
| `ecom-web-app` | — | 4200 | Angular SPA: products, customers, bills, bill details |

Useful URLs once running:

| URL | Description |
|---|---|
| <http://localhost:8761/> | Eureka dashboard |
| <http://localhost:9999/customer-service/default> | Config server property view |
| <http://localhost:9999/actuator/env> | Config server environment (all actuator endpoints exposed) |
| <http://localhost:4200/products> | Products page |
| <http://localhost:4200/customers> | Customers page |
| <http://localhost:4200/bills/1> | Bills for customer 1 |
| <http://localhost:4200/bill-details/1> | Bill 1 with customer + product items |
| <http://localhost:8081/testConfig1>, <http://localhost:8081/testConfig2> | Live config demonstration in customer-service |
| <http://localhost:8081/h2-console>, <http://localhost:8082/h2-console>, <http://localhost:8083/h2-console> | H2 consoles (JDBC URL from each service's config, user `sa`, empty password) |

---

## Screenshots

Screenshots were captured from the running application and stored in [`docs/screenshots`](docs/screenshots).

### Products — Angular SPA

![Products page](docs/screenshots/products.png)

### Customers — Angular SPA

![Customers page](docs/screenshots/customers.png)

### Bills of a customer — Angular SPA

![Bills page](docs/screenshots/bills.png)

### Bill details with product items — Angular SPA

![Bill details page](docs/screenshots/bill-details.png)

### Eureka dashboard

![Eureka dashboard](docs/screenshots/eureka-dashboard.png)

### Configuration served to customer-service

![Config server response](docs/screenshots/config-service.png)

---

## Prerequisites

- JDK 21
- Maven 3.9+ or the included wrapper scripts (the wrappers are `only-script`, so Maven is downloaded on first use)
- Node.js 20+ and npm 10+ (Angular 21)
- Internet access for the config server to clone `https://github.com/mohamedYoussfi/config-ecom-app` (or point `spring.cloud.config.server.git.uri` to your own copy)

---

## Getting started

### 1. Build

From the repository root:

```bash
./mvnw clean package -DskipTests
```

On Windows:

```powershell
.\mvnw.cmd clean package -DskipTests
```

### 2. Start the backend in order

| Order | Service | Command |
|---|---|---|
| 1 | Eureka | `java -jar discovery-service/target/discovery-service-0.0.1-SNAPSHOT.jar` |
| 2 | Config server | `java -jar config-service/target/config-service-0.0.1-SNAPSHOT.jar` |
| 3 | Customers | `java -jar customer-service/target/customer-service-0.0.1-SNAPSHOT.jar` |
| 4 | Inventory | `java -jar inventory-service/target/inventory-service-0.0.1-SNAPSHOT.jar` |
| 5 | Billing | `java -jar billing-service/target/billing-service-0.0.1-SNAPSHOT.jar` |
| 6 | Gateway | `java -jar gateway-service/target/gateway-service-0.0.1-SNAPSHOT.jar` |

> **Important for a working demo:** the remote configuration sets `spring.data.rest.base-path=/api`, while the gateway, Feign clients and Angular app call `/customers`, `/products` and `/bills`. Start the three business services with `--spring.data.rest.base-path=/` to align them (see [Known issues](#known-issues)). The screenshots in this README were captured with that override.

Example:

```bash
java -jar customer-service/target/customer-service-0.0.1-SNAPSHOT.jar --spring.data.rest.base-path=/
java -jar inventory-service/target/inventory-service-0.0.1-SNAPSHOT.jar --spring.data.rest.base-path=/
java -jar billing-service/target/billing-service-0.0.1-SNAPSHOT.jar --spring.data.rest.base-path=/
```

### 3. Start the Angular client

```bash
cd ecom-web-app
npm install
npm start
```

Then open <http://localhost:4200/customers>. Wait until all five backend services show as `UP` in Eureka before browsing; the gateway may briefly return 404 while services register.

---

## Configuration server

`config-service` runs on port `9999` with:

```properties
spring.application.name=config-service
server.port=9999
spring.cloud.config.server.git.uri=https://github.com/mohamedYoussfi/config-ecom-app
spring.cloud.config.server.git.clone-on-start=true
management.endpoints.web.exposure.include=*
```

`customer-service`, `inventory-service` and `billing-service` import it with:

```properties
spring.cloud.config.enabled=true
spring.config.import=optional:configserver:http://localhost:9999
```

The repository contains a local mirror in [`config-repo`](config-repo):

| File | Main properties |
|---|---|
| `application.properties` | `global.params.p1=555`, `global.params.p2=777`, H2 console, Eureka default zone, `prefer-ip-address=true`, all actuator endpoints |
| `customer-service.properties` (+ `-dev`, `-prod`) | `customer.params.x/y`, `jdbc:h2:mem:customers-db` |
| `inventory-service.properties` (+ `-dev`, `-prod`) | `jdbc:h2:mem:products-db` |
| `billing-service.properties` (+ `-dev`, `-prod`) | `jdbc:h2:mem:bills-db` |

The remote repository additionally sets `spring.data.rest.base-path=/api` in the per-service files. `customer-service` demonstrates both configuration approaches through two endpoints:

- `GET /testConfig1` → `{"p1":"555","p2":"777"}` from `@Value` on global properties
- `GET /testConfig2` → `{"x":11,"y":22}` from a `@ConfigurationProperties` record bound to `customer.params`

Profiles can be queried directly on the config server, for example `GET http://localhost:9999/customer-service/dev` returns `x=66`, `y=29`.

---

## API reference

### Gateway routes (8888)

| Route | Target | Description |
|---|---|---|
| `/customers/**` | `http://localhost:8081` | Customer Spring Data REST API |
| `/products/**` | `http://localhost:8082` | Product Spring Data REST API |
| `/bills/**` | `http://localhost:8083` | Bill Spring Data REST API |
| `/fullBill/**` | `http://localhost:8083` | Aggregated bill with customer and products |

CORS allows all origins, methods and headers on `/**`.

### Customer and inventory (Spring Data REST)

| Method | Endpoint (with `--spring.data.rest.base-path=/`) | Description |
|---|---|---|
| `GET` | `/customers`, `/products` | Paginated collection with `_embedded` content |
| `GET` | `/customers/{id}`, `/products/{id}` | One entity |
| `POST` | `/customers`, `/products` | Create an entity |
| `PUT` / `PATCH` / `DELETE` | `/customers/{id}`, `/products/{id}` | Update or delete |
| `GET` | `/profile/customers`, `/profile/products` | ALPS profile metadata |

IDs are exposed explicitly through `RepositoryRestConfigurer#exposeIdsFor(...)`.

### Billing service

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/bills` | List bills |
| `GET` | `/bills/{id}` | One bill |
| `GET` | `/bills/search/byCustomerId?customerId={id}` | Bills of a customer (used by the Angular Bills page) |
| `POST` | `/bills` | Create a bill |
| `GET` | `/productItems` | Product items |
| `GET` | `/fullBill/{id}` | Bill enriched with customer from `customer-service` and products from `inventory-service` |

The aggregation in `/fullBill/{id}` is performed by `BillRestController` using `CustomerRestClient` and `ProductRestClient`, both load-balanced Feign clients discovered through Eureka.

---

## Data seeded at startup

| Service | Seed data |
|---|---|
| `customer-service` | Hassan (`hassan@gmail.com`), Mouad (`mouad@gmail.com`), Amine (`amine@gmail.com`) |
| `inventory-service` | Computer (8000, qty 12), Printer (1200, qty 5), Smartphone (4000, qty 20) |
| `billing-service` | One bill for customer 1 with one product item per seeded product; random quantity 1–10 and random discount. Controlled by `app.seed-data.enabled` (default `true`). |

All databases are in-memory H2, so restarting a service resets its data.

---

## Angular client

`ecom-web-app` is a NgModule-based Angular 21 app with four routed pages:

| Route | Component | Backend call |
|---|---|---|
| `/products` | `ProductsComponent` | `GET http://localhost:8888/products` |
| `/customers` | `CustomersComponent` | `GET http://localhost:8888/customers` |
| `/bills/:customerId` | `BillsComponent` | `GET .../bills/search/byCustomerId?customerId=...` |
| `/bill-details/:billId` | `BillDetailsComponent` | `GET .../fullBill/:billId` |

The navbar links to Products and Customers; "Bills" and "Bill Details" buttons navigate through the remaining routes. All backend URLs are hard-coded in the components; there is no shared API service or environment file.

---

## Testing

Backend context tests:

```bash
./mvnw test
```

Frontend unit tests (Vitest):

```bash
cd ecom-web-app
npm test
```

The config-service test overrides the Git URI with `file:./config-repo`, and the billing-service test disables seeding and Eureka.

---

## Project structure

```text
ecom-ms-app/
├── pom.xml                          # Maven aggregator, Java 21
├── config-service/                  # Config server, port 9999
├── discovery-service/               # Eureka server, port 8761
├── gateway-service/                 # Static + dynamic routes, port 8888
├── customer-service/                # Spring Data REST customers, port 8081
├── inventory-service/               # Spring Data REST products, port 8082
├── billing-service/                 # Bills + Feign aggregation, port 8083
├── config-repo/                     # Local mirror of the Git-backed configuration
├── ecom-web-app/                    # Angular 21 SPA, port 4200
│   └── src/app/
│       ├── products/
│       ├── customers/
│       ├── bills/
│       ├── bill-details/
│       ├── app-routing.module.ts
│       └── app.module.ts
├── docs/screenshots/                # Screenshots of the running application
└── src/main/java/ecom-ms-app/Main.java  # Unused generated console placeholder
```

---

## Security and limitations

- No Spring Security, JWT, OAuth2 or API keys: every endpoint, H2 console and actuator endpoint is unauthenticated.
- All actuator endpoints are exposed on the config server and on the data services through the shared remote configuration.
- No TLS, rate limiting, input validation or business rules of a real e-commerce system — this is a learning/demo project.
- The config server depends on a public GitHub repository; anyone able to modify that repository can change runtime properties of the services.
- No Dockerfiles, docker-compose, CI/CD pipeline or deployment scripts are included.
- Databases are ephemeral in-memory H2 instances; no migrations or persistent storage.

---

## Known issues

- **Base path mismatch:** the remote configuration sets `spring.data.rest.base-path=/api`, but gateway routes, Feign clients and Angular URLs use `/customers`, `/products` and `/bills`. Start the three business services with `--spring.data.rest.base-path=/` (or remove the remote property / add a `PrefixPath=/api` gateway filter) for the UI to work.
- **Angular 21 change detection:** the components store HTTP results in plain fields (`customers`, `products`, ...). With Angular 21's zoneless defaults and no zone.js polyfill, the first response is not always rendered until another Angular event marks the view dirty. The screenshots were captured after forcing change detection with `ng.applyChanges(...)` in the browser; the source code was not modified.
- **H2 URL inconsistency:** `billing-service/src/main/resources/application.properties` uses `jdbc:h2:mem:bill-db`, while `config-repo/billing-service*.properties` uses `jdbc:h2:mem:bills-db`. The config value wins at runtime.
- Gateway routes use hard-coded `localhost` URIs instead of `lb://SERVICE-NAME`; the extra discovery locator bean does not automatically replace them.
- `discovery-service` does not set `spring.application.name`, so it appears as `UNKNOWN` in some Eureka views.
- Root `pom.xml` compiler properties are not inherited because each module declares Spring Boot as its own parent; Java 21 is configured per module instead.
- `src/main/java/ecom-ms-app/Main.java` is an unused generated placeholder outside all modules.
- No default Angular route: `/` shows only the navbar.

---

## Possible improvements

- Align the Spring Data REST base path with the gateway/frontend URLs (remove `/api` or add `PrefixPath=/api` filters).
- Migrate the Angular components to signals or add zone.js / `ChangeDetectorRef.detectChanges()` so responses render reliably.
- Replace static gateway URIs with `lb://` load-balanced routes and remove the duplicate dynamic locator bean if not needed.
- Add Spring Security with JWT and role-based access control; restrict actuator and H2 console exposure.
- Use `lb://` Feign clients with a circuit breaker and fallback for the billing aggregation.
- Add Docker Compose and CI (GitHub Actions) to build and smoke-test the whole stack.
- Externalize Angular gateway URLs into `environment.ts` files.
- Standardize the H2 database name and add a persistent database option for non-demo use.

---

## Git history

The repository was built in 11 linear commits:

| Commit | Description |
|---|---|
| `9d0ddaa` | Initialize parent Maven project and gitignore |
| `31e69b8` | Implement customer microservice with Spring Data REST |
| `cf4f398` | Implement inventory microservice with H2 |
| `8df7362` | Configure Spring Cloud Gateway HTTP routing |
| `e3ef527` | Set up Netflix Eureka service discovery |
| `9010755` | Clean up tracked IDE files and enforce gitignore |
| `0440e70` | Configure static gateway routes for customer and inventory |
| `edec60f` | Add billing-service with OpenFeign clients and exposed IDs |
| `7a3a828` | Register all services as modules in the parent POM |
| `a6283ee` | Add Spring Cloud Config service and externalized properties |
| `f5930a8` | Add Angular client for products, customers and bills |
