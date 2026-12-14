# Code Arena

A LeetCode-style coding platform with real Java execution, plus a built-in interview-prep
hub: algorithm knowledge base, system-design roadmap, cheat sheets and a 90-day study plan.

> **How this was built:** Code Arena is an AI-assisted project, built with Claude Code and
> VS Code as a learning and portfolio project.

![Java 17](https://img.shields.io/badge/Java-17-orange)
![Spring Boot 3](https://img.shields.io/badge/Spring%20Boot-3-6DB33F)
![React 18](https://img.shields.io/badge/React-18-61DAFB)
![Docker](https://img.shields.io/badge/Docker-compose-2496ED)

## Features

**Practice**
- Problem list filterable by topic and difficulty (`/problems?topic=Arrays`)
- Split-view problem page: description on the left, Monaco editor on the right
- **Run** against visible sample cases, **Submit** against hidden cases
  (Accepted / Wrong Answer / Time Limit Exceeded / Runtime Error)
- Submission history with per-submission detail pages
- Dashboard: total solved, easy / medium / hard counts, topic-wise progress
- JWT authentication (signup / login), plus admin and community problem-submission pages

**Learn**
- **Algorithms knowledge base** with step-by-step visualizer and a pattern roadmap
- **Interview prep**: curated question bank with worked answers
- **System design**: topic roadmap, design workspace, mock interview mode, Mermaid diagrams
- **Cheat sheets** for Java collections and concurrency, Spring Boot and AOP, JPA, SQL,
  binary search, sliding window, two pointers and trees
- **90-day roadmap** that links each practice item to an in-app problem or LeetCode

## Tech stack

| Layer | Technology |
|-------|------------|
| Backend | Spring Boot 3, Spring Security + JWT, Spring Data JPA, Bean Validation |
| Database | H2 (local dev) / MySQL 8.4 (Docker) |
| Frontend | React 18, React Router 6, Tailwind CSS, Monaco Editor |
| Code execution | Judge0 CE (RapidAPI hosted by default, self-hostable) or a local JDK executor for development |
| Packaging | Docker, Docker Compose, Nginx |

## Architecture

```
React SPA (Nginx) ──► Spring Boot REST API ──► MySQL / H2
                              │
                              └──► Judge0 CE  (compile + run user code)
```

The backend is layered as `controller → service → repository`, with JWT filters in
`security/` and startup seeders in `config/` that load the problem bank and roadmap
items when the database is empty.

## Getting started

You can run Code Arena in **two ways**. Pick whichever the target machine supports.

### Option A — Without Docker

Requires only: **JDK 17+**, **Maven**, **Node 18+**, **npm**.

```bash
./run-project.sh
```

This boots Spring Boot on H2 (in-memory) and the React dev server.

- Frontend: http://localhost:3000
- Backend:  http://localhost:8080

Override ports if needed:

```bash
BACKEND_PORT=8090 FRONTEND_PORT=3001 ./run-project.sh
```

You can also run each side manually:

```bash
# backend
cd backend && mvn spring-boot:run

# frontend (in another terminal)
cd frontend && npm install && npm start
```

### Option B — With Docker

Works on any machine with Docker Engine and the Compose v2 plugin
(Linux, Colima, Rancher Desktop, Podman with `podman compose`, etc.).
Docker Desktop is **not** required.

```bash
cp .env.example .env   # optional, only if you need to change ports
docker compose up --build
```

- Frontend: http://localhost:3000
- Backend:  http://localhost:8080
- MySQL:    localhost:3306 (`codearena` / `codearena`, development defaults)

Host ports are configurable via env vars (see `.env.example`):
`BACKEND_HOST_PORT`, `FRONTEND_HOST_PORT`, `MYSQL_HOST_PORT`,
`REACT_APP_API_BASE_URL`.

The MySQL data is stored in the `mysql-data` Docker volume. The backend runs with
the `docker` Spring profile, creates/updates tables in MySQL, and seeds the problem
bank when the database is empty.

## Configuration

### Judge0

Sign up at https://rapidapi.com/judge0-official/api/judge0-ce/ and grab a free API key,
then set:

```bash
export JUDGE0_API_KEY=<your-rapidapi-key>
# Optional overrides:
# export JUDGE0_URL=https://judge0-ce.p.rapidapi.com
# export JUDGE0_HOST=judge0-ce.p.rapidapi.com
```

For a self-hosted Judge0 (no key needed), set `JUDGE0_URL` to your instance and use any
non-empty `JUDGE0_API_KEY` (the header is sent but ignored by self-hosted instances).

> **Security note:** the local JDK executor used for development only enforces a timeout.
> Do not expose it to the public internet. Use Judge0 or a real sandbox in production.

### I/O contract

Each problem reads stdin and prints to stdout. The exact input format is documented in
each problem description, and starter code already contains the `Scanner` boilerplate.

## Project structure

```
backend/    Spring Boot API (controller, service, repository, security, roadmap, config)
frontend/   React app (pages, components, content for algorithms / system design / cheat sheets)
docs/       Study roadmaps and the algorithms knowledge base (PDF / PNG)
```

## Study material

The `docs/` folder holds the planning documents behind the in-app content:

- [Interview roadmap (PDF)](docs/interview-roadmap.pdf)
- [Algorithms knowledge base (PDF)](docs/algorithms-knowledge-base.pdf)
- [1-month HLD + LLD roadmap](docs/hld-lld-roadmap.png) and
  [system design roadmap](docs/system-design-roadmap.png)
