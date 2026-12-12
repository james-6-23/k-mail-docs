import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { defineConfig, type DefaultTheme } from 'vitepress'
import { docsOrigin, promptPath, promptText, repository, scenarios } from './prompts'

const docsRepository = 'https://github.com/james-6-23/k-mail-docs'

function navigation(en: boolean): DefaultTheme.Config {
  const t = (zh: string, english: string) => en ? english : zh
  const base = en ? '/en/' : '/'
  const page = (path: string, zh: string, english: string) => ({ text: t(zh, english), link: `${base}guide/${path}` })
  const start = page('quick-start', '快速开始', 'Quick start')
  const dashboard = page('deploy', '控制台部署', 'Cloudflare dashboard')
  const workbench = page('workbench', '邮箱工作台', 'Workbench')
  const passkeys = page('passkeys', '通行密钥与 API 密钥', 'Passkeys & API keys')
  const admin = page('admin', '管理中心', 'Administration')
  const migration = page('migration', '迁移指南', 'Migration')
  const api = { text: t('API 文档', 'API reference'), link: `${base}api/api-doc` }
  const agent = page('agent', 'Agent 提示词', 'Agent prompts')
  return {
    nav: [
      { text: t('首页', 'Home'), link: base },
      { text: t('部署指南', 'Deployment'), link: start.link, activeMatch: '/guide/(quick-start|deploy|cli|actions|mail|sub-worker|faq)' },
      { text: t('使用指南', 'User guide'), items: [workbench, passkeys, admin], activeMatch: '/guide/(workbench|passkeys|admin)' },
      { ...migration, activeMatch: '/guide/(migration|xi-mail|update)' },
      api,
      agent,
    ],
    sidebar: [
      { text: t('入门', 'Get started'), items: [start, agent] },
      {
        text: t('部署主站', 'Deploy K-Mail'),
        items: [dashboard, page('cli', 'Wrangler 命令行', 'Wrangler CLI'), page('actions', 'GitHub Actions', 'GitHub Actions')],
      },
      {
        text: t('邮箱配置', 'Mail setup'),
        items: [page('mail', '域名与邮件收发', 'Domains & delivery'), page('sub-worker', '收信子服务器', 'Receiving sub-servers')],
      },
      { text: t('使用指南', 'User guide'), items: [workbench, passkeys, admin] },
      { text: t('开发者', 'Developers'), items: [api] },
      {
        text: t('迁移与维护', 'Migration & maintenance'),
        items: [
          migration,
          page('xi-mail', '从 Xi-Mail 迁入', 'Migrate from Xi-Mail'),
          page('update', '更新与回退', 'Updates & rollback'),
          page('faq', '常见问题', 'Troubleshooting'),
        ],
      },
    ],
    outline: { level: [2, 3], label: t('本页目录', 'On this page') },
    sidebarMenuLabel: t('文档目录', 'Menu'),
    returnToTopLabel: t('返回顶部', 'Back to top'),
    langMenuLabel: t('切换语言', 'Change language'),
    darkModeSwitchLabel: t('外观', 'Appearance'),
    lightModeSwitchTitle: t('切换到浅色模式', 'Switch to light mode'),
    darkModeSwitchTitle: t('切换到深色模式', 'Switch to dark mode'),
    skipToContentLabel: t('跳到正文', 'Skip to content'),
    docFooter: { prev: t('上一页', 'Previous'), next: t('下一页', 'Next') },
    editLink: {
      pattern: `${docsRepository}/edit/main/src/:path`,
      text: t('在 GitHub 上编辑此页', 'Edit this page on GitHub'),
    },
    footer: {
      message: `<a href="${repository}">K-Mail</a> · <a href="${docsRepository}">${t('文档源码', 'Docs source')}</a> · MIT License`,
      copyright: `${t('基于', 'Based on')} <a href="https://github.com/maillab/cloud-mail">Cloud Mail</a> ${t('与', 'and')} <a href="https://github.com/PastKing/xi-mail">Xi-Mail</a>`,
    },
  }
}

// 在构建时生成可直接读取的 Markdown，不需要 Worker 脚本或浏览器执行 JS。
const prompts = new Map<string, string>()
for (const lang of ['zh', 'en'] as const) {
  for (const { id } of scenarios) {
    const url = promptPath(lang, id)
    const markdown = promptText(lang, id)
    prompts.set(url, markdown)
    // X-Mail 是别名，复制按钮使用正式名称 Xi-Mail。
    if (id === 'xi-mail') prompts.set(url.replace('xi-mail.md', 'x-mail.md'), markdown)
  }
}

export default defineConfig({
  srcDir: 'src',
  srcExclude: ['api/examples.md'],
  cleanUrls: true,
  title: 'K-Mail',
  lang: 'zh-CN',
  description: '在 Cloudflare Workers 上部署和迁移 K-Mail，管理邮箱、通行密钥和 API 授权。',
  head: [['link', { rel: 'icon', type: 'image/png', sizes: '64x64', href: '/favicon.png?v=docs' }]],
  sitemap: { hostname: docsOrigin },
  transformPageData({ relativePath, frontmatter }) {
    const path = relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')
    frontmatter.head ??= []
    frontmatter.head.push(['link', { rel: 'canonical', href: `${docsOrigin}/${path}` }])
  },
  locales: {
    root: { label: '简体中文', lang: 'zh-CN', themeConfig: navigation(false) },
    en: {
      label: 'English',
      lang: 'en',
      description: 'Deploy and migrate K-Mail on Cloudflare Workers. Manage mailboxes, passkeys and API access.',
      themeConfig: navigation(true),
    },
  },
  themeConfig: {
    siteTitle: 'K-Mail <span class="docs-mark">Docs</span>',
    logo: '/logo.png?v=docs',
    socialLinks: [{ icon: 'github', link: docsRepository }],
    search: {
      provider: 'local',
      options: {
        disableQueryPersistence: true,
        locales: {
          root: {
            translations: {
              button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
              modal: {
                noResultsText: '未找到相关内容',
                resetButtonTitle: '清空搜索',
                footer: { selectText: '打开', navigateText: '选择', closeText: '关闭' },
              },
            },
          },
        },
      },
    },
  },
  vite: {
    plugins: [{
      name: 'k-mail-prompts',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const prompt = prompts.get(req.url?.split('?')[0] ?? '')
          if (!prompt) return next()
          res.setHeader('Content-Type', 'text/markdown; charset=utf-8')
          res.end(prompt)
        })
      },
    }],
  },
  async buildEnd({ outDir }) {
    for (const [path, markdown] of prompts) {
      const file = join(outDir, path)
      await mkdir(dirname(file), { recursive: true })
      await writeFile(file, markdown)
    }
  },
})
