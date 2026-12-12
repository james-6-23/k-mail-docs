---
pageClass: api-reference
description: Call the K-Mail API with scoped API keys, sign in with a password or passkey, and manage mailboxes, messages, users and registration codes.
---

# API reference

Set `BASE` to the URL of your [K-Mail website](../guide/quick-start), without a trailing slash. Run the **cURL** examples in the same shell. Select the **JSON** tab to see a sample response.

```sh
BASE='https://mail.example.com'
```

::: tip Read your first message
Sign in with a [password](#login) or [passkey](#passkeys) and put `data.token` directly in the `Authorization` header **without a `Bearer` prefix**. Get `data.account.accountId` from [Current user](#profile), [list messages](#email-list) for that mailbox, then [read a message](#email-detail) by its `emailId`. For scripts, check the [API key scopes](#api-key-scopes) first.
:::

::: details Headers, parameters and response format
- Use query parameters for `GET` and most `DELETE` requests. Send JSON with `Content-Type: application/json` for `POST`, `PUT` and `DELETE` requests that explicitly require a body.
- `$TOKEN` represents a login session. The permissions beside endpoints correspond to the session’s `permKeys`. The site owner’s session has `["*"]`. Substitute `$KMAIL_TOKEN` only for [authorized endpoints](#api-key-scopes).
- Replace the sample addresses, passwords and IDs. Responses show selected fields. All dates and times are in UTC.
- Check the top-level JSON `code` even when the HTTP status is `200`. A `code` of `200` means success. Read `data` for the result, or check `message` and the [error codes](#errors) on failure.
:::

## Site owner API keys {#api-keys}

1. As the site owner, add a passkey under **Account & security**. If you already have one, follow the [upgrade steps](../guide/passkeys#upgrade) to migrate it or enable sensitive actions. You can use the same passkey for sign-in and API key management.
2. Open **Admin → API Keys → Create key**. Give each application its own key with the necessary permissions and lifetime. Select **Verify and create**. Every creation or rotation requires fresh verification, even after passkey sign-in.
3. K-Mail shows the full `km_` token only once, on creation or rotation. Save it in a secret manager and inject it as `KMAIL_TOKEN` at runtime. Keep passwords, session tokens and API keys out of scripts.

For example, grant only `my:query` to read the current account. Send the raw token in `Authorization` without a `Bearer` prefix. The returned `permKeys` lists only this key’s scopes.

<!--@include: @/api/examples.md#api-key-call-->

Existing API tokens remain valid after the upgrade or sign-out. You can resume a paused key. Revocation is permanent. Rotation invalidates the old token immediately and preserves permissions and expiry. See [Manage API keys](../guide/passkeys#api-keys).

### API key scopes {#api-key-scopes}

Each scope allows exactly one method and path. Selecting all scopes only covers the endpoints listed here. Personal mail operations run as the owner. Access to other users’ messages requires separate site-wide scopes.

**List access can expose message bodies and attachment details.** Both `email:query` and `all-email:query` allow full content by default. The `summary=1` parameter affects only that response. It does not restrict what a key can read. Calling `GET /api/email/detail`, restoring from Trash and managing keys still require a login session.

<!--@include: @/api/examples.md#api-key-routes-->

### Issue and manage tokens in a browser {#api-key-management}

Use the site owner’s own web session. `GET /api/api-key/list` returns metadata and versions. It omits full tokens.

1. Send the action and parameters below to `POST /api/api-key/passkey/options` and complete [WebAuthn verification](#passkeys) in the browser.
2. Submit the same parameters and the new `proof` to the target endpoint. Preserve the values and scope order. Read `data.key` and `data.token` on success.

| `action` | Parameters | Submit after verification |
| --- | --- | --- |
| `create` | `name` (1–40 characters), `scopes` (one or more unique scopes), `days` (7, 30, 90, 365 or 0 for no expiry) | `POST /api/api-key/create` |
| `rotate` | `keyId` and `version` of an active key | `POST /api/api-key/rotate` |

Send `keyId` and `version` with each change. Use `PUT /api/api-key/update` with `name` and `scopes` to edit, or `PUT /api/api-key/setPaused` with a boolean `paused` to pause or resume. Revoke permanently with `DELETE /api/api-key/revoke`, passing `keyId` and `version` as query parameters.

## Authentication {#auth}

### Password sign-in {#login}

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

### Passkey sign-in and verification {#passkeys}

Use WebAuthn in a browser on the site where you registered the passkey. For separate frontend and API origins, add the frontend origin to `cors_allowed_origins`. Each challenge is single-use and expires after two minutes. After sign-in, challenges are also tied to the session and action. Request a fresh challenge after cancellation, timeout or parameter changes.

1. Send `{"userVerification":"preferred"}` to `POST /api/login/passkey/options` without a session or email address. Use the returned `data` as `optionsJSON`.
2. Call `startAuthentication({ optionsJSON })` from `@simplewebauthn/browser`. When the user confirms, use the returned `response` to build `proof` as `{ challenge: optionsJSON.challenge, response }`.
3. Send `{ proof, userVerification: optionsJSON.userVerification }` to `POST /api/login/passkey` and read the session token from `data.token`.

Owners and regular users can both request `preferred` for sign-in. Omitting `userVerification` in both requests defaults to `required`. Registration and passkey approval of sensitive actions always use `required`. Request a challenge and submit the response through the endpoints for that action.

**Managing personal passkeys** requires a session. `GET /api/my/passkey/list` returns `list` and available verification `providers`. Owners also see a `scope` field. An `owner` passkey can approve sensitive actions, `login` is for sign-in only, and `legacy` identifies an old API passkey pending migration.

- To add a passkey, send `name` (1–40 characters) and one identity check to `POST /api/my/passkey/registerOptions`. Regular users can supply their current `password`, a fresh `oauth` authorization (`provider`, `code`, `redirectUri`) for a linked account or `proof` from another passkey. Owners use their current password for initial enrollment and an authorized passkey for subsequent additions.
- Use the returned `data` as `optionsJSON` in `startRegistration({ optionsJSON })`. Build a new `proof` from the registration challenge and response. Submit `{ name, proof }` to `POST /api/my/passkey/register`.
- To confirm with an existing passkey, send `action` and its parameters to `POST /api/my/passkey/options`, then follow step 2 above. Use `add` with `name` or `remove`, `enable` or `migrate` with `passkeyId`. For the last three, submit `passkeyId` and `proof` to `POST /api/my/passkey/{action}`. Owners with only sign-in passkeys must also supply their current `password` the first time they enable one for sensitive actions.
- To rename, submit `passkeyId` and `name` to `POST /api/my/passkey/rename`. Owners must confirm removal with another authorized passkey. Regular users can also confirm removal with their current password or fresh authorization from a linked account.
- For `oauth`, use a linked `provider` of `github`, `google` or `linuxdo`. Set `redirectUri` to the current frontend origin followed by `/login`.

To change a password, send a new `password` of at least six characters to `PUT /api/my/resetPassword`. Regular users must also supply exactly one of `currentPassword`, `oauth` or a `proof` for the `password` action. Owners must supply `currentPassword` and, once enrolled, the corresponding `proof`. To delete the owner account, request a `deleteAccount` challenge and send `{ proof }` in the JSON body of `DELETE /api/my/delete`.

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
| `appearance` | Saved [appearance preferences](../guide/workbench#appearance), or `null` before the first save. Omitted on read failure or when using an API key |

### Sync appearance {#appearance}

`PUT /api/my/appearance` · Login session only

Send all 10 fields directly in the request body. See [valid appearance options](https://github.com/james-6-23/k-mail/blob/main/shared/appearance.mts). The response contains the saved object in `data`. Use `?initial=1` to import local settings only if none exist. Otherwise the server returns the existing preferences. If [Current user](#profile) omits `appearance`, avoid overwriting saved settings with local defaults.

<!--@include: @/api/examples.md#appearance-->

### Site settings and verification {#website-config}

`GET /api/setting/websiteConfig` · Login optional

`loginDomains` contains the [sign-in page suffixes](../guide/mail#login-domains), or an empty array when hidden. For anonymous requests, `domainList` contains the same suffixes. With a valid login token it includes all configured domains. [Role restrictions](../guide/mail#roles) still apply when adding a mailbox.

<!--@include: @/api/examples.md#website-config-->

`register`, `manyEmail`, `addEmail` and `send` control registration, multiple mailboxes, adding addresses and sending mail. `0` enables a feature and `1` disables it. For registration codes, `regKey` is `0` for required, `1` for disabled or `2` for optional.

| [Sign-in setting](../guide/passkeys#settings) | Controls | Default |
| --- | --- | --- |
| `passkeyLogin` | Passkey sign-in | `0` enabled |
| `passkeyRegister` | Passkey enrollment for regular users | `0` enabled |
| `passkeyMax` | Passkeys per account, 1–20 | `10` |
| `passwordLogin` | Password sign-in, password registration and `POST /api/user/add` | `0` enabled |

Set a switch to `1` to disable it. Disabling passkey sign-in or enrollment leaves verification for sensitive owner actions in place. Before disabling passwords, the owner must sign in with a passkey on this site. Keep both passkey switches enabled and ensure other accounts have an alternative sign-in method. Request [verification](#passkeys) for `disablePassword` and send only `{ passwordLogin: 1, proof }` to `PUT /api/setting/set`.

Each verification mode below is `0` for always, `1` for never or `2` for a usage threshold. In threshold mode, check the corresponding flag. When verification is required, use `siteKey` to complete Turnstile and pass the result as `token` in the request body.

| Action | Mode | Threshold reached |
| --- | --- | --- |
| Password sign-in | `loginVerify` | `loginVerifyOpen` |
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

### Pin or unpin mailboxes {#account-pin}

`PUT /api/account/setAsTop` · Login session only

Send `{"accountId":43}` to pin one secondary address or `{"accountIds":[43,44]}` to pin several. Unpin one at a time with `{"accountId":43,"pinned":false}`. The primary address stays first. Addresses pinned together are sorted by ascending `accountId`.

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

Incoming previews (`summary=1`) also contain an `actionLink`. It is `null` when no link is recognized. Otherwise it contains `url`, `hostname` and `kind` (`verify`, `login`, `reset`, `invite` or `security`). A message can have [both a link and a code](../guide/workbench#notifications).

**Advanced search** accepts up to 12 space-separated terms and 512 characters in total. Use `from:`, `to:`, `subject:`, `body:`, `code:`, `is:read`, `is:unread`, `has:code` and `has:attachment`. For date ranges, `after:2026-12-01 before:2027-01-01` includes the first day and excludes the last.

<!--@include: @/api/examples.md#email-search-->

To group mail by sender, call `GET /api/email/senders?accountId=42&allReceive=0` with a login session. The response lists up to 300 groups by descending message count. Pass the selected group’s `name` and `domain` together as `senderName` and `senderDomain` to filter the message list by that exact group.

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

Available when [translation is enabled](../guide/admin#translate) and site settings return `translate: true`. Supply `emailId` and a target `lang` of `zh` or `en`. For site-wide mail, use `POST /api/allEmail/translate` with a login session that has `all-email:query`.

- `format` defaults to `text` and returns `text`. When requesting `html`, render according to the returned `format`. An `html` response contains `segments` with source `src` and translation `dst`. If `partial: true`, keep the original for missing paragraphs. Partial results are not cached.
- If no paragraphs can be extracted, the service translates plain text directly. If every paragraph fails and plain text succeeds, the response includes `fallback: true` and leaves the HTML cache intact. A `truncated: true` response covers only part of the message.
- Cache hits (`cached: true`) do not count against the daily limit. Only the owner can see `provider` and the main `model`. Cached translations may return their original model name. Older entries may omit it.

<!--@include: @/api/examples.md#translate-->

## Personal Trash {#trash}

All operations in this section require `email:delete`. For API keys, that scope only allows moving mail to Trash. All `/api/email/trash/*` endpoints require a login session.

Deleting a message moves it to Trash regardless of the synchronized deletion setting. The [retention setting](../guide/admin#retention) `trashRetentionDays` defaults to 30 days and accepts 1–3650. Each move sets an expiration date. An earlier mailbox expiration takes precedence.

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

To manage users, site-wide mail and registration codes, use a session with the indicated permissions or a site owner API key for [authorized endpoints](#api-key-scopes).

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
| `type` | integer | No | [Role ID](#roles). Omit for the default role. API keys must omit this field |

<!--@include: @/api/examples.md#user-add-->

### Change user status {#user-status}

`PUT /api/user/setStatus` · `user:set-status`

Supply integer `userId` and `status` values. `0` enables the account, `1` disables it. Disabling a user invalidates all of their sessions. API keys cannot change the owner’s status.

<!--@include: @/api/examples.md#user-status-->

| Other actions | Endpoint | Permission | JSON fields |
| --- | --- | --- | --- |
| Change role | `PUT /api/user/setType` | `user:set-type` | `userId`, `type` |
| Reset password | `PUT /api/user/setPwd` | `user:set-pwd` | `userId`, `password` (at least 6 characters) |
| Reset sending count | `PUT /api/user/resetSendCount` | `user:reset-send` | `userId` |

### Delete users permanently {#user-delete}

`DELETE /api/user/delete` · `user:delete`

The `userIds` query parameter takes one or more comma-separated user IDs. This permanently deletes the users, their mailboxes, messages and third-party sign-in links. The list must exclude the site owner.

<!--@include: @/api/examples.md#user-delete-->

## Site administration {#settings}

Use a login session to read `GET /api/setting/query` (`setting:query`) and update via `PUT /api/setting/set` (`setting:set`). Send each setting as a separate JSON request. Avoid sending the entire settings response back. See [sign-in settings](#website-config) to change login methods.

- [Choose sign-in domains](../guide/mail#login-domains) with `{"loginDomains":["@example.com","@example.org"]}`. The first valid domain is the default. Send `{"loginDomains":null}` for all domains or `{"loginDomain":1}` to hide the list.
- [Set Trash retention](../guide/admin#retention) with `{"trashRetentionDays":30}`. Choose an integer from 1 to 3650. The new value applies to future moves to Trash.
- [Configure Sendflare](../guide/mail#sending) with `{"sendflareTokens":{"example.com":"YOUR_SENDFLARE_TOKEN"}}` for a configured domain. An empty string removes that domain’s token. Never submit a masked value.

## Administration: mail {#admin-mail}

### Analytics {#analytics}

`GET /api/analysis/echarts` · Login session with `analysis:query`

- Supply `view=dashboard`, `range` (`today`, `24h`, `7`, `15`, `30` or `90`) and `timeZone` (e.g. `Asia/Shanghai`). Compare `summary` with `previous` and `series` with `prior` for the [two periods](../guide/admin#analytics). Read `domains` for receiving domains and `delivery` for delivery results. Use `refresh=1` to recalculate.
- To get a single domain’s trend, keep the same time zone and range. Set `view=domain` and pass `domain` and `at` (the snapshot’s `generatedAt` in milliseconds, within 24 hours). The returned array contains incoming mail counts for the intervals in `series`.

<!--@include: @/api/examples.md#analytics-->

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

Combine different `searchType` fields with `q.<field>`. All conditions must match and share one `textMatch` mode. For the same field, `searchType` and `text` take precedence. The `any` field checks the subject, sender name, addresses and code. Select `content` explicitly to search bodies.

<!--@include: @/api/examples.md#all-email-list-->

To fetch new site-wide mail, call `GET /api/allEmail/latest?emailId=104&forward=1&summary=1` with a login session that has `all-email:query`. This returns up to 50 newer incoming messages in ascending ID order. List filters do not carry over.

### Delete messages by ID {#all-email-delete}

`DELETE /api/allEmail/delete` · `all-email:delete`

Pass the required `emailIds` query parameter as comma-separated message IDs. This permanently removes messages, attachment records, stars and Trash entries. Users cannot restore them.

<!--@include: @/api/examples.md#all-email-delete-->

### Bulk cleanup by filter {#cleanup}

`GET /api/allEmail/batchDelete/preview` · `all-email:delete`

A login session is required to [preview and run cleanup](../guide/admin#cleanup). An API key with the same scope can only delete by ID. Here `type` is a **text match mode** and must be `eq`, `left` or `include`. Supply at least one nonempty text filter or a complete time range.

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

`GET /api/regKey/history` · Sessions require `reg-key:query`. API keys require `reg-key:history`.

Requires the integer query parameter `regKeyId`. Returns addresses and registration times for users who registered with this code.

<!--@include: @/api/examples.md#key-history-->

### Delete codes {#key-delete}

`DELETE /api/regKey/delete` · `reg-key:delete`

Pass the required `regKeyIds` query parameter as comma-separated IDs. Use `DELETE /api/regKey/clearNotUse` to remove all expired or exhausted codes.

<!--@include: @/api/examples.md#key-delete-->

## Server integrations {#public-api}

`/api/public/*` uses a separate **site-wide token** (`$PUBLIC_TOKEN`) for querying mail across users and provisioning users. For new scripts, first check whether a [scoped API key](#api-keys) covers the required endpoints.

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
| `401` | Check the header. Sign in again if the session expired. Check whether the API key was paused, expired, rotated or revoked |
| `403` | Check session permissions or the key’s method and path, site switches, domains and quotas. Retry passkey verification on the original site |
| `404` | Message unavailable, Trash entry expired or share no longer valid |
| `409` | Refresh the key version or check sign-in settings and passkey limits. Request a new cleanup preview if stale |
| `410` | `registerOptions`, `register` and `remove` under `/api/api-key/passkey/` have been retired. Use [personal passkeys](#passkeys) |
| `428` | The owner needs an authorized passkey. Add, migrate or enable one under **Account & security** |
| `429` | Request limit reached. Wait for the interval indicated in `message` |
| `501` | A business rule failed, e.g. the address is already taken. Follow `message` |
| `500`, `502` | Check `message`, main Worker logs, database and KV bindings, and upstream services |
