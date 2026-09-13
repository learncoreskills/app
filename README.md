# learncoreskills/app

React frontend and all business-logic packages for Learn Core Skills, per
[ADR-0006](../specs/docs/architecture/decisions/0006-client-only-architecture.md) (client-only
architecture — no separate backend repo).

## Layout

```text
packages/
  core/
    competency-model/   Spec 001 — competency/subject data model + validation (implemented)
apps/
  web/                  React app shell (not yet created)
```

## Development

```bash
npm install
npm test        # run all package test suites
npm run coverage # coverage report (core packages require 95%+ per ADR-0004)
npm run lint
```
