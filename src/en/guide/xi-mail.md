# Migrate from Xi-Mail to K-Mail

Here X-Mail refers to [PastKing/xi-mail](https://github.com/PastKing/xi-mail). This guide compares [Xi-Mail v3.6.18](https://github.com/PastKing/xi-mail/tree/v3.6.18/mail-worker/src) with [K-Mail](https://github.com/james-6-23/k-mail/tree/main/mail-worker/src). Check the actual revisions and schemas, especially for forks.

**Keep the source intact. Initialize K-Mail in a separate database, then convert the records.** Shared table names such as `user`, `account` and `email` do not guarantee compatibility. For example, Xi-Mail’s `sub_worker` lacks K-Mail fields such as `cursor`, `pending` and `lock_until`. `CREATE TABLE IF NOT EXISTS` will not add them. This can affect settings loading even without an active sub-server.

<AgentPrompt scope="xi-mail" />

## 1. Inspect the source read-only

Record versions, Worker, D1, KV, R2/S3 and domain routes. Run these checks on a copy. Base the migration on the tables actually present; never change the source to match a script.

```sql
SELECT name FROM sqlite_schema
WHERE type = 'table' AND name NOT LIKE 'sqlite_%'
ORDER BY name;

PRAGMA table_info('sub_worker');
PRAGMA table_info('setting');
```

Some Xi-Mail users sign in with an external address and have no matching inbox. K-Mail looks up the primary mailbox by login address. Count active users missing an **undeleted mailbox they own at that address**:

```sql
SELECT COUNT(*) AS missing_primary
FROM "user" u
WHERE u.is_del = 0 AND u.status = 0
  AND NOT EXISTS (
    SELECT 1 FROM account a
    WHERE a.user_id = u.user_id AND a.is_del = 0
      AND a.email = u.email COLLATE NOCASE
  );
```

Review each discrepancy before import. Confirm the sign-in address, domain and owner without assigning another user’s mailbox. Resolve pending mailbox transfers before the final snapshot.

## 2. Prepare an isolated target

1. Follow [backup instructions](./migration#backup). Include files, domain configuration and pending sub-server mail. Rehearse on a copy and plan buffering, a write freeze and final reconciliation.
2. Use a **different Worker, empty D1, fresh KV and separate file store** for K-Mail. Check binding IDs. Use a temporary hostname without production routes and isolate cleanup jobs, external notifications and sub-server pulls.
3. Configure `domain`, `admin`, initial `password`, independent `jwt_secret` and `init_secret` as described in [deployment](./deploy#variables). [Initialize](./deploy#init) only the new site. Keep the seeded administrator and primary mailbox and record their IDs.

Never import an entire Xi-Mail dump into the target or run K-Mail’s `/api/init` on the source. A `success` response confirms initialization, not migration.

## 3. Convert in dependency order

Have the agent create a converter with a dry run, resumable batches and explicit column lists. Track old and new IDs. Import a small sample twice to verify retries do not create duplicates.

| Order | Records | Mapping |
| --- | --- | --- |
| 1 | `role`, `perm`, `role_perm` | Keep target defaults. Map by `perm_key`, not numeric IDs. There is no direct equivalent of `role.level`. |
| 2 | `user`, `account` | Map `user.type` to the new role and `account.user_id` to the new owner. Verify the seeded admin’s identity before mapping. Review conflicts separately. For ordinary mailboxes with no expiry use `is_temp=0`, `expire_time=NULL`. |
| 3 | `email` | Remap `user_id` and `account_id`. Preserve bodies, timestamps, recipients, threads and flags. `type=0` is inbound and `unread=0` means unread. Leave an unknown envelope `sender_email` empty rather than substituting `send_email`. |
| 4 | `attachments`, `star` | Remap messages and owners. Preserve object keys, `content_id`, inline types and stars. Verify star ownership for transferred mailboxes. |

Reconcile unfinished messages (`status=6`), unassigned mail (`status=7`) and soft deletions separately. Do not turn them into normal inbox mail. Document how to archive or recreate folders, transfer histories, share links and other unsupported records.

## 4. Reconfigure access and storage

### Domains and roles

Inventory enabled domains using Xi-Mail’s `setting.managed_domains`, `domain` variable, `domain_mapping` and sub-servers. K-Mail uses `domain`, `mail_domain` and sub-server domains. Check alias routing separately. Do not import the entire `setting` row.

Xi-Mail `role.avail_domain` may contain a CSV allowlist or a JSON blacklist. K-Mail uses a CSV allowlist. If the approved domains are `a.test` and `b.test` and a role blocks `b.test`, allow only `a.test` in K-Mail.

::: warning Empty means unrestricted
If conversion yields no permitted domains, stop and review that role. An empty string in K-Mail would allow all domains. Review newly added domains as well.
:::

### Login and outbound mail

- Keep compatible password hashes and salts together only after verifying the authentication formats. Arrange resets for other users. Preserve disabled and deleted states.
- Do not import `oauth_binding`, `user_two_factor`, active sessions or API tokens directly. Keep affected users restricted until secure rebinding or equivalent protection is ready. Reissue necessary share links.
- Xi-Mail uses the `EMAIL` binding, while K-Mail uses lowercase `email`. For Sendflare, [configure a token for each sending domain](./mail#sending) on the new site. Replace QueenSMTP with a supported provider.

### Files and backgrounds

Historical files may span several stores. Where available, match `attachments.key` to `object_storage_locations.logical_key` and read the source using `backend` and `physical_key`. Check `attachment_storage`, `s3_prefix` and untracked legacy files too.

K-Mail reads from the currently selected store. Copy files under their target logical keys. Preserve metadata, compare sizes and checksums, and resolve conflicting keys before updating references. Test downloads, inline images and backgrounds.

## 5. Reconcile, switch and roll back

Xi-Mail’s `mail-worker-sub` uses `/api/sync` and KV keys prefixed `sub-sync-sw:`. K-Mail’s `mail-sub-worker` uses `/api/pull`, `/api/v2/ack`, a [queue UUID](./sub-worker#rebind) and a main D1 cursor. **Do not copy old `sub_worker` rows or cursors or connect old nodes directly.** Reconcile the old queue, import missing mail once and [deploy new nodes](./sub-worker) if needed.

1. Compare [row counts](./migration#verify) and ID maps, then compare inbound, sent, unread, stars and attachments per mailbox. Explain seeded users and deduplicated records.
2. Test admin and ordinary logins, ownership, allowed and denied domains, historical files, external delivery and live updates.
3. After checks pass, switch web hostnames, MX/TXT, Email Routing and callbacks. Replay buffered mail and resume schedules. Keep the source and backups, and reconcile post-cutover messages before [rolling back](./migration#rollback).
