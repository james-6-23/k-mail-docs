# Updates and rollback

When updating code on the same site, keep the original Worker, D1, KV and file store. For a new database or account, read [Migration](./migration).

## Before deployment

1. In **System Settings → About** record the deployed commit and review upstream changes. Record a known working Worker version.
2. Check the Worker name, D1 and KV IDs, file storage, routing and secrets. Take [recoverable backups](./migration#backup).
3. Identify any required schema or sub-server updates. Preserve `jwt_secret` and keep `init_secret` separate.

## Use your existing deployment method

| Method | Steps |
| --- | --- |
| Dashboard with Git | Sync your fork and inspect the build for the connected branch |
| GitHub Actions | Keep the original secrets. Push a matching application change or manually run the workflow. Check the database step |
| Wrangler | Update the application and verify `mail-worker/wrangler.local.toml` before running the following from the root of `k-mail` |

```sh
pnpm install --frozen-lockfile
pnpm --filter mail-web run typecheck
pnpm test
pnpm run deploy
```

If a schema upgrade is needed and the workflow did not run it, use the [initialization endpoint](./deploy#init). It will not reset an existing administrator password.

## After deployment

Test regular and admin logins, historical mail, downloads and a new delivery from outside the site. Check sub-server progress.

If the problem is code-only, revert to a known working version under **Worker → Deployments**. For incompatible schema or data changes follow the [data rollback guide](./migration#rollback) first.
