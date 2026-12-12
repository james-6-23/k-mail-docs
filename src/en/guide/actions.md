# GitHub Actions

Run the [deployment workflow](https://github.com/james-6-23/k-mail/blob/main/.github/workflows/deploy-cloudflare.yml) in **your own fork of `k-mail`**. It checks frontend types and runs frontend tests and backend unit tests before deploying the main site. If you already deploy this Worker through the [dashboard](./deploy) or [Wrangler](./cli), choose one deployment method to keep.

To use an agent, share the prompt below along with your fork URL, target branch and Worker name. Enter secrets directly in GitHub.

<AgentPrompt scope="actions" />

## Prepare the repository

1. [Fork K-Mail](https://github.com/james-6-23/k-mail/fork), review `.github/workflows/deploy-cloudflare.yml` on the target branch and enable Actions on your fork.
2. Obtain the Cloudflare account ID. Create a scoped API token with Workers Scripts, KV and D1 edit access and account settings read access. Automatic custom domain configuration also requires zone read, DNS edit and Workers Routes edit permissions on that zone.
3. In your fork, open **Settings → Secrets and variables → Actions → New repository secret**. Add each secret separately. Non-sensitive settings can also use repository variables with the same names. Secrets take priority.

## Values for a fresh deployment

| Secret | Value |
| --- | --- |
| `CLOUDFLARE_ACCOUNT_ID` | Target account ID |
| `CLOUDFLARE_API_TOKEN` | Scoped token |
| `NAME` | Main Worker name, defaults to `k-mail` |
| `DOMAIN` | JSON array of mail domains, e.g. `["example.com"]` |
| `ADMIN`, `PASSWORD` | Admin address and initial password |
| `JWT_SECRET`, `INIT_SECRET` | Two distinct [random secrets](./deploy#variables) |

For an existing site, read [Migration](./migration) and check the original bindings and secrets first. The workflow generates `mail-worker/wrangler-action.toml` and ignores your local `wrangler.local.toml`. Configure the following options as needed.

| Secret | Purpose |
| --- | --- |
| `D1_DATABASE_ID` | Select the correct existing D1 database |
| `KV_NAMESPACE_ID` | Select the existing KV namespace |
| `R2_BUCKET_NAME` | Name of the existing R2 bucket, if used |
| `CUSTOM_DOMAIN` | Web hostname, e.g. `mail.example.com`, without a protocol. Setting it binds the hostname, disables `workers.dev` and uses the hostname for initialization |
| `EMAIL` | Set to `true` for Cloudflare sending. Even `false` enables it. To disable, remove this entry from both secrets and variables |
| `CORS_ALLOWED_ORIGINS` | For a separate frontend, list allowed origins separated by commas, e.g. `https://mail.example.com`. Preserve the [passkey origin](./passkeys#login) |
| `ANALYSIS_CACHE` | Set to `true` to cache [Analytics](./admin#analytics) in KV or `false` to disable caching |
| `PROJECT_LINK` | Set to `true` or `false` to show or hide the project link on the sign-in page |

::: warning Resource names
If IDs are omitted, the workflow picks the first matching D1 database (`NAME` or `NAME-db`) and KV namespace (`NAME` or `NAME-kv`). It creates missing resources. Check for production name collisions on new sites and specify both IDs for existing sites.
:::

## Start the workflow

1. In your fork, open **Actions → Deploy K-Mail to Cloudflare Workers → Run workflow**. Select the branch you reviewed and start one run.
2. Check resource bindings, Worker deployment and secret synchronization in that run. After deployment, the workflow syncs any supplied `JWT_SECRET`, `INIT_SECRET` and `PASSWORD` values. Omitted secrets keep their existing values on the Worker.
3. Check **Initialize / Upgrade Database**. The run can succeed while skipping initialization if `INIT_SECRET` or the site URL is missing. If needed, [initialize the target site manually](./deploy#init), then sign in and [test external delivery](./mail).

Pushes to your fork’s `main` branch trigger deployment when they change `mail-worker/`, `mail-web/`, `shared/`, the root `wrangler.toml` or the workflow itself. The [receiving sub-server](./sub-worker) and the [documentation repository](https://github.com/james-6-23/k-mail-docs) deploy separately.
