# CareerLift.AI
> An AI-powered career copilot that helps candidates tailor resumes, match job descriptions, generate cover letters, and prepare for interviews — faster and smarter.

[![Last commit](https://img.shields.io/github/last-commit/fedikh/CareerLift.AI.svg)](https://github.com/fedikh/CareerLift.AI/commits)
[![Release](https://img.shields.io/github/v/release/fedikh/CareerLift.AI?display_name=tag)](https://github.com/fedikh/CareerLift.AI/releases)
[![Issues](https://img.shields.io/github/issues/fedikh/CareerLift.AI.svg)](https://github.com/fedikh/CareerLift.AI/issues)
[![License](https://img.shields.io/github/license/fedikh/CareerLift.AI.svg)](#license)
<!-- Optional: Uncomment when workflows exist
[![CI](https://github.com/fedikh/CareerLift.AI/actions/workflows/ci.yml/badge.svg)](https://github.com/fedikh/CareerLift.AI/actions/workflows/ci.yml)
[![Coverage](https://img.shields.io/codecov/c/github/fedikh/CareerLift.AI)](https://codecov.io/gh/fedikh/CareerLift.AI)
-->

CareerLift.AI accelerates job applications end-to-end: parse and score resumes against JDs, highlight gaps, tailor bullet points, generate ATS-friendly cover letters, and practice interviews with contextual follow-ups. Designed for candidates, career coaches, and HR teams.

- Live demo: [link-to-demo] <!-- replace -->
- Documentation: [link-to-docs] <!-- replace -->
- Status: [Alpha | Beta | Stable] <!-- replace -->

## Table of Contents
- [Features](#features)
- [Product Overview](#product-overview)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Configuration](#configuration)
  - [Running Locally](#running-locally)
  - [Testing](#testing)
  - [Linting & Formatting](#linting--formatting)
  - [Build](#build)
- [Usage](#usage)
- [API Reference](#api-reference)
- [Data & Storage](#data--storage)
- [Deployment](#deployment)
- [CI/CD](#cicd)
- [Security & Privacy](#security--privacy)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [Maintainers](#maintainers)
- [License](#license)
- [Acknowledgements](#acknowledgements)

## Features
- Resume intelligence
  - Parse resumes and JDs, extract entities and skills
  - Match scoring with strengths and gaps
  - Tailored bullet suggestions and quantification helpers
- Application automation
  - Generate ATS-friendly resumes and cover letters
  - JD-specific keyword alignment and phrasing
  - Multi-template support and version control for docs
- Interview prep
  - Role- and JD-aware interview Q&A with follow-ups
  - STAR framework coaching and answer polishing
  - Mock interviews with feedback and rubrics
- Career insights
  - Skill gap analysis and learning path suggestions
  - Role benchmarks and leveling guidance
  - Optional LinkedIn/job board enrichment
- Ops and compliance
  - Redaction for PII; configurable data retention
  - Observability: logs, metrics, tracing
  - Admin analytics and usage quotas

## Product Overview
CareerLift.AI provides a unified workflow:
1) Upload/import resume and job description.
2) Get match score + gaps with concrete improvement actions.
3) One-click tailor: resume bullets + cover letter aligned to JD.
4) Practice interviews with a contextual assistant powered by LLMs.
5) Track progress across applications with metrics and notes.

## Architecture
High-level view of a typical deployment.

```mermaid
flowchart LR
  UI[Web/Client] --> API[Backend API]
  API --> LLM[(LLM Provider)]
  API --> VDB[(Vector Store)]
  API --> DB[(Relational DB)]
  API --> Cache[(Cache)]
  API --> Ext[External APIs (Job Boards, LinkedIn, etc.)]
```

- Suggested repo structure:
  - `apps/` or `frontend/` — web app/UI
  - `services/` or `backend/` — API and workers
  - `packages/` — shared libs (prompt templates, schema, UI)
  - `infra/` — IaC, Docker, k8s manifests
  - `docs/` — architecture, ADRs, OpenAPI/Swagger
  - `scripts/` — tooling and automation

## Tech Stack
Replace with your specifics. Options shown for convenience.

- Frontend: [Next.js/React] | [Vue/Nuxt] | [SvelteKit]
- Backend: [Node.js (Express/Nest/Fastify)] | [Python (FastAPI/Django)] | [Go/Fiber/Gin]
- LLM providers: OpenAI | Azure OpenAI | Anthropic | Google Vertex | Local (Ollama)
- Embeddings/Vector DB: Pinecone | Qdrant | Weaviate | pgvector | FAISS
- DB: PostgreSQL | MySQL | SQLite
- Cache/Queue: Redis | RabbitMQ | Kafka
- Infra: Docker | Docker Compose | Kubernetes | Terraform
- Auth: JWT | OAuth (Google/GitHub/LinkedIn) | SSO (OIDC)
- Observability: OpenTelemetry | Prometheus | Grafana | Sentry

## Getting Started

### Prerequisites
- Git
- Docker and Docker Compose (recommended for parity)
- Or language runtimes:
  - Node.js >= 18
  - Python >= 3.10
  - Go >= 1.22
- Access to your chosen LLM provider (API key)

### Installation
Clone the repository:
```bash
git clone https://github.com/fedikh/CareerLift.AI.git
cd CareerLift.AI
```

Install dependencies (pick your stack and remove others):
```bash
# Node (pnpm recommended)
corepack enable
pnpm install

# or npm
npm install

# Python (poetry)
poetry install

# Go
go mod download
```

### Configuration
Copy and edit environment variables:
```bash
cp .env.example .env
```

Common variables (enable what you use):
- PORT=3000
- NODE_ENV=development
- DATABASE_URL=postgres://user:pass@localhost:5432/careerlift
- REDIS_URL=redis://localhost:6379
- VECTOR_DB_URL= # pinecone/qdrant/weaviate/pg
- OPENAI_API_KEY= # or AZURE_OPENAI_* / ANTHROPIC_API_KEY / VERTEX settings
- JWT_SECRET=change_me
- STORAGE_BUCKET= # if storing files
- LOG_LEVEL=info
- ALLOWED_ORIGINS=http://localhost:3000

If using third-party enrichments, add the relevant API keys.

### Running Locally

Option A — Docker (recommended):
```bash
docker compose up --build
```
Then open http://localhost:3000 (or your configured port).

Option B — Manual (choose your stack):

Node.js:
```bash
pnpm dev
# or
npm run dev
```

Python:
```bash
poetry run uvicorn app.main:app --reload --port 3000
```

Go:
```bash
go run ./cmd/server
```

### Testing
```bash
# Node
pnpm test
# Python
poetry run pytest -q
# Go
go test ./...
```

### Linting & Formatting
```bash
# Node
pnpm lint && pnpm format
# Python
poetry run flake8 && poetry run black --check .
# Go
golangci-lint run
```

### Build
```bash
# Node
pnpm build
# Python
poetry build
# Go
go build -o bin/careerlift ./cmd/server
```

## Usage
Common actions (adjust to your API/CLI):

- Upload resume and JD:
```bash
curl -X POST http://localhost:3000/api/v1/match \
  -H "Content-Type: application/json" \
  -d '{"resume":"...","job_description":"..."}'
```

- Generate tailored bullet points:
```bash
curl -X POST http://localhost:3000/api/v1/tailor \
  -H "Content-Type: application/json" \
  -d '{"resume":"...","job_description":"...","tone":"concise"}'
```

- Interview prep:
```bash
curl -X POST http://localhost:3000/api/v1/interview \
  -H "Content-Type: application/json" \
  -d '{"role":"Senior Backend Engineer","context":"Kubernetes, Go, Postgres"}'
```

Add screenshots/gifs in docs or a /public folder and link them here.

## API Reference
- OpenAPI/Swagger: [docs/openapi.yaml](./docs/openapi.yaml) or GET /docs
- Postman collection: [docs/postman_collection.json](./docs/postman_collection.json)

If not present, consider generating OpenAPI from your routes and committing it to docs/.

## Data & Storage
- Primary DB: schema for users, resumes, jobs, matches, interviews, sessions.
- Vector store: embeddings of resumes/JDs for semantic matching and retrieval.
- File storage: resumes, exports, and artifacts in object storage or local volume.
- Migrations: e.g., Prisma/Knex/Sequelize (Node), Alembic (Python), or Goose (Go).

Example commands:
```bash
# Node + Prisma
pnpm prisma migrate deploy

# Python + Alembic
poetry run alembic upgrade head
```

## Deployment
Container image:
```bash
docker build -t ghcr.io/fedikh/careerlift.ai:latest .
docker run -p 3000:3000 --env-file .env ghcr.io/fedikh/careerlift.ai:latest
```

Compose (adjust as needed):
```yaml
version: "3.9"
services:
  api:
    build: .
    env_file: .env
    ports: ["3000:3000"]
    depends_on: ["db", "redis"]
  db:
    image: postgres:16
    environment:
      POSTGRES_DB: careerlift
      POSTGRES_USER: careerlift
      POSTGRES_PASSWORD: careerlift
    ports: ["5432:5432"]
    volumes: ["db_data:/var/lib/postgresql/data"]
  redis:
    image: redis:7
    ports: ["6379:6379"]
volumes:
  db_data:
```

Cloud targets (examples): Fly.io, Render, Railway, Vercel (frontend), AWS/GCP/Azure (API + DB + object storage). Configure:
- Health checks and autoscaling
- Secrets management
- Structured logs and metrics
- Backups and retention

## CI/CD
- GitHub Actions in .github/workflows:
  - ci.yml: install, lint, test, build
  - release.yml: versioning and changelog (semantic-release)
  - docker.yml: build and push container

Badges at the top will light up when these are configured.

## Security & Privacy
- PII handling: redact and minimize data; configurable retention
- Secrets: never commit; use environment or secret managers
- LLM safety: content filtering and prompt injection mitigations
- Compliance alignment: basic patterns for GDPR/CCPA readiness
- Vulnerability disclosure: see Security Policy or email below

If you find a security issue, please email [security@yourdomain] or open a private advisory. Do not file public issues for vulnerabilities.

## Roadmap
- [ ] Enhanced JD-parsing with industry ontologies
- [ ] Multi-provider LLM fallback/ensemble
- [ ] Recruiter dashboard and team collaboration
- [ ] Analytics and success tracking
- [ ] More export formats and templates
- [ ] Localization and accessibility improvements

## Contributing
Contributions are welcome!
1) Read [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)
2) See [CONTRIBUTING.md](./CONTRIBUTING.md)
3) For significant changes, open an issue first to discuss your proposal.

Suggested commit style: Conventional Commits. Use small, focused PRs with tests.

## Maintainers
- @fedikh

## License
This project is licensed under the [LICENSE](./LICENSE). If not present, consider MIT for OSS.

## Acknowledgements
- Open-source libraries and frameworks powering this project
- Inspiration from career-coaching best practices
