# Cloudflare dashboard

For a new installation, prepare Cloudflare and GitHub accounts and a domain for receiving mail. Already have data? Follow [migration](./migration) or the [Xi-Mail guide](./xi-mail) before creating or binding a database.

## 1. Create the Worker

<a class="deploy-link" href="https://deploy.workers.cloudflare.com/?url=https%3A%2F%2Fgithub.com%2Fjames-6-23%2Fk-mail" target="_blank" rel="noopener noreferrer">Deploy K-Mail to Cloudflare ↗</a>

Use the button and follow the GitHub connection prompts, or create the project manually:

1. [Fork K-Mail](https://github.com/james-6-23/k-mail/fork) and open the [Cloudflare dashboard](https://dash.cloudflare.com/).
2. Go to **Workers & Pages → Create application → Import a repository** and select your fork.
3. Use `k-mail` or another available Worker name. Choose the repository root and keep the default build and deploy commands.
4. Deploy. The root `wrangler.toml` builds the web app and configures its Worker, database and KV namespace.

::: info Which directory?
Use the root of the `k-mail` repository for the mail application. `mail-sub-worker/` receives and buffers messages only. The separate [k-mail-docs repository](https://github.com/james-6-23/k-mail-docs) publishes this static site.
:::

## 2. Configure runtime variables {#variables}

Open the deployed Worker’s **Settings → Variables and Secrets**. Use runtime settings, not build variables.

| Type | Name | Value |
| --- | --- | --- |
| JSON | `domain` | `["example.com"]` or an array of mail domains without `@` |
| Text | `admin` | `admin@example.com`, preferably on a domain you control |
| Secret | `password` | Initial administrator password |
| Secret | `jwt_secret` | A strong random signing key |
| Secret | `init_secret` | A separate random initialization key |

Use a password manager to generate two different secrets, such as 64 random hex characters each. `init_secret` needs at least 32 URL-safe characters, at least 12 distinct, using letters, digits or `._~-`. It must not equal `jwt_secret`. Save and deploy the changes.

## 3. Verify bindings {#bindings}

Check **Bindings** on the Worker. Keep the following binding names even if you use custom resource names.

| Binding | Resource | Purpose |
| --- | --- | --- |
| `db` | D1 | Users, addresses, messages, settings and file references |
| `kv` | KV namespace | Sessions, settings cache and fallback file storage |
| `ws` | Durable Object `MailHub` | Live notifications |
| `assets` | Static Assets | Web interface |
| `r2` | Optional R2 bucket | Files and backgrounds |
| `ai` | Workers AI | Optional [translation service](./admin#translate), usable alongside other providers |

Verify the hourly trigger (`0 * * * *`) for [expired mail cleanup](./admin#retention) and sub-server pulls. Record the actual D1 and KV IDs for future updates. To open the site at `mail.example.com`, use **Settings → Domains & Routes → Add → Custom Domain**.

## 4. Initialize the database {#init}

Use the correct mail application hostname. Substitute your own secret for the placeholder and request the URL once:

```text
https://mail.example.com/api/init/<init_secret>
```

Look for `success`, then sign in with `admin` and `password`. Initialization does not overwrite an existing admin password. The real URL contains a credential; keep it out of screenshots and chat.

This creates or upgrades tables, creates the first admin and refreshes the settings cache. It does **not** copy another database. See [initialization errors](./faq#init) for `403` or `503` responses.

## 5. Connect mail

Follow [Domains & delivery](./mail) and test from an external provider. To have an agent help with a new installation, use this prompt:

<AgentPrompt scope="deploy" />
