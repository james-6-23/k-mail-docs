# 控制台部署

适合首次部署。你需要一个 Cloudflare 账号、一个 GitHub 账号，以及一个将用于收信的域名。已有站点请先看[迁移指南](./migration)，来自 Xi-Mail 请走[专用迁移流程](./xi-mail)。

## 1. 创建 Worker

<a class="deploy-link" href="https://deploy.workers.cloudflare.com/?url=https%3A%2F%2Fgithub.com%2Fjames-6-23%2Fk-mail" target="_blank" rel="noopener noreferrer">部署 K-Mail 到 Cloudflare ↗</a>

点击按钮按提示连接 GitHub。也可以手动创建：

1. [Fork K-Mail](https://github.com/james-6-23/k-mail/fork)，打开 [Cloudflare 控制台](https://dash.cloudflare.com/)。
2. 进入 **Workers & Pages → 创建应用 → 导入 Git 仓库**，选择自己的 Fork。
3. 主站名称填 `k-mail` 或一个未被占用的名称。项目根目录选仓库根目录，使用默认构建和部署命令。
4. 点击部署。根目录 `wrangler.toml` 会构建邮箱前端、发布主站，并声明数据库与缓存绑定。

::: info 目录怎么选？
主站请选择 `k-mail` 仓库根目录。`mail-sub-worker/` 仅用于暂存来信。独立的 [k-mail-docs 仓库](https://github.com/james-6-23/k-mail-docs) 只发布你现在阅读的静态文档。
:::

## 2. 设置运行时变量 {#variables}

打开刚创建的 Worker，进入 **Settings → Variables and Secrets**。不要填在构建环境的 Build variables 中。

| 类型 | 名称 | 填写内容 |
| --- | --- | --- |
| JSON | `domain` | `["example.com"]`。多个域名用 JSON 数组，不含 `@` |
| Text | `admin` | `admin@example.com`，建议使用自己控制的收信域名 |
| Secret | `password` | 管理员首次登录密码 |
| Secret | `jwt_secret` | 第一组强随机值，用于签名 |
| Secret | `init_secret` | 第二组独立的随机值，用于初始化与升级 |

使用密码管理器生成两组不同的随机密钥，例如各 64 位十六进制字符。`init_secret` 至少 32 位，至少含 12 种不同字符，使用字母、数字或 `._~-`。不能与 `jwt_secret` 相同。保存并重新部署。

## 3. 检查资源绑定 {#bindings}

在 Worker 的 **Bindings** 里核对名称。资源名可以自定，绑定名要与程序一致。

| 绑定名 | 资源 | 用途 |
| --- | --- | --- |
| `db` | D1 | 用户、邮箱、邮件、设置与附件索引 |
| `kv` | KV namespace | 会话、设置缓存，未配置其他存储时也保存文件 |
| `ws` | Durable Object `MailHub` | 新邮件实时通知 |
| `assets` | Static Assets | K-Mail 网页 |
| `r2` | R2，可选 | 附件与背景图 |
| `ai` | Workers AI | [邮件翻译](./admin#translate)的可选服务，可与其他接口搭配使用 |

确认主站每小时执行一次定时任务（`0 * * * *`），用于[清理到期邮件](./admin#retention)和拉取子站积压。首次部署后记下实际 D1 和 KV 的 ID。若要使用 `mail.example.com` 访问网页，在 **Settings → Domains & Routes → Add → Custom Domain** 中添加。

## 4. 初始化数据库 {#init}

确认此地址属于刚部署的**主站**，再把下方占位符替换为自己的网址和初始化口令，请求一次：

```text
https://mail.example.com/api/init/<init_secret>
```

返回 `success` 后，打开主站，用 `admin` 和 `password` 登录。若站点已经有这个账号，初始化不会覆盖原密码。口令在 URL 路径中，请勿公开真实地址或包含它的截图。

初始化会建立或升级表结构、生成首次管理员并刷新设置缓存。它**不会从另一个库搬数据**。若返回 `403` 或 `503`，查看[初始化排错](./faq#init)。

## 5. 接入邮件

接下来[配置收信路由](./mail)，使用站外邮箱投递测试邮件。如果希望使用自动化工具，也可直接复制部署任务：

<AgentPrompt scope="deploy" />
