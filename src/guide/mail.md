# 域名与邮件收发

以 `mail.example.com` 打开网页、`hello@example.com` 接收邮件为例。下面的邮件路由操作针对 **`example.com`**，不是网站主机名。

## 配置收信

1. 登录 K-Mail，打开 **管理中心 → 系统设置 → 邮箱域名**。确认 `example.com` 已在列表中。来自 `domain` 变量的后缀应在 Worker 设置里修改。
2. 在 Cloudflare 打开 `example.com`，进入 **Email → Email Routing**，按提示启用并核对 MX、TXT 记录。已有第三方邮箱服务时，先决定原邮件如何转交，再更改 MX。
3. 进入 **Routing rules → Catch-all → Edit**，按下表设置后启用规则。每个域名单独配置。

| 选项 | 选择 |
| --- | --- |
| 地址 | Catch-all |
| 操作 | Send to a Worker |
| 目标 | 对应主站 `k-mail`，或处理这个域名的[收信子站](./sub-worker) |

::: tip 测试地址
在邮箱工作台创建 `hello@example.com`，从另一个邮件服务发信。新邮件应出现在对应收件箱。检查角色的可用域名、收件开关、黑名单和地址有效期。不要把邮件发给 `k-mail-docs` 文档站。
:::

## 配置站外发信 {#sending}

| 服务 | 做法 |
| --- | --- |
| Sendflare | 在 Sendflare 验证发件域名，再到 **系统设置 → 邮件设置 → 发件服务商凭据** 为该域名添加 Sendflare Token |
| Cloudflare Email Sending | 验证并启用发信域名，在发布配置中启用名为 `email` 的 `send_email` 绑定；Actions 使用 `EMAIL=true` |
| Resend | 在 Resend 验证发件域名，再到 **系统设置 → 邮件设置 → 发件服务商凭据** 为该域名添加 Resend Token |

站外发信优先使用发件域名配置的 Sendflare，其次是 `email` 绑定，最后是该域名的 Resend。发送失败不会自动换服务商重发。`forward` 用于转发，不能代替 `email`。

启用 **邮件发送**，检查角色是否允许外发以及剩余额度。要用脚本收发邮件，参见 [查询邮件](../api/api-doc#email-list)和[发送邮件](../api/api-doc#send)的 cURL 示例。

## 配置文件存储

**系统设置 → 对象存储** 显示当前引擎。完整的 S3 设置优先于 `r2` 绑定，两者均无时用 KV。切换引擎不会自动复制历史文件；请先迁移[附件和背景](./migration#files)。

## 站点集成

- **OAuth2**：在提供商和 K-Mail 后台分别配置客户端信息，回调地址为 `https://mail.example.com/login`。
- **Turnstile**：将网站主机名加入允许列表，在后台设置站点密钥与私密密钥。
- **邮件推送**：用一封测试邮件验证规则和 Webhook。迁移域名后同时核对个人 Telegram 机器人的回调地址。
