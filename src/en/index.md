---
layout: home
title: K-Mail · Deployment and migration
titleTemplate: false
hero:
  name: K-Mail
  text: Mail on your domain
  tagline: Host your inbox on Cloudflare Workers or bring your existing accounts, messages and files to K-Mail.
  image:
    src: /hero.svg
    alt: K-Mail envelope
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
    details: Configure repository secrets to run checks, deploy code and upgrade the database on push.
    link: /en/guide/actions
    linkText: Set up automation
  - icon: { src: /send.svg, alt: '' }
    title: Domains & delivery
    details: Set up routing and an outbound provider, then test your first external message.
    link: /en/guide/mail
    linkText: Connect your domain
---
