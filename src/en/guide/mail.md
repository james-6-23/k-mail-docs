# Domains & delivery

If `mail.example.com` is your website and `hello@example.com` is the inbox, configure routing for **`example.com`**.

## Receive mail

1. Under **System Settings → Mail Domains**, confirm the suffix is listed. Edit domains supplied via `domain` on the Worker.
2. In Cloudflare, open **Compute → Email Service → Email Routing** and select the zone. Review current MX and TXT records and routing destinations. Plan the handover for existing addresses before enabling routing and configuring DNS. Keep rules that are still in use.
3. Under **Routing Rules**, choose the address scope below. Select **Send to a Worker** and point it to the main Worker `k-mail` or the [receiving sub-server](./sub-worker) for that domain. Save and enable the rule.

| Receiving scope | Routing setup |
| --- | --- |
| Random or new addresses at the zone apex `example.com` | Enable **Catch-all**. Enabled [named rules](https://developers.cloudflare.com/email-service/configuration/email-routing-addresses/) take precedence. Only unmatched addresses reach Catch-all |
| Specific addresses only | Create a rule for each full address, such as `hello@example.com`. Keep existing delivery for other addresses |
| A subdomain such as `inbox.example.com` added under its parent zone | [Enable the subdomain](https://developers.cloudflare.com/email-service/configuration/subdomains/), then create a rule for each full address, such as `hello@inbox.example.com`. Catch-all only applies to the zone apex and cannot cover random addresses on these subdomains |

Create `hello@example.com` in K-Mail and test from an external provider. Check mailbox expiration, receiving settings, blocklists and the user’s permitted domains. Do not route mail to the `k-mail-docs` documentation Worker.

For additional domains, set up routing first, then add each domain under **Mail Domains → Domain List** and check its MX status. For a sub-server, edit its `domain` variable and select **Reload domains** under **Receiving Sub-servers** on the main site. Removing a domain in K-Mail preserves existing mailboxes and messages. Update Cloudflare routing separately.

## Sign-in domains {#login-domains}

Under **System Settings → General → Sign-in domains**, configure the dropdown shared by sign-in, sign-up and OAuth linking.

- **All domains** automatically includes new domains. To choose a default, switch to **Selected domains only**, select at least one domain, click **Set as default** and save.
- **Hide sign-in domain** hides the dropdown until you turn it off, preserving your selection. Users can still type full email addresses. Use [role permissions](#roles) to restrict access.

## Role permissions and quotas {#roles}

Under **Admin → Roles**, edit the role’s **Available domains**. An empty selection allows all domains, including future ones. Otherwise domains must match exactly. For example, `example.com` does not include `inbox.example.com`.

Sign-up checks the default role or the role assigned by the registration code. Regular users see only permitted domains when creating mailboxes. Sending and receiving also check these permissions, so review existing addresses before restricting a role.

Open the avatar menu at the top right to see mailbox usage and remaining daily or total sending quota. Each To, Cc and Bcc address counts when the send is recorded, before delivery is confirmed. A message to two recipients with one Cc uses three units.

## Send external messages {#sending}

Enable **Send email** under **System Settings → Mail Engine** and check that the role allows external mail. K-Mail delivers locally if all To, Cc and Bcc addresses use site domains. If any recipient is external, K-Mail picks the first configured provider below for all recipients.

| Service | Configuration |
| --- | --- |
| Sendflare | Verify the sending domain in Sendflare and add a Sendflare token for it under **Delivery Provider Credentials** |
| Cloudflare Email Sending | Verify and enable a sending domain and configure a `send_email` binding named `email`. In Actions set `EMAIL=true`. The `forward` binding only handles forwarding |
| Resend | The Resend token option appears only when `email` is unbound. Verify the sending domain in Resend and add its token under **Delivery Provider Credentials** |

The main site stores Sendflare credentials in the D1 table `sendflare_token`, created on first use. Adding a Sendflare token for `example.com` gives Sendflare priority for `hello@example.com` without changing other domains. Select **View** to replace or delete a domain’s token. K-Mail does not retry failed sends with another provider.

For Sendflare, **Sent** means the provider accepted the message. If acceptance is uncertain, check the provider’s logs before resending. Replies use the sending mailbox as the reply address and may appear in a new thread for the recipient.

For scripts, see the cURL examples for [listing messages](../api/api-doc#email-list) and [sending mail](../api/api-doc#send).

## File storage

**System Settings → Object Storage** shows the current engine. A fully configured S3 store takes precedence over `r2`. Otherwise KV stores files. Changing a binding does not copy old files. See [file migration](./migration#files).

## Integrations

- **OAuth**: set the provider callback to `https://mail.example.com/login` and configure the provider in K-Mail.
- **Turnstile**: allow the site hostname and configure the site and secret keys.
- **Forwarding and push**: test webhook rules with a sample message. Recheck Telegram bot callbacks after hostname changes.
