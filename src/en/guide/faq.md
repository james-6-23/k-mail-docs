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

## External messages never arrive

Use a real, unexpired mailbox. Check MX/TXT, Email Routing, matching rules and the Catch-all destination, then check the receiving switch and role restrictions. The website and email suffix are independent. See [Domains & delivery](./mail).

## Historical mail disappeared after updating

Stop new writes and compare the live D1 and KV IDs to the original bindings. An automatically provisioned empty database does not contain old mail. Initialization will not locate or copy it.

## Attachments fail to open

Check whether the original files were stored in S3, R2 or KV. Verify their keys and metadata. D1 attachment records alone are insufficient. See [file migration](./migration#files).

## The agent cannot access a prompt

Use `/en/prompt.md` on the documentation hostname, not the email application. If your agent cannot access URLs, [copy the complete prompt](./agent) instead. Manual selection is available if clipboard access fails.
