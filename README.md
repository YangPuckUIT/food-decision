<div align="center">

# Food Decision

### The Kingdom of What-to-Eat

A web application that helps one person or a whole group decide what to eat,<br>quickly and fairly, and always explains why.

<br>

[![Live demo](https://img.shields.io/badge/Live_demo-fooddecision.dev-2f6f4e?style=for-the-badge&logo=googlechrome&logoColor=white)](https://www.fooddecision.dev)
[![API docs](https://img.shields.io/badge/API_docs-Swagger_UI-85ea2d?style=for-the-badge&logo=swagger&logoColor=black)](https://api.fooddecision.dev/api-docs)
[![Source](https://img.shields.io/badge/Source-GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/YangPuckUIT/food-decision)

![Tests](https://img.shields.io/badge/tests-56%2F56_passing-2f6f4e?style=flat-square&logo=checkmarx&logoColor=white)
![Accessibility](https://img.shields.io/badge/Lighthouse_accessibility-95--100-2f6f4e?style=flat-square&logo=lighthouse&logoColor=white)
![Best practices](https://img.shields.io/badge/Lighthouse_best_practices-100-2f6f4e?style=flat-square&logo=lighthouse&logoColor=white)
![Dishes](https://img.shields.io/badge/dishes-112-c0623b?style=flat-square)
![Last commit](https://img.shields.io/github/last-commit/YangPuckUIT/food-decision?style=flat-square&color=4a6fa5)
![Top language](https://img.shields.io/github/languages/top/YangPuckUIT/food-decision?style=flat-square&color=e0a526)

<br>

![React](https://img.shields.io/badge/React-19-20232a?style=flat-square&logo=react&logoColor=61dafb)
![Vite](https://img.shields.io/badge/Vite-8-1e1e2e?style=flat-square&logo=vite&logoColor=ffd62e)
![Node.js](https://img.shields.io/badge/Node.js-22_LTS-1b2b1b?style=flat-square&logo=nodedotjs&logoColor=6cc24a)
![Express](https://img.shields.io/badge/Express-5-1c1c1c?style=flat-square&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-0f2a1a?style=flat-square&logo=mongodb&logoColor=47a248)
![Vercel](https://img.shields.io/badge/Vercel-frontend-000000?style=flat-square&logo=vercel&logoColor=white)
![Render](https://img.shields.io/badge/Render-API-1b1b2f?style=flat-square&logo=render&logoColor=white)
![Cloudflare](https://img.shields.io/badge/Cloudflare-DNS-3a2310?style=flat-square&logo=cloudflare&logoColor=f6821f)

<br>

<img src="docs/images/kingdom-map.png" alt="The Kingdom Map, the home page of Food Decision" width="860">

</div>

---

## Table of contents

- [Why Food Decision](#why-food-decision)
- [Features](#features)
- [Screenshots](#screenshots)
- [How it decides](#how-it-decides)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [API overview](#api-overview)
- [Testing and quality](#testing-and-quality)
- [Deployment](#deployment)
- [Project structure](#project-structure)
- [Documentation](#documentation)
- [Limitations and roadmap](#limitations-and-roadmap)
- [Team](#team)
- [Acknowledgements](#acknowledgements)

## Why Food Decision

"What should I eat today?" is a small question that ruins a lot of lunches. Existing tools each solve only a slice of it:

| Category                 | Examples                   | Gap                                                      |
| ------------------------ | -------------------------- | -------------------------------------------------------- |
| Food delivery apps       | GrabFood, ShopeeFood       | More options make deciding harder; no help for groups    |
| Review and map platforms | Google Maps, Foody         | Assume you already know which dish you want              |
| Random pickers           | Wheel of Names             | You type every option yourself; no budget or taste rules |
| Friends or chatbots      | Group chats, AI assistants | Slow in a group; answers are hard to check or explain    |

Food Decision keeps the **speed of a random picker** and the **variety of a dish catalogue**, then adds what is missing: **transparent scoring with reasons** and **group rules applied identically to every dish**.

Instead of a plain random page, the interface is a hand-drawn kingdom where every building is a different way to decide.

## Features

| Place             | What it does                                                                                                                                                                                               |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Star Tower**    | Picks one random dish within a budget (20,000–300,000 VND) in about three seconds.                                                                                                                         |
| **Oracle's Tent** | Answer four questions (budget, craving, spice, hunger) or type a wish such as _"something warm with noodles, not spicy, about 50k"_. Returns the **top 3 dishes**, each with a score and a written reason. |
| **Round Table**   | Put 2–12 dishes on the table, set shared rules (budget per person, no very spicy food, types to avoid), and see **which dishes remain and why the others were removed**.                                   |
| **Library**       | Browse all 112 dishes with photos. Search with or without Vietnamese diacritics, filter by type, sort by price.                                                                                            |
| **Royal Kitchen** | Protected admin page to add, edit and delete dishes without touching the code.                                                                                                                             |

Also included:

- A **"Find it nearby"** button that opens a Google Maps search for the chosen dish. The app never asks for or stores the user's location.
- Loading, empty and error states on every page, with an error boundary instead of a blank screen.
- A responsive layout that works down to a 390 px phone screen.
- Accessibility basics: visible keyboard focus, labelled inputs, and reduced-motion support.

The catalogue contains **112 dishes**: 62 Vietnamese dishes (including 12 street snacks) and 50 popular international dishes, each with price, food type, spice level, fullness, calories, meal times and a short description.

## Screenshots

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/images/oracle-tent.png" alt="Oracle's Tent: wish box, four questions and three explained results"><br>
      <sub><b>Oracle's Tent</b><br>Three dishes, each with a score and a reason</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/images/round-table.png" alt="Round Table: finalists and removed dishes with reasons"><br>
      <sub><b>Round Table</b><br>Finalists, and why the others were kicked off</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/images/royal-kitchen.png" alt="Royal Kitchen: admin list of dishes and the add-a-dish form"><br>
      <sub><b>Royal Kitchen</b><br>Protected admin page to manage dishes</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/images/architecture.png" alt="Overall architecture of Food Decision"><br>
      <sub><b>Architecture</b><br>React SPA, layered Express API, MongoDB Atlas</sub>
    </td>
  </tr>
</table>

## How it decides

There is no machine learning and no AI service. Every result follows simple rules, so the same input always gives the same output.

### Oracle scoring (maximum 100 points)

| Criterion                                         | Exact match | One step away | Further |
| ------------------------------------------------- | :---------: | :-----------: | :-----: |
| Food type is one the user craves (or none chosen) |     40      |       –       |    0    |
| Spice level (0 none, 1 medium, 2 hot)             |     30      |      15       |    0    |
| Fullness (1 light, 2 filling, 3 very filling)     |     30      |      15       |    0    |

Only dishes with `price <= budget` are scored. Ties go to the cheaper dish, then to the name in alphabetical order. A small in-browser keyword reader (English and Vietnamese, accent-insensitive) turns a free-text wish into the four answers and shows what it understood, so the user can correct it before asking.

### Round Table rules

Each dish is checked in a fixed order, and the first rule it breaks becomes its reason for removal:

1. `OVER_BUDGET`: the price is above the budget per person.
2. `TOO_SPICY`: the "no very spicy food" rule is on and the dish is very spicy.
3. `AVOIDED_CATEGORY`: the dish type is on the avoid list.

Dishes that pass all rules are the finalists. The group can agree on one or roll the table to let chance decide.

## Architecture

A decoupled client–server model with a layered backend. Business rules live in services, so they can be unit-tested without a database.

```mermaid
flowchart LR
    U["Browser<br/>React 19 SPA (Vite build)<br/>hosted on Vercel"] -- "HTTPS · REST · JSON" --> R

    subgraph S["Server · Render web service"]
        direction TB
        R["Routes"] --> M["Middleware<br/>CORS allow-list · JSON body · requireAdmin"]
        M --> C["Controllers<br/>validate input · shape response"]
        C --> SV["Services<br/>random pick · scoring · group rules"]
        SV --> MO["Mongoose models<br/>schema and validation"]
    end

    MO --> DB[("MongoDB Atlas<br/>foods collection · 112 docs")]
```

Key design decisions:

- **One collection is enough.** All four modes read the same `foods` documents, so every read is a single query.
- **Numbers, not text.** Spice, fullness and price are integers, so "one step away" and budget checks are exact.
- **Photos are files, not data.** They live at `/images/foods/<slug>.jpg`, so a missing photo can never break a query.
- **Validation in two places.** The Mongoose schema and the admin controller both validate, and unknown fields are rejected.
- **Stateless server.** It can restart at any time without losing anything.
- **Consistent responses.** `{ "data": ... }` on success and `{ "error": { "code", "message" } }` on failure.

## Tech stack

| Layer         | Technology                                          | Version     | Purpose                         |
| ------------- | --------------------------------------------------- | ----------- | ------------------------------- |
| Frontend      | React                                               | 19.3        | Components and state            |
| Frontend      | Vite                                                | 8.3         | Dev server and production build |
| Backend       | Node.js                                             | 22 LTS      | Runtime                         |
| Backend       | Express                                             | 5.2         | HTTP server and routing         |
| Backend       | Mongoose                                            | 9.10        | Schema, validation, queries     |
| Database      | MongoDB Atlas                                       | M0 cluster  | Managed cloud database          |
| Documentation | OpenAPI, Swagger UI                                 | 3.0.3, 5.17 | Online API documentation        |
| Quality       | Node.js test runner, ESLint, Playwright, Lighthouse | –           | Tests and audits                |
| Hosting       | Vercel, Render, Cloudflare                          | –           | Frontend, API, domain and DNS   |

## Getting started

### Prerequisites

- [Node.js 22 LTS](https://nodejs.org/) and npm
- A MongoDB connection string (a free [MongoDB Atlas](https://www.mongodb.com/atlas) M0 cluster works)

### 1. Clone the repository

```bash
git clone https://github.com/YangPuckUIT/food-decision.git
cd food-decision
```

### 2. Start the backend

```bash
cd backend
npm install
cp .env.example .env      # then fill in the values listed below
node scripts/seed-foods.cjs   # load the 112 dishes into your database
npm run dev
```

### 3. Start the frontend

```bash
cd frontend
npm install
cp .env.example .env      # set VITE_API_BASE_URL to your local API
npm run dev
```

Open the address printed by Vite (usually `http://localhost:5173`).

> Want to try the API without a database? `backend/tools/serve-contract-fixture.cjs` starts a local fixture server with in-memory data, and `backend/postman/` contains a Postman collection with an offline environment.

## Environment variables

Secrets are never committed, and `.env` files are ignored by Git.

**Server** (set in the Render dashboard in production)

| Variable         | Description                                                             |
| ---------------- | ----------------------------------------------------------------------- |
| `MONGO_URI`      | MongoDB connection string                                               |
| `CLIENT_ORIGINS` | Allowed frontend origin(s) for CORS                                     |
| `ADMIN_KEY`      | Secret that protects write endpoints (sent in the `X-Admin-Key` header) |

**Client**

| Variable            | Description                |
| ------------------- | -------------------------- |
| `VITE_API_BASE_URL` | Public base URL of the API |

## API overview

Interactive documentation: **[api.fooddecision.dev/api-docs](https://api.fooddecision.dev/api-docs)**. The OpenAPI 3.0.3 file is served at `/api/openapi.json`.

| Method                | Endpoint               | Description                                             |
| --------------------- | ---------------------- | ------------------------------------------------------- |
| `GET`                 | `/api/foods`           | List dishes (public)                                    |
| `GET`                 | `/api/gacha?budget=`   | Random dish within a budget (Star Tower)                |
| `POST`                | `/api/recommendations` | Top 3 scored dishes with reason codes (Oracle's Tent)   |
| `POST`                | `/api/group-decision`  | Finalists and removed dishes with reasons (Round Table) |
| `POST` `PUT` `DELETE` | `/api/foods`           | Add, edit or delete a dish. **Requires `X-Admin-Key`**  |
| `GET`                 | `/api/health`          | Health check; also wakes the free Render instance       |

The API has 11 endpoints in total. See Swagger UI for the complete list.

**Admin protection.** Every write request must carry the `X-Admin-Key` header. The server compares it with `ADMIN_KEY` using a constant-time comparison and answers `401` when it is wrong or `503` when no key is configured.

## Testing and quality

```bash
cd backend  && npm test        # backend unit and API tests (Node.js test runner)
cd frontend && npm run lint    # ESLint
cd frontend && npm run build   # production build
```

| Check                                                                                        | Result       |
| -------------------------------------------------------------------------------------------- | ------------ |
| Backend unit and API tests (scoring, group rules, validation, error format, admin key, CRUD) | 56 / 56 pass |
| Oracle keyword reader (English and Vietnamese, with and without accents)                     | 11 / 11 pass |
| ESLint                                                                                       | No errors    |
| Playwright browser checks                                                                    | Pass         |

**Lighthouse 12.8** on the production build (mobile / desktop):

| Page          | Performance | Accessibility | Best practices |   SEO   |
| ------------- | :---------: | :-----------: | :------------: | :-----: |
| Kingdom Map   |   83 / 99   |    96 / 96    |   100 / 100    | 92 / 92 |
| Star Tower    |  94 / 100   |    96 / 96    |   100 / 100    | 91 / 91 |
| Oracle's Tent |  98 / 100   |   95 / 100    |   100 / 100    | 91 / 91 |
| Round Table   |  96 / 100   |    96 / 96    |   100 / 100    | 91 / 91 |
| Library       |   77 / 99   |    96 / 96    |   100 / 100    | 91 / 91 |

Every page has zero layout shift (CLS 0).

**Security highlights:** server-side admin key with constant-time comparison, double input validation, unknown fields rejected, CORS allow-list, secrets only in environment variables, and error responses that never expose stack traces or database details.

## Deployment

| Part           | Service            | Address                      |
| -------------- | ------------------ | ---------------------------- |
| Frontend       | Vercel             | https://www.fooddecision.dev |
| API            | Render             | https://api.fooddecision.dev |
| Database       | MongoDB Atlas (M0) | –                            |
| Domain and DNS | Cloudflare         | `fooddecision.dev`           |

Both the frontend and the API are built from the `main` branch.

## Project structure

```text
food-decision/
├── backend/                     # Express 5 REST API
│   ├── src/
│   │   ├── routes/              # URL and HTTP method to handler
│   │   ├── controllers/         # Read and validate requests
│   │   ├── services/            # Business rules: scoring, group rules, random pick
│   │   ├── models/              # Mongoose schemas
│   │   ├── middleware/          # CORS, admin key check
│   │   ├── config/ data/ docs/ utils/
│   │   ├── app.js
│   │   └── server.js
│   ├── scripts/                 # Seed and migrate the dish catalogue
│   ├── test/                    # admin, api and decision tests
│   ├── tools/                   # Local contract fixture server
│   ├── postman/                 # Postman collection and offline environment
│   └── .env.example
├── frontend/                    # React 19 + Vite single-page app
│   ├── public/images/           # Dish photos and thumbnails
│   ├── src/
│   │   ├── api/ components/ hooks/ pages/ state/ styles/
│   │   ├── oracleWords.js       # Keyword reader for free-text wishes
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── tools/                   # Browser and keyword-reader checks
│   ├── vercel.json
│   └── .env.example
└── docs/                        # Project documentation and images
    ├── api.md  deployment.md  design.md  testing.md  contributing.md
    ├── images/                  # Screenshots used in this README
    └── archive/                 # Earlier screenshots and frontend history
```

## Documentation

| Document                                     | Contents                                |
| -------------------------------------------- | --------------------------------------- |
| [docs/api.md](docs/api.md)                   | Endpoints, request and response formats |
| [docs/design.md](docs/design.md)             | Design decisions and UI/UX              |
| [docs/testing.md](docs/testing.md)           | Test strategy and how to run the checks |
| [docs/deployment.md](docs/deployment.md)     | Vercel, Render and MongoDB Atlas setup  |
| [docs/contributing.md](docs/contributing.md) | Branching and pull-request workflow     |

## Limitations and roadmap

- [ ] User accounts, favourites and a history of past meals (would need two more collections)
- [ ] Real admin roles and login instead of one shared admin key
- [ ] Remove the free-tier cold start (up to a minute on Render) with a paid instance or a scheduled health check
- [ ] Live restaurant prices (prices are currently typical values)
- [ ] Smarter wish parsing: full sentences and negations such as "anything but rice"
- [ ] Faster mobile loading for the Kingdom Map and the Library

## Team

Course project for **MSIS207.R12.CTTT – Web Application Development**, University of Information Technology (UIT), VNU-HCM. Lecturer: Nguyen Thanh Binh.

| Member                                              | Role          | Contributions                                                                                                   |
| --------------------------------------------------- | ------------- | --------------------------------------------------------------------------------------------------------------- |
| [Nguyễn Dương Phúc](https://github.com/YangPuckUIT) | Backend Lead  | Backend architecture and API, MongoDB design and integration, deployment, repository management                 |
| [Huỳnh Nhật Huyền](https://github.com/Edge092022)   | Frontend Lead | UI/UX and hand-drawn art, all frontend pages, dish photos and "Find it nearby", admin API and API documentation |

## Acknowledgements

- Interface art drawn by hand in Procreate by the team.
- Most dish photos come from [Wikimedia Commons](https://commons.wikimedia.org/) and are credited in the repository.
- Built with [React](https://react.dev/), [Vite](https://vite.dev/), [Express](https://expressjs.com/), [Mongoose](https://mongoosejs.com/) and [MongoDB Atlas](https://www.mongodb.com/atlas).

## License

To be decided. Add a `LICENSE` file (for example MIT) and a license badge to the header.
