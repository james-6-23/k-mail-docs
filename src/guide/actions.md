# GitHub Actions

在**自己的 `k-mail` Fork** 中运行[部署工作流](https://github.com/james-6-23/k-mail/blob/main/.github/workflows/deploy-cloudflare.yml)。它先检查前端类型、运行前端测试和后端单元测试，再发布邮箱主站。若该 Worker 已通过[控制台](./deploy)或 [Wrangler](./cli) 发布，请先确定只保留一条发布流程。

可将以下提示词交给 Agent，附上 Fork 地址、目标分支和 Worker 名称。密钥直接填入 GitHub。

<AgentPrompt scope="actions" />

## 1. 准备凭据

1. [Fork K-Mail](https://github.com/james-6-23/k-mail/fork)，核对目标分支的 `.github/workflows/deploy-cloudflare.yml`，在自己的 Fork 启用 Actions。
2. 从 Cloudflare 取得目标账户 ID，并创建限定在该账号的 API Token。需要 Worker 脚本、KV、D1 的编辑权限及账户设置读取权限。自动绑定自定义域名时，还需相应区域的读取、DNS 和 Worker 路由权限。
3. 打开 Fork 的 **Settings → Secrets and variables → Actions → New repository secret**，逐项填写下列值。非敏感项也可用同名 Variables，Secrets 优先。

## 2. 首次部署

| Secret | 内容 |
| --- | --- |
| `CLOUDFLARE_ACCOUNT_ID` | 目标 Cloudflare 账号 ID |
| `CLOUDFLARE_API_TOKEN` | 上一步的令牌 |
| `NAME` | 主站 Worker 名称，默认 `k-mail` |
| `DOMAIN` | 邮箱后缀数组，例如 `["example.com"]` |
| `ADMIN`、`PASSWORD` | 管理员完整邮箱与初始密码，分两项填写 |
| `JWT_SECRET`、`INIT_SECRET` | 两个不同的[随机密钥](./deploy#variables)，分两项填写 |

已有站点先看[迁移指南](./migration)，核对原绑定与密钥。工作流会生成 `mail-worker/wrangler-action.toml`，本机的 `wrangler.local.toml` 不会生效。按需配置下列选项。

| Secret | 作用 |
| --- | --- |
| `D1_DATABASE_ID` | 指定已有数据库，避免使用意外创建的空库 |
| `KV_NAMESPACE_ID` | 指定已有 KV 命名空间 |
| `R2_BUCKET_NAME` | 已有 R2 桶名，使用 R2 时填写 |
| `CUSTOM_DOMAIN` | 网站主机名，如 `mail.example.com`，不含协议。设置后工作流会绑定该域名、关闭 `workers.dev` 并用该域名初始化 |
| `EMAIL` | 使用 Cloudflare 发信时填 `true`。`false` 也会启用，关闭时清除 Secrets 和 Variables 中的该项 |
| `CORS_ALLOWED_ORIGINS` | 前后端分开部署时填写允许的前端来源，多个用英文逗号分隔，例如 `https://mail.example.com`。请保留 [Passkey 绑定来源](./passkeys#login) |
| `ANALYSIS_CACHE` | 填 `true` 启用[数据分析](./admin#analytics)的 KV 缓存，填 `false` 关闭 |
| `PROJECT_LINK` | 登录页是否显示项目链接，填 `true` 或 `false` |

::: warning 同名资源
未指定 ID 时，工作流会选择列表里首个名称匹配的 D1（`NAME` 或 `NAME-db`）和 KV（`NAME` 或 `NAME-kv`），找不到才创建。新站先排除生产资源重名，已有站点建议显式填写两个 ID。
:::

## 3. 启动并验证

1. 在 Fork 的 **Actions → Deploy K-Mail to Cloudflare Workers → Run workflow** 选择已核对的分支并运行一次。
2. 检查本次运行的资源绑定、Worker 发布和密钥同步结果。工作流会在发布后同步已填写的 `JWT_SECRET`、`INIT_SECRET` 和 `PASSWORD`，未填写的密钥保留线上值。
3. 查看 **Initialize / Upgrade Database**。未提供 `INIT_SECRET` 或未识别出站点地址时，工作流可能成功结束但跳过初始化。需要时[在目标主站手动初始化](./deploy#init)，再登录主站并[测试站外来信](./mail)。

之后向 Fork 的 `main` 分支推送涉及 `mail-worker/`、`mail-web/`、`shared/`、根目录 `wrangler.toml` 或该工作流文件的改动会触发部署。[收信子站](./sub-worker)与[独立文档仓库](https://github.com/james-6-23/k-mail-docs)分别发布。
