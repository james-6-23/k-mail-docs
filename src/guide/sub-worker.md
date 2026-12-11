# 收信子服务器

当收信域名属于另一个 Cloudflare 账号，或希望把来信暂存在独立节点时，使用 `mail-sub-worker`。它没有登录页，也不运行主站的 `/api/init`。

## 部署子站

在 K-Mail 仓库根目录执行。确保当前 Wrangler 登录的是**子站账号**，Worker 名称和 D1 不与主站混用。

```sh
pnpm install --frozen-lockfile --filter mail-sub-worker
pnpm --filter mail-sub-worker exec wrangler whoami
pnpm --filter mail-sub-worker run deploy
pnpm --filter mail-sub-worker exec wrangler secret put api_token
```

若已有 `mail-sub-worker/wrangler.local.toml`，部署脚本会优先使用它；写入 Secret 时也要追加 `--config wrangler.local.toml`。已有子站保留原 D1 绑定。

| 变量 | 内容 |
| --- | --- |
| `api_token` | 至少 32 个字符的独立随机 Secret，与主站中该节点的密钥一致 |
| `domain` | 子站收信后缀，如 `["inbox.example.com"]` |
| `main_url` | 可选主站地址，例如 `https://mail.example.com`，用于实时通知 |
| `retention_days` | 未拉取邮件保留天数，默认 7，`0` 表示不自动清理 |

## 接入主站

1. 访问子站的 `/health`，确认服务名为 `k-mail-sub`，核对版本。
2. 为子站收信后缀[配置邮件路由](./mail)，Catch-all 指向子站。
3. 在主站 **系统设置 → 邮箱域名 → 收信子服务器** 添加节点地址和密钥，测试连接并保存。
4. 创建使用该后缀的邮箱，发送测试信，观察同步进度。若同账号的 `workers.dev` 互访出现 `1042`，请为子站绑定自定义域名。

## 确认与隔离 {#isolation}

主站按游标拉取，提交邮件和进度后才确认删除。子站 1.1.0 起支持批量读取和异常隔离。导入仍失败的原件会保留在子站，管理员可在修复问题后点击 **重试隔离邮件**，每次最多 10 封。

隔离邮件使用负数 ID，与正常队列分开。它们不参与普通清理。整个子站搬迁时要保留 `sub_mail`、`sub_mail_part`、负数 ID 和自增序列，同时对照主站 `sub_worker.cursor`，不要让两个主站同时拉取。

详见 [子站 README 与接口](https://github.com/james-6-23/k-mail/blob/main/mail-sub-worker/README.md)。
