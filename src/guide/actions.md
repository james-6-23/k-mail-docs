# GitHub Actions

适合通过 GitHub Fork 维护站点。工作流位于 [deploy-cloudflare.yml](https://github.com/james-6-23/k-mail/blob/main/.github/workflows/deploy-cloudflare.yml)，主站部署前会进行前端类型检查、前端测试和后端单元测试。

## 1. 准备凭据

1. [Fork 项目](https://github.com/james-6-23/k-mail/fork)，在自己的仓库启用 Actions。
2. 从 Cloudflare 取得目标账户 ID，并创建限定在该账号的 API Token。需要 Worker 脚本、KV、D1 的编辑权限及账户设置读取权限。自动绑定自定义域名时，还需相应区域的读取、DNS 和 Worker 路由权限。
3. 在 GitHub 仓库的 **Settings → Secrets and variables → Actions → New repository secret** 逐项填写下列值。

## 2. 首次部署

| Secret | 内容 |
| --- | --- |
| `CLOUDFLARE_ACCOUNT_ID` | 目标 Cloudflare 账号 ID |
| `CLOUDFLARE_API_TOKEN` | 上一步的令牌 |
| `NAME` | 主站 Worker 名称，默认 `k-mail` |
| `DOMAIN` | 邮箱后缀数组，例如 `["example.com"]` |
| `ADMIN`、`PASSWORD` | 管理员完整邮箱与初始密码，分两项填写 |
| `JWT_SECRET`、`INIT_SECRET` | 两个不同的[随机密钥](./deploy#variables)，分两项填写 |

已有站点请先看[迁移指南](./migration)，并配置以下可选项：

| Secret | 作用 |
| --- | --- |
| `D1_DATABASE_ID` | 指定已有数据库，避免使用意外创建的空库 |
| `KV_NAMESPACE_ID` | 指定已有 KV 命名空间 |
| `R2_BUCKET_NAME` | 已有 R2 桶名，使用 R2 时填写 |
| `CUSTOM_DOMAIN` | 可选网站主机名，如 `mail.example.com`，不含协议 |
| `EMAIL` | 需要 Cloudflare 发信时填 `true`。任何非空值都会启用，关闭时删除该项 |
| `CORS_ALLOWED_ORIGINS` | 前后端分开部署时填写允许的前端来源，多个用英文逗号分隔，例如 `https://mail.example.com`。请保留 [Passkey 绑定来源](./passkeys#login) |
| `ANALYSIS_CACHE` | 填 `true` 启用[数据分析](./admin#analytics)的 KV 缓存，填 `false` 关闭 |

::: warning 同名资源
未指定资源 ID 时，工作流会先按 `NAME`、`NAME-db` 和 `NAME-kv` 查找可复用的资源，找不到才创建。新站同样要先确认没有重名的生产资源。
:::

## 3. 启动并验证

进入 **Actions → Deploy K-Mail to Cloudflare Workers → Run workflow**。检查部署步骤的资源绑定、目标地址，以及最后的初始化步骤。

`INIT_SECRET` 未设置或工作流无法确定站点地址时，可能跳过自动初始化。若尚未完成，请[在目标站手动初始化](./deploy#init)。然后配置 [Email Routing](./mail)。

之后向 `k-mail` 的 `main` 分支推送匹配工作流路径的主站改动可以自动部署。收信子站与[独立文档仓库](https://github.com/james-6-23/k-mail-docs)分别发布。
