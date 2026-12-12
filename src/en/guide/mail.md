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

## Send external messages {#sending}

| Service | Configuration |
| --- | --- |
| Sendflare | Verify the sending domain in Sendflare and add a Sendflare token for it under **System Settings → Mail Engine → Delivery Provider Credentials** |
| Cloudflare Email Sending | Verify and enable a sending domain and configure a `send_email` binding named `email`. In Actions set `EMAIL=true` |
| Resend | Verify the sending domain in Resend and add a Resend token for it under **System Settings → Mail Engine → Delivery Provider Credentials** |

K-Mail uses Sendflare if configured for the sending domain, then the `email` binding if available, then the domain’s Resend token. It does not retry failed sends with a different provider. `forward` only handles forwarding.

Enable sending and check the role’s external mail permissions and remaining quota. For scripts, see the cURL examples for [listing messages](../api/api-doc#email-list) and [sending mail](../api/api-doc#send).

## File storage

**System Settings → Object Storage** shows the current engine. A fully configured S3 store takes precedence over `r2`. Otherwise KV stores files. Changing a binding does not copy old files. See [file migration](./migration#files).

## Integrations

- **OAuth**: set the provider callback to `https://mail.example.com/login` and configure the provider in K-Mail.
- **Turnstile**: allow the site hostname and configure the site and secret keys.
- **Forwarding and push**: test webhook rules with a sample message. Recheck Telegram bot callbacks after hostname changes.
