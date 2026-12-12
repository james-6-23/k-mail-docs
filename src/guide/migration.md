# 迁移指南

默认的「迁移助手」会先识别源系统。已有 K-Mail 整库换到新 D1，**先导入、再初始化**；从 Xi-Mail 或其他不同结构的系统迁入，**先初始化独立目标库、再转换数据**。

| 你的情况 | 选择这条路径 |
| --- | --- |
| K-Mail 更换 D1 或 Cloudflare 账号 | [A · 迁到新 D1](#move) |
| 兼容的 Cloud Mail / K-Mail 继续使用原库 | [B · 原库升级](#upgrade) |
| Xi-Mail（X-Mail，PastKing/xi-mail） | [C · 从 Xi-Mail 迁入](./xi-mail) |
| 其他邮箱项目或自定义 SQLite、SQL 导出 | [D · 转换数据](#convert) |

## 让 Agent 协助迁移

选择任务，复制完整提示词到能访问项目的 Agent。也可以直接发给它 <a href="/prompt.md" target="_blank" rel="noopener">迁移助手 Markdown</a>。提示词会要求先核对源和目标、提交计划，再按确认的方案执行。

<AgentPrompt scope="migration" />

## 迁移前先做什么 {#backup}

1. 在源 Worker 的设置中记录版本、访问域名、收信后缀、D1 和 KV 的名称与 ID、文件存储位置、子站、定时任务和回调。核对可用的恢复点。
2. 安排维护窗口。让新邮件先进入可补投的暂存位置，再暂停业务写入、清理任务和子站同步。**关闭 K-Mail 的邮件接收会直接退信，不会排队。**
3. 记录源库行数。导出数据库和实际文件，在隔离环境试恢复。SQL 可能含邮件、密码哈希及服务凭据，保存在仓库外的受保护目录。
4. 网页草稿保存在当前浏览器，按用户区分。变更访问地址前另存重要草稿。

**使用 Passkey 的站点应保留原前端来源**（协议、域名和端口）。收信后缀 `domain` 与登录网址是两项配置。增加域名别名或放行跨域请求不会迁移已有凭证。确需换网址时，先验证[其他可用登录方式](./passkeys#settings)，保留原入口供站长确认敏感操作。

源库是 D1 时，可从 `k-mail` 邮箱仓库根目录执行以下备份命令。先在本地把 `SOURCE_D1` 设为源库名称，把 `BACKUP_SQL` 设为一个未占用的绝对路径。确认 Wrangler 使用源账号。D1 导出期间会阻塞其他数据库请求。

```sh
pnpm --filter mail-worker exec wrangler whoami
pnpm --filter mail-worker exec wrangler d1 info "$SOURCE_D1"
pnpm --filter mail-worker exec wrangler d1 export "$SOURCE_D1" --remote --output="$BACKUP_SQL"
```

## A · 迁到新 D1 {#move}

适用于源站已运行 K-Mail，要把数据完整搬到另一个 D1 的情况。

1. 在目标账号创建空 D1。将 `TARGET_D1` 设为该数据库名称，核对账号和数据库 ID，尤其注意两个账号可能存在同名数据库。
2. 下面第一条 SQL 只列出表名。若目标已有业务表，先停下，另选空库。不要把整库备份导入已初始化的站点。

```sh
pnpm --filter mail-worker exec wrangler whoami
pnpm --filter mail-worker exec wrangler d1 info "$TARGET_D1"
pnpm --filter mail-worker exec wrangler d1 execute "$TARGET_D1" --remote --command="SELECT name FROM sqlite_schema WHERE type='table' ORDER BY name"
```

确认目标为空后，保留原始备份不动，将 `IMPORT_SQL` 指向受保护的导入副本。源库有以下表时，先检查副本。

- 保留 `email_trash` 的回收记录和到期时间、`mail_object_gc` 的待清理对象、`user_appearance` 的账号外观以及按域名保存的 `sendflare_token`。先核对目标对象存储，再恢复清理任务。仅有 `email.is_del=1` 无法重建个人回收站。
- 原样保留 `user_passkey`、`api_key_passkey` 和 `api_key`。保留用户关联、凭证标识、公钥、计数器、`origin` 和已有的 `owner_email`，以及 Token 摘要、权限、有效期和停用、撤销状态。不要手动合表或补写授权。
- `user_passkey_challenge` 和 `api_key_challenge` 只保留表结构，跳过临时验证记录。
- 拆分导入时，先恢复两张凭证表的数据，再创建相关触发器。触发器可能跳过冲突记录或移除匹配的旧记录。导入后、站长验证迁移前，分别核对上述三张业务表的行数和归属。

```sh
pnpm --filter mail-worker exec wrangler d1 execute "$TARGET_D1" --remote --file="$IMPORT_SQL"
```

3. 保留主键、邮件关联、索引、触发器及自增序列。遇到 `Statement too long`，将多行语句拆小；若是单封大邮件，采用参数绑定写入，不能截断正文。
4. 完成[文件和绑定迁移](#files)，将新 Worker 绑定到**导入后的库**。隔离生产邮件路由和子站，防止新旧两个主站同时消费。
5. 部署目标版本，检查[初始化与升级](./deploy#init)结果。该步骤刷新 KV 设置缓存，不替你复制原始数据。

## B · 原库升级 {#upgrade}

先对照 [K-Mail 初始化代码](https://github.com/james-6-23/k-mail/blob/main/mail-worker/src/init/init.js) 和源表结构，在副本上演练。此路径不适用于 [Xi-Mail](./xi-mail)。其他无法确认兼容的来源请看[转换数据](#convert)。

- **GitHub Actions**：`NAME` 填原 Worker 名称，`D1_DATABASE_ID`、`KV_NAMESPACE_ID` 指向原资源。使用 R2 时填原 `R2_BUCKET_NAME`，配置独立的 `INIT_SECRET`。
- **本地 Wrangler**：把原名称及绑定写入 `mail-worker/wrangler.local.toml`，按[命令行部署](./cli)发布同一个 Worker。

原地升级**无需把 SQL 再导入原库**。保留原 `admin`、`domain`、`jwt_secret`、用户密码哈希和盐。兼容的旧哈希在用户登录后自动升级。检查 Actions 的升级步骤；未执行时再手动初始化。

已有 Passkey 的站长请按[升级步骤](./update#passkeys)在原网址验证。旧 API 凭证逐把迁移，原有 API Token 无需重新签发。

## C · 从 Xi-Mail 迁入 {#xi-mail}

Xi-Mail 和 K-Mail 共享部分表名，但两者的 `sub_worker` 结构、角色域名策略和文件寻址规则不同。保留源站，在独立环境初始化 K-Mail，再迁入数据。请使用[Xi-Mail 专项指南](./xi-mail)或 <a href="/prompts/xi-mail.md" target="_blank" rel="noopener">Xi-Mail 迁移提示词</a>。

## D · 转换数据 {#convert}

即使两个系统都用 D1，也不能假设表结构一致。例如从 `cloudflare_temp_email` 迁入时，先只读检查源库，不要对源库执行 K-Mail 的 `/api/init`。

1. 使用独立空 D1 和 KV，在隔离环境部署 K-Mail，**先初始化目标结构**。
2. 列出字段映射和无法迁移的项目。先转换小样本，再编写可断点续跑、可去重的分批导入脚本。
3. 按依赖顺序迁移，保留新旧 ID 对照。邮箱地址冲突需要明确归属，不自动合并账号。

| 目标数据 | 核对重点 |
| --- | --- |
| `role`、`role_perm`、`user` | 默认权限、封禁状态、管理员身份；密码格式不兼容时安排重置 |
| `account` | 所属 `user_id`、唯一地址、临时邮箱到期时间 |
| `email` | `account_id`、`user_id`、正文、时间、邮件关联；`unread=0` 是未读，`is_del=1` 是删除 |
| `attachments`、`star` | 文件键、邮件 ID、用户 ID 与实际文件一致 |

站点配置按目标版本检查后再填写。第三方 Token、管理员权限、登录会话不作为普通邮件记录直接迁入。

## 文件和 Worker 绑定 {#files}

**只导出 D1 不包含附件原件。** 在源站「系统设置 → 对象存储」确认引擎。K-Mail 优先使用完整的 S3 配置，其次是 R2，最后才是 KV。

| 资源 | 如何处理 |
| --- | --- |
| D1 `db` | 包含数据库表、业务记录和附件索引。按所选路径绑定原库或目标库 |
| KV `kv` | 使用新命名空间时让设置缓存重新生成，用户重新登录。有文件时先迁移文件及元数据，不要清空原 KV |
| R2 `r2` / S3 | 保留或复制 `attachments/`、`static/background/` 下的对象，核对键、大小、内容和元数据。改绑定不会自动搬文件 |
| Secrets | 新 Worker 要单独配置。原 `jwt_secret` 还用于解密个人 Telegram Bot 令牌；`init_secret` 必须与它不同 |
| 收信子站 | 另有独立 D1。保留积压和隔离邮件，核对 `sub_meta` 队列身份与主站 `sub_worker.instance_id`、`cursor`。[换库与重建进度](./sub-worker#rebind) |

## 验收与切换 {#verify}

对具备以下表的数据库分别执行同一条只读统计 SQL。源系统结构不同时，按映射表统计等价记录。解释账号初始化、重复项处理等引起的差异。

```sql
SELECT (SELECT COUNT(*) FROM "user") AS users,
       (SELECT COUNT(*) FROM account) AS mailboxes,
       (SELECT COUNT(*) FROM email) AS messages,
       (SELECT COUNT(*) FROM attachments) AS attachments,
       (SELECT COUNT(*) FROM star) AS stars;
```

- 分别验证管理员和普通用户登录、权限、邮箱归属、历史正文、星标、附件下载与临时邮箱有效期。
- 搬迁已有 K-Mail 时，抽查回收站邮件的归属和到期时间、账号外观、登录域名及原有 API 密钥的授权范围。只用已授权的只读接口验证密钥。
- 保留原网站入口，逐一核对收信域名的 MX、TXT 和[指定地址规则及根域 Catch-all 的目标](./mail)。网址变更时同步更新 OAuth 回调、Webhook 和子站 `main_url`。按[先主站后子站的顺序升级](./sub-worker#upgrade)，只保留一个主站拉取子站。
- 补投暂存的来信，测试外部收发和实时刷新，再恢复定时任务。记录验证结果和待处理差异。

## 出现问题怎么回退 {#rollback}

校验不一致时先停止切换，保留源站和备份。新站已有写入时，先暂停、导出并核对增量，再回切原 Worker、绑定和路由。**回退代码不会回退 D1、KV 或文件**。需要恢复 D1 时，先核对恢复点和恢复后需补入的邮件。

[验证迁移](./passkeys#upgrade)成功的凭证已移出 `api_key_passkey`，旧版无法再从该表读取它们。先在副本验证站长登录与敏感操作，再核对备份后的凭证移除、Token 轮换、停用和撤销记录，避免恢复已失效的访问权限。

参考：[Cloudflare D1 导入导出](https://developers.cloudflare.com/d1/best-practices/import-export-data/) · [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)
