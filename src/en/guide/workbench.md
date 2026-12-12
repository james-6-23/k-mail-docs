---
description: Organize mailboxes, find codes and action links, combine search filters, translate and recover messages, and sync themes.
---

# Workbench

If you have multiple mailboxes, select **All inboxes** to see incoming mail across your addresses. To search across users, open [All Mail in Admin](./admin#all-mail) with the appropriate permission.

## Organize mailboxes and check quotas {#mailboxes}

- Select **+** in the sidebar to create a custom mailbox on a [domain allowed by your role](./mail#roles). The dice button generates a random address that lasts 24 hours by default.
- Open the avatar menu at the top right to check remaining mailboxes and daily or overall sending limits. **Project docs** opens this documentation.
- Select **Pin to top** or **Unpin mailbox** from a secondary address’s menu. With multiple mailboxes and `account:delete`, choose **Manage**, select several addresses and choose **Pinned**. The primary mailbox comes first outside search results.
- Under **Appearance & Settings → Appearance → Mailbox sidebar layout**, choose **Pinned, two lines** to show names and domains separately. **Compact by domain** puts each address on one line in a collapsible domain group.

## Use codes and action links {#notifications}

Click a new mail notification to read the message. Both the notification and the inbox row can show a verification code and an action link together. The controls appear beside the sender or above the subject on narrow screens.

- Click a code to copy it. A successful copy marks the message as read.
- Links are labeled for sign-in, verification, password reset, invitations or account security. Check the sender and destination domain before opening one. If a long preview misses a link, open the message. The workbench adds links it recognizes in the full message back to the list.

Tabs signed in to the same account in one browser sync read status, stars, deletions and mailbox changes.

## Combine search terms {#search}

Separate terms with spaces and put phrases in double quotes. Search covers messages you have yet to load in the current view. Select **All inboxes** first to search incoming mail across addresses.

| Find | Search |
| --- | --- |
| Unread messages with codes | `is:unread has:code` |
| Attachments from a domain with a phrase in the subject | `from:example.org subject:"weekly report" has:attachment` |
| December mail sent to one address | `to:hello@example.com after:2026-12-01 before:2027-01-01` |
| Read messages mentioning an order number in the body | `body:ORD-1042 is:read` |

Dates use UTC. The `after:` date is inclusive and the `before:` date is exclusive. Use `code:123456` to find a particular code. Searches allow up to 12 terms and 512 characters in total. For scripts, see [List and search messages](../api/api-doc#email-list).

## Read a translation {#translate}

When [translation is enabled](./admin#translate), open a message and choose **Translate**. K-Mail sends text from the subject and body to the configured translation service and translates it into the interface language. If the message appears to be in that language already, the button may be hidden.

For formatted mail, switch between **Translation** and **Side by side**. K-Mail preserves the layout and original links when possible. Untranslated paragraphs stay in their original language. If the layout cannot be matched, check the original links below the plain text translation. Choose **Retry with formatting** when offered. If the message is marked as truncated, read the end of the original.

## Recover deleted messages {#trash}

1. After deleting mail from Inbox, Sent or Starred, select **Undo** within **5 seconds**. You need the `email:delete` permission.
2. If the notice has disappeared, open **Trash**. Filter by mailbox, incoming or outgoing mail, and keyword. Trash covers all your active mailboxes.
3. Select one or more messages and click **Restore**. They return to their original locations with timestamps, read status, stars and attachments intact.

Retention defaults to 30 days. Check the [site policy](./admin#retention) and the expiration shown for each message. An earlier temporary mailbox expiration takes precedence.

::: warning Emptying Trash affects every mailbox
To delete a few messages, select them and choose **Delete forever**. **Empty trash** appears after you clear the filters and deselect all messages. Check the combined count across mailboxes before confirming. Permanently deleted mail and attachments cannot be recovered from Trash.
:::

## Restore appearance on another device {#appearance}

Choose a theme under **Appearance & Settings → Appearance**. K-Mail saves the color mode, light and dark themes, accent, material and intensity, glow, text size, density and reading background to your account. In **System** mode, each device follows its own system settings.

After clearing site data, the sign-in page follows the system until you sign in again and your saved appearance returns. **Mailbox sidebar layout, column widths and drafts stay in the current browser.** If only one device has your old theme, use it for the [first sync after upgrading](./update#data).
