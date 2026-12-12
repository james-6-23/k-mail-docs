# Migration guide

The default assistant identifies the source first. For a complete K-Mail database move, **import before initialization**. For Xi-Mail and other different schemas, **initialize a separate target before conversion**.

| Situation | Path |
| --- | --- |
| K-Mail on a different D1 or Cloudflare account | [A · Move to a new D1](#move) |
| Compatible Cloud Mail or K-Mail on its current database | [B · Upgrade in place](#upgrade) |
| Xi-Mail (X-Mail, PastKing/xi-mail) | [C · Migrate from Xi-Mail](./xi-mail) |
| Other mail system or custom SQLite or SQL export | [D · Convert data](#convert) |

## Use a migration agent

Pick a task and give the full prompt to an agent with project access. Alternatively, share the <a href="/en/prompt.md" target="_blank" rel="noopener">migration assistant Markdown</a>. It asks the agent to verify both ends and propose a plan before making changes.

<AgentPrompt scope="migration" />

## Before you start {#backup}

1. Record the version, web hostname, mail domains, names and IDs for D1 and KV, file storage, sub-servers, schedules, callbacks and recovery points.
2. Arrange a maintenance window. Buffer incoming messages for replay before pausing writes, cleanup jobs and sub-server sync. **Disabling receiving in K-Mail rejects mail.**
3. Record baseline table counts. Back up the database and actual files, and test recovery in isolation. A SQL export may contain mail, password hashes and service credentials; protect it outside the repository.
4. Browser drafts are local. Save important drafts before changing the site URL.

**Keep the original frontend origin** (scheme, hostname and port) for passkeys. Mail domains in `domain` are separate from the sign-in URL. Adding an alias or allowing cross-origin requests does not transfer credentials. If you must change the URL, test [another sign-in method](./passkeys#settings) first and keep the original site accessible for owner approvals.

For a D1 source, set `SOURCE_D1` to the database name and `BACKUP_SQL` to a new absolute file path. Verify the source account and run these commands at the root of `k-mail`. Export temporarily blocks other D1 requests.

```sh
pnpm --filter mail-worker exec wrangler whoami
pnpm --filter mail-worker exec wrangler d1 info "$SOURCE_D1"
pnpm --filter mail-worker exec wrangler d1 export "$SOURCE_D1" --remote --output="$BACKUP_SQL"
```

## A · Move to a new D1 {#move}

Use this path when the source already runs K-Mail.

1. Create an empty D1 in the destination account. Set `TARGET_D1` to its name. Verify the account and database IDs even if the names look familiar.
2. Inspect the target tables. Stop if application tables exist. Do not import a full dump over an initialized site.

```sh
pnpm --filter mail-worker exec wrangler whoami
pnpm --filter mail-worker exec wrangler d1 info "$TARGET_D1"
pnpm --filter mail-worker exec wrangler d1 execute "$TARGET_D1" --remote --command="SELECT name FROM sqlite_schema WHERE type='table' ORDER BY name"
```

Once the target is confirmed empty, leave the original backup intact and set `IMPORT_SQL` to a protected working copy. Check the following tables in that copy if present.

- Keep Trash records and expirations in `email_trash`, pending cleanup in `mail_object_gc`, account preferences in `user_appearance` and per-domain credentials in `sendflare_token`. Check the destination object store before resuming cleanup. The `email.is_del=1` flag alone cannot reconstruct personal Trash.
- Preserve `user_passkey`, `api_key_passkey` and `api_key` as stored. Keep user links, credential IDs, public keys, counters, `origin`, existing `owner_email` values, token hashes, scopes, expiry, pause and revocation status. Do not merge tables or grant permissions manually.
- Keep the schema of `user_passkey_challenge` and `api_key_challenge`. Skip their temporary verification records.
- For split imports, load both passkey tables before creating their triggers. Triggers can skip conflicting rows or remove a matching legacy row. Compare counts and ownership for all three persistent tables after import, before the owner verifies any legacy passkey.

```sh
pnpm --filter mail-worker exec wrangler d1 execute "$TARGET_D1" --remote --file="$IMPORT_SQL"
```

3. Preserve primary keys, links, indexes, triggers and auto-increment sequences. For `Statement too long` split multi-row inserts. For a single large message use parameterized writes without truncation.
4. Migrate [files and bindings](#files). Bind the target Worker to the **imported database**. Keep it isolated from production delivery and sub-server sync during rehearsal.
5. Deploy and check [initialization](./deploy#init). It refreshes the settings cache; it does not copy data.

## B · Upgrade in place {#upgrade}

Compare the source schema to [K-Mail initialization](https://github.com/james-6-23/k-mail/blob/main/mail-worker/src/init/init.js) and rehearse on an isolated copy. This path is not for [Xi-Mail](./xi-mail). For other incompatible schemas see [Convert data](#convert).

- **GitHub Actions**: set `NAME`, `D1_DATABASE_ID`, `KV_NAMESPACE_ID` and, when used, `R2_BUCKET_NAME` to their existing values. Configure a separate `INIT_SECRET`.
- **Wrangler**: specify the original name and bindings in `mail-worker/wrangler.local.toml` and [deploy the same Worker](./cli).

**Never reimport the dump into the original database.** Keep `admin`, `domain`, `jwt_secret`, password hashes and salts. Supported legacy hashes upgrade on successful login. Check the Actions upgrade step before triggering manual initialization.

Owners with existing passkeys should follow the [upgrade steps](./update#passkeys) at the original URL. Verify legacy API passkeys individually. Existing API tokens do not need reissuing.

## C · Migrate from Xi-Mail {#xi-mail}

Xi-Mail and K-Mail share some table names, but their `sub_worker` schemas, role domain policies and file lookups differ. Keep the source intact. Initialize a separate K-Mail target and convert the data. See the [Xi-Mail guide](./xi-mail) or <a href="/en/prompts/xi-mail.md" target="_blank" rel="noopener">Xi-Mail migration prompt</a>.

## D · Convert data {#convert}

Two projects using D1 may have different schemas. For sources such as `cloudflare_temp_email`, inspect the source read-only and never call K-Mail initialization against it.

1. Deploy K-Mail in isolation using its own empty D1 and KV. **Initialize the target first.**
2. Map fields and list data that cannot be converted. Test a sample, then use a resumable batch script with deduplication.
3. Import in dependency order and keep an ID map. Resolve address conflicts explicitly.

| Target | Checks |
| --- | --- |
| `role`, `role_perm`, `user` | Permissions, bans, administrator identity and password resets for unsupported hash formats |
| `account` | `user_id`, unique addresses and expiration times |
| `email` | `account_id`, `user_id`, content, timestamps, thread links; `unread=0` is unread and `is_del=1` is deleted |
| `attachments`, `star` | File keys, message IDs and owners |

Review settings on the target. Do not blindly copy third-party credentials, administrator privileges or login sessions.

## Files and Worker bindings {#files}

**D1 does not store the actual attachment files.** Check **System Settings → Object Storage** on the source. K-Mail prefers a fully configured S3 store, then R2, then KV.

| Resource | Action |
| --- | --- |
| D1 `db` | Use the original or destination database as appropriate. It holds application records and file references |
| KV `kv` | Rebuild the settings cache in fresh KV. Users sign in again. Preserve any files and metadata before replacing a namespace |
| R2 `r2` / S3 | Keep or copy objects under `attachments/` and `static/background/`; verify keys, size, contents and metadata |
| Secrets | Configure a new Worker separately. Retain `jwt_secret` for encrypted personal Telegram bot tokens. Use a distinct `init_secret` |
| Sub-servers | Keep separate D1 databases, pending and quarantined mail. Check the queue identity in `sub_meta` against `sub_worker.instance_id` and `cursor` on the main site. See [database changes](./sub-worker#rebind) |

## Verification and cutover {#verify}

Run the following read-only query where all five tables exist. For other schemas, compare equivalent records using the mapping. Account for seeded users, duplicates and other differences.

```sql
SELECT (SELECT COUNT(*) FROM "user") AS users,
       (SELECT COUNT(*) FROM account) AS mailboxes,
       (SELECT COUNT(*) FROM email) AS messages,
       (SELECT COUNT(*) FROM attachments) AS attachments,
       (SELECT COUNT(*) FROM star) AS stars;
```

- Verify admin and ordinary user logins, roles, mailbox ownership, historical messages, stars, attachments and expiration.
- For existing K-Mail sites, spot-check Trash ownership and expirations, saved appearance, sign-in domains and API key scopes. Test keys only with authorized read-only calls.
- Keep the original web address available. Check MX, TXT and [routing destinations](./mail) for each domain, including named rules and any apex Catch-all. Update OAuth callbacks, webhooks and sub-server `main_url` if the URL changes. [Upgrade the main site first](./sub-worker#upgrade) and allow only one main site to pull mail.
- Replay buffered mail. Test external delivery, sending and live updates, then resume scheduled jobs. Document outstanding differences.

## Rollback {#rollback}

Stop cutover if checks fail. Keep the original deployment and backups. If the new site accepted writes, pause and reconcile that delta before reverting the Worker, bindings and routing. **Rolling back code does not restore D1, KV or files.** Review the recovery point and mail to replay before restoring D1.

After [verified migration](./passkeys#upgrade), older versions can no longer find the moved credentials in `api_key_passkey`. Test owner sign-in and sensitive actions on a copy. Reconcile passkey removals and token rotations, pauses and revocations since the backup to avoid restoring invalidated access.

References: [D1 import and export](https://developers.cloudflare.com/d1/best-practices/import-export-data/) · [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)
