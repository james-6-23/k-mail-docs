---
pageClass: api-reference
description: 调用 K-Mail API，使用站长 API 密钥授权脚本，通过密码或 Passkey 登录，管理邮箱、邮件、用户和注册码。
---

# API 文档

将 `BASE` 设为你的 [K-Mail 主站](../guide/quick-start)地址，末尾不加 `/`。在同一终端运行 **cURL** 请求示例，切换到 **JSON** 查看返回示例。

```sh
BASE='https://mail.example.com'
```

::: tip 第一次读取收件箱
用[密码](#login)或 [Passkey](#passkeys) 登录，将 `data.token` 原样放进 `Authorization` 请求头，**不加 `Bearer` 前缀**。从[当前用户](#profile)取得 `data.account.accountId`，用它查[邮件列表](#email-list)，最后用列表中的 `emailId` 读取[邮件详情](#email-detail)。脚本接入请先查[站长 API 密钥的授权范围](#api-key-scopes)。
:::

::: details 请求头、参数与返回格式
- `GET`、`DELETE` 通常用 URL 查询参数。`POST`、`PUT` 和明确要求请求体的 `DELETE` 用 JSON，设置 `Content-Type: application/json`。
- 下文的 `$TOKEN` 表示登录会话。接口旁的权限对应会话的 `permKeys`，站长会话为 `["*"]`。仅在[已授权接口](#api-key-scopes)中可将 `$TOKEN` 替换为 `$KMAIL_TOKEN`。
- 请替换示例地址、密码和 ID。响应只列出常用字段，日期时间均为 UTC。
- 即使 HTTP 状态为 `200`，也要检查 JSON 顶层的 `code`。`code: 200` 表示成功，结果在 `data` 中；失败时查看 `message` 和[错误码](#errors)。
:::

## 站长 API 密钥 {#api-keys}

1. 站长在「账户与安全」中添加通行密钥。已有凭证时按[升级说明](../guide/passkeys#upgrade)验证并迁移或启用敏感操作，无需再为 API 单独绑定。
2. 打开「管理中心 → API 密钥 → 创建密钥」，为每个应用单独选择所需接口和有效期，点击「验证并创建」。即使刚用 Passkey 登录，每次创建或轮换密钥仍须重新验证。
3. 完整的 `km_` Token 仅在创建或轮换时显示一次。将它保存到密钥管理器，运行时注入环境变量 `KMAIL_TOKEN`。请勿将账号密码、会话或密钥写入脚本。

例如，只勾选 `my:query` 后即可查询当前账号。`Authorization` 直接传 Token，不加 `Bearer`。此时 `permKeys` 只列出这把密钥的授权。

<!--@include: @/api/examples.md#api-key-call-->

升级或退出登录不会使已签发的 API Token 失效。停用后可恢复，撤销不可恢复。轮换会立即作废旧 Token，权限和到期日保持不变。详见[密钥管理](../guide/passkeys#api-keys)。

### API 密钥可用接口 {#api-key-scopes}

每项授权只允许表中的方法和路径。全选也不包含未来新增的接口。个人邮箱操作以站长身份执行，访问其他用户的邮件需单独授予全站邮件权限。

**列表权限可以读取正文和附件信息。** `email:query` 和 `all-email:query` 对应的列表默认返回完整内容。`summary=1` 只改变本次响应，不能限制密钥的读取范围。`GET /api/email/detail`、恢复回收站邮件和管理密钥等操作仍需登录会话。

<!--@include: @/api/examples.md#api-key-routes-->

### 在网页中签发和管理 Token {#api-key-management}

仅限站长本人的网页登录会话。`GET /api/api-key/list` 返回密钥信息和版本号，不返回完整 Token。

1. 向 `POST /api/api-key/passkey/options` 提交下表中的操作和参数，在浏览器中完成 [WebAuthn 验证](#passkeys)。
2. 将同一组参数和本次 `proof` 提交到相应接口。保持参数值和权限顺序不变。成功后读取 `data.key` 和 `data.token`。

| `action` | 操作参数 | 验证后提交 |
| --- | --- | --- |
| `create` | `name`（1–40 字符）、`scopes`（至少一项且不重复）、`days`（7、30、90 或 365 天，0 表示长期有效） | `POST /api/api-key/create` |
| `rotate` | 可用密钥的 `keyId`、`version` | `POST /api/api-key/rotate` |

编辑时向 `PUT /api/api-key/update` 传 `keyId`、`version`、`name`、`scopes`。停用或恢复时向 `PUT /api/api-key/setPaused` 传 `keyId`、`version` 和布尔值 `paused`。永久撤销用 `DELETE /api/api-key/revoke`，查询参数为 `keyId`、`version`。

## 登录与会话 {#auth}

### 密码登录 {#login}

`POST /api/login` · 免登录

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `email` | string | 是 | 完整的登录邮箱地址 |
| `password` | string | 是 | 账号密码 |
| `token` | string | 按需 | 站点要求人机验证时，传入本次 Turnstile 验证结果 |

<!--@include: @/api/examples.md#login-->

将响应中的 `data.token` 复制到同一终端，后续示例用 `$TOKEN` 引用它。登录请求体里的 `token` 只用于人机验证。

```sh
TOKEN='YOUR_LOGIN_TOKEN'
```

### Passkey 登录与操作验证 {#passkeys}

请在绑定通行密钥的原站点用浏览器完成 WebAuthn。前后端分离部署时，前端来源须列入 `cors_allowed_origins`。每个挑战有效期为 2 分钟，只能使用一次。登录后的挑战还绑定当前会话和具体操作。取消、超时或修改参数后，重新获取挑战。

1. 免登录调用 `POST /api/login/passkey/options`，提交 `{"userVerification":"preferred"}`，无需邮箱。将返回的 `data` 作为 `optionsJSON`。
2. 网页通过 `@simplewebauthn/browser` 调用 `startAuthentication({ optionsJSON })`，用户确认后得到 `response`。将 `{ challenge: optionsJSON.challenge, response }` 作为 `proof`。
3. 向 `POST /api/login/passkey` 提交 `{ proof, userVerification: optionsJSON.userVerification }`，从 `data.token` 取登录令牌。

站长与普通账号登录都可使用 `preferred`。两次请求都省略 `userVerification` 时，服务端按 `required` 验证。注册通行密钥和用它确认敏感操作始终要求 `required`，须使用对应操作的挑战和提交接口。

**管理个人通行密钥**需要登录会话。`GET /api/my/passkey/list` 返回 `list` 和可用于验证的 `providers`。站长还会看到 `scope`，其中 `owner` 可确认敏感操作，`login` 仅供登录，`legacy` 是待迁移的旧 API 凭证。

- 添加时向 `POST /api/my/passkey/registerOptions` 提交 `name`（1–40 字符）和一种身份证明。普通用户可选当前密码 `password`、已关联账号的新授权 `oauth`（`provider`、`code`、`redirectUri`）或已有通行密钥的 `proof`。站长首次绑定使用当前密码，后续添加使用已授权通行密钥确认。
- 将返回的 `data` 作为 `optionsJSON` 调用 `startRegistration({ optionsJSON })`，用注册结果和本次挑战组成新的 `proof`。向 `POST /api/my/passkey/register` 提交 `{ name, proof }`。
- 需要已有通行密钥确认时，先向 `POST /api/my/passkey/options` 提交 `action` 和对应参数，按上面的第 2 步生成 `proof`。添加用 `add` 和 `name`，移除、启用或迁移分别用 `remove`、`enable`、`migrate` 和 `passkeyId`。后三项向 `POST /api/my/passkey/{action}` 提交 `passkeyId` 和 `proof`。站长仅有登录凭证时，首次启用还要提交当前 `password`。
- 重命名用 `POST /api/my/passkey/rename`，提交 `passkeyId` 和 `name`。移除时，站长须用另一把已授权通行密钥确认。普通用户也可改用当前密码或已关联账号重新授权。
- 使用 `oauth` 时，`provider` 为已关联的 `github`、`google` 或 `linuxdo`，`redirectUri` 为当前前端来源加 `/login`。

修改密码用 `PUT /api/my/resetPassword`，新 `password` 至少 6 个字符。普通用户另传 `currentPassword`、`oauth` 或 `password` 操作的 `proof` 三者之一。站长须提交 `currentPassword`，已有凭证时还要提交该操作的 `proof`。站长注销账号用 `deleteAccount` 挑战，在 `DELETE /api/my/delete` 的 JSON 请求体中提交 `{ proof }`。

### 当前用户 {#profile}

`GET /api/my/loginUserInfo`

<!--@include: @/api/examples.md#profile-->

| 字段 | 用途 |
| --- | --- |
| `userId` | 登录用户 ID，用于管理用户。一个用户可以拥有多个邮箱 |
| `account.accountId` | 主邮箱 ID。收发邮件用这个 ID 或[其他邮箱的 ID](#account-list) |
| `type`、`permKeys` | 角色 ID 和权限列表。站点管理员的 `type` 为 `0` |
| `role.availDomain` | 角色可用域名，逗号分隔，不带 `@`。空字符串表示不限域名 |
| `role.accountCount` | 邮箱数量上限，含主邮箱。无列表权限时，顶层 `accountCount` 是已用数量 |
| `role.sendType` | `day` 每日限额，`count` 总限额，`internal` 仅可站内发信，`ban` 禁止发信 |
| `role.sendCount`、`sendCount` | 前者是发件额度，后者是已用次数。数量上限为 `0` 或 `null` 表示不限数量 |
| `appearance` | 账号保存的[外观设置](../guide/workbench#appearance)。还没保存时为 `null`，读取失败或使用 API 密钥时省略此字段 |

### 同步外观 {#appearance}

`PUT /api/my/appearance` · 仅登录会话

请求体直接传完整的 10 个字段，取值见[外观选项](https://github.com/james-6-23/k-mail/blob/main/shared/appearance.mts)。成功后 `data` 是保存的外观对象。首次导入本机设置时加 `?initial=1`，已有设置时只返回账号中的值。若[当前用户](#profile)响应缺少 `appearance`，不要用本地默认值覆盖。

<!--@include: @/api/examples.md#appearance-->

### 站点配置与人机验证 {#website-config}

`GET /api/setting/websiteConfig` · 可免登录

`loginDomains` 是[登录页展示的后缀](../guide/mail#login-domains)，隐藏时为空数组。匿名请求的 `domainList` 与它相同。携带有效登录令牌时，`domainList` 返回站点全部后缀。添加邮箱还要满足[角色的域名限制](../guide/mail#roles)。

<!--@include: @/api/examples.md#website-config-->

`register`、`manyEmail`、`addEmail`、`send` 分别控制注册、多邮箱、添加邮箱和发信，`0` 开启，`1` 关闭。`regKey` 为 `0` 时注册必须填注册码，`1` 关闭，`2` 选填。

| [登录设置](../guide/passkeys#settings) | 含义 | 默认值 |
| --- | --- | --- |
| `passkeyLogin` | 通行密钥登录 | `0` 开启 |
| `passkeyRegister` | 普通用户添加通行密钥 | `0` 开启 |
| `passkeyMax` | 每个账号的通行密钥上限，取值 1–20 | `10` |
| `passwordLogin` | 密码登录、密码注册及 `POST /api/user/add` | `0` 开启 |

三个开关均用 `1` 关闭。关闭通行密钥登录或添加不会取消站长的敏感操作验证。关闭密码登录前，站长须在本站用 Passkey 成功登录，并确保两个 Passkey 开关开启、其他账号有可用的替代登录方式。用 `disablePassword` 获取[操作验证](#passkeys)，单独向 `PUT /api/setting/set` 提交 `{ passwordLogin: 1, proof }`。

下表的验证模式为 `0` 时每次都要验证，`1` 时无需验证，`2` 时按次数触发。按次数验证时，对应的状态为 `true` 就要用 `siteKey` 完成 Turnstile 验证，并在请求体传入 `token`。

| 操作 | 验证模式 | 当前状态 |
| --- | --- | --- |
| 密码登录 | `loginVerify` | `loginVerifyOpen` |
| 注册 | `registerVerify` | `regVerifyOpen` |
| 添加或随机生成邮箱 | `addEmailVerify` | `addVerifyOpen` |

### 注册账号 {#register}

`POST /api/register` · 免登录

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `email` | string | 是 | 站点允许注册的完整邮箱地址 |
| `password` | string | 是 | 6–30 个字符 |
| `code` | string | 按需 | [注册码](#reg-keys)，由站点的 `regKey` 设置决定 |
| `token` | string | 按需 | Turnstile 验证结果 |

<!--@include: @/api/examples.md#register-->

`regVerifyOpen` 表示注册验证状态。注册成功后需另行[登录](#login)取得令牌。

### 退出登录 {#logout}

`DELETE /api/logout` · 仅注销当前令牌对应的会话。

<!--@include: @/api/examples.md#logout-->

## 邮箱地址 {#accounts}

### 邮箱列表 {#account-list}

`GET /api/account/list` · `account:query`

按 `sort` 降序、`accountId` 升序返回当前用户的邮箱。建议传 `paged=1`，此时 `data.list` 是当前页，`data.more` 表示是否还有下一页。省略 `paged` 时，`data` 直接是数组。

| 查询参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `paged` | integer | `0` | `1` 启用分页对象和以下筛选功能 |
| `size` | integer | `30` | `paged=1` 最多 200 条，否则最多 30 条 |
| `accountId` | integer | `0` | 上一页最后一项的 `accountId` |
| `lastSort` | integer | — | 同一项的 `sort`，翻页时与 `accountId` 一起传 |
| `kind` | string | 全部 | `temp` 临时邮箱，`perm` 永久邮箱 |
| `q` | string | — | 模糊搜索邮箱地址；加 `suggest=1` 时按地址或名称包含的文本匹配 |
| `focus` | integer | — | 配合 `lookup=1` 只查指定邮箱，结果仍在 `list` 中 |

<!--@include: @/api/examples.md#account-list-->

### 置顶与取消置顶 {#account-pin}

`PUT /api/account/setAsTop` · 仅登录会话

置顶一个副邮箱传 `{"accountId":43}`，批量置顶传 `{"accountIds":[43,44]}`。取消置顶须逐个传 `{"accountId":43,"pinned":false}`。主邮箱始终优先，同批邮箱按 `accountId` 升序排列。

### 添加邮箱 {#account-add}

`POST /api/account/add` · `account:add`

在当前账号下添加地址，不创建新用户。站点需开启多邮箱和添加邮箱，地址须符合前缀规则、域名和数量限制。已占用或标记删除的地址不能重复添加。

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `email` | string | 是 | 完整地址。添加 `alex+tag@example.com` 时需已拥有 `alex@example.com` |
| `ttlMinutes` | integer | 否 | 默认 `0`，即永久邮箱。正数表示有效分钟数 |
| `token` | string | 按需 | Turnstile 验证结果 |

<!--@include: @/api/examples.md#account-add-->

添加、随机生成和续期都支持 `ttlMinutes`：`10` 为 10 分钟，`60` 为 1 小时，`1440` 为 1 天，`10080` 为 7 天。正数会限制在 10–43200 分钟内。以 `expireTime` 判断是否到期，`null` 表示永久。

### 随机生成邮箱 {#account-random}

`POST /api/account/random` · `account:add`

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `domain` | string | 随机 | 例如 `example.com`。省略或不可用时从允许的域名中随机选择 |
| `style` | string | `readable` | `readable` 单词组合，`random` 随机字母和数字 |
| `ttlMinutes` | integer | `1440` | 默认保留 24 小时；传 `0` 则永久保留 |
| `token` | string | — | 需要人机验证时必填 |

<!--@include: @/api/examples.md#account-random-->

### 续期或转为永久邮箱 {#account-extend}

`PUT /api/account/extend`

传入自己的 `accountId`（整数）和 `ttlMinutes`（整数）。有效期从**请求时刻**重新计算，传 `0` 转为永久邮箱。主邮箱不能改为临时邮箱。

<!--@include: @/api/examples.md#account-extend-->

### 删除邮箱 {#account-delete}

`DELETE /api/account/delete` · `account:delete`

查询参数 `accountId`（整数）必填，不能删除主邮箱。开启「同步删除」时会永久删除地址及其邮件，否则只标记地址已删除。要删除一封邮件，请用[移入回收站](#email-delete)。

<!--@include: @/api/examples.md#account-delete-->

批量删除用 `DELETE /api/account/batchDelete?accountIds=43,44`，最多处理 90 个不同的 ID，跳过主邮箱和不属于自己的邮箱。`data.deleted` 为实际删除数量。

## 邮件收发 {#mail}

### 邮件列表与搜索 {#email-list}

`GET /api/email/list`

查询当前用户的收件或发件。首次查询省略 `emailId`；翻页时保留筛选和排序参数，将上一页最后一封的 `emailId` 作为游标。

| 查询参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `accountId` | integer | **必填** | [邮箱 ID](#profile)，即使查全部邮箱也要传 |
| `type` | integer | `0` | `0` 收件，`1` 发件 |
| `allReceive` | integer | 邮箱设置 | `0` 仅指定邮箱，`1` 当前用户名下全部邮箱 |
| `size` | integer | `10` | 每页最多 50 封 |
| `emailId` | integer | `0` | 游标，不包含这封邮件 |
| `timeSort` | integer | `0` | `0` 从新到旧，翻页查更小的 ID；`1` 从旧到新，翻页查更大的 ID |
| `summary` | integer | `0` | `1` 返回 `listText`、`attCount` 等摘要，优先于 `full` |
| `full` | integer | `1` | `1` 返回正文和附件列表，`0` 返回简版列表 |
| `skipMeta` | integer | `0` | 翻页时用 `1` 跳过统计，`total`、`unreadTotal`、`latestEmail` 返回 `null` |
| `unread` | integer | 全部 | `0` 未读，`1` 已读。此参数只筛选列表，不改变统计值 |
| `quick` | string | — | `unread` 未读，`code` 有验证码，`attachment` 有附件 |
| `searchType` | string | — | `advanced` 高级搜索，或 `subject`、`content`、`sender`、`senderAddress`、`recipientAddress` |
| `text` | string | — | 与 `searchType` 一起传入的搜索内容 |
| `startDate`、`endDate` | string | — | 收发时间范围，格式 `YYYY-MM-DD HH:mm:ss`，包含两端 |

<!--@include: @/api/examples.md#email-list-->

`list` 中的 `code` 是邮件验证码，`isStar: 1` 表示已加星标。`latestEmail.emailId` 可用于[增量收信](#email-latest)，它和向后翻页用的游标不同。

来信摘要（`summary=1`）还会返回 `actionLink`。未识别时为 `null`，识别时包含 `url`、`hostname` 和 `kind`（`verify`、`login`、`reset`、`invite`、`security`）。[操作链接和验证码](../guide/workbench#notifications)可同时出现。

**高级搜索**允许用空格组合最多 12 个条件，总长最多 512 个字符。支持 `from:`、`to:`、`subject:`、`body:`、`code:`、`is:read`、`is:unread`、`has:code` 和 `has:attachment`。日期用 `after:2026-12-01 before:2027-01-01`，包含起始日，不包含结束日。

<!--@include: @/api/examples.md#email-search-->

**按发件人分组**时，用登录会话请求 `GET /api/email/senders?accountId=42&allReceive=0`，按邮件数量降序返回最多 300 组。把选中组的 `name` 和 `domain` 作为 `senderName`、`senderDomain` 一起传给邮件列表，精确筛选该组。

### 邮件详情与附件 {#email-detail}

`GET /api/email/detail`

查询参数 `emailId`（整数）必填。返回 `content`（HTML）、`text`（纯文本）和 `attList`（附件）。读取详情不会自动标记已读。

<!--@include: @/api/examples.md#email-detail-->

仅查附件可用 `GET /api/email/attList?emailId=105`，`data` 为数组。下载时将返回的 `key` 拼在主站的 `/oss/` 后面，例如 `key` 为 `attachments/report.pdf` 时，请求 `GET /oss/attachments/report.pdf`，直接得到文件内容。

### 增量收信 {#email-latest}

`GET /api/email/latest`

传入 `accountId`、已处理的最大 `emailId`，并沿用列表的 `allReceive`。每次最多返回 50 封 ID 更大的来信。设 `forward=1` 按 ID 升序获取，每次用返回的最后一个 ID 继续，直到数组为空，避免漏掉两次请求之间的大量来信。

<!--@include: @/api/examples.md#email-latest-->

### 标记已读与星标 {#email-read}

`PUT /api/email/read` · 请求体 `emailIds` 为邮件 ID 整数数组。

<!--@include: @/api/examples.md#email-read-->

| 操作 | 接口 | 参数与结果 |
| --- | --- | --- |
| 加星标 | `POST /api/star/add` | JSON `{"emailId":105}`，成功时 `data` 为 `null` |
| 取消星标 | `DELETE /api/star/cancel` | 查询参数 `emailId=105`，成功时 `data` 为 `null` |
| 星标列表 | `GET /api/star/list` | 传 `summary=1&size=30`，返回 `list`，首页含 `total`。翻页用最后的 `emailId` |

### 发送邮件 {#send}

`POST /api/email/send` · `email:send`

用自己的邮箱发信。站点需开启发信，角色允许使用该域名且有足够额度。全部收件人都在站内时本地投递；有站外收件人时需先[配置发信服务](../guide/mail#sending)。

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `accountId` | integer | 是 | 发件邮箱 ID |
| `receiveEmail` | string[] | 是 | 收件地址数组，即使只有一个地址也用数组 |
| `subject` | string | 是 | 邮件主题 |
| `content`、`text` | string | 至少一个 | 分别为 HTML 和纯文本正文 |
| `name` | string | 否 | 发件人名称，默认用邮箱前缀 |
| `ccEmail`、`bccEmail` | string[] | 否 | 抄送、密送地址，也计入发件额度 |
| `sendType`、`emailId` | string、integer | 按需 | 回复时传 `sendType: "reply"` 和原邮件 ID，新邮件省略 |
| `attachments` | object[] | 否 | 最多 10 个附件，另可有 10 张内嵌图片 |
| `attachments[].filename` | string | 是 | 附件文件名 |
| `attachments[].type` | string | 是 | MIME 类型，如 `text/plain` |
| `attachments[].content` | string | 是 | 文件的 Base64 字符串，不带 `data:` 前缀 |
| `manyType` | string | 否 | 传 `divide` 逐个收件人分开发送，忽略抄送和密送 |

<!--@include: @/api/examples.md#send-->

普通发送返回发件记录**数组**。站外邮件每封最多 50 位收件人（含抄送、密送）。发件记录的 `recipient`、`cc`、`bcc` 是 JSON 字符串。`status`：`0` 收件、`1` 已发送、`2` 已送达、`3` 退信、`4` 投诉、`5` 延迟、`6` 保存中、`7` 无人收件、`8` 失败。

分开发送返回对象 `{"emails":[],"failedRecipients":[],"error":""}`。即使 `code` 为 `200`，也要检查 `failedRecipients`，避免向成功的收件人重复发送。Resend 分开发送最多 100 人，且不支持附件和内嵌图片。

### 翻译邮件 {#translate}

`POST /api/email/translate`

[启用翻译](../guide/admin#translate)后，站点配置的 `translate` 为 `true`。传入 `emailId` 和目标语言 `lang`（`zh` 或 `en`）。翻译全站邮件用 `POST /api/allEmail/translate`，需要有 `all-email:query` 权限的登录会话。

- `format` 默认 `text`，返回 `text`。请求 `html` 时按响应的 `format` 渲染。`html` 返回 `segments` 数组，每项含原文 `src` 和译文 `dst`。若 `partial: true`，保留未译段落的原文，此次结果不缓存。
- 无法提取段落时直接返回纯文本。段落全部翻译失败后成功改译纯文本时，返回 `fallback: true`，不会覆盖富文本缓存。`truncated: true` 表示仅翻译了部分内容。
- `cached: true` 不计每日次数。只有站长能看到服务名 `provider` 和主要模型 `model`。缓存可返回生成时记录的模型，旧记录可能缺失。

<!--@include: @/api/examples.md#translate-->

## 个人回收站 {#trash}

以下操作都需要 `email:delete`。API 密钥的这项授权仅允许移入回收站，所有 `/api/email/trash/*` 接口均需登录会话。

个人删除邮件统一移入回收站，不受「同步删除」开关影响。`trashRetentionDays` [默认 30 天，可设为 1–3650 天](../guide/admin#retention)。移入时确定期限，临时邮箱提前到期时以邮箱期限为准。

### 删除邮件（移入回收站） {#email-delete}

`DELETE /api/email/delete`

查询参数 `emailIds` 必填，传 1–95 个正整数 ID，多个用英文逗号分隔。`moved` 只包含实际移入的邮件。`deletedAt` 和 `expiresAt` 为 Unix 毫秒时间戳。

<!--@include: @/api/examples.md#email-delete-->

每次重新移入都会生成新的 `trashId`。**恢复和彻底删除用 `trashId`，不是原来的 `emailId`。**

### 回收站列表与详情 {#trash-list}

`GET /api/email/trash/list`

| 查询参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `size` | integer | `30` | 最多 50 封 |
| `before` | integer | — | `hasMore` 为 `true` 时传上一页最后一项的 `trashId` |
| `accountId` | integer | 全部 | 来源邮箱 ID |
| `type` | integer | 全部 | `0` 收件，`1` 发件 |
| `text` | string | — | 在主题、收发人和正文中查找，最多 512 个字符 |

<!--@include: @/api/examples.md#trash-list-->

用 `GET /api/email/trash/detail?trashId=31` 读取正文与附件。已过期或不可见的记录返回 `code: 404`。

### 恢复邮件 {#trash-restore}

`POST /api/email/trash/restore`

请求体 `trashIds` 为 1–95 个回收记录 ID 组成的整数数组。`restored` 返回实际恢复的邮件 ID，保留原收发时间、已读状态、星标和附件。

<!--@include: @/api/examples.md#trash-restore-->

### 彻底删除邮件 {#trash-purge}

`POST /api/email/trash/purge`

同样传入 `trashIds` 数组。`deleted` 返回实际删除的邮件 ID，删除后无法恢复。

<!--@include: @/api/examples.md#trash-purge-->

### 清空回收站 {#trash-empty}

**第一步**：`GET /api/email/trash/empty/preview` 预览所有邮箱的回收记录，不沿用列表筛选。`count` 为 `0` 时无需继续。

<!--@include: @/api/examples.md#trash-preview-->

**第二步**：`POST /api/email/trash/empty`。核对数量后，将上一步的 `data.preview` 原样传入，凭据有效期 10 分钟。每批永久删除最多 95 封。

<!--@include: @/api/examples.md#trash-empty-->

`deleted` 是本批删除数量。若 `next` 为字符串，把它作为下一次的 `preview`，直到 `next` 为 `null`。

## 限时分享 {#shares}

### 创建和管理分享 {#share-create}

`POST /api/mail-share/create` · `account:share`

传入 `accountId` 和有效小时数 `hours`（1–168 的整数）。每个用户最多有 10 个有效链接。访客只能读取分享创建后的新来信，临时邮箱到期后链接也会失效。

<!--@include: @/api/examples.md#share-create-->

`data.token` 只在创建时返回一次。访客网页地址为 `https://mail.example.com/share#分享令牌`。`createdAt`、`expiresAt` 为 Unix 毫秒时间戳。

- `GET /api/mail-share/list?accountId=42`：列出该邮箱的分享 ID 和起止时间，不返回明文令牌。
- `DELETE /api/mail-share/revoke?shareId=分享ID`：撤销分享，成功时 `data` 为 `null`。两项操作均需 `account:share`。

### 访客读取邮件 {#share-read}

`POST /api/mail-share/read` · 免登录，分享令牌放在 JSON 的 `token` 字段

每页最多 20 封。查询更早的邮件时把 `nextCursor` 作为 `before`；查新邮件时传 `after`，值为已知的最新 `emailId`。

<!--@include: @/api/examples.md#share-read-->

读取正文用 `POST /api/mail-share/content`，传 `token` 和 `emailId`。访客翻译用 `POST /api/mail-share/translate`，另传[翻译参数](#translate) `lang` 和 `format`。

## 管理：用户 {#users}

管理用户、全站邮件和注册码时，可使用有相应权限的登录会话，或在[已授权的接口](#api-key-scopes)使用站长 API 密钥。

### 用户列表 {#user-list}

`GET /api/user/list` · `user:query`

| 查询参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `num` | integer | `1` | 页码 |
| `size` | integer | `50` | 每页最多 50 人 |
| `email` | string | — | 登录邮箱前缀 |
| `timeSort` | integer | `0` | `0` 最新在前，`1` 最早在前 |
| `status` | integer | 全部 | `0` 正常，`1` 禁用。指定任一值只查未删除用户 |
| `isDel` | integer | 全部 | `1` 仅查已注销用户，此时省略 `status`；`0` 不单独筛选 |

<!--@include: @/api/examples.md#user-list-->

### 可选角色 {#roles}

`GET /api/role/selectUse` · 需登录

`isDefault: 1` 是默认角色。创建用户时把 `roleId` 填到 `type`，创建注册码时直接传 `roleId`。

<!--@include: @/api/examples.md#roles-->

### 添加用户 {#user-add}

`POST /api/user/add` · `user:add`

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `email` | string | 是 | 使用已配置域名的完整邮箱地址，同时创建主邮箱 |
| `password` | string | 是 | 至少 6 个字符 |
| `type` | integer | 否 | [角色 ID](#roles)，省略时使用默认角色。使用 API 密钥时必须省略 |

<!--@include: @/api/examples.md#user-add-->

### 修改用户状态 {#user-status}

`PUT /api/user/setStatus` · `user:set-status`

必填 `userId` 和 `status`，均为整数。`0` 启用，`1` 禁用。禁用会使该用户的所有登录会话失效。使用 API 密钥时不能修改站长本人的状态。

<!--@include: @/api/examples.md#user-status-->

| 其他操作 | 接口 | 权限 | JSON 参数 |
| --- | --- | --- | --- |
| 更改角色 | `PUT /api/user/setType` | `user:set-type` | `userId`、`type` |
| 重置密码 | `PUT /api/user/setPwd` | `user:set-pwd` | `userId`、`password`（至少 6 个字符） |
| 重置发信计数 | `PUT /api/user/resetSendCount` | `user:reset-send` | `userId` |

### 永久删除用户 {#user-delete}

`DELETE /api/user/delete` · `user:delete`

必填查询参数 `userIds`，多个用户 ID 用英文逗号分隔。用户、邮箱、邮件及第三方登录绑定会一并永久删除。列表中不能包含站长本人。

<!--@include: @/api/examples.md#user-delete-->

## 管理：站点设置 {#settings}

用登录会话读取 `GET /api/setting/query`（`setting:query`），通过 `PUT /api/setting/set`（`setting:set`）修改。每项设置单独发送 JSON 请求，不要把查询结果整份回传。修改登录方式另见[登录设置](#website-config)。

- [指定登录页域名](../guide/mail#login-domains)时，传 `{"loginDomains":["@example.com","@example.org"]}`，首个有效项为默认值。传 `{"loginDomains":null}` 恢复全部，传 `{"loginDomain":1}` 隐藏列表。
- [设置回收站保留期](../guide/admin#retention)时，传 `{"trashRetentionDays":30}`，天数为 1–3650 的整数，仅影响新移入的邮件。
- [配置 Sendflare](../guide/mail#sending) 时，按域名传 `{"sendflareTokens":{"example.com":"YOUR_SENDFLARE_TOKEN"}}`。域名必须已配置，空字符串会删除对应凭据。不要回传脱敏值。

## 管理：全站邮件 {#admin-mail}

### 数据分析 {#analytics}

`GET /api/analysis/echarts` · 登录会话，`analysis:query`

- 传 `view=dashboard`、`range`（`today`、`24h`、`7`、`15`、`30`、`90`）和 `timeZone`（例如 `Asia/Shanghai`）。`summary` 和 `previous` 是[本期和上期](../guide/admin#analytics)汇总，`series` 和 `prior` 是趋势，`domains` 和 `delivery` 分别是收件域名和投递结果。传 `refresh=1` 可重新计算。
- 查单域名趋势时，保持原时区和范围，改用 `view=domain`，传入 `domain` 和 `at`（快照的 `generatedAt` 毫秒值，限 24 小时内）。返回与 `series` 各时段对应的收信量数组。

<!--@include: @/api/examples.md#analytics-->

### 全站邮件列表 {#all-email-list}

`GET /api/allEmail/list` · `all-email:query`

跨用户查询，行内的 `userEmail` 是所属用户的登录邮箱。`emailId`、`size`、`timeSort`、`summary`、`full`、`skipMeta` 和时间范围与[个人邮件列表](#email-list)用法相同。无需 `accountId`。

| 查询参数 | 类型 | 说明 |
| --- | --- | --- |
| `type` | string | 默认 `receive` 收件；还可传 `all` 全部、`unread` 未读收件、`send` 发件、`delete` 已删除、`noone` 无人收件 |
| `detailId` | integer | 精确查询一封邮件。用 `type=all&detailId=105` 获取详情，结果仍在 `list` 中 |
| `name`、`subject` | string | 发件人名称、主题前缀 |
| `userEmail`、`accountEmail` | string | 用户登录邮箱、收发邮箱地址前缀 |
| `hasCode`、`hasAttachment` | integer | 传 `1` 只看有验证码或有附件的邮件 |
| `searchType`、`text` | string | 按 `any`、`subject`、`content`、`sender`、`senderAddress`、`recipientAddress`、`user`、`account` 或 `code` 搜索 |
| `textMatch` | string | `include` 包含（默认），`left` 前缀，`eq` 完全匹配 |

可用 `q.字段名` 叠加不同的 `searchType` 字段。所有条件同时满足，共用 `textMatch`。同名时优先使用 `searchType` 和 `text`。`any` 搜索主题、发件人名称、收发地址和验证码，查正文请显式指定 `content`。

<!--@include: @/api/examples.md#all-email-list-->

增量查询全站来信用 `GET /api/allEmail/latest?emailId=104&forward=1&summary=1`，须使用有 `all-email:query` 权限的登录会话。按 ID 升序返回最多 50 封较新的来信，不继承列表筛选条件。

### 永久删除指定邮件 {#all-email-delete}

`DELETE /api/allEmail/delete` · `all-email:delete`

必填查询参数 `emailIds`，多个邮件 ID 用英文逗号分隔。直接永久删除邮件及其附件记录、星标和回收记录，用户无法恢复。

<!--@include: @/api/examples.md#all-email-delete-->

### 按条件批量清理 {#cleanup}

`GET /api/allEmail/batchDelete/preview` · `all-email:delete`

仅允许登录会话[预览和执行清理](../guide/admin#cleanup)，API 密钥的同名授权只适用于按 ID 删除。这里的 `type` 是**文本匹配方式**，必须传 `eq`、`left` 或 `include`。至少提供一个非空文本条件或一组时间范围。

| 查询参数 | 说明 |
| --- | --- |
| `sendName`、`subject`、`sendEmail`、`toEmail` | 发件人名称、主题、发件地址、收件地址，多个条件同时满足 |
| `startTime`、`endTime` | 同时填写或同时省略。格式 `YYYY-MM-DD HH:mm:ss`，含起点、不含终点 |

<!--@include: @/api/examples.md#cleanup-preview-->

`DELETE /api/allEmail/batchDelete` · `all-email:delete`

`count` 大于 `0` 且确认要清理时，保留相同的筛选条件，追加预览返回的 `count`、`maxEmailId`、`preview`。凭据有效期 10 分钟，预览后收到的新邮件不在本次清理范围内。

<!--@include: @/api/examples.md#cleanup-->

每批最多 95 封。若 `data.next` 是对象，用它的三个字段替换上批的 `count`、`maxEmailId` 和 `preview` 继续请求，直到 `next` 为 `null`。

## 管理：注册码 {#reg-keys}

### 注册码列表 {#key-list}

`GET /api/regKey/list` · `reg-key:query`

可选查询参数 `code` 按前缀筛选。`count` 为剩余次数，已过期的注册码返回 `expireTime: null`。

<!--@include: @/api/examples.md#key-list-->

### 添加注册码 {#key-add}

`POST /api/regKey/add` · `reg-key:add`

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | string | 是 | 唯一注册码 |
| `roleId` | integer | 是 | 使用该码注册时授予的[角色](#roles) |
| `count` | integer | 是 | 可使用次数 |
| `expireTime` | string | 是 | 过期时间，例如 `2030-01-01 00:00:00` |

<!--@include: @/api/examples.md#key-add-->

### 使用记录 {#key-history}

`GET /api/regKey/history` · 登录会话用 `reg-key:query`，API 密钥用 `reg-key:history`

必填查询参数 `regKeyId`（整数）。返回使用该码注册的用户邮箱和注册时间。

<!--@include: @/api/examples.md#key-history-->

### 删除注册码 {#key-delete}

`DELETE /api/regKey/delete` · `reg-key:delete`

必填查询参数 `regKeyIds`，多个 ID 用英文逗号分隔。批量清除已过期或次数用完的注册码可用 `DELETE /api/regKey/clearNotUse`。

<!--@include: @/api/examples.md#key-delete-->

## 服务端集成 {#public-api}

`/api/public/*` 使用独立的**站点级令牌** `$PUBLIC_TOKEN`，可跨用户查询邮件和创建用户。新脚本建议先确认[按接口授权的 API 密钥](#api-keys)能否满足需求。

### 生成站点令牌 {#public-token}

`POST /api/public/genToken` · 使用站点管理员的完整邮箱 `email` 和密码 `password`

**重新生成会替换原令牌**，使用旧令牌的集成也需要更新。把 `data.token` 保存为下面的 `$PUBLIC_TOKEN`，直接放入 `Authorization` 请求头。

<!--@include: @/api/examples.md#public-token-->

```sh
PUBLIC_TOKEN='YOUR_SITE_TOKEN'
```

### 分页查询邮件 {#public-list}

`POST /api/public/emailList` · 站点级令牌

以下参数均通过 JSON 传入，`data` 直接返回邮件数组。

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `num`、`size` | integer | 页码默认 `1`，每页默认 20 封 |
| `timeSort` | string | 默认从新到旧，`asc` 从旧到新 |
| `type`、`isDel` | integer | `type`：`0` 收件、`1` 发件；`isDel`：`0` 正常、`1` 已删除。省略时不筛选 |
| `toEmail`、`sendEmail`、`sendName`、`subject`、`content` | string | 收件地址、发件地址、发件人名称、主题、HTML 正文。按 `LIKE` 匹配，包含查询用 `%关键词%` |

<!--@include: @/api/examples.md#public-list-->

### 批量添加用户 {#public-add}

`POST /api/public/addUser` · 站点级令牌

请求体 `list` 是用户对象数组。每项必填 `email`，可选 `password` 和 `roleName`。角色名省略或未匹配时使用默认角色。省略密码会生成随机密码，响应不返回密码。

<!--@include: @/api/examples.md#public-add-->

## 常见错误 {#errors}

可用请求头 `Accept-Language: zh` 或 `Accept-Language: en` 选择提示语言。失败响应可能没有 `data`，例如：

```json
{ "code": 401, "message": "身份认证失效,请重新登录" }
```

| `code` | 处理方式 |
| --- | --- |
| `400` | 检查参数格式、ID 数组、时间范围或 Turnstile 验证结果 |
| `401` | 检查请求头。会话过期请重新登录，API 密钥请核对是否已停用、过期、轮换或撤销 |
| `403` | 核对会话权限或密钥授权的方法和路径、站点开关、域名与额度。Passkey 验证失败时回到绑定站点重新验证 |
| `404` | 邮件不可见、回收记录已过期或分享已失效 |
| `409` | 刷新密钥版本或检查登录设置和凭证数量限制。清理预览失效时重新预览 |
| `410` | 旧版 `/api/api-key/passkey/` 下的 `registerOptions`、`register`、`remove` 已停用，改用[个人通行密钥](#passkeys) |
| `428` | 站长缺少可确认该操作的凭证，请在「账户与安全」中添加、迁移或启用通行密钥 |
| `429` | 请求过于频繁，按 `message` 提示稍后再试 |
| `501` | 业务校验未通过，例如邮箱已被使用。按 `message` 修正请求 |
| `500`、`502` | 查看 `message` 和主站日志，核对数据库、KV 绑定和上游服务 |
