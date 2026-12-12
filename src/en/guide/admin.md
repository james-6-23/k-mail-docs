---
description: Investigate delivery with Analytics and All Mail, manage cleanup and Trash retention, and configure translation.
---

# Administration

Open **Admin** from the avatar menu at the top right. Your role determines which pages appear. See [domains and roles](./mail#roles) to adjust mailbox domains or sending quotas. Only the site owner can [issue API keys](./passkeys#api-keys).

## Investigate delivery in Analytics {#analytics}

Open **Analytics** (`analysis:query`) and check the time zone and snapshot time. To investigate a drop in incoming mail today, choose **Today** and find the domain under **Receiving domains**. Select **View trend** and check active addresses and the share of messages with codes. With `all-email:query`, click the domain to open [All Mail](#all-mail) with the time range and domain already selected.

| Range | Comparison |
| --- | --- |
| Today | Up to the snapshot time compared with the same period yesterday |
| 24h | Rolling 24 hours compared with the preceding 24 hours |
| 7, 15, 30 or 90 days | Full calendar days through yesterday compared with the preceding period of equal length |

Received mail includes unassigned messages. Sent counts submitted and delivered records, once per message even with multiple recipients. Delivery quality lists bounces, delays, failures and complaints separately. Messages marked deleted still count. Permanent deletion changes historical totals. Select **Refresh** to recalculate.

## Filter All Mail {#all-mail}

1. In **All Mail**, open **Filters** or switch search fields to combine conditions. For example, enter a sender address and subject, then select **Attachment**. Each message must match all conditions.
2. **Contains**, **Starts with** and **Exact** apply to every text filter. General search checks the subject, sender name, addresses and code. Select the body field to search message content.
3. Choose a status and date range. The list includes both local dates and accepts a single start or end date. When you see **Filtered · manual refresh**, select **Refresh** to update the results.

Selection works on desktop and mobile. **Select loaded** covers only the messages already loaded. For lists over 95 messages, the label changes to **Select first 95**. Check the selected count before deleting.

## Permanently remove matching mail {#cleanup}

::: danger Site-wide deletion
Deleting selected mail and running bulk cleanup in **All Mail** require `all-email:delete`. Both permanently remove mail. Users cannot restore it from Trash. To manage your own mail, use [Trash in the workbench](./workbench#trash).
:::

1. Open **Bulk cleanup**. Enter a sender name, subject, sender address, recipient address or date range. The dialog uses its own conditions independently of list selections.
2. All conditions must match. Both local dates are inclusive. Supply both dates or leave both blank.
3. Select **Preview cleanup**. Review the conditions and site-wide count before choosing **Delete permanently**. New mail received after the preview is excluded. If cleanup stops midway, completed deletions stand. Preview the remaining matches again.

Scripts also need to [preview and confirm each batch](../api/api-doc#cleanup). The `all-email:delete` API key scope covers deletion by ID only. Bulk cleanup by filter requires a login session.

## Set Trash retention {#retention}

Under **System Settings → Mail Engine → Trash retention**, choose 1–3650 days. The default is 30 days. Each move to Trash sets an expiration date. Changes apply only to subsequent moves.

- Automatic cleanup by original message date skips Trash. Restored messages become eligible for regular cleanup again.
- Messages become unavailable as soon as they expire. The main Worker removes them in hourly batches. Temporary mailbox expiration, permanent mailbox or account deletion, and admin cleanup can remove messages sooner.
- Synchronized deletion controls mailbox and account removal. Deleting one or more messages in the workbench always moves them to Trash.

## Configure AI translation {#translate}

Under **System Settings → AI Translation**, turn on **Email translation** and make at least one service available. The service processes text from message subjects and bodies. Check that the service is appropriate for your mail before enabling it.

1. Under **Translation service**, add an OpenAI-compatible endpoint with its base URL (for example, `https://api.example.com/v1`), model and provider key if required. K-Mail appends `/chat/completions`. Configure up to 10 services in priority order. A failure can trigger a switch to the next service.
2. To use Workers AI, check the main Worker’s `ai` binding and enable **Fall back to Workers AI**. It can be the only service or the fallback when other services fail.
3. [Translate a test message](./workbench#translate) in a language different from the interface. Only the owner sees the actual model name. Cached translations retain the original model name when recorded. Older entries may omit it.

Daily limits apply per user, or per visitor IP on shared pages. Set the limit to `0` for unlimited use. Owners are exempt and cache hits do not consume quota. Translations are cached for 7 days by default. Under **Translation Cache**, check usage, adjust retention or clear the cache.
