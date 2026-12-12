<!-- #region api-key-call -->
::: code-group

```sh [cURL]
curl -sS "$BASE/api/my/loginUserInfo" \
  -H "Authorization: $KMAIL_TOKEN"
```

```json [JSON]
{
  "code": 200,
  "message": "success",
  "data": {
    "userId": 1,
    "email": "admin@example.com",
    "type": 0,
    "permKeys": ["my:query"]
  }
}
```

:::
<!-- #endregion api-key-call -->

<!-- #region api-key-routes -->
<div class="api-key-routes">

| Scope | HTTP | Endpoint |
| --- | --- | --- |
| `account:query` | `GET` | [`/api/account/list`](#account-list) |
| `email:query` | `GET` | [`/api/email/list`](#email-list) |
| `email:send` | `POST` | [`/api/email/send`](#send) |
| `account:add` | `POST` | [`/api/account/add`](#account-add) |
| `account:delete` | `DELETE` | [`/api/account/delete`](#account-delete) |
| `email:delete` | `DELETE` | [`/api/email/delete`](#email-delete) |
| `my:query` | `GET` | [`/api/my/loginUserInfo`](#profile) |
| `user:query` | `GET` | [`/api/user/list`](#user-list) |
| `user:add` | `POST` | [`/api/user/add`](#user-add) |
| `user:set-status` | `PUT` | [`/api/user/setStatus`](#user-status) |
| `user:delete` | `DELETE` | [`/api/user/delete`](#user-delete) |
| `all-email:query` | `GET` | [`/api/allEmail/list`](#all-email-list) |
| `all-email:delete` | `DELETE` | [`/api/allEmail/delete`](#all-email-delete) |
| `reg-key:query` | `GET` | [`/api/regKey/list`](#key-list) |
| `reg-key:history` | `GET` | [`/api/regKey/history`](#key-history) |
| `reg-key:add` | `POST` | [`/api/regKey/add`](#key-add) |
| `reg-key:delete` | `DELETE` | [`/api/regKey/delete`](#key-delete) |

</div>
<!-- #endregion api-key-routes -->

<!-- #region login -->
::: code-group

```sh [cURL]
curl -sS -X POST "$BASE/api/login" \
  -H 'Content-Type: application/json' \
  -d '{"email":"alex@example.com","password":"YOUR_PASSWORD"}'
```

```json [JSON]
{
  "code": 200,
  "message": "success",
  "data": { "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." }
}
```

:::
<!-- #endregion login -->

<!-- #region profile -->
::: code-group

```sh [cURL]
curl -sS "$BASE/api/my/loginUserInfo" \
  -H "Authorization: $TOKEN"
```

```json [JSON]
{
  "code": 200,
  "message": "success",
  "data": {
    "userId": 7,
    "email": "alex@example.com",
    "name": "alex",
    "type": 2,
    "sendCount": 3,
    "appearance": null,
    "account": {
      "accountId": 42,
      "email": "alex@example.com",
      "name": "alex",
      "allReceive": 0
    },
    "role": {
      "roleId": 2,
      "name": "Member",
      "availDomain": "example.com",
      "accountCount": 10,
      "sendType": "day",
      "sendCount": 50
    },
    "permKeys": [
      "account:query", "account:add", "account:delete",
      "account:share", "email:send", "email:delete"
    ]
  }
}
```

:::
<!-- #endregion profile -->

<!-- #region appearance -->
```sh
curl -sS -X PUT "$BASE/api/my/appearance?initial=1" \
  -H "Authorization: $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{
    "mode": "system",
    "visualStyle": "liquidGlass",
    "darkColorTheme": "midnight",
    "lightColorTheme": "skyLight",
    "accentColor": "theme",
    "glassIntensity": "balanced",
    "ambientGlow": true,
    "uiDensity": "comfortable",
    "fontScale": "default",
    "readerTheme": "auto"
  }'
```
<!-- #endregion appearance -->

<!-- #region website-config -->
::: code-group

```sh [cURL]
curl -sS "$BASE/api/setting/websiteConfig"
```

```json [JSON]
{
  "code": 200,
  "message": "success",
  "data": {
    "domainList": ["@example.com"],
    "loginDomains": ["@example.com"],
    "register": 0,
    "passwordLogin": 0,
    "passkeyLogin": 0,
    "passkeyRegister": 0,
    "passkeyMax": 10,
    "regKey": 2,
    "manyEmail": 0,
    "addEmail": 0,
    "send": 0,
    "loginVerify": 1,
    "loginVerifyOpen": false,
    "registerVerify": 1,
    "regVerifyOpen": false,
    "addEmailVerify": 1,
    "addVerifyOpen": false,
    "siteKey": null,
    "trashRetentionDays": 30,
    "translate": true
  }
}
```

:::
<!-- #endregion website-config -->

<!-- #region register -->
::: code-group

```sh [cURL]
curl -sS -X POST "$BASE/api/register" \
  -H 'Content-Type: application/json' \
  -d '{
    "email": "dev@example.com",
    "password": "YOUR_PASSWORD",
    "code": "TEAM2030"
  }'
```

```json [JSON]
{ "code": 200, "message": "success", "data": { "regVerifyOpen": false } }
```

:::
<!-- #endregion register -->

<!-- #region logout -->
::: code-group

```sh [cURL]
curl -sS -X DELETE "$BASE/api/logout" \
  -H "Authorization: $TOKEN"
```

```json [JSON]
{ "code": 200, "message": "success", "data": null }
```

:::
<!-- #endregion logout -->

<!-- #region account-list -->
::: code-group

```sh [cURL]
curl -sS "$BASE/api/account/list?paged=1&size=20" \
  -H "Authorization: $TOKEN"
```

```json [JSON]
{
  "code": 200,
  "message": "success",
  "data": {
    "list": [
      {
        "accountId": 42,
        "userId": 7,
        "email": "alex@example.com",
        "name": "alex",
        "allReceive": 0,
        "sort": 0,
        "isTemp": 0,
        "expireTime": null
      }
    ],
    "more": false
  }
}
```

:::
<!-- #endregion account-list -->

<!-- #region account-add -->
::: code-group

```sh [cURL]
curl -sS -X POST "$BASE/api/account/add" \
  -H "Authorization: $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"email":"reports@example.com","ttlMinutes":0}'
```

```json [JSON]
{
  "code": 200,
  "message": "success",
  "data": {
    "accountId": 43,
    "email": "reports@example.com",
    "name": "reports",
    "userId": 7,
    "isTemp": 0,
    "expireTime": null,
    "addVerifyOpen": false
  }
}
```

:::
<!-- #endregion account-add -->

<!-- #region account-random -->
::: code-group

```sh [cURL]
curl -sS -X POST "$BASE/api/account/random" \
  -H "Authorization: $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"domain":"example.com","style":"readable","ttlMinutes":60}'
```

```json [JSON]
{
  "code": 200,
  "message": "success",
  "data": {
    "accountId": 44,
    "email": "swift-fox-027@example.com",
    "isTemp": 1,
    "createTime": "2026-12-13 10:00:00",
    "expireTime": "2026-12-13 11:00:00",
    "addVerifyOpen": false
  }
}
```

:::
<!-- #endregion account-random -->

<!-- #region account-extend -->
::: code-group

```sh [cURL]
curl -sS -X PUT "$BASE/api/account/extend" \
  -H "Authorization: $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"accountId":44,"ttlMinutes":0}'
```

```json [JSON]
{
  "code": 200,
  "message": "success",
  "data": {
    "accountId": 44,
    "email": "swift-fox-027@example.com",
    "isTemp": 0,
    "expireTime": null
  }
}
```

:::
<!-- #endregion account-extend -->

<!-- #region account-delete -->
::: code-group

```sh [cURL]
curl -sS -X DELETE "$BASE/api/account/delete?accountId=44" \
  -H "Authorization: $TOKEN"
```

```json [JSON]
{ "code": 200, "message": "success", "data": null }
```

:::
<!-- #endregion account-delete -->

<!-- #region email-list -->
::: code-group

```sh [cURL]
curl -sS "$BASE/api/email/list?accountId=42&allReceive=0&summary=1" \
  -H "Authorization: $TOKEN"
```

```json [JSON]
{
  "code": 200,
  "message": "success",
  "data": {
    "total": 1,
    "unreadTotal": 1,
    "latestEmail": { "emailId": 105, "accountId": 42, "userId": 7 },
    "list": [
      {
        "emailId": 105,
        "accountId": 42,
        "sendEmail": "sam@example.org",
        "name": "Sam",
        "toEmail": "alex@example.com",
        "subject": "Weekly report",
        "code": "",
        "actionLink": null,
        "type": 0,
        "status": 0,
        "unread": 0,
        "isStar": 0,
        "summaryOnly": true,
        "listText": "See the attached report.",
        "attCount": 1,
        "createTime": "2026-12-13 09:15:00"
      }
    ]
  }
}
```

:::
<!-- #endregion email-list -->

<!-- #region email-search -->
```sh
curl -sS -G "$BASE/api/email/list" \
  -H "Authorization: $TOKEN" \
  -d 'accountId=42&summary=1&searchType=advanced' \
  --data-urlencode 'text=subject:"Weekly report" has:attachment'
```
<!-- #endregion email-search -->

<!-- #region email-detail -->
::: code-group

```sh [cURL]
curl -sS "$BASE/api/email/detail?emailId=105" \
  -H "Authorization: $TOKEN"
```

```json [JSON]
{
  "code": 200,
  "message": "success",
  "data": {
    "emailId": 105,
    "accountId": 42,
    "sendEmail": "sam@example.org",
    "toEmail": "alex@example.com",
    "subject": "Weekly report",
    "content": "<p>See the attached report.</p>",
    "text": "See the attached report.",
    "unread": 0,
    "createTime": "2026-12-13 09:15:00",
    "attList": [
      {
        "attId": 8,
        "filename": "report.pdf",
        "mimeType": "application/pdf",
        "size": 12452,
        "key": "attachments/report.pdf"
      }
    ]
  }
}
```

:::
<!-- #endregion email-detail -->

<!-- #region email-latest -->
::: code-group

```sh [cURL]
curl -sS -G "$BASE/api/email/latest" \
  -H "Authorization: $TOKEN" \
  -d 'accountId=42&allReceive=0&emailId=104&forward=1&summary=1'
```

```json [JSON]
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "emailId": 105,
      "accountId": 42,
      "subject": "Weekly report",
      "summaryOnly": true,
      "listText": "See the attached report.",
      "attCount": 1
    }
  ]
}
```

:::
<!-- #endregion email-latest -->

<!-- #region email-read -->
::: code-group

```sh [cURL]
curl -sS -X PUT "$BASE/api/email/read" \
  -H "Authorization: $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"emailIds":[105]}'
```

```json [JSON]
{ "code": 200, "message": "success", "data": null }
```

:::
<!-- #endregion email-read -->

<!-- #region send -->
::: code-group

```sh [cURL]
curl -sS -X POST "$BASE/api/email/send" \
  -H "Authorization: $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{
    "accountId": 42,
    "receiveEmail": ["reports@example.com"],
    "subject": "Delivery test",
    "content": "<p>Hello</p>",
    "text": "Hello",
    "attachments": [
      {"filename":"note.txt","type":"text/plain","content":"SGVsbG8="}
    ]
  }'
```

```json [JSON]
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "emailId": 106,
      "accountId": 42,
      "sendEmail": "alex@example.com",
      "recipient": "[{\"address\":\"reports@example.com\",\"name\":\"\"}]",
      "subject": "Delivery test",
      "type": 1,
      "status": 1,
      "attList": [
        { "filename": "note.txt", "mimeType": "text/plain", "size": 5 }
      ]
    }
  ]
}
```

:::
<!-- #endregion send -->

<!-- #region translate -->
::: code-group

```sh [cURL]
curl -sS -X POST "$BASE/api/email/translate" \
  -H "Authorization: $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"emailId":105,"lang":"zh","format":"html"}'
```

```json [JSON]
{
  "code": 200,
  "message": "success",
  "data": {
    "format": "html",
    "lang": "zh",
    "subject": "周报",
    "segments": [
      { "src": "See the attached report.", "dst": "请查看附件中的报告。" }
    ],
    "partial": false,
    "truncated": false,
    "cached": true
  }
}
```

:::
<!-- #endregion translate -->

<!-- #region email-delete -->
::: code-group

```sh [cURL]
curl -sS -X DELETE "$BASE/api/email/delete?emailIds=105" \
  -H "Authorization: $TOKEN"
```

```json [JSON]
{
  "code": 200,
  "message": "success",
  "data": {
    "moved": [
      {
        "emailId": 105,
        "trashId": 31,
        "deletedAt": 1797156000000,
        "expiresAt": 1799748000000
      }
    ]
  }
}
```

:::
<!-- #endregion email-delete -->

<!-- #region trash-list -->
::: code-group

```sh [cURL]
curl -sS "$BASE/api/email/trash/list?accountId=42&size=10" \
  -H "Authorization: $TOKEN"
```

```json [JSON]
{
  "code": 200,
  "message": "success",
  "data": {
    "total": 1,
    "hasMore": false,
    "list": [
      {
        "trashId": 31,
        "emailId": 105,
        "accountId": 42,
        "accountEmail": "alex@example.com",
        "subject": "Weekly report",
        "deletedAt": 1797156000000,
        "expiresAt": 1799748000000
      }
    ]
  }
}
```

:::
<!-- #endregion trash-list -->

<!-- #region trash-restore -->
::: code-group

```sh [cURL]
curl -sS -X POST "$BASE/api/email/trash/restore" \
  -H "Authorization: $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"trashIds":[31]}'
```

```json [JSON]
{ "code": 200, "message": "success", "data": { "restored": [105] } }
```

:::
<!-- #endregion trash-restore -->

<!-- #region trash-purge -->
::: code-group

```sh [cURL]
curl -sS -X POST "$BASE/api/email/trash/purge" \
  -H "Authorization: $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"trashIds":[30]}'
```

```json [JSON]
{ "code": 200, "message": "success", "data": { "deleted": [97] } }
```

:::
<!-- #endregion trash-purge -->

<!-- #region trash-preview -->
::: code-group

```sh [cURL]
curl -sS "$BASE/api/email/trash/empty/preview" \
  -H "Authorization: $TOKEN"
```

```json [JSON]
{
  "code": 200,
  "message": "success",
  "data": { "count": 2, "preview": "eyJhbGciOiJIUzI1NiI..." }
}
```

:::
<!-- #endregion trash-preview -->

<!-- #region trash-empty -->
::: code-group

```sh [cURL]
curl -sS -X POST "$BASE/api/email/trash/empty" \
  -H "Authorization: $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"preview":"YOUR_TRASH_PREVIEW"}'
```

```json [JSON]
{ "code": 200, "message": "success", "data": { "deleted": 2, "next": null } }
```

:::
<!-- #endregion trash-empty -->

<!-- #region share-create -->
::: code-group

```sh [cURL]
curl -sS -X POST "$BASE/api/mail-share/create" \
  -H "Authorization: $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"accountId":42,"hours":6}'
```

```json [JSON]
{
  "code": 200,
  "message": "success",
  "data": {
    "shareId": "86f7601b-b86e-432f-952a-20565f068bb1",
    "token": "79f4da07bda6...",
    "createdAt": 1797152400000,
    "expiresAt": 1797174000000
  }
}
```

:::
<!-- #endregion share-create -->

<!-- #region share-read -->
::: code-group

```sh [cURL]
curl -sS -X POST "$BASE/api/mail-share/read" \
  -H 'Content-Type: application/json' \
  -d '{"token":"YOUR_SHARE_TOKEN"}'
```

```json [JSON]
{
  "code": 200,
  "message": "success",
  "data": {
    "email": "alex@example.com",
    "createdAt": 1797152400000,
    "expiresAt": 1797174000000,
    "list": [
      {
        "emailId": 105,
        "sendEmail": "sam@example.org",
        "subject": "Weekly report",
        "listText": "See the attached report."
      }
    ],
    "hasMore": false,
    "nextCursor": null,
    "translate": true
  }
}
```

:::
<!-- #endregion share-read -->

<!-- #region user-list -->
::: code-group

```sh [cURL]
curl -sS "$BASE/api/user/list?email=dev&num=1&size=20" \
  -H "Authorization: $TOKEN"
```

```json [JSON]
{
  "code": 200,
  "message": "success",
  "data": {
    "total": 1,
    "list": [
      {
        "userId": 18,
        "email": "dev@example.com",
        "type": 2,
        "status": 0,
        "isDel": 0,
        "accountCount": 1,
        "receiveEmailCount": 5,
        "sendEmailCount": 2,
        "sendAction": { "hasPerm": true, "sendType": "day", "sendCount": 50 },
        "createTime": "2026-12-12 08:00:00"
      }
    ]
  }
}
```

:::
<!-- #endregion user-list -->

<!-- #region roles -->
::: code-group

```sh [cURL]
curl -sS "$BASE/api/role/selectUse" \
  -H "Authorization: $TOKEN"
```

```json [JSON]
{
  "code": 200,
  "message": "success",
  "data": [
    { "roleId": 1, "name": "User", "isDefault": 1 },
    { "roleId": 2, "name": "Member", "isDefault": 0 }
  ]
}
```

:::
<!-- #endregion roles -->

<!-- #region user-add -->
::: code-group

```sh [cURL]
curl -sS -X POST "$BASE/api/user/add" \
  -H "Authorization: $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"email":"taylor@example.com","password":"NEW_PASSWORD"}'
```

```json [JSON]
{ "code": 200, "message": "success", "data": null }
```

:::
<!-- #endregion user-add -->

<!-- #region user-status -->
::: code-group

```sh [cURL]
curl -sS -X PUT "$BASE/api/user/setStatus" \
  -H "Authorization: $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"userId":18,"status":1}'
```

```json [JSON]
{ "code": 200, "message": "success", "data": null }
```

:::
<!-- #endregion user-status -->

<!-- #region user-delete -->
::: code-group

```sh [cURL]
curl -sS -X DELETE "$BASE/api/user/delete?userIds=18,19" \
  -H "Authorization: $TOKEN"
```

```json [JSON]
{ "code": 200, "message": "success", "data": null }
```

:::
<!-- #endregion user-delete -->

<!-- #region analytics -->
```sh
curl -sS -G "$BASE/api/analysis/echarts" \
  -H "Authorization: $TOKEN" \
  -d 'view=dashboard&range=7' \
  --data-urlencode 'timeZone=Asia/Shanghai'
```
<!-- #endregion analytics -->

<!-- #region all-email-list -->
::: code-group

```sh [cURL]
curl -sS -G "$BASE/api/allEmail/list" \
  -H "Authorization: $TOKEN" \
  -d 'type=receive&hasAttachment=1&summary=1&size=10' \
  --data-urlencode 'q.senderAddress=example.org' \
  --data-urlencode 'q.subject=Weekly report'
```

```json [JSON]
{
  "code": 200,
  "message": "success",
  "data": {
    "total": 1,
    "latestEmail": { "emailId": 105, "accountId": 42, "userId": 7 },
    "list": [
      {
        "emailId": 105,
        "userEmail": "alex@example.com",
        "accountId": 42,
        "sendEmail": "sam@example.org",
        "toEmail": "alex@example.com",
        "subject": "Weekly report",
        "type": 0,
        "status": 0,
        "isDel": 0,
        "summaryOnly": true,
        "listText": "See the attached report.",
        "attCount": 1
      }
    ]
  }
}
```

:::
<!-- #endregion all-email-list -->

<!-- #region all-email-delete -->
::: code-group

```sh [cURL]
curl -sS -X DELETE "$BASE/api/allEmail/delete?emailIds=207,208" \
  -H "Authorization: $TOKEN"
```

```json [JSON]
{ "code": 200, "message": "success", "data": null }
```

:::
<!-- #endregion all-email-delete -->

<!-- #region cleanup-preview -->
::: code-group

```sh [cURL]
curl -sS -G "$BASE/api/allEmail/batchDelete/preview" \
  -H "Authorization: $TOKEN" \
  -d 'type=eq' \
  --data-urlencode 'subject=K-Mail API test' \
  --data-urlencode 'startTime=2026-12-01 00:00:00' \
  --data-urlencode 'endTime=2026-12-02 00:00:00'
```

```json [JSON]
{
  "code": 200,
  "message": "success",
  "data": {
    "count": 3,
    "maxEmailId": 95,
    "preview": "eyJhbGciOiJIUzI1NiI..."
  }
}
```

:::
<!-- #endregion cleanup-preview -->

<!-- #region cleanup -->
::: code-group

```sh [cURL]
curl -sS -G -X DELETE "$BASE/api/allEmail/batchDelete" \
  -H "Authorization: $TOKEN" \
  -d 'type=eq' \
  --data-urlencode 'subject=K-Mail API test' \
  --data-urlencode 'startTime=2026-12-01 00:00:00' \
  --data-urlencode 'endTime=2026-12-02 00:00:00' \
  -d 'count=3&maxEmailId=95' \
  --data-urlencode 'preview=YOUR_CLEANUP_PREVIEW'
```

```json [JSON]
{ "code": 200, "message": "success", "data": { "deleted": 3, "next": null } }
```

:::
<!-- #endregion cleanup -->

<!-- #region key-list -->
::: code-group

```sh [cURL]
curl -sS "$BASE/api/regKey/list?code=TEAM" \
  -H "Authorization: $TOKEN"
```

```json [JSON]
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "regKeyId": 5,
      "code": "TEAM2030",
      "count": 4,
      "roleId": 2,
      "roleName": "Member",
      "userId": 1,
      "expireTime": "2030-01-01 00:00:00",
      "createTime": "2026-12-10 08:00:00"
    }
  ]
}
```

:::
<!-- #endregion key-list -->

<!-- #region key-add -->
::: code-group

```sh [cURL]
curl -sS -X POST "$BASE/api/regKey/add" \
  -H "Authorization: $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{
    "code": "TEAM2030",
    "roleId": 2,
    "count": 5,
    "expireTime": "2030-01-01 00:00:00"
  }'
```

```json [JSON]
{ "code": 200, "message": "success", "data": null }
```

:::
<!-- #endregion key-add -->

<!-- #region key-history -->
::: code-group

```sh [cURL]
curl -sS "$BASE/api/regKey/history?regKeyId=5" \
  -H "Authorization: $TOKEN"
```

```json [JSON]
{
  "code": 200,
  "message": "success",
  "data": [
    { "email": "dev@example.com", "createTime": "2026-12-12 08:00:00" }
  ]
}
```

:::
<!-- #endregion key-history -->

<!-- #region key-delete -->
::: code-group

```sh [cURL]
curl -sS -X DELETE "$BASE/api/regKey/delete?regKeyIds=5" \
  -H "Authorization: $TOKEN"
```

```json [JSON]
{ "code": 200, "message": "success", "data": null }
```

:::
<!-- #endregion key-delete -->

<!-- #region public-token -->
::: code-group

```sh [cURL]
curl -sS -X POST "$BASE/api/public/genToken" \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@example.com","password":"ADMIN_PASSWORD"}'
```

```json [JSON]
{
  "code": 200,
  "message": "success",
  "data": { "token": "eb087e29-5ad9-4d24-95b9-902eae730f74" }
}
```

:::
<!-- #endregion public-token -->

<!-- #region public-list -->
::: code-group

```sh [cURL]
curl -sS -X POST "$BASE/api/public/emailList" \
  -H "Authorization: $PUBLIC_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{
    "toEmail": "alex@example.com",
    "subject": "%report%",
    "type": 0,
    "isDel": 0,
    "num": 1,
    "size": 10
  }'
```

```json [JSON]
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "emailId": 105,
      "toEmail": "alex@example.com",
      "sendEmail": "sam@example.org",
      "sendName": "Sam",
      "subject": "Weekly report",
      "text": "See the attached report.",
      "content": "<p>See the attached report.</p>",
      "type": 0,
      "isDel": 0
    }
  ]
}
```

:::
<!-- #endregion public-list -->

<!-- #region public-add -->
::: code-group

```sh [cURL]
curl -sS -X POST "$BASE/api/public/addUser" \
  -H "Authorization: $PUBLIC_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{
    "list": [
      {"email":"maya@example.com","password":"NEW_PASSWORD","roleName":"Member"},
      {"email":"pat@example.com","password":"ANOTHER_PASSWORD"}
    ]
  }'
```

```json [JSON]
{ "code": 200, "message": "success", "data": null }
```

:::
<!-- #endregion public-add -->
