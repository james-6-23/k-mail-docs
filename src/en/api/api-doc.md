---
pageClass: api-reference
description: Call the K-Mail HTTP API with cURL. Sign in, create temporary mailboxes, send and search mail, restore messages, and manage users and registration codes.
---

# API reference

Set `BASE` to the URL of your [K-Mail website](../guide/quick-start), without a trailing slash. Run the **cURL** examples in the same shell. Select the **JSON** tab to see a sample response.

```sh
BASE='https://mail.example.com'
```

::: tip Read your first message
[Sign in](#login) and put `data.token` directly in the `Authorization` header **without a `Bearer` prefix**. Get `data.account.accountId` from [Current user](#profile), [list messages](#email-list) for that mailbox, then [read a message](#email-detail) by its `emailId`.
:::

::: details Headers, parameters and response format
- Use query parameters for `GET` and `DELETE`. Send a JSON body with `Content-Type: application/json` for `POST` and `PUT`.
- Use a login token unless the endpoint specifies another form of authentication or allows anonymous access. Check `permKeys` for the permission listed beside each endpoint. The site administrator has `["*"]`.
- Replace the sample addresses, passwords and IDs. Responses show selected fields. All dates and times are in UTC.
- Check the top-level JSON `code` even when the HTTP status is `200`. A `code` of `200` means success. Read `data` for the result, or check `message` and the [error codes](#errors) on failure.
:::

## Authentication {#auth}

### Sign in {#login}

`POST /api/login` · No login token required

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `email` | string | Yes | Full email address used to sign in |
| `password` | string | Yes | Account password |
| `token` | string | Conditional | Turnstile response if the site requires verification |

<!--@include: @/api/examples.md#login-->

Copy `data.token` from the response into the same shell. The following requests use `$TOKEN`. The `token` field in the login **request** is only for Turnstile.

```sh
TOKEN='YOUR_LOGIN_TOKEN'
```

### Current user {#profile}

`GET /api/my/loginUserInfo`

<!--@include: @/api/examples.md#profile-->

| Field | Meaning |
| --- | --- |
| `userId` | User ID for administration. One user can own several mailboxes |
| `account.accountId` | Primary mailbox ID. Use this ID or [another mailbox ID](#account-list) to read and send mail |
| `type`, `permKeys` | Role ID and granted permissions. The site administrator has `type: 0` |
| `role.availDomain` | Comma-separated domains without `@`. An empty string allows all configured domains |
| `role.accountCount` | Mailbox limit, including the primary address. Users without list permission get the current count in the top-level `accountCount` |
| `role.sendType` | `day` daily quota, `count` total quota, `internal` local mail only, `ban` sending disabled |
| `role.sendCount`, `sendCount` | Sending quota and current usage, respectively. A limit of `0` or `null` means no numerical cap |

### Site settings and verification {#website-config}

`GET /api/setting/websiteConfig` · Login optional

`loginDomains` contains the suffixes shown on the sign-in page. For anonymous requests, `domainList` contains the same suffixes. With a valid login token it includes all configured domains. Role restrictions still apply when adding a mailbox.

<!--@include: @/api/examples.md#website-config-->

`register`, `manyEmail`, `addEmail` and `send` control registration, multiple mailboxes, adding addresses and sending mail. `0` enables a feature and `1` disables it. For registration codes, `regKey` is `0` for required, `1` for disabled or `2` for optional.

Each verification mode below is `0` for always, `1` for never or `2` for a usage threshold. In threshold mode, check the corresponding flag. When verification is required, use `siteKey` to complete Turnstile and pass the result as `token` in the request body.

| Action | Mode | Threshold reached |
| --- | --- | --- |
| Sign in | `loginVerify` | `loginVerifyOpen` |
| Register | `registerVerify` | `regVerifyOpen` |
| Add or generate a mailbox | `addEmailVerify` | `addVerifyOpen` |

### Register {#register}

`POST /api/register` · No login token required

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `email` | string | Yes | Full address on a domain open for registration |
| `password` | string | Yes | 6–30 characters |
| `code` | string | Conditional | [Registration code](#reg-keys), depending on `regKey` |
| `token` | string | Conditional | Turnstile response |

<!--@include: @/api/examples.md#register-->

`regVerifyOpen` reports the registration verification state. [Sign in](#login) separately to get a login token.

### Sign out {#logout}

`DELETE /api/logout` · Ends only the session associated with this login token.

<!--@include: @/api/examples.md#logout-->

## Mailboxes {#accounts}

### List mailboxes {#account-list}

`GET /api/account/list` · `account:query`

Lists your addresses by descending `sort`, then ascending `accountId`. Use `paged=1` to get the current page in `data.list` and check `data.more` for another page. Without `paged`, `data` is an array.

| Query parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `paged` | integer | `0` | Set to `1` for a page object and filtering |
| `size` | integer | `30` | Up to 200 with `paged=1`, otherwise 30 |
| `accountId` | integer | `0` | Last `accountId` on the previous page |
| `lastSort` | integer | — | `sort` from the same row. Send both cursor values together |
| `kind` | string | All | `temp` for temporary or `perm` for permanent |
| `q` | string | — | Fuzzy address search. Add `suggest=1` for a substring match on the address or display name |
| `focus` | integer | — | With `lookup=1`, look up just this ID. The result is still in `list` |

<!--@include: @/api/examples.md#account-list-->

### Add an address {#account-add}

`POST /api/account/add` · `account:add`

Adds a mailbox to your existing user. The site must allow multiple mailboxes and new addresses. Prefix rules, role domains and mailbox quotas apply. An address that is taken or marked as deleted cannot be added again.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `email` | string | Yes | Full address. To add `alex+tag@example.com`, you must own `alex@example.com` |
| `ttlMinutes` | integer | No | Defaults to `0` for a permanent address. Positive values set a lifetime in minutes |
| `token` | string | Conditional | Turnstile response |

<!--@include: @/api/examples.md#account-add-->

When adding, generating or extending an address, use `10` for 10 minutes, `60` for an hour, `1440` for a day or `10080` for a week. Positive values are clamped to 10–43200 minutes. Check `expireTime` for the expiration date; `null` means permanent.

### Generate an address {#account-random}

`POST /api/account/random` · `account:add`

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `domain` | string | Random | For example, `example.com`. If missing or unavailable, K-Mail picks an allowed domain at random |
| `style` | string | `readable` | `readable` for a word combination or `random` for letters and digits |
| `ttlMinutes` | integer | `1440` | Defaults to 24 hours. Use `0` for a permanent address |
| `token` | string | — | Required if Turnstile is active for this request |

<!--@include: @/api/examples.md#account-random-->

### Extend or keep a mailbox {#account-extend}

`PUT /api/account/extend`

Pass `accountId` and `ttlMinutes` as integers. The new lifetime starts **at the time of the request**. Set `ttlMinutes` to `0` to keep the address permanently. The primary mailbox cannot be made temporary.

<!--@include: @/api/examples.md#account-extend-->

### Delete a mailbox {#account-delete}

`DELETE /api/account/delete` · `account:delete`

Requires the integer query parameter `accountId`. The primary mailbox cannot be removed. With synchronized deletion enabled, this permanently removes the mailbox and its messages. Otherwise K-Mail marks the address as deleted. To delete a single message, [move it to Trash](#email-delete).

<!--@include: @/api/examples.md#account-delete-->

For multiple addresses, use `DELETE /api/account/batchDelete?accountIds=43,44`. It processes up to 90 distinct IDs and skips the primary address and mailboxes you do not own. `data.deleted` is the number removed.

## Reading and sending mail {#mail}

### List and search messages {#email-list}

`GET /api/email/list`

Lists received or sent messages. Omit `emailId` on the first request. Keep your filters and sort order and pass the last `emailId` from the previous page as the next cursor.

| Query parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `accountId` | integer | **Required** | [Mailbox ID](#profile), even when querying all mailboxes |
| `type` | integer | `0` | `0` received, `1` sent |
| `allReceive` | integer | Mailbox setting | `0` selected mailbox, `1` all of your mailboxes |
| `size` | integer | `10` | Up to 50 messages per page |
| `emailId` | integer | `0` | Exclusive cursor |
| `timeSort` | integer | `0` | `0` newest first, page toward smaller IDs. `1` oldest first, page toward larger IDs |
| `summary` | integer | `0` | `1` returns previews with `listText` and `attCount`. Overrides `full` |
| `full` | integer | `1` | `1` includes bodies and attachments, `0` returns a compact list |
| `skipMeta` | integer | `0` | `1` skips counts on subsequent pages. `total`, `unreadTotal` and `latestEmail` become `null` |
| `unread` | integer | All | `0` unread, `1` read. Filters rows without changing the counts |
| `quick` | string | — | `unread`, `code` for messages with a verification code, or `attachment` |
| `searchType` | string | — | `advanced`, `subject`, `content`, `sender`, `senderAddress` or `recipientAddress` |
| `text` | string | — | Search text to use with `searchType` |
| `startDate`, `endDate` | string | — | Inclusive range in `YYYY-MM-DD HH:mm:ss` format |

<!--@include: @/api/examples.md#email-list-->

In a message row, `code` is the extracted verification code and `isStar: 1` means starred. Use `latestEmail.emailId` to [fetch new mail](#email-latest), not to page through older messages.

**Advanced search** accepts up to 12 space-separated terms and 512 characters in total. Use `from:`, `to:`, `subject:`, `body:`, `code:`, `is:read`, `is:unread`, `has:code` and `has:attachment`. For date ranges, `after:2026-12-01 before:2027-01-01` includes the first day and excludes the last.

<!--@include: @/api/examples.md#email-search-->

### Message and attachments {#email-detail}

`GET /api/email/detail`

Requires the integer query parameter `emailId`. Returns `content` (HTML), `text` (plain text) and `attList` (attachments). Fetching a message does not mark it as read.

<!--@include: @/api/examples.md#email-detail-->

To fetch just the attachment array, use `GET /api/email/attList?emailId=105`. To download a file, append its `key` to `/oss/` on the main site. For example, `GET /oss/attachments/report.pdf` returns the bytes for `key: "attachments/report.pdf"`.

### Fetch new mail {#email-latest}

`GET /api/email/latest`

Pass `accountId`, the largest `emailId` already processed and the same `allReceive` value used in the list. This returns up to 50 incoming messages with higher IDs. Use `forward=1` for ascending ID order and continue from the last ID until the array is empty. This also handles bursts of more than 50 messages between requests.

<!--@include: @/api/examples.md#email-latest-->

### Mark as read and star {#email-read}

`PUT /api/email/read` · Pass `emailIds` as an array of integers in the request body.

<!--@include: @/api/examples.md#email-read-->

| Action | Endpoint | Parameters and result |
| --- | --- | --- |
| Star | `POST /api/star/add` | JSON `{"emailId":105}`. Returns `data: null` |
| Unstar | `DELETE /api/star/cancel` | Query `emailId=105`. Returns `data: null` |
| Starred messages | `GET /api/star/list` | Pass `summary=1&size=30` for `list` and a first-page `total`. Page with the last `emailId` |

### Send a message {#send}

`POST /api/email/send` · `email:send`

Send from a mailbox you own. The site must allow sending and your role must permit the domain and have enough quota. Delivery is local when every recipient is internal. For external recipients, [configure a sending service](../guide/mail#sending) first.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `accountId` | integer | Yes | Sending mailbox ID |
| `receiveEmail` | string[] | Yes | Recipient addresses. Use an array even for one address |
| `subject` | string | Yes | Message subject |
| `content`, `text` | string | At least one | HTML and plain text bodies, respectively |
| `name` | string | No | Sender name. Defaults to the address prefix |
| `ccEmail`, `bccEmail` | string[] | No | Cc and Bcc addresses also count toward the sending quota |
| `sendType`, `emailId` | string, integer | Conditional | For replies, send `sendType: "reply"` with the original message ID. Omit both for new mail |
| `attachments` | object[] | No | Up to 10 files, plus up to 10 inline images |
| `attachments[].filename` | string | Yes | Attachment filename |
| `attachments[].type` | string | Yes | MIME type, e.g. `text/plain` |
| `attachments[].content` | string | Yes | Base64 file data without a `data:` prefix |
| `manyType` | string | No | `divide` sends separately to each recipient and ignores Cc and Bcc |

<!--@include: @/api/examples.md#send-->

Normal sending returns an **array** of sent messages. External messages can have up to 50 recipients each, including Cc and Bcc. `recipient`, `cc` and `bcc` are JSON strings. `status` is `0` received, `1` sent, `2` delivered, `3` bounced, `4` complaint, `5` delayed, `6` saving, `7` no recipient or `8` failed.

Separate sending returns an object shaped like `{"emails":[],"failedRecipients":[],"error":""}`. Check `failedRecipients` even when `code` is `200` to avoid resending to successful recipients. Resend supports up to 100 recipients in this mode and does not support attachments or inline images.

### Translate a message {#translate}

`POST /api/email/translate`

Available when `translate` is `true` in [site settings](#website-config). Supply `emailId` and a target `lang` of `zh` or `en`. `format` defaults to `text`. Request `html` for paired `segments`. If the service cannot extract paragraphs, it falls back to plain text. Check the returned `format`.

<!--@include: @/api/examples.md#translate-->

## Personal Trash {#trash}

All operations in this section require `email:delete`. Deleting a message moves it to Trash regardless of the synchronized deletion setting. Retention defaults to 30 days. An earlier mailbox expiration takes precedence.

### Move messages to Trash {#email-delete}

`DELETE /api/email/delete`

The required query parameter `emailIds` accepts 1–95 comma-separated positive integer IDs. `moved` contains only messages actually moved. `deletedAt` and `expiresAt` are Unix timestamps in milliseconds.

<!--@include: @/api/examples.md#email-delete-->

Moving a message to Trash again generates a new `trashId`. **Use `trashId`, not `emailId`, to restore or permanently delete it.**

### List and read Trash {#trash-list}

`GET /api/email/trash/list`

| Query parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | integer | `30` | Up to 50 messages |
| `before` | integer | — | When `hasMore` is `true`, pass the last `trashId` on the previous page |
| `accountId` | integer | All | Original mailbox ID |
| `type` | integer | All | `0` received, `1` sent |
| `text` | string | — | Search subject, sender, recipients and body, up to 512 characters |

<!--@include: @/api/examples.md#trash-list-->

Use `GET /api/email/trash/detail?trashId=31` to read the body and attachments. Expired or inaccessible entries return `code: 404`.

### Restore messages {#trash-restore}

`POST /api/email/trash/restore`

Pass `trashIds` as an array of 1–95 integer Trash IDs. `restored` contains the original message IDs that were restored. Timestamps, read status, stars and attachments are preserved.

<!--@include: @/api/examples.md#trash-restore-->

### Delete permanently {#trash-purge}

`POST /api/email/trash/purge`

Pass the same `trashIds` array format. `deleted` contains the message IDs permanently removed. This cannot be undone.

<!--@include: @/api/examples.md#trash-purge-->

### Empty Trash {#trash-empty}

**Step 1**: `GET /api/email/trash/empty/preview` counts entries across all your mailboxes, regardless of list filters. Stop if `count` is `0`.

<!--@include: @/api/examples.md#trash-preview-->

**Step 2**: `POST /api/email/trash/empty`. After checking the count, pass the exact `data.preview` value from step 1. The token is valid for 10 minutes. Each batch permanently deletes up to 95 messages.

<!--@include: @/api/examples.md#trash-empty-->

`deleted` is the number removed in this batch. If `next` is a string, send it as the next `preview` until `next` is `null`.

## Inbox sharing {#shares}

### Create and manage shares {#share-create}

`POST /api/mail-share/create` · `account:share`

Pass `accountId` and a lifetime in `hours` (an integer from 1 to 168). Each user can have up to 10 active links. Guests can only read incoming mail received after the share was created. Links also stop working when a temporary mailbox expires.

<!--@include: @/api/examples.md#share-create-->

`data.token` is returned only at creation. The guest page URL is `https://mail.example.com/share#YOUR_SHARE_TOKEN`. `createdAt` and `expiresAt` are Unix timestamps in milliseconds.

- `GET /api/mail-share/list?accountId=42` lists share IDs, creation times and expiration times without the raw tokens.
- `DELETE /api/mail-share/revoke?shareId=SHARE_ID` revokes the link and returns `data: null`. Both operations require `account:share`.

### Read as a guest {#share-read}

`POST /api/mail-share/read` · No login required. Send the share token in the JSON `token` field.

Returns up to 20 messages per page. For older messages pass `nextCursor` as `before`. To check for new mail, set `after` to the newest known `emailId`.

<!--@include: @/api/examples.md#share-read-->

For the full message, send `token` and `emailId` to `POST /api/mail-share/content`. To translate it, use `POST /api/mail-share/translate` with the additional [translation parameters](#translate) `lang` and `format`.

## Administration: users {#users}

For user, site-wide mail and registration code management, use the `$TOKEN` from [signing in](#login) with an account that has the indicated permissions.

### List users {#user-list}

`GET /api/user/list` · `user:query`

| Query parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `num` | integer | `1` | Page number |
| `size` | integer | `50` | Up to 50 users per page |
| `email` | string | — | Prefix of the sign-in address |
| `timeSort` | integer | `0` | `0` newest first, `1` oldest first |
| `status` | integer | All | `0` active, `1` disabled. Both exclude deleted users |
| `isDel` | integer | All | Use `1` without `status` for deleted users only. `0` alone does not filter |

<!--@include: @/api/examples.md#user-list-->

### Available roles {#roles}

`GET /api/role/selectUse` · Login required

`isDefault: 1` marks the default role. Pass `roleId` as `type` when adding a user, or as `roleId` when creating a registration code.

<!--@include: @/api/examples.md#roles-->

### Add a user {#user-add}

`POST /api/user/add` · `user:add`

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `email` | string | Yes | Full address on a configured domain. Also creates the primary mailbox |
| `password` | string | Yes | At least 6 characters |
| `type` | integer | No | [Role ID](#roles). Omit for the default role |

<!--@include: @/api/examples.md#user-add-->

### Change user status {#user-status}

`PUT /api/user/setStatus` · `user:set-status`

Supply integer `userId` and `status` values. `0` enables the account, `1` disables it. Disabling a user invalidates all of their sessions.

<!--@include: @/api/examples.md#user-status-->

| Other actions | Endpoint | Permission | JSON fields |
| --- | --- | --- | --- |
| Change role | `PUT /api/user/setType` | `user:set-type` | `userId`, `type` |
| Reset password | `PUT /api/user/setPwd` | `user:set-pwd` | `userId`, `password` (at least 6 characters) |
| Reset sending count | `PUT /api/user/resetSendCount` | `user:reset-send` | `userId` |

### Delete users permanently {#user-delete}

`DELETE /api/user/delete` · `user:delete`

The `userIds` query parameter takes one or more comma-separated user IDs. This permanently deletes the users, their mailboxes, messages and third-party sign-in links.

<!--@include: @/api/examples.md#user-delete-->

## Administration: mail {#admin-mail}

### List site-wide mail {#all-email-list}

`GET /api/allEmail/list` · `all-email:query`

Search across users. `userEmail` is the owner’s sign-in address. Use `emailId`, `size`, `timeSort`, `summary`, `full`, `skipMeta` and date filters as in the [personal message list](#email-list). No `accountId` is required.

| Query parameter | Type | Description |
| --- | --- | --- |
| `type` | string | Defaults to `receive`. Also accepts `all`, `unread` (incoming), `send`, `delete` (deleted) and `noone` (unassigned) |
| `detailId` | integer | A specific message ID. Use `type=all&detailId=105` to fetch it in `list` |
| `name`, `subject` | string | Sender name and subject prefixes |
| `userEmail`, `accountEmail` | string | Sign-in address prefix or sending/receiving address prefix |
| `hasCode`, `hasAttachment` | integer | Set to `1` to require a verification code or attachment |
| `searchType`, `text` | string | Search `any`, `subject`, `content`, `sender`, `senderAddress`, `recipientAddress`, `user`, `account` or `code` |
| `textMatch` | string | `include` substring (default), `left` prefix, `eq` exact |

<!--@include: @/api/examples.md#all-email-list-->

### Delete messages by ID {#all-email-delete}

`DELETE /api/allEmail/delete` · `all-email:delete`

Pass the required `emailIds` query parameter as comma-separated message IDs. This permanently removes messages, attachment records, stars and Trash entries. Users cannot restore them.

<!--@include: @/api/examples.md#all-email-delete-->

### Bulk cleanup by filter {#cleanup}

`GET /api/allEmail/batchDelete/preview` · `all-email:delete`

Preview the selection before deleting it permanently. Here `type` is a **text match mode** and must be `eq`, `left` or `include`. Supply at least one nonempty text filter or a complete time range.

| Query parameter | Description |
| --- | --- |
| `sendName`, `subject`, `sendEmail`, `toEmail` | Sender name, subject, sender address and recipient address. All supplied conditions must match |
| `startTime`, `endTime` | Supply both or neither. Use `YYYY-MM-DD HH:mm:ss`, inclusive start and exclusive end |

<!--@include: @/api/examples.md#cleanup-preview-->

`DELETE /api/allEmail/batchDelete` · `all-email:delete`

If `count` is positive and the selection is correct, keep the same filters and append `count`, `maxEmailId` and `preview` from the preview response. The token is valid for 10 minutes. Messages received after the preview are excluded.

<!--@include: @/api/examples.md#cleanup-->

Each batch removes up to 95 messages. If `data.next` is an object, replace `count`, `maxEmailId` and `preview` with its three values and repeat until `next` is `null`.

## Administration: registration codes {#reg-keys}

### List codes {#key-list}

`GET /api/regKey/list` · `reg-key:query`

Use the optional `code` query parameter to filter by prefix. `count` is the number of uses left. Expired codes return `expireTime: null`.

<!--@include: @/api/examples.md#key-list-->

### Create a code {#key-add}

`POST /api/regKey/add` · `reg-key:add`

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `code` | string | Yes | Unique registration code |
| `roleId` | integer | Yes | [Role](#roles) assigned when registering with this code |
| `count` | integer | Yes | Number of permitted uses |
| `expireTime` | string | Yes | Expiration time, e.g. `2030-01-01 00:00:00` |

<!--@include: @/api/examples.md#key-add-->

### Usage history {#key-history}

`GET /api/regKey/history` · `reg-key:query`

Requires the integer query parameter `regKeyId`. Returns addresses and registration times for users who registered with this code.

<!--@include: @/api/examples.md#key-history-->

### Delete codes {#key-delete}

`DELETE /api/regKey/delete` · `reg-key:delete`

Pass the required `regKeyIds` query parameter as comma-separated IDs. Use `DELETE /api/regKey/clearNotUse` to remove all expired or exhausted codes.

<!--@include: @/api/examples.md#key-delete-->

## Server integrations {#public-api}

`/api/public/*` uses a **site-wide token** for querying mail across users and provisioning users. Use a [login token](#login) for ordinary mailbox operations.

### Generate a site token {#public-token}

`POST /api/public/genToken` · Requires the site administrator’s full `email` and `password`

**Generating a token replaces the previous one.** Update any integrations using the old token. Save `data.token` as `$PUBLIC_TOKEN` for the following examples and send it directly in `Authorization`.

<!--@include: @/api/examples.md#public-token-->

```sh
PUBLIC_TOKEN='YOUR_SITE_TOKEN'
```

### Query mail by page {#public-list}

`POST /api/public/emailList` · Site-wide token

Send the following fields in a JSON body. `data` is an array of messages.

| Field | Type | Description |
| --- | --- | --- |
| `num`, `size` | integer | Page number (default `1`) and page size (default `20`) |
| `timeSort` | string | Newest first by default, `asc` for oldest first |
| `type`, `isDel` | integer | `type`: `0` received, `1` sent. `isDel`: `0` active, `1` deleted. Omit to include both |
| `toEmail`, `sendEmail`, `sendName`, `subject`, `content` | string | Recipient, sender address, sender name, subject and HTML body. Uses `LIKE` patterns; use `%keyword%` for a substring |

<!--@include: @/api/examples.md#public-list-->

### Add multiple users {#public-add}

`POST /api/public/addUser` · Site-wide token

Send a `list` of objects, each with a required `email` and optional `password` and `roleName`. A missing or unknown role name selects the default role. If omitted, the password is randomly generated and is not returned.

<!--@include: @/api/examples.md#public-add-->

## Common errors {#errors}

Use `Accept-Language: en` or `Accept-Language: zh` to select the message language. Error responses may omit `data`. For example:

```json
{ "code": 401, "message": "Authentication has expired. Please sign in again" }
```

| `code` | What to check |
| --- | --- |
| `400` | Parameter formats, ID arrays, date ranges or the Turnstile response |
| `401` | Check the token type and header. Sign in again if the session expired |
| `403` | Check `permKeys`, allowed domains, the sending switch and quota |
| `404` | Message unavailable, Trash entry expired or share no longer valid |
| `409` | Missing, expired or mismatched cleanup preview. Request a new preview |
| `429` | Request limit reached. Wait for the interval indicated in `message` |
| `501` | A business rule failed, e.g. the address is already taken. Follow `message` |
| `500`, `502` | Check `message`, main Worker logs, database and KV bindings, and upstream services |
