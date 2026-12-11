# Receiving sub-servers

Use `mail-sub-worker` for a mail domain in another Cloudflare account or to buffer incoming mail separately. It has no login interface and does not use the main site’s `/api/init` route.

## Deploy

Run these commands at the root of the `k-mail` application repository. Check that Wrangler is authenticated to the **sub-server account**. Use a dedicated Worker and D1.

```sh
pnpm install --frozen-lockfile --filter mail-sub-worker
pnpm --filter mail-sub-worker exec wrangler whoami
pnpm --filter mail-sub-worker run deploy
pnpm --filter mail-sub-worker exec wrangler secret put api_token
```

If `mail-sub-worker/wrangler.local.toml` exists, the deployment script prefers it. Also pass `--config wrangler.local.toml` to the secret command. Keep the existing D1 when upgrading.

| Variable | Value |
| --- | --- |
| `api_token` | A separate random secret of at least 32 characters, matching the node secret on the main site |
| `domain` | Mail suffixes, e.g. `["inbox.example.com"]` |
| `main_url` | Optional main site URL for notifications, e.g. `https://mail.example.com` |
| `retention_days` | Retention of uncollected mail, default 7 days; `0` disables automatic cleanup |

## Connect the main site

1. Open `/health` on the sub-server and check the `k-mail-sub` service name and version.
2. Set up [Email Routing](./mail) for its domains with Catch-all pointing to the sub-server.
3. On the main site go to **System Settings → Mail Domains → Receiving Sub-servers**. Add the URL and token, test and save.
4. Create a mailbox for that suffix and send a test message. For a same-account `workers.dev` error `1042`, bind a custom domain to the sub-server.

## Acknowledgment and quarantine {#isolation}

The main site pulls in order and acknowledges mail after committing progress. Version 1.1.0 adds batched reads and quarantine. Failed deliveries stay on the sub-server. After fixing the cause, use **Retry quarantined** for up to ten messages at a time.

Quarantined messages use negative IDs and are excluded from normal cleanup. When moving a sub-server retain `sub_mail`, `sub_mail_part`, negative IDs and the auto-increment sequence. Reconcile with the main site’s `sub_worker.cursor` and avoid two consumers.

See the [sub-server README and endpoints](https://github.com/james-6-23/k-mail/blob/main/mail-sub-worker/README.md).
