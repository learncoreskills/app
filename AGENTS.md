# Instructions for AI agents: app (the site)

- Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [documentation](https://github.com/learncoreskills/specs/blob/main/docs/contributing/getting-started.md) first.
- Shared behaviour only; a game never belongs here (it goes in its subject repository).
- All interface text in English and French.
- Read `https://github.com/learncoreskills/specs/blob/main/docs/architecture/ARCHITECTURE.md` before changing a package boundary.
- Run `npm run lint && npm run typecheck && npm test` and report what failed.
- Never give a content tool any data about a child
  ([content pipeline](https://github.com/learncoreskills/specs/blob/main/docs/contributing/content-pipeline.md)).
- Never add secrets, personal data, advertising, tracking or a new third-party service.
