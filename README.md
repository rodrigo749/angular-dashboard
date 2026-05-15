# WatchGuard Dashboard

A real-time network security monitoring dashboard built with Angular 19. The application simulates a firewall/security appliance interface, displaying live threat feeds, network device status, traffic analytics, and key security KPIs — all updating automatically every 5 seconds.

---

## Table of Contents

- [Features](#features)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Running the Project](#running-the-project)
- [Build for Production](#build-for-production)
- [Running Tests](#running-tests)
- [Project Structure](#project-structure)
- [Libraries Used](#libraries-used)

---

## Features

- **Live Security Overview** — KPI cards showing threats blocked, active connections, devices monitored, and critical alerts, updated in real time.
- **Threat Feed** — Filterable table of detected threats with severity, type, source/destination IPs, protocol, and status.
- **Device Monitor** — List of all network devices with their type, OS, location, connection status, and individual threat counts.
- **Traffic Chart** — 24-hour inbound/outbound/blocked traffic visualization.
- **Responsive Sidebar Navigation** — Collapsible sidebar with route-based navigation.

---

## Prerequisites

Make sure you have the following installed before proceeding:

| Tool | Minimum version | Download |
|------|----------------|---------|
| Node.js | 18.x or later | https://nodejs.org |
| npm | 9.x or later | Included with Node.js |
| Angular CLI | 19.x | `npm install -g @angular/cli` |

To verify your setup:

```bash
node -v
npm -v
ng version
```

---

## Installation

Clone the repository and install dependencies:

```bash
git clone <repository-url>
cd watchguard-dashboard
npm install
```

---

## Running the Project

Start the local development server:

```bash
npm start
# or
ng serve
```

Open your browser and navigate to `http://localhost:4200/`.

The application will reload automatically whenever you modify any source file.

### Available routes

| Path | Page |
|------|------|
| `/dashboard` | Security overview with KPIs and traffic chart |
| `/threats` | Real-time threat feed and filters |
| `/devices` | Network device monitor |

---

## Build for Production

```bash
npm run build
# or
ng build
```

Build artifacts are placed in the `dist/` directory. The production build enables ahead-of-time (AOT) compilation, tree-shaking, and minification for optimal performance.

To build in watch mode during development:

```bash
npm run watch
```

---

## Running Tests

Execute unit tests using the Karma test runner:

```bash
npm test
# or
ng test
```

---

## Project Structure

```
src/
└── app/
    ├── layout/
    │   └── sidebar/          # Collapsible sidebar navigation
    ├── models/
    │   └── security.model.ts # TypeScript interfaces and type aliases
    ├── pages/
    │   ├── dashboard/        # Overview page (KPIs + traffic chart)
    │   ├── threats/          # Threat feed page
    │   └── devices/          # Device monitor page
    └── services/
        └── security.service.ts # Data service with reactive streams
```

All pages are **lazy-loaded** via the Angular router, meaning each page bundle is only fetched when the user navigates to it.

---

## Libraries Used

### Core Framework

| Library | Version | Purpose |
|---------|---------|---------|
| **Angular** | ^19.1.0 | Core framework — components, routing, dependency injection, forms |
| **Angular Router** | ^19.1.0 | Client-side navigation and lazy-loaded routes |
| **Angular Animations** | ^19.1.0 | Component transition and animation support |
| **Zone.js** | ~0.15.0 | Enables Angular's change detection by patching async browser APIs |
| **TypeScript** | ~5.7.2 | Static typing for the entire codebase |

### UI Component Library

| Library | Version | Purpose |
|---------|---------|---------|
| **Angular Material** | ^19.2.19 | Pre-built UI components: cards (`mat-card`), tables (`mat-table`), icons (`mat-icon`), chips, badges, buttons, tooltips, and more |
| **Angular CDK** | ^19.2.19 | Component Development Kit — layout utilities, overlays, and accessibility primitives used internally by Angular Material |

### Reactive Programming

| Library | Version | Purpose |
|---------|---------|---------|
| **RxJS** | ~7.8.0 | Reactive data streams. Used in `SecurityService` via `BehaviorSubject` and `interval` to push live updates to all subscribers every 5 seconds |

### Development & Tooling

| Library | Version | Purpose |
|---------|---------|---------|
| **Angular CLI** | ^19.1.7 | Project scaffolding, build pipeline, dev server, and code generation |
| **Karma** | ~6.4.0 | Test runner that executes unit tests in a browser environment |
| **Jasmine** | ~5.5.0 | BDD test framework used to write `describe`/`it` test specs |
| **karma-coverage** | ~2.2.0 | Generates code coverage reports during test runs |
