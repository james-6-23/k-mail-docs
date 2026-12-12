# Wrangler 命令行

以下命令从 `k-mail` 邮箱仓库根目录执行，推荐 Node.js 24 与 pnpm 12，和项目的 GitHub Actions 环境一致。已有本地仓库时跳过克隆。

## 安装与授权

```sh
git clone https://github.com/james-6-23/k-mail.git
cd k-mail
pnpm install --frozen-lockfile
pnpm --filter mail-worker exec wrangler whoami
```

如果尚未登录，执行 `pnpm --filter mail-worker exec wrangler login`，在浏览器里完成授权。已安装并登录 Wrangler 时，先确认显示的账号就是目标账号。

## 确认配置

新站使用 `mail-worker/wrangler.toml`。如果要自定义 Worker 名称或指定已有数据库，可在**尚无本地配置时**复制一份：

```sh
cp -n mail-worker/wrangler.toml mail-worker/wrangler.local.toml
```

在本地副本中修改 `name`。复用资源时，更新原来的绑定段落，**不要追加重复绑定**。核对数据库实际名称和 ID。已有数据先[备份并判定迁移路径](./migration)。

```toml
[[d1_databases]]
binding = "db"
database_name = "实际的 D1 名称"
database_id = "实际的 D1 ID"

[[kv_namespaces]]
binding = "kv"
id = "实际的 KV ID"
```

本地文件由 Git 忽略。`pnpm run deploy` 优先选择它；直接调用 `wrangler` 时，需手动指定相同的 `--config`。

### 复用旧配置时检查静态资源 {#assets}

对照当前 `mail-worker/wrangler.toml`，将本地配置中已有的 `[assets]` 下的 `not_found_handling` 改为 `"none"`。保留 `directory`、`binding` 和 `run_worker_first`。构建产物里的 `_redirects` 会把 `/login` 和 `/share` 交给首页处理。已经下线的 `/assets/` 脚本应返回 404，返回首页 HTML 会导致工作台或管理页面加载失败。

## 检查与发布

```sh
pnpm --filter mail-web run typecheck
pnpm --filter mail-web run test
pnpm test
pnpm run build
pnpm run deploy
```

最后一条命令是仓库的**邮箱主站**脚本，会构建网页并发布 Worker。首次部署时可以自动创建 D1 和 KV。部署前如需验证配置，先执行 `pnpm --filter mail-worker exec wrangler deploy --dry-run`，有本地配置时追加 `--config wrangler.local.toml`。

## 配置 Secrets

以下命令会交互式要求输入值。使用本地配置时，每条命令都要追加 `--config wrangler.local.toml`。更新旧站时不要无故覆盖已有密钥。

```sh
pnpm --filter mail-worker exec wrangler secret put jwt_secret
pnpm --filter mail-worker exec wrangler secret put init_secret
pnpm --filter mail-worker exec wrangler secret put password
```

在控制台设置 `admin` 和 `domain`。或者发布前写入本地配置的 `[vars]` 段：

```toml
[vars]
domain = ["example.com"]
admin = "admin@example.com"
```

两项变量均使用小写名称。按照[初始化步骤](./deploy#init)完成建表，再[验证收发信](./mail)。
