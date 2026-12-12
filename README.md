# K-Mail 文档站

[在线文档](https://k-mail-docs.kyx03.org/) · [部署教程](https://k-mail-docs.kyx03.org/guide/deploy) · [迁移指南](https://k-mail-docs.kyx03.org/guide/migration) · [API 文档](https://k-mail-docs.kyx03.org/api/api-doc) · [Agent 提示词](https://k-mail-docs.kyx03.org/guide/agent)

这里是 [K-Mail](https://github.com/james-6-23/k-mail) 的独立中英文文档仓库。K-Mail 基于 [Cloud Mail](https://github.com/maillab/cloud-mail) 和 [Xi-Mail](https://github.com/PastKing/xi-mail) 开发。VitePress 构建静态页面和 Markdown 提示词，Cloudflare Workers 只托管 `.vitepress/dist/`，不需要邮箱 API、D1 或 KV。

- [邮箱工作台](https://k-mail-docs.kyx03.org/guide/workbench) · [通行密钥与 API 密钥](https://k-mail-docs.kyx03.org/guide/passkeys) · [管理中心](https://k-mail-docs.kyx03.org/guide/admin)
- [域名与邮件收发](https://k-mail-docs.kyx03.org/guide/mail) · [收信子服务器](https://k-mail-docs.kyx03.org/guide/sub-worker) · [更新与回退](https://k-mail-docs.kyx03.org/guide/update)

把对应的 Markdown 链接交给能够读取网址的 Agent。部署或迁移邮箱时，请打开 `k-mail` 项目。

- [控制台或 Wrangler 新站部署](https://k-mail-docs.kyx03.org/prompts/deploy.md) · [GitHub Actions 部署指南](https://k-mail-docs.kyx03.org/guide/actions) · [GitHub Actions 提示词](https://k-mail-docs.kyx03.org/prompts/actions.md)（在自己的 `k-mail` Fork 中使用）
- [迁移助手](https://k-mail-docs.kyx03.org/prompt.md) · [迁到新 D1](https://k-mail-docs.kyx03.org/prompts/move.md) · [其他系统导入](https://k-mail-docs.kyx03.org/prompts/convert.md)
- [Cloud Mail / K-Mail 原库升级](https://k-mail-docs.kyx03.org/guide/migration#upgrade) · [升级提示词](https://k-mail-docs.kyx03.org/prompts/upgrade.md)
- [从 Xi-Mail 迁入](https://k-mail-docs.kyx03.org/guide/xi-mail) · [Xi-Mail 专用提示词](https://k-mail-docs.kyx03.org/prompts/xi-mail.md)

## 本地开发

使用 Node.js 24 和 pnpm 12。在项目父目录克隆文档仓库，无需同时安装邮箱主站：

```sh
git clone https://github.com/james-6-23/k-mail-docs.git
cd k-mail-docs
pnpm install --frozen-lockfile
pnpm run dev
```

## 构建和发布文档站

在 `k-mail-docs` 仓库根目录执行。首次使用 Wrangler 时先运行 `pnpm exec wrangler login`。

```sh
pnpm run build
pnpm exec wrangler deploy --dry-run --config wrangler.jsonc
pnpm exec wrangler whoami
pnpm run deploy
```

最后一条命令会重新构建，并按 `wrangler.jsonc` 发布到独立的 `k-mail-docs` Worker，绑定 `k-mail-docs.kyx03.org`，同时保留 `workers.dev` 地址。使用其他域名时，同步修改 `wrangler.jsonc` 的 `routes` 和 `.vitepress/prompts.ts` 的 `docsOrigin`。部署邮箱主站和收信子站的命令请在 [k-mail](https://github.com/james-6-23/k-mail) 仓库中执行。

## 内容维护

- `src/guide/` 和 `src/en/guide/`：中英文指南。新增页面时同步维护 `.vitepress/config.mts` 中的导航。
- `src/api/api-doc.md` 和 `src/en/api/api-doc.md`：中英文 API 文档。两页通过 `@include` 共用 `src/api/examples.md` 中的 cURL 和 JSON 示例，示例文件不单独生成页面。
- `.vitepress/prompts.ts`：Agent 提示词的唯一来源。构建生成 `/prompt.md`（迁移助手）、`/prompts/{deploy,actions,move,upgrade,xi-mail,convert}.md` 及对应的 `/en/` 版本。`x-mail.md` 是 `xi-mail.md` 的同内容别名。
- `.vitepress/theme/AgentPrompt.vue`：任务选择、复制文本、复制链接和预览。`src/public/_headers` 设置 Markdown 的响应类型。
- `src/public/` 中的文件会原样公开，请只存放可公开的站点资源。
