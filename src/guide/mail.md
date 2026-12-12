# 域名与邮件收发

以 `mail.example.com` 打开网页、`hello@example.com` 接收邮件为例。下面的邮件路由操作针对 **`example.com`**，不是网站主机名。

## 配置收信

1. 登录 K-Mail，打开 **管理中心 → 系统设置 → 邮箱域名**。确认 `example.com` 已在列表中。来自 `domain` 变量的后缀应在 Worker 设置里修改。
2. 在 Cloudflare 打开 **Compute → Email Service → Email Routing**，选择对应的 Zone。先核对现有 MX、TXT 和路由目标。已有邮箱服务时，先安排好原地址的投递，再启用路由并按提示配置 DNS，避免覆盖仍在使用的规则。
3. 在 **Routing Rules** 中按下表选择地址范围。操作选 **Send to a Worker**，目标选主站 `k-mail` 或负责该域名的[收信子站](./sub-worker)，保存并启用规则。

| 收信范围 | 路由设置 |
| --- | --- |
| Zone 根域 `example.com` 上的随机或新建地址 | 启用 **Catch-all**。已启用的[指定地址规则](https://developers.cloudflare.com/email-service/configuration/email-routing-addresses/)优先匹配，其余地址才走 Catch-all |
| 只接收指定地址 | 为 `hello@example.com` 等完整地址单独配置规则，保留其他地址的原投递方式 |
| 在父 Zone 下添加的子域 `inbox.example.com` | 先[启用子域收信](https://developers.cloudflare.com/email-service/configuration/subdomains/)，再为 `hello@inbox.example.com` 等完整地址逐条配置规则。Catch-all 仅适用于 Zone 根域，无法覆盖这些子域的随机地址 |

::: tip 测试地址
在邮箱工作台创建 `hello@example.com`，从另一个邮件服务发信。新邮件应出现在对应收件箱。检查角色的可用域名、收件开关、黑名单和地址有效期。不要把邮件发给 `k-mail-docs` 文档站。
:::

以后新增收信域名时，先配好路由，再到 **邮箱域名 → 域名列表** 添加并检查 MX。来自子站的域名请修改子站的 `domain`，然后在主站的「收信子服务器」中点击「重新读取域名」。从后台删除域名会保留已有邮箱和邮件，Cloudflare 的路由需单独调整。

## 登录页展示域名 {#login-domains}

在 **系统设置 → 基本设置 → 登录页展示域名** 配置登录、注册和 OAuth 绑定页共用的下拉列表。

- 「全部域名」会自动展示新增域名。要指定默认项，选择「仅展示所选域名」，勾选至少一个后缀，再点击「设为默认」并保存。
- 开启「隐藏登录域名」会隐藏整个列表，关闭后恢复原选择。用户仍可输入完整邮箱地址。要限制域名使用范围，请设置[角色权限](#roles)。

## 角色权限与额度 {#roles}

在 **管理中心 → 权限控制** 修改身份的「可用域名」。留空允许所有域名，包括以后新增的域名。选定后按完整后缀匹配，例如 `example.com` 不包含 `inbox.example.com`。

注册时检查默认身份或注册码指定的身份。普通用户新建邮箱时只看到获准的域名，收发邮件时也会检查域名权限。调整范围前请核对已有邮箱。

点击右上角头像可查看邮箱数量和发信额度，包括每日或累计剩余次数。发件额度按发件记录中的收件、抄送和密送地址数扣减，无需等到送达回执。例如一封邮件发给两人并抄送一人，会用掉 3 次额度。

## 配置站外发信 {#sending}

在 **系统设置 → 邮件设置** 开启「邮件发送」，检查角色是否允许外发。收件人、抄送和密送全部位于本站域名时走站内投递。只要有一个站外地址，就按下表顺序为本次发送选择服务商。

| 服务 | 做法 |
| --- | --- |
| Sendflare | 在 Sendflare 验证发件域名，再到「发件服务商凭据」为该域名添加 Sendflare Token |
| Cloudflare Email Sending | 验证并启用发信域名，在发布配置中启用名为 `email` 的 `send_email` 绑定。Actions 使用 `EMAIL=true`，`forward` 仅用于转发 |
| Resend | 未绑定 `email` 时才显示 Resend Token 选项。在 Resend 验证发件域名，再到「发件服务商凭据」为该域名添加 Token |

Sendflare 凭据保存在主站 D1 的 `sendflare_token` 表中，首次使用时自动建表。给 `example.com` 添加 Sendflare Token 后，`hello@example.com` 优先走 Sendflare，其他域名的配置保持不变。点击「查看」可替换或删除对应域名的凭据。发送失败不会自动改用其他服务商。

Sendflare 的「已发送」表示服务商已受理。若系统无法确认是否受理，请先查服务商发件记录，再决定是否重发。回复地址使用发件邮箱，收件方可能将回复显示为新会话。

脚本调用参见[查询邮件](../api/api-doc#email-list)和[发送邮件](../api/api-doc#send)的 cURL 示例。

## 配置文件存储

**系统设置 → 对象存储** 显示当前引擎。完整的 S3 设置优先于 `r2` 绑定，两者均无时用 KV。切换引擎不会自动复制历史文件；请先迁移[附件和背景](./migration#files)。

## 站点集成

- **OAuth2**：在提供商和 K-Mail 后台分别配置客户端信息，回调地址为 `https://mail.example.com/login`。
- **Turnstile**：将网站主机名加入允许列表，在后台设置站点密钥与私密密钥。
- **邮件推送**：用一封测试邮件验证规则和 Webhook。迁移域名后同时核对个人 Telegram 机器人的回调地址。
