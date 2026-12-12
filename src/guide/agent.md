# Agent 提示词

在 Claude Code、Codex、OpenCode 等工具中打开 [K-Mail 仓库](https://github.com/james-6-23/k-mail)，选择下方任务。可以复制完整提示词，也可以把 `.md` 链接发给能读取网址的 Agent。

<AgentPrompt />

## 怎么交给 Agent

1. 用控制台或本地 Wrangler 建站，选「部署新站」。用 [GitHub Actions](./actions) 发布，打开自己的 `k-mail` Fork，选「GitHub Actions」。已有数据需要搬迁时，先选「迁移助手」。来自 [Xi-Mail（X-Mail）](./xi-mail) 时，直接选「从 Xi-Mail 迁入」。
2. 点击「复制完整提示词」粘贴到会话里。如果使用链接，可以说：「请阅读这个 Markdown，按里面的 K-Mail 任务操作。先说明你识别出的源站、目标和计划。」
3. 本地部署时在本机完成 Cloudflare 授权。用 Actions 时，告诉 Agent 你的 Fork 地址和目标分支，将凭据直接填入该仓库的 Actions Secrets。不要把密码、令牌或数据库导出文件粘贴到聊天中。
4. 迁移时请核对它列出的库和文件存储。结束后，应能看到脱敏的操作记录、验证结果、待办与回退方法。

## 让 Agent 核对 Cloudflare 资源 {#cf}

每份提示词都包含 [Cloudflare CLI（`cf`）](https://developers.cloudflare.com/cf/) 的只读检查。Agent 会先核对账号、Worker、D1、KV 和可选 R2，再检查收信域名的 MX、TXT 和实际生效的 [Email Routing 规则](./mail)。遇到同名资源、权限不足或分页未查完时，先核实，再决定能否复用或新建。

**已有 Wrangler 可以继续使用。** K-Mail 的构建、发布和 D1 导入导出沿用仓库脚本与 Wrangler。搬迁邮箱数据无需运行 `cf migrate`，该命令会[转换项目配置](https://developers.cloudflare.com/cf/wrangler/)。没有 `cf` 时，Agent 可通过 Wrangler、已授权的 MCP 或控制台核实资源。

::: details 可选配置 Cloudflare CLI
按[官方安装与登录步骤](https://developers.cloudflare.com/cf/get-started/)操作。已有 Cloudflare CLI 时跳过安装。首次交互登录需要本人在浏览器中确认，`cf` 和 Wrangler 各自保存登录状态。

```sh
pnpm add --global cf
cf --version
cf auth login
cf auth whoami
```

在 [CI 或无人值守环境](https://developers.cloudflare.com/cf/ci/)中，通过安全环境注入 `CLOUDFLARE_API_TOKEN` 和 `CLOUDFLARE_ACCOUNT_ID`。环境中的令牌优先于本地登录。切换账号时，分别核对站点和收信域名归属。
:::

如需查找命令，先用 `cf --help` 确认版本支持的功能。新版可用 `cf cli search "list email routing rules"` 查命令，用 `cf docs search "email routing subdomains"` 查文档。旧版可以逐级查看 `cf email-routing --help`。详见 [cf 的 Agent 指南](https://developers.cloudflare.com/cf/agents/)和 [Cloudflare Agent Setup](https://developers.cloudflare.com/agent-setup/prompt.md)。

## 公开 Markdown 地址

这些地址直接返回纯 Markdown，不需要登录或运行页面脚本。

| 任务 | 地址 |
| --- | --- |
| 迁移助手，自动判断路径 | <a href="/prompt.md" target="_blank" rel="noopener">/prompt.md</a> |
| 部署新站（控制台或 Wrangler） | <a href="/prompts/deploy.md" target="_blank" rel="noopener">/prompts/deploy.md</a> |
| GitHub Actions | <a href="/prompts/actions.md" target="_blank" rel="noopener">/prompts/actions.md</a> |
| 迁到新 D1 | <a href="/prompts/move.md" target="_blank" rel="noopener">/prompts/move.md</a> |
| Cloud Mail / K-Mail 原库升级 | <a href="/prompts/upgrade.md" target="_blank" rel="noopener">/prompts/upgrade.md</a> |
| 从 Xi-Mail 迁入 | <a href="/prompts/xi-mail.md" target="_blank" rel="noopener">/prompts/xi-mail.md</a> |
| 其他系统导入 | <a href="/prompts/convert.md" target="_blank" rel="noopener">/prompts/convert.md</a> |
