# GitHub Actions

The [deployment workflow](https://github.com/james-6-23/k-mail/blob/main/.github/workflows/deploy-cloudflare.yml) checks frontend types and runs both frontend and backend tests before deploying the main application.

## Prepare the repository

1. [Fork K-Mail](https://github.com/james-6-23/k-mail/fork) and enable Actions on your fork.
2. Obtain the Cloudflare account ID. Create a scoped API token with Workers Scripts, KV and D1 edit access and account settings read access. Automatic custom domain configuration also requires zone read, DNS edit and Workers Routes edit permissions on that zone.
3. In GitHub open **Settings → Secrets and variables → Actions → New repository secret**. Add each secret separately.

## Values for a fresh deployment

| Secret | Value |
| --- | --- |
| `CLOUDFLARE_ACCOUNT_ID` | Target account ID |
| `CLOUDFLARE_API_TOKEN` | Scoped token |
| `NAME` | Main Worker name, defaults to `k-mail` |
| `DOMAIN` | JSON array of mail domains, e.g. `["example.com"]` |
| `ADMIN`, `PASSWORD` | Admin address and initial password |
| `JWT_SECRET`, `INIT_SECRET` | Two distinct [random secrets](./deploy#variables) |

For an existing installation read [Migration](./migration) first. Optional overrides:

| Secret | Purpose |
| --- | --- |
| `D1_DATABASE_ID` | Select the correct existing D1 database |
| `KV_NAMESPACE_ID` | Select the existing KV namespace |
| `R2_BUCKET_NAME` | Name of the existing R2 bucket, if used |
| `CUSTOM_DOMAIN` | Web hostname, e.g. `mail.example.com`, without a protocol |
| `EMAIL` | Enable Cloudflare sending. Any nonempty value enables it; remove the secret to disable |
| `CORS_ALLOWED_ORIGINS` | For a separate frontend, list allowed origins separated by commas, e.g. `https://mail.example.com`. Preserve the [passkey origin](./passkeys#login) |
| `ANALYSIS_CACHE` | Set to `true` to cache [Analytics](./admin#analytics) in KV or `false` to disable caching |

::: warning Resource names
When the IDs are omitted, the workflow tries to reuse `NAME`, `NAME-db` and `NAME-kv` before provisioning new resources. Check for name collisions with production.
:::

## Start the workflow

Under **Actions → Deploy K-Mail to Cloudflare Workers**, use **Run workflow**. Review the resource bindings, deployment URL and database step.

The workflow can skip automatic initialization when `INIT_SECRET` or the site URL is missing. If required, [initialize manually](./deploy#init), then set up [Email Routing](./mail).

Future changes matching the workflow paths on `main` in `k-mail` trigger deployment. The sub-server and the [documentation repository](https://github.com/james-6-23/k-mail-docs) deploy separately.
