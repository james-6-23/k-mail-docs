# Domains & delivery

If `mail.example.com` is your website and `hello@example.com` is the inbox, configure routing for **`example.com`**.

## Receive mail

1. Under **System Settings → Mail Domains**, confirm the suffix is listed. Edit domains supplied via `domain` on the Worker.
2. Open the domain in Cloudflare and enable **Email → Email Routing**. Follow the prompts for MX and TXT. If another provider already receives mail for this domain, plan the handover before changing MX.
3. Under **Routing rules → Catch-all → Edit**, enable the following rule on each mail domain.

| Field | Value |
| --- | --- |
| Address | Catch-all |
| Action | Send to a Worker |
| Destination | Main Worker `k-mail` or the [receiving sub-server](./sub-worker) for this domain |

Create `hello@example.com` in K-Mail and test from an external provider. Check mailbox expiration, receiving settings, blocklists and the user’s permitted domains. Do not route mail to the `k-mail-docs` documentation Worker.

## Send external messages

| Service | Configuration |
| --- | --- |
| Resend | Verify the sending domain in Resend and add its API key under **System Settings → Mail Engine → Resend Token** |
| Cloudflare Email Sending | Verify and enable a sending domain and configure a `send_email` binding named `email`. In Actions set `EMAIL=true` |

K-Mail prefers `email` if it is bound. `forward` only handles forwarding. Check the sending switch, role permissions and quotas too.

## File storage

**System Settings → Object Storage** shows the current engine. A fully configured S3 store takes precedence over `r2`. Otherwise KV stores files. Changing a binding does not copy old files. See [file migration](./migration#files).

## Integrations

- **OAuth**: set the provider callback to `https://mail.example.com/login` and configure the provider in K-Mail.
- **Turnstile**: allow the site hostname and configure the site and secret keys.
- **Forwarding and push**: test webhook rules with a sample message. Recheck Telegram bot callbacks after hostname changes.
