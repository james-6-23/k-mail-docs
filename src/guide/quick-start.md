# 快速开始

K-Mail 是基于 [Cloud Mail](https://github.com/maillab/cloud-mail) 和 [Xi-Mail](https://github.com/PastKing/xi-mail) 开发的域名邮箱，部署在 Cloudflare Workers 上。你可以用同一账号管理多个永久邮箱和临时邮箱，在浏览器里收信、写信和查看附件。

已有数据？先看[迁移指南](./migration)，或直接选择 [Cloud Mail 原库升级](./migration#upgrade)和[从 Xi-Mail 迁入](./xi-mail)。只更新现有站点的代码，请看[更新与回退](./update)。

## 准备两个地址

假设你持有 `example.com` 并已把 DNS 托管在 Cloudflare：

| 用途 | 示例 | 配置位置 |
| --- | --- | --- |
| 打开网页 | `mail.example.com` | 主站 Worker → Domains & Routes，也可先用 `workers.dev` |
| 接收邮件 | `hello@example.com` | `domain` 设置后缀 `example.com`，再为该域名启用 Email Routing |

这两个地址可以使用不同域名。**网站能打开，不代表邮件已经能送达。**

## 选择部署方式

三种方式任选一种。针对同一个 Worker，建议只保留一个负责发布的流程。

| 方式 | 适合你，如果…… | 配置入口 |
| --- | --- | --- |
| [Cloudflare 控制台](./deploy) | 希望全部在网页上完成 | Worker 运行时变量 |
| [Wrangler 命令行](./cli) | 已有本地仓库，想精确控制绑定 | `mail-worker/wrangler.local.toml` |
| [GitHub Actions](./actions) | 希望推送后自动测试、发布和升级 | GitHub Actions Secrets |

也可以把[部署提示词](./agent)交给已授权的 AI Agent，先检查账号和资源，再进行操作。

## 初始化并登录

1. 确认主站绑定了 D1 `db`、KV `kv`、Durable Object `ws`，并设置好[五个运行时参数](./deploy#variables)。
2. 若 Actions 尚未完成初始化，按[初始化说明](./deploy#init)运行一次，确认返回 `success`。
3. 用 `admin` 和首次设置的 `password` 登录。新站的管理员和主邮箱在初始化时创建，无需再注册。

## 让第一封邮件到达

1. 在 **管理中心 → 系统设置 → 邮箱域名** 确认收信后缀。
2. 为每个后缀[配置 Email Routing](./mail)，将适用的规则指向收信 Worker。Zone 根域可用 Catch-all，父 Zone 下的子域按完整收件地址配置。
3. 创建一个测试邮箱，从**站外邮箱**发一封带小附件的邮件。确认列表出现新邮件、正文可读、附件可下载。

::: tip 为什么要用站外邮箱？
K-Mail 可以直接投递站内邮件。同一站点的两个邮箱互发成功，不能证明外部 MX 和邮件路由配置正确。
:::

## 收到第一封邮件后

- 在[邮箱工作台](./workbench)查看全部收件、组合搜索、翻译邮件和恢复误删的邮件。
- 确定长期使用的 HTTPS 网址后，在「账户与安全」[添加通行密钥](./passkeys#login)。站长还可为脚本[签发 API 密钥](./passkeys#api-keys)。
- 要向其他站点发信，请[配置发信服务](./mail#sending)。在[管理中心](./admin)查看各域名的收件量和投递结果。
