# Wrangler CLI

Run these commands from the root of the `k-mail` application repository. Node.js 24 and pnpm 12 match the CI environment. Skip cloning if you already have the repository.

## Install and authenticate

```sh
git clone https://github.com/james-6-23/k-mail.git
cd k-mail
pnpm install --frozen-lockfile
pnpm --filter mail-worker exec wrangler whoami
```

If needed, run `pnpm --filter mail-worker exec wrangler login` and authorize in your browser. Confirm that Wrangler is using the intended account.

## Select the configuration

New installations use `mail-worker/wrangler.toml`. To customize the Worker name or bind existing resources, make a local copy if you do not have one yet:

```sh
cp -n mail-worker/wrangler.toml mail-worker/wrangler.local.toml
```

Update `name` and the existing binding sections in the copy. Do not add duplicate bindings. If you already have data, [back it up and identify your migration path](./migration) first.

```toml
[[d1_databases]]
binding = "db"
database_name = "your-existing-database-name"
database_id = "your-existing-database-id"

[[kv_namespaces]]
binding = "kv"
id = "your-existing-namespace-id"
```

The local file is ignored by Git. `pnpm run deploy` prefers it. With direct Wrangler commands you need to pass `--config wrangler.local.toml` explicitly.

### Check static assets in older configurations {#assets}

Compare your local file with the current `mail-worker/wrangler.toml`. In the existing `[assets]` section set `not_found_handling = "none"`. Keep `directory`, `binding` and `run_worker_first`. The built `_redirects` file routes `/login` and `/share` to the home page. Retired `/assets/` scripts should return 404. Returning HTML for a missing script can prevent the workbench or admin pages from loading.

## Check and publish

```sh
pnpm --filter mail-web run typecheck
pnpm --filter mail-web run test
pnpm test
pnpm run build
pnpm run deploy
```

The final command builds and publishes the **mail application**, provisioning D1 and KV on first deployment if necessary. To check the config first, run `pnpm --filter mail-worker exec wrangler deploy --dry-run`, adding `--config wrangler.local.toml` if applicable.

## Store secrets

These commands prompt for values. Append `--config wrangler.local.toml` to each if using a local config. Keep existing secrets when updating.

```sh
pnpm --filter mail-worker exec wrangler secret put jwt_secret
pnpm --filter mail-worker exec wrangler secret put init_secret
pnpm --filter mail-worker exec wrangler secret put password
```

Set `admin` and `domain` in the dashboard or edit the `[vars]` section of your local config before deployment:

```toml
[vars]
domain = ["example.com"]
admin = "admin@example.com"
```

Next, [initialize the database](./deploy#init) and [verify delivery](./mail).
