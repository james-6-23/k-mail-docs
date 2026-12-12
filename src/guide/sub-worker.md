# 收信子服务器

当收信域名属于另一个 Cloudflare 账号，或希望把来信暂存在独立节点时，使用 `mail-sub-worker`。它没有登录页，也不运行主站的 `/api/init`。已有节点请先看[升级步骤](#upgrade)。

## 部署子站

在 K-Mail 仓库根目录执行。确保当前 Wrangler 登录的是**子站账号**，Worker 名称和 D1 不与主站混用。

```sh
pnpm install --frozen-lockfile --filter mail-sub-worker
pnpm --filter mail-sub-worker exec wrangler whoami
pnpm --filter mail-sub-worker run deploy
# 仅首次部署时设置
pnpm --filter mail-sub-worker exec wrangler secret put api_token
```

若已有 `mail-sub-worker/wrangler.local.toml`，部署脚本会优先使用它，写入 Secret 时也要追加 `--config wrangler.local.toml`。部署后在子站 Worker 的「变量和机密」中核对以下设置。

| 变量 | 内容 |
| --- | --- |
| `api_token` | 至少 32 个字符的独立随机 Secret，与主站中该节点的密钥一致 |
| `domain` | 子站收信后缀，如 `["inbox.example.com"]` |
| `main_url` | 可选主站地址，例如 `https://mail.example.com`，用于实时通知 |
| `retention_days` | 普通队列保留天数，默认 7，`0` 表示不自动清理 |
| `name` | 可选，主站后台显示的节点名称 |

## 接入主站

1. 访问子站的 `/health`，确认 `service` 为 `k-mail-sub`，版本为 1.2.0 或更高。
2. 在主站 **系统设置 → 邮箱域名 → 收信子服务器** 添加节点地址和 `api_token`。点击「测试连接」，核对域名和待拉取数量后保存。**添加后主站会立即尝试拉取积压邮件。**
3. 在主站创建使用该后缀的邮箱。将[邮件路由](./mail)指向子站 Worker。若 `inbox.example.com` 是父 Zone 下的子域，需为每个完整收件地址配置规则。
4. 从站外发送测试信，点击「立即同步」，检查主站收件箱和待拉取数量。若同账号的 `workers.dev` 互访出现 `1042`，请为被访问的 Worker 绑定自定义域名并更新对应地址。

配置了 `main_url` 时，子站会通知主站拉取。打开收件箱或「全部邮件」首页，以及默认的每小时定时任务也会触发拉取。「立即同步」每次最多处理 200 封，大邮件会减少单次处理量。积压较多时可分次同步。

子站来信支持 Telegram 和 Webhook 推送，暂不支持转发到其他邮箱。使用该后缀向站外发信，需在主站[配置发信服务](./mail#sending)。

## 升级已有子站 {#upgrade}

1. 先[更新主站](./update)，再分别将各子站升级到 **1.2.0 或更高版本**。主站发布不会更新子站。版本不兼容时主站会暂停同步，子站仍可暂存来信。
2. 核对 `mail-sub-worker/wrangler.local.toml` 中的 Worker 名称和原 D1 的 `database_id`，保留原 `api_token`。用子站账号执行上方的部署命令，无需重设密钥或手写 SQL。
3. 在主站点击「立即同步」。主站自动补齐 `sub_worker.instance_id`，子站自动创建 `sub_meta`，保存队列 UUID 和已拉取的最高序号。原进度匹配时会自动续拉，否则请[核对队列和进度](#rebind)。

::: warning 暂停同步期间仍会清理
子站每天按 `retention_days` 清理超期的普通邮件，即使主站尚未拉取。长时间维护前请调整保留天数，或暂设为 `0` 并监控 D1 空间。积压处理完毕后恢复原设置。
:::

## 确认与隔离 {#isolation}

主站通过 `/api/pull` 按顺序拉取，处理并保存进度后再通过 `/api/v2/ack` 累计确认。子站只删除该队列已确认范围内的普通邮件。

子站自 1.1.0 起支持隔离。导入重试后仍失败、原件分片不全或收件域名已从子站移除时，主站会先请求隔离原件，成功后才继续。隔离邮件使用负数 ID，不参与累计确认和定时清理。**待拉取为零时仍可能有隔离邮件。** 排除故障后点击「重试隔离邮件」，每次最多 10 封，以新 ID 回到队尾。

## 换库与重建同步进度 {#rebind}

队列 UUID 与 Cloudflare 的 D1 ID 不同。切换前请先处理旧库的积压和隔离邮件并备份。只允许一个主站拉取同一队列。

| 情况 | 操作 |
| --- | --- |
| 误接其他库 | 恢复原 D1 绑定，再点「立即同步」复查 |
| 整体搬迁原队列 | 保留 `sub_meta`、`sub_mail`、`sub_mail_part`、负数 ID 和自增序列。核对主站的 `sub_worker.instance_id` 和 `cursor`，禁止新旧队列副本同时运行 |
| 启用独立新队列 | 使用空 D1。主站提示数据库变更时，点击「确认换库」，核对节点地址、域名、原队列与当前队列 ID 和待拉取数量后再确认 |
| 恢复备份或首次升级后进度冲突 | 对照主站同步位置、子站最高序号和待拉取邮件，确认需要重新拉取后点击「重建同步进度」 |

确认换库和重建进度都会把该节点的同步游标归零。主站保留已有邮件，已启用的节点会立即尝试从当前队列开头拉取。此操作可能重复导入，无法找回已删除的原件。

详见 [子站 README 与接口](https://github.com/james-6-23/k-mail/blob/main/mail-sub-worker/README.md)。
