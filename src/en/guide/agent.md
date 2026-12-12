# Agent prompts

Open the [K-Mail repository](https://github.com/james-6-23/k-mail) in an agent such as Claude Code, Codex or OpenCode. Select a task and copy the full prompt, or give a web-enabled agent the `.md` link.

<AgentPrompt />

## Using a prompt

1. Choose **New deployment** for the dashboard or local Wrangler. For [GitHub Actions](./actions), open your own fork of `k-mail` and choose **GitHub Actions**. If you need to move data, start with **Migration assistant** or **From Xi-Mail** for [Xi-Mail (X-Mail)](./xi-mail).
2. Paste the full prompt. If using a link, ask the agent to read the Markdown and identify the source, target and plan before proceeding.
3. For local deployment, authenticate to Cloudflare on your machine. For Actions, give the agent your fork URL and target branch. Enter credentials directly in the fork’s Actions secrets. Keep passwords, tokens and database exports out of chat.
4. Check the database and file storage named in the plan. Expect a redacted report with tests, outstanding work and rollback instructions.

## Check Cloudflare resources with an agent {#cf}

Every prompt includes read-only [Cloudflare CLI (`cf`)](https://developers.cloudflare.com/cf/) checks. The agent verifies the account, Worker, D1, KV and optional R2, then checks MX, TXT and the effective [Email Routing rules](./mail) for the receiving domain. Resolve name collisions, access issues and incomplete pagination before creating or reusing resources.

**Keep using Wrangler if you already have it.** K-Mail uses its own scripts and Wrangler to build, deploy and import or export D1. Moving mail does not require `cf migrate`, which [converts project configuration](https://developers.cloudflare.com/cf/wrangler/). Without `cf`, the agent can use Wrangler, an authorized MCP server or the dashboard.

::: details Optional Cloudflare CLI setup
Follow [Install and sign in](https://developers.cloudflare.com/cf/get-started/). Skip installation if you already have the Cloudflare CLI. Approve the first interactive sign-in in your browser. Wrangler and `cf` store separate logins.

```sh
pnpm add --global cf
cf --version
cf auth login
cf auth whoami
```

For [CI or unattended runs](https://developers.cloudflare.com/cf/ci/), provide `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` through a secure environment. The environment token takes precedence over a stored login. When switching accounts, verify the site and receiving domain separately.
:::

Check `cf --help` for available commands. Recent releases support `cf cli search "list email routing rules"` for commands and `cf docs search "email routing subdomains"` for documentation. On older versions, start with `cf email-routing --help`. See [cf for coding agents](https://developers.cloudflare.com/cf/agents/) and [Cloudflare Agent Setup](https://developers.cloudflare.com/agent-setup/prompt.md).

## Public Markdown endpoints

These return Markdown directly. No login or JavaScript execution is required.

| Task | URL |
| --- | --- |
| Choose the migration path | <a href="/en/prompt.md" target="_blank" rel="noopener">/en/prompt.md</a> |
| New deployment (dashboard or Wrangler) | <a href="/en/prompts/deploy.md" target="_blank" rel="noopener">/en/prompts/deploy.md</a> |
| GitHub Actions | <a href="/en/prompts/actions.md" target="_blank" rel="noopener">/en/prompts/actions.md</a> |
| Move to a new D1 | <a href="/en/prompts/move.md" target="_blank" rel="noopener">/en/prompts/move.md</a> |
| Upgrade Cloud Mail / K-Mail in place | <a href="/en/prompts/upgrade.md" target="_blank" rel="noopener">/en/prompts/upgrade.md</a> |
| Migrate from Xi-Mail | <a href="/en/prompts/xi-mail.md" target="_blank" rel="noopener">/en/prompts/xi-mail.md</a> |
| Import a different system | <a href="/en/prompts/convert.md" target="_blank" rel="noopener">/en/prompts/convert.md</a> |
