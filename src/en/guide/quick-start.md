# Quick start

K-Mail builds on [Cloud Mail](https://github.com/maillab/cloud-mail) and [Xi-Mail](https://github.com/PastKing/xi-mail) and runs on Cloudflare Workers. Use the web inbox to manage permanent and temporary addresses under your own domains.

Have existing mail? Start with [migration](./migration), [Cloud Mail upgrades](./migration#upgrade) or [migration from Xi-Mail](./xi-mail). For a code update on the same deployment, see [updates and rollback](./update).

## Two different addresses

Assume you control `example.com` and use Cloudflare DNS.

| Purpose | Example | Where to set it |
| --- | --- | --- |
| Open the website | `mail.example.com` | Worker → Domains & Routes, or use the initial `workers.dev` address |
| Receive mail | `hello@example.com` | Set `domain` to include `example.com` and enable Email Routing on it |

The website and email suffix can belong to different domains. **A working website does not mean inbound mail is connected.**

## Choose one deployment method

| Method | Best for | Configuration |
| --- | --- | --- |
| [Dashboard](./deploy) | Deploying in a browser | Worker runtime settings |
| [Wrangler CLI](./cli) | Building locally and controlling bindings | `mail-worker/wrangler.local.toml` |
| [GitHub Actions](./actions) | Automated checks, deployment and initialization | Repository secrets |

You can also give the [deployment prompt](./agent) to an AI agent with local access to your project.

## Initialize and sign in

1. Confirm the `db` D1 database, `kv` namespace and `ws` Durable Object bindings and the [five runtime values](./deploy#variables).
2. Unless Actions already did so, [initialize the site](./deploy#init) and check for `success`.
3. Sign in with `admin` and the initial `password`. Initialization creates the admin user and primary mailbox for a fresh installation.

## Test the first delivery

Confirm the suffix under **System Settings → Mail Domains** and [configure Email Routing](./mail) to send mail to the receiving Worker. Use Catch-all at the zone apex or individual address rules for subdomains added under a parent zone.

Create a test mailbox and send it a message with a small attachment from an unrelated external provider. Check that the inbox updates and the attachment opens.

Local delivery between K-Mail addresses does not test public MX records or Cloudflare Email Routing.

## After the first delivery

- Use the [workbench](./workbench) to see all inboxes, combine search terms, translate mail and recover deleted messages.
- Once you have a permanent HTTPS address, [add a passkey](./passkeys#login) under Account & Security. Site owners can also [issue API keys](./passkeys#api-keys) for scripts.
- To send external mail, [configure a provider](./mail#sending). Check receiving domains and delivery status in [Admin](./admin).
