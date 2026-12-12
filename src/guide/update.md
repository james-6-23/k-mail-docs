# 更新与回退

只更新同一个 K-Mail 站点时，沿用原来的 Worker、数据库、KV 和文件存储。需要换库或换账号时，请先读[迁移指南](./migration)。

## 发布前

1. 在 **系统设置 → 关于系统** 记录当前部署提交，对照仓库变更。记录 Cloudflare 中可以回退的版本。
2. 核对主站名称、D1 ID、KV ID、文件存储、收信路由和 Secrets。保存[可恢复的备份](./migration#backup)。
3. 主站 Worker 和 React 工作台应使用同一版本。使用子站时，先确认普通队列的保留时间能覆盖维护窗口。保留原 `jwt_secret`，不要用 `init_secret` 替代。

## 按原来的方式更新

| 方式 | 操作 |
| --- | --- |
| 控制台连接 Git | 同步自己的 Fork，等待对应分支构建完成，检查部署日志 |
| GitHub Actions | 保持原 Secrets，推送主站更新或手动运行工作流。查看 `Initialize / Upgrade Database` 是否执行成功 |
| Wrangler | 更新邮箱代码，确认 `mail-worker/wrangler.local.toml` 绑定，再从 `k-mail` 仓库根目录执行下面的命令 |

```sh
pnpm install --frozen-lockfile
pnpm --filter mail-web run typecheck
pnpm --filter mail-web run test
pnpm test
pnpm run deploy
```

需要升级表结构且工作流未执行时，安全访问[初始化接口](./deploy#init)。初始化时如已有对应管理员，不会重置其密码。

## 核对升级后的数据和配置 {#data}

主站在初始化或首次使用时自动补齐下列结构，无需手写 SQL。已有本地 Wrangler 配置时，发布前先[核对静态资源设置](./cli#assets)。

| 功能 | 升级时要做什么 |
| --- | --- |
| [收信子站](./sub-worker#upgrade) | 先更新主站，再将各子站分别升级到 **1.2.0 或更高版本**，保留原 D1 和密钥。版本不匹配时暂停同步，子站仍按保留期限清理。若提示换库，先[核对队列身份](./sub-worker#rebind) |
| [个人回收站](./admin#retention) | 新增 `email_trash`、附件清理队列 `mail_object_gc` 和 `setting.trash_retention_days`。确认主站每小时的定时任务仍在运行。升级前仅标记删除、没有删除时间的邮件不会补进回收站 |
| [外观同步](./workbench#appearance) | 首次用保留自定义外观的浏览器登录。账号没有保存外观时，工作台会将本机已有的自定义设置导入 `user_appearance`。升级前已经清除且没有副本的外观需重新选择 |
| [批量清理](../api/api-doc#cleanup) | 刷新旧管理页面并更新脚本。直接提交删除条件会被拒绝，需先预览、核对数量再确认 |

## 升级已有 Passkey {#passkeys}

升级会为 `user_passkey` 补充可空的 `owner_email` 字段。原个人凭证仍可登录，默认没有站长敏感操作权限。**已签发的 API Token 无需轮换。**

站长请在原绑定网址进入 **外观与设置 → 账户与安全**，按[已有凭证升级说明](./passkeys#upgrade)操作。

- 有旧 API 专用凭证时，优先点击「验证并迁移」。每把凭证验证成功后才从 `api_key_passkey` 移入 `user_passkey`，旧表和其余记录保留。
- 只有个人登录凭证时，点击「启用敏感操作」，输入当前站长密码并用该凭证确认。

迁移后，旧版 API 密钥管理页将无法从旧表读取已迁移的凭证。回退前请先[核对数据兼容性](./migration#rollback)。

## 发布后

用普通用户和管理员分别登录，抽查历史邮件及附件，从外部邮箱收一封测试信。使用子站时确认其同步进度继续前进。

如已使用 API，检查「管理中心 → API 密钥」中的凭证状态，让现有应用用原 Token 测试一个已授权的只读接口。

如果只有前端或 Worker 代码异常，可以在 **Worker → Deployments** 回退已验证版本。如果表结构或数据已有改变，先按[数据回退步骤](./migration#rollback)处理增量和兼容性。
