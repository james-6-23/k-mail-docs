# 从 Xi-Mail 迁入 K-Mail

这里的 X-Mail 指 [PastKing/xi-mail](https://github.com/PastKing/xi-mail)。本指南对照了 [Xi-Mail v3.6.18](https://github.com/PastKing/xi-mail/tree/v3.6.18/mail-worker/src) 和 [K-Mail](https://github.com/james-6-23/k-mail/tree/main/mail-worker/src)。如果使用其他版本或自行改过表结构，先核对实际部署的版本和数据库。

**保留原站，先在新库初始化 K-Mail，再按字段迁移。** 两个项目都有 `user`、`account`、`email` 等表，但不能直接复用生产库。比如 Xi-Mail 的 `sub_worker` 没有 K-Mail 同步所需的 `cursor`、`pending` 和 `lock_until` 等列。建表时的 `IF NOT EXISTS` 不会补齐这些列，即使没有启用子站也可能影响设置加载。

<AgentPrompt scope="xi-mail" />

## 1. 先只读盘点

记录源站版本、Worker、D1、KV、R2 / S3 和域名路由。先在副本上运行以下只读检查；按实际存在的表决定迁移范围。表名或字段缺失时，不要为迎合脚本修改源库。

```sql
SELECT name FROM sqlite_schema
WHERE type = 'table' AND name NOT LIKE 'sqlite_%'
ORDER BY name;

PRAGMA table_info('sub_worker');
PRAGMA table_info('setting');
```

Xi-Mail 允许部分用户用外部邮箱登录，不一定有同名收件箱。K-Mail 登录后会按用户邮箱查找主邮箱。先统计缺少**同地址、同归属、未删除**主邮箱的有效用户：

```sql
SELECT COUNT(*) AS missing_primary
FROM "user" u
WHERE u.is_del = 0 AND u.status = 0
  AND NOT EXISTS (
    SELECT 1 FROM account a
    WHERE a.user_id = u.user_id AND a.is_del = 0
      AND a.email = u.email COLLATE NOCASE
  );
```

结果非零时，逐一确认登录地址、可用后缀和归属。不要把其他用户的邮箱拿来补齐记录。先处理待确认的邮箱转移，再做最终快照。

## 2. 建立隔离目标

1. 参考[源库备份](./migration#backup)，另存文件、域名配置和子站积压。演练用副本，正式切换前安排来信暂存、停写和最后一次增量对账。
2. 为 K-Mail 使用**不同的 Worker、空 D1、新 KV 和独立文件存储**。核对实际绑定 ID。先用临时访问地址，不接管旧域名；隔离自动清理、外部推送与子站拉取。
3. 按[主站部署说明](./deploy#variables)配置 `domain`、`admin`、初始 `password`、独立的 `jwt_secret` 和 `init_secret`。只对新站运行[初始化](./deploy#init)。保留初始化生成的管理员和主邮箱，记录它们的 ID。

不要把 Xi-Mail 的整库 SQL 导入目标，也不要在源站运行 K-Mail 的 `/api/init`。同样，`success` 只说明初始化完成，不能作为历史数据迁移成功的依据。

## 3. 按依赖关系转换数据

让 Agent 生成有预演模式、分批写入和断点续跑能力的转换脚本。显式列出字段，维护源 ID 到目标 ID 的对照。先用小样本连续导入两次，确认第二次没有重复记录。

| 顺序 | 数据 | 转换要点 |
| --- | --- | --- |
| 1 | `role`、`perm`、`role_perm` | 保留目标默认权限，按 `perm_key` 映射，不按数字 ID 复制。`role.level` 没有直接对应项。 |
| 2 | `user`、`account` | 映射 `user.type` 到新角色、`account.user_id` 到新用户。管理员同名时先确认身份并建立映射，其他冲突单独处理。没有有效期的普通邮箱使用 `is_temp=0`、`expire_time=NULL`。 |
| 3 | `email` | 映射 `user_id` 和 `account_id`，保留正文、时间、收件人、会话关系及状态。`type=0` 为收件，`unread=0` 为未读。缺少信封发件人时 `sender_email` 留空，勿用 `send_email` 代填。 |
| 4 | `attachments`、`star` | 映射邮件和所有者，保留附件键、`content_id`、内嵌类型和星标关系。对已转移的邮箱复核历史星标归属。 |

单独核对 `status=6` 的未完成邮件、`status=7` 的无人收件和软删除记录，不要把它们全部变成普通收件。邮箱分组、转移历史、分享链接等没有直接迁移方案的数据应列明保留方式或重新创建。

## 4. 重新配置权限和存储

### 域名与角色

从 Xi-Mail 的 `setting.managed_domains`、环境变量 `domain`、`domain_mapping` 及子站清点实际启用的域名。K-Mail 用 `domain`、后台添加的 `mail_domain` 及子站域名，别名转投规则需单独核实。不要整行复制 `setting`。

Xi-Mail 的 `role.avail_domain` 可能是逗号分隔的白名单，也可能是 JSON 黑名单。K-Mail 使用逗号分隔的白名单。假设确认启用 `a.test` 和 `b.test`，原角色禁止 `b.test`，目标应只允许 `a.test`。

::: warning 空列表的含义
K-Mail 的空白名单表示允许所有域名。如果转换后一个域名都不允许，暂停该角色的迁移并人工处理，不能写入空串。新增域名时也要重新审核权限。
:::

### 登录与发信

- 核实两端的密码验证方式后，才可成对保留兼容的密码哈希和盐；不兼容的账号安排密码重置。保留禁用和删除状态。
- `oauth_binding`、`user_two_factor`、旧登录会话和 API Token 不直接导入。为 OAuth 或两步验证用户确认重新绑定或等效保护方案，完成前保持受限。需要使用的分享链接重新签发。
- Xi-Mail 的 Cloudflare 发信绑定为 `EMAIL`，K-Mail 使用小写 `email`。使用 Sendflare 时，按[发信说明](./mail#sending)为每个发件域名重新配置 Token。使用 QueenSMTP 的站点需改配支持的发信服务。

### 附件与背景

Xi-Mail 的历史文件可能分散在不同存储中。如果有 `object_storage_locations`，用 `attachments.key` 对应 `logical_key`，再按 `backend` 和 `physical_key` 找到原件。同时核对 `attachment_storage`、`s3_prefix` 和未登记的历史文件。

K-Mail 读取当前选定的存储引擎。把文件按目标逻辑键复制到相应位置，保留元数据，核对大小与校验值。遇到同键不同内容时先处理冲突，并同步更新引用。抽查普通附件、正文内嵌图和站点背景。

## 5. 对账、切换和回退

Xi-Mail 的 `mail-worker-sub` 通过 `/api/sync` 同步，进度保存在 KV 的 `sub-sync-sw:` 前缀下。K-Mail 的 `mail-sub-worker` 使用 `/api/pull`、`/api/v2/ack`、[队列 UUID](./sub-worker#rebind) 与主站 D1 游标。**不要复制旧 `sub_worker` 行或游标，也不要让新主站直接拉取旧子站。** 先对账旧队列、补齐遗漏并去重，再按需[部署新子站](./sub-worker)。

1. 对照[行数核验 SQL](./migration#verify)及新旧 ID 映射，核对每个邮箱的收件、发件、未读、星标和附件数量。解释管理员预置记录和去重产生的差异。
2. 用管理员和普通用户分别验证登录、邮箱归属、允许与禁止的域名、历史附件、外部收发及实时更新。
3. 校验通过后切换网站域名、MX / TXT、Email Routing 和回调，补投暂存邮件并恢复定时任务。保留源站和备份；如需[回退](./migration#rollback)，先核对切换后新增的邮件。
