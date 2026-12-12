# Receiving sub-servers

Use `mail-sub-worker` for a mail domain in another Cloudflare account or to buffer incoming mail separately. It has no login interface and does not use the main site’s `/api/init` route. For existing nodes, see [Upgrade](#upgrade) first.

## Deploy

Run these commands at the root of the `k-mail` application repository. Check that Wrangler is authenticated to the **sub-server account**. Use a dedicated Worker and D1.

```sh
pnpm install --frozen-lockfile --filter mail-sub-worker
pnpm --filter mail-sub-worker exec wrangler whoami
pnpm --filter mail-sub-worker run deploy
# First deployment only
pnpm --filter mail-sub-worker exec wrangler secret put api_token
```

If `mail-sub-worker/wrangler.local.toml` exists, the deployment script prefers it. Also pass `--config wrangler.local.toml` to the secret command. After deployment, check these settings under **Variables and Secrets** on the sub-server Worker.

| Variable | Value |
| --- | --- |
| `api_token` | A separate random secret of at least 32 characters, matching the node secret on the main site |
| `domain` | Mail suffixes, e.g. `["inbox.example.com"]` |
| `main_url` | Optional main site URL for notifications, e.g. `https://mail.example.com` |
| `retention_days` | Regular queue retention in days. Defaults to 7. Set to `0` to disable automatic cleanup |
| `name` | Optional node name shown on the main site |

## Connect the main site

1. Open `/health` on the sub-server. Check that `service` is `k-mail-sub` and the version is 1.2.0 or later.
2. On the main site, go to **System Settings → Mail Domains → Receiving Sub-servers**. Enter the URL and `api_token`. Select **Test connection**, check the domains and pending count, then save. **The main site immediately attempts to pull any backlog.**
3. Create a mailbox for that domain on the main site. Point [Email Routing](./mail) to the sub-server Worker. If `inbox.example.com` is a subdomain added under its parent zone, create a rule for each full recipient address.
4. Send a test message from an external provider. Select **Sync now** and check the main inbox and pending count. For a same-account `workers.dev` error `1042`, bind a custom domain to the destination Worker and update its URL.

With `main_url` configured, the sub-server notifies the main site to pull mail. Opening the first page of the inbox or **All Mail** can also trigger a pull, as can the default hourly job. **Sync now** processes up to 200 messages per run, fewer for large messages. Repeat for larger backlogs.

Mail received through a sub-server supports Telegram and webhook notifications. Forwarding to another mailbox is unavailable. To send external mail from that domain, [configure a provider](./mail#sending) on the main site.

## Upgrade existing sub-servers {#upgrade}

1. [Update the main site](./update) first, then upgrade each sub-server separately to **1.2.0 or later**. Deploying the main site leaves sub-servers unchanged. Incompatible versions pause synchronization while the sub-server continues to queue incoming mail.
2. Check the original Worker name and D1 `database_id` in `mail-sub-worker/wrangler.local.toml`. Keep the original `api_token`. Run the deploy command above under the sub-server account. No secret reset or manual SQL is needed.
3. Select **Sync now** on the main site. The main site adds `sub_worker.instance_id` automatically. The sub-server creates `sub_meta` to store the queue UUID and highest ID served. Sync resumes if the saved position matches. Otherwise [check the queue and position](#rebind).

::: warning Cleanup continues while sync is paused
The sub-server’s daily cleanup removes regular messages older than `retention_days`, even those the main site has yet to pull. Before extended maintenance, increase retention or temporarily set it to `0` and monitor D1 storage. Restore the original setting after processing the backlog.
:::

## Acknowledgment and quarantine {#isolation}

The main site reads messages in order through `/api/pull`. After processing them and saving its position, it sends a cumulative acknowledgment to `/api/v2/ack`. The sub-server deletes only regular mail within the acknowledged range of that queue.

Quarantine was introduced in 1.1.0. If an import fails again after a retry, parts are missing or the sub-server no longer serves the recipient’s domain, the main site waits for the sub-server to quarantine the original before continuing. Negative IDs keep quarantined mail out of acknowledgments and scheduled cleanup. **Zero pending messages can still mean mail is in quarantine.** After fixing the cause, select **Retry quarantined** to move up to ten messages at a time to the end of the queue with new IDs.

## Database changes and sync resets {#rebind}

The queue UUID is separate from Cloudflare’s D1 ID. Before switching, process pending and quarantined mail and back up the old database. Use only one main site to pull from each queue.

| Situation | Action |
| --- | --- |
| Wrong database attached | Restore the original D1 binding and select **Sync now** to check again |
| Moving an existing queue | Preserve `sub_meta`, `sub_mail`, `sub_mail_part`, negative IDs and the auto-increment sequence. Check the main site’s `sub_worker.instance_id` and `cursor`. Never run both copies of a queue at once |
| Starting an independent queue | Use an empty D1. When warned of a change, select **Confirm database change**. Verify the URL, domains, previous and current queue IDs and pending count before confirming |
| Conflicting progress after a restore or first upgrade | Compare the saved position with the highest queue ID and pending messages. Select **Reset sync progress** only after confirming that mail should be pulled again |

Both confirmation actions reset the node’s cursor to zero and preserve existing mail on the main site. Enabled nodes immediately attempt to pull from the front of the current queue. This can import duplicates and cannot recover deleted originals.

See the [sub-server README and endpoints](https://github.com/james-6-23/k-mail/blob/main/mail-sub-worker/README.md).
