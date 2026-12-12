# Updates and rollback

When updating code on the same site, keep the original Worker, D1, KV and file store. For a new database or account, read [Migration](./migration).

## Before deployment

1. In **System Settings → About** record the deployed commit and review upstream changes. Record a known working Worker version.
2. Check the Worker name, D1 and KV IDs, file storage, routing and secrets. Take [recoverable backups](./migration#backup).
3. Use the same release for the main Worker and React workbench. Check that sub-server queue retention covers the maintenance window. Preserve `jwt_secret` and keep `init_secret` separate.

## Use your existing deployment method

| Method | Steps |
| --- | --- |
| Dashboard with Git | Sync your fork and inspect the build for the connected branch |
| GitHub Actions | Keep the original secrets. Push a matching application change or manually run the workflow. Check the database step |
| Wrangler | Update the application and verify `mail-worker/wrangler.local.toml` before running the following from the root of `k-mail` |

```sh
pnpm install --frozen-lockfile
pnpm --filter mail-web run typecheck
pnpm --filter mail-web run test
pnpm test
pnpm run deploy
```

If a schema upgrade is needed and the workflow did not run it, use the [initialization endpoint](./deploy#init). It will not reset an existing administrator password.

## Check data and configuration changes {#data}

The main site updates its schema during initialization or first use. No manual SQL is needed. If you have a local Wrangler configuration, [check static asset handling](./cli#assets) before deploying.

| Feature | Upgrade steps |
| --- | --- |
| [Receiving sub-servers](./sub-worker#upgrade) | Update the main site first, then each sub-server to **1.2.0 or later**. Keep the original D1 bindings and secrets. Incompatible versions pause sync while retention still applies. If prompted about a database change, [check the queue identity](./sub-worker#rebind) first |
| [Personal Trash](./admin#retention) | K-Mail adds `email_trash`, the `mail_object_gc` attachment cleanup queue and `setting.trash_retention_days`. Check the hourly trigger. Older messages marked deleted without a deletion time do not appear in Trash |
| [Appearance sync](./workbench#appearance) | Sign in first from a browser that still has your custom theme. For accounts without saved preferences, K-Mail imports local customizations into `user_appearance`. If no copy remains, choose a theme again |
| [Bulk cleanup](../api/api-doc#cleanup) | Reload older admin pages and update scripts. Direct requests with filters alone are rejected. Preview the matches, review the count and confirm |

## Upgrade existing passkeys {#passkeys}

The upgrade adds a nullable `owner_email` column to `user_passkey`. Existing personal passkeys retain sign-in access without automatically gaining permission to approve sensitive actions. **Existing API tokens do not need rotation.**

On the original site, the owner should open **Appearance & Settings → Account & Security** and follow the [passkey upgrade guide](./passkeys#upgrade).

- If you have legacy API passkeys, choose **Verify & migrate** first. Each verified passkey moves from `api_key_passkey` to `user_passkey`. The old table and pending records remain intact.
- If you only have personal sign-in passkeys, choose **Enable sensitive actions**, enter your current owner password and confirm with that passkey.

Older API key management pages can no longer find migrated passkeys in the old table. [Check data compatibility](./migration#rollback) before reverting.

## After deployment

Test regular and admin logins, historical mail, downloads and a new delivery from outside the site. Check sub-server progress.

If you use the API, check the passkey status under **Admin → API Keys**. Have your application call an authorized read-only endpoint with its existing token.

If the problem is code-only, revert to a known working version under **Worker → Deployments**. For incompatible schema or data changes follow the [data rollback guide](./migration#rollback) first.
