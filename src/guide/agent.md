# Agent 提示词

在 Claude Code、Codex、OpenCode 等工具中打开 [K-Mail 仓库](https://github.com/james-6-23/k-mail)，选择下方任务。可以复制完整提示词，也可以把 `.md` 链接发给能读取网址的 Agent。

<AgentPrompt />

## 怎么交给 Agent

1. **新建邮箱站点**选「部署新站」。已有站点可选「迁移助手」自动判断。来自 [Xi-Mail（X-Mail）](./xi-mail) 时，直接选「从 Xi-Mail 迁入」，不要选原库升级。
2. 点击「复制完整提示词」粘贴到会话里。如果使用链接，可以说：「请阅读这个 Markdown，按里面的 K-Mail 任务操作。先说明你识别出的源站、目标和计划。」
3. 在本地完成 Cloudflare 登录和密钥配置。只需告诉 Agent 非敏感的资源名称和目标，不要把密码、令牌或数据库导出文件粘贴到聊天中。
4. 迁移时请核对它列出的库和文件存储。结束后，应能看到脱敏的操作记录、验证结果、待办与回退方法。

## 官方环境配置

[Cloudflare 官方 Agent Setup 提示词](https://developers.cloudflare.com/agent-setup/prompt.md) 介绍如何为不同 Agent 配置 Cloudflare Skills、MCP 和可选 CLI。上面的每一份 K-Mail 提示词都附有该链接。

本仓库使用 Wrangler。已安装并授权时，运行 `wrangler whoami` 核对目标账号即可。部署和迁移任务以所选的 K-Mail 提示词为准。

## 公开 Markdown 地址

这些地址直接返回纯 Markdown，不需要登录或运行页面脚本。

| 任务 | 地址 |
| --- | --- |
| 迁移助手，自动判断路径 | <a href="/prompt.md" target="_blank" rel="noopener">/prompt.md</a> |
| 首次部署 | <a href="/prompts/deploy.md" target="_blank" rel="noopener">/prompts/deploy.md</a> |
| 迁到新 D1 | <a href="/prompts/move.md" target="_blank" rel="noopener">/prompts/move.md</a> |
| Cloud Mail / K-Mail 原库升级 | <a href="/prompts/upgrade.md" target="_blank" rel="noopener">/prompts/upgrade.md</a> |
| 从 Xi-Mail 迁入 | <a href="/prompts/xi-mail.md" target="_blank" rel="noopener">/prompts/xi-mail.md</a> |
| 其他系统导入 | <a href="/prompts/convert.md" target="_blank" rel="noopener">/prompts/convert.md</a> |
