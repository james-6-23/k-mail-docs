---
layout: home
title: K-Mail · Deployment, usage and migration
titleTemplate: false
hero:
  name: K-Mail
  text: Mail on your domain
  tagline: Host your inbox on Cloudflare Workers or bring your existing accounts, messages and files to K-Mail.
  image:
    src: /hero.svg
    alt: K-Mail envelope holding a document with a blue bookmark
  actions:
    - theme: brand
      text: Quick start
      link: /en/guide/quick-start
    - theme: alt
      text: Migration
      link: /en/guide/migration
    - theme: alt
      text: Agent prompts
      link: /en/guide/agent
features:
  - icon: { src: /dashboard.svg, alt: '' }
    title: Cloudflare dashboard
    details: Connect your GitHub repository and configure the administrator and runtime settings in a browser.
    link: /en/guide/deploy
    linkText: Follow the steps
  - icon: { src: /terminal.svg, alt: '' }
    title: Wrangler CLI
    details: Build and deploy locally with explicit database and storage bindings.
    link: /en/guide/cli
    linkText: View commands
  - icon: { src: /branch.svg, alt: '' }
    title: GitHub Actions
    details: Set up your fork to test, deploy and initialize K-Mail from a workflow.
    link: /en/guide/actions
    linkText: Setup and agent prompt
  - icon: { src: /send.svg, alt: '' }
    title: Domains & delivery
    details: Set up routing and an outbound provider, then test your first external message.
    link: /en/guide/mail
    linkText: Connect your domain
  - icon: { src: /inbox.svg, alt: '' }
    title: Workbench
    details: Manage multiple addresses, find codes and links, translate messages and recover deleted mail.
    link: /en/guide/workbench
    linkText: Use the workbench
  - icon: { src: /key.svg, alt: '' }
    title: Passkeys & API keys
    details: Sign in with a passkey, approve owner actions and set API scopes and expiration dates for each app.
    link: /en/guide/passkeys
    linkText: Manage keys
---
