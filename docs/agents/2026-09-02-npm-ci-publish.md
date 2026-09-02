# CI npm publish

**Date:** 2026-09-02  
**Binding rules:** [`../../AGENTS.md`](../../AGENTS.md)

Preview packages publish from GitHub Actions on `main` only. The `publish` job does not run on pull requests. It does not run unless both `workspace` and `generated-project` succeed. Those jobs include `npm test`, `npm run typecheck`, and `npm audit --audit-level=high`.

## Secret

Repository secret name: `NPM_TOKEN`

Required token properties:

- Granular access token for the `humanmax` npm account
- Read and write
- Bypass 2FA
- Packages: `@humanmax/*`, `create-humanmax-agent`, `humanmax`

Set it at `https://github.com/HumanMaxAI/humanmax-harness/settings/secrets/actions`. The workflow maps it to `NODE_AUTH_TOKEN`. Do not commit `.env`.

## Idempotence

`node scripts/publish-preview.mjs` skips any `name@version` that already exists on the registry, so a green `main` build after a laptop publish does not fail.
