# 更新与回退

只更新同一个 K-Mail 站点时，沿用原来的 Worker、数据库、KV 和文件存储。需要换库或换账号时，请先读[迁移指南](./migration)。

## 发布前

1. 在 **系统设置 → 关于系统** 记录当前部署提交，对照仓库变更。记录 Cloudflare 中可以回退的版本。
2. 核对主站名称、D1 ID、KV ID、文件存储、收信路由和 Secrets。保存[可恢复的备份](./migration#backup)。
3. 确认变更是否需要运行初始化或单独升级子站。保留原 `jwt_secret`，不要用 `init_secret` 替代。

## 按原来的方式更新

| 方式 | 操作 |
| --- | --- |
| 控制台连接 Git | 同步自己的 Fork，等待对应分支构建完成，检查部署日志 |
| GitHub Actions | 保持原 Secrets，推送主站更新或手动运行工作流。查看 `Initialize / Upgrade Database` 是否执行成功 |
| Wrangler | 更新邮箱代码，确认 `mail-worker/wrangler.local.toml` 绑定，再从 `k-mail` 仓库根目录执行下面的命令 |

```sh
pnpm install --frozen-lockfile
pnpm --filter mail-web run typecheck
pnpm test
pnpm run deploy
```

需要升级表结构且工作流未执行时，安全访问[初始化接口](./deploy#init)。初始化时如已有对应管理员，不会重置其密码。

## 发布后

用普通用户和管理员分别登录，抽查历史邮件及附件，从外部邮箱收一封测试信。使用子站时确认其同步进度继续前进。

如果只有前端或 Worker 代码异常，可以在 **Worker → Deployments** 回退已验证版本。如果表结构或数据已有改变，先按[数据回退步骤](./migration#rollback)处理增量和兼容性。
