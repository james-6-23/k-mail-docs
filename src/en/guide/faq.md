# Troubleshooting

## Initialization failed {#init}

| Symptom | Check |
| --- | --- |
| `503`, `init_secret is not configured` | Use a distinct runtime secret with at least 32 URL-safe characters, at least 12 different, and a value different from `jwt_secret` |
| `403`, `Init secret mismatch` | Verify the target hostname, Worker, environment and current secret |
| `404` or HTML response | Request `/api/init/<init_secret>` on the mail application, not the documentation site, preview or sub-server |
| `Database not initialized` | Check `db`, `kv` and the last initialization result |
| No domain available | For a fresh site set `domain` to a JSON array such as `["example.com"]` and redeploy |

## Admin sign-in fails

Both `admin` and `password` must be present for first-time initialization. Changing the `password` variable does not reset an existing administrator. Check the original sign-in method and Turnstile hostname settings.

## Passkey sign-in works but API key creation fails {#owner}

Confirm you are the owner identified by `admin`. Check the labels under **Appearance & Settings → Account & Security**. Enable sensitive actions for a sign-in-only passkey. If you have an **API only** passkey, [verify and migrate it](./passkeys#upgrade) first. Each creation or rotation needs a new approval at the original site. If you receive `410`, reload the old page and use the new passkey controls.

## A script gets 401 or 403 with an API key {#api-key}

Send the main site’s `km_` token directly in `Authorization` without `Bearer`. Check the JSON `code`. For `401`, check whether the key expired, was paused, rotated or revoked. For `403`, use **Admin → API Keys → Permission check** to check the [HTTP method and path](../api/api-doc#api-key-scopes). If it passes, read `message` and check site settings, role restrictions and the target of the operation.

## External messages never arrive

Send a test message from an external provider to a real, unexpired mailbox. Check MX/TXT, Email Routing and the [matching rule](./mail) for the mail domain. Enabled named rules take precedence over the apex Catch-all. Subdomains added under a parent zone require full address rules. Verify the destination Worker, then check the receiving switch and role restrictions. The website and email suffix are independent.

## A blank admin page or update notice after deployment {#assets}

Save unfinished work and select **Reload page**. If pages such as All Mail still fail to open, check that the frontend and Worker were deployed together. For older `wrangler.local.toml` files, [update static asset handling](./cli#assets) so missing scripts do not return the home page HTML.

## Why is a deleted message missing from Trash? {#trash}

Check for `email:delete`, clear any [Trash filters](./workbench#trash) and verify that the original mailbox is active. Older messages marked deleted before the upgrade do not appear in Trash. Expired messages, mail from expired temporary addresses and mail [purged by an admin](./admin#cleanup) cannot be restored from Trash.

## Historical mail disappeared after updating

Stop new writes and compare the live D1 and KV IDs to the original bindings. An automatically provisioned empty database does not contain old mail. Initialization will not locate or copy it.

## Attachments fail to open

Check whether the original files were stored in S3, R2 or KV. Verify their keys and metadata. D1 attachment records alone are insufficient. See [file migration](./migration#files).

## The agent cannot access a prompt

Use `/en/prompt.md` on the documentation hostname, not the email application. If your agent cannot access URLs, [copy the complete prompt](./agent) instead. Manual selection is available if clipboard access fails.
