---
layout: home
title: K-Mail · 部署、使用与迁移指南
titleTemplate: false
hero:
  name: K-Mail
  text: 从域名到收件箱
  tagline: 在 Cloudflare Workers 上搭建自己的域名邮箱，或将现有账号、邮件和附件迁到 K-Mail。
  image:
    src: /hero.svg
    alt: 装着文档和蓝色书签的 K-Mail 信封
  actions:
    - theme: brand
      text: 快速开始
      link: /guide/quick-start
    - theme: alt
      text: 迁移指南
      link: /guide/migration
    - theme: alt
      text: Agent 提示词
      link: /guide/agent
features:
  - icon: { src: /dashboard.svg, alt: '' }
    title: 控制台部署
    details: 不用命令行。通过 Cloudflare 连接 GitHub，配置管理员和运行时变量。
    link: /guide/deploy
    linkText: 按界面操作
  - icon: { src: /terminal.svg, alt: '' }
    title: Wrangler 命令行
    details: 在本地构建和发布 Worker，明确指定要使用的数据库和存储。
    link: /guide/cli
    linkText: 查看命令
  - icon: { src: /branch.svg, alt: '' }
    title: GitHub Actions
    details: 在自己的 Fork 中配置 Secrets，由工作流检查、部署和初始化主站。
    link: /guide/actions
    linkText: 部署步骤与 Agent 提示词
  - icon: { src: /send.svg, alt: '' }
    title: 域名与邮件收发
    details: 配置邮件路由、域名后缀与发信服务，测试第一封站外来信。
    link: /guide/mail
    linkText: 接通邮箱
  - icon: { src: /inbox.svg, alt: '' }
    title: 邮箱工作台
    details: 管理多个地址，查找验证码和操作链接，翻译邮件或从回收站恢复误删的邮件。
    link: /guide/workbench
    linkText: 使用工作台
  - icon: { src: /key.svg, alt: '' }
    title: 通行密钥与 API 密钥
    details: 用 Passkey 登录和确认站长操作，为每个应用设置 API 权限和有效期。
    link: /guide/passkeys
    linkText: 管理密钥
---
