# learncoreskills/app

React frontend and all business-logic packages for Learn Core Skills, per
[ADR-0006](../specs/docs/architecture/decisions/0006-client-only-architecture.md) (client-only
architecture — no separate backend repo).

## Layout

```text
packages/
  core/
    competency-model/   Spec 001 — competency/subject data model + validation (implemented)
    activity-kit/       Spec 072 — defineActivity, answer-format bases, conformance suite, manifest schema
    activity-ui/        Spec 072 — shared scenes, scene-kit, art and SceneView used by app and playground
apps/
  web/                  React app shell (not yet created)
```

## Activities (spec 072)

Activities are not in this repo: each lives in `subjects/<subject>/islands/<island>/activities/<id>/` (manifest,
generator, en/fr strings, tests) and is placed by the subject's `catalogue/*.json`. This repo
supplies the contract: `activity-kit` (authoring + conformance) and `activity-ui` (rendering).
Preview an activity in the subject's playground (`npm run preview`) and validate one with
`npm run test:activity -- <id>` (see the mathematics README). Rebuild/vendor core packages with
`scripts/build.ps1` after changing `activity-kit` or `activity-ui`.

## Development

```bash
npm install
npm test        # run all package test suites
npm run coverage # coverage report (core packages require 95%+ per ADR-0004)
npm run lint
```

## This repo's independent publish step (029-independent-deployment)

Per research.md Decision 5 of spec 029-independent-deployment (git history; now [seo-and-deployment](../specs/specs/domain/seo-and-deployment/spec.md)) and
FR-015 of that spec, this repo builds and deploys **only
framework code** — `apps/web`'s navigation, practice-session engine, mastery tracking,
profiles/preferences, and parent-area chrome, with zero subject/blog/docs content compiled in.
Publishing a change here never requires publishing the mathematics subject
([`subject-math`](../subject-math)), the [`blog`](../blog), or the docs area
([`specs`](../specs)) — and publishing any of those never requires rebuilding or redeploying this
repo. Concretely (see `.github/workflows/ci-cd.yml`):

1. **`quality` job** — `npm install`, `npm run lint`, `npm run typecheck`, `npm run test`, then a
   production build of `apps/web`. Runs on every push/PR.
2. **`coverage` job** — the 95%+/70% coverage gate (ADR-0004), on a daily schedule rather than
   every push (expensive to run on every commit).
3. **`deploy` job** (main branch only, after `quality` passes) — rebuilds `apps/web`, adds the
   GitHub Pages SPA fallback (`404.html`), and pushes the build output to
   `learncoreskills/distrib`'s root paths (`/`, `/en/`, `/fr/`) via `peaceiris/actions-gh-pages`,
   using `DISTRIB_DEPLOY_TOKEN` with `keep_files: true` — that flag is what keeps this deploy from
   clobbering `distrib/subjects/math/`, `distrib/blog/`, and `distrib/docs/`, each published
   independently by its own repo's own workflow.

At runtime, the deployed framework shell renders immediately and discovers subjects/blog/docs
content over HTTP: `/subjects/index.json` (subject manifests, dynamically `import()`-ed once
compatible), `/blog/index.json`, and `/docs/index.json` — none of that content is bundled into
this repo's own build. See each sibling repo's own README for its independent publish step:
[`subject-math`](../subject-math/README.md#this-repos-independent-publish-step),
[`blog`](../blog/README.md#this-repos-independent-publish-step),
[`specs`](../specs/README.md#this-repos-independent-publish-step-docs).

The sibling `specs` repo is still checked out in this repo's CI (see the `quality`/`deploy` jobs'
own inline comments) — but only for `loadSpecs.ts`'s spec-status feature tracker (`specs/specs/{domain,feature}/*/
spec.md`, `tasks.md`), a separate, still-build-time-inlined pipeline out of this feature's scope.
Product/architecture docs (`specs/docs/**`) are on the same runtime-fetch path as blog/subjects.

## License

- **Software** (source code and scripts): [GNU AGPL-3.0](LICENSE).
- **Educational content and documentation** (lessons, activities, texts, articles, specs):
  [CC BY-SA 4.0](LICENSE-CONTENT).
- **Artwork and branding** (characters, illustrations, images, icons, the LearnCoreSkills name and logo):
  all rights reserved. Not covered by the licenses above.

Contact: mail@learncoreskills.com
