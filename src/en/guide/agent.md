# Agent prompts

Open the [K-Mail repository](https://github.com/james-6-23/k-mail) in an agent such as Claude Code, Codex or OpenCode. Select a task and copy the full prompt, or give a web-enabled agent the `.md` link.

<AgentPrompt />

## Using a prompt

1. Choose **New deployment** for an empty environment. Use **Migration assistant** to identify an existing system. If you use [Xi-Mail (X-Mail)](./xi-mail), select **From Xi-Mail**, not an in-place upgrade.
2. Paste the full prompt. If using a link, ask the agent to read the Markdown and identify the source, target and plan before proceeding.
3. Authenticate to Cloudflare locally. Tell the agent which resources to use. Keep passwords, tokens and database exports out of chat.
4. Check the database and file storage named in the plan. Expect a redacted report with tests, outstanding work and rollback instructions.

## Official environment setup

The [Cloudflare Agent Setup prompt](https://developers.cloudflare.com/agent-setup/prompt.md) explains skills, MCP servers and the optional CLI. Every K-Mail prompt includes that link.

This repository uses Wrangler. If you already have an authenticated installation, check the target account with `wrangler whoami`. Follow the selected K-Mail prompt for the actual deployment or migration.

## Public Markdown endpoints

These return Markdown directly. No login or JavaScript execution is required.

| Task | URL |
| --- | --- |
| Choose the migration path | <a href="/en/prompt.md" target="_blank" rel="noopener">/en/prompt.md</a> |
| Deploy a new site | <a href="/en/prompts/deploy.md" target="_blank" rel="noopener">/en/prompts/deploy.md</a> |
| Move to a new D1 | <a href="/en/prompts/move.md" target="_blank" rel="noopener">/en/prompts/move.md</a> |
| Upgrade Cloud Mail / K-Mail in place | <a href="/en/prompts/upgrade.md" target="_blank" rel="noopener">/en/prompts/upgrade.md</a> |
| Migrate from Xi-Mail | <a href="/en/prompts/xi-mail.md" target="_blank" rel="noopener">/en/prompts/xi-mail.md</a> |
| Import a different system | <a href="/en/prompts/convert.md" target="_blank" rel="noopener">/en/prompts/convert.md</a> |
