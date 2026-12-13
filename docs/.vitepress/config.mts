import { defineConfig } from 'vitepress';

export default defineConfig({
  title: 'persona5-assets docs',
  titleTemplate: ':title · persona5-assets',
  description:
    'Manifest, query API and CLI for @hum2a/persona5-assets — licence-gated Persona 5 assets via p5.humza.website.',
  lang: 'en-GB',
  cleanUrls: true,
  lastUpdated: false,
  head: [
    ['meta', { name: 'robots', content: 'noindex, nofollow' }],
    ['meta', { name: 'theme-color', content: '#c8102e' }],
  ],
  transformHead({ pageData }) {
    const path = pageData.relativePath === 'index.md'
      ? '/'
      : `/${pageData.relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')}`;
    const href = `https://personaassets.humza.website${path === '/' ? '/' : path}`;
    return [['link', { rel: 'canonical', href }]];
  },
  themeConfig: {
    siteTitle: 'persona5-assets',
    search: {
      provider: 'local',
    },
    nav: [
      { text: 'Getting started', link: '/getting-started' },
      { text: 'API', link: '/api' },
      { text: 'Filters', link: '/filters' },
      { text: 'CLI', link: '/cli' },
      { text: 'Manifest', link: '/manifest' },
      { text: 'Worker', link: '/worker' },
      { text: 'Recipes', link: '/recipes' },
      {
        text: 'Links',
        items: [
          { text: 'npm package', link: 'https://www.npmjs.com/package/@hum2a/persona5-assets' },
          { text: 'Worker health', link: 'https://p5.humza.website/health' },
          { text: 'GitHub', link: 'https://github.com/Hum2a/persona5-assets' },
          { text: 'Playground', link: 'https://playground.humza.website' },
        ],
      },
    ],
    sidebar: [
      {
        text: 'Guide',
        items: [
          { text: 'Overview', link: '/' },
          { text: 'Getting started', link: '/getting-started' },
          { text: 'Recipes', link: '/recipes' },
        ],
      },
      {
        text: 'Reference',
        items: [
          { text: 'JavaScript API', link: '/api' },
          { text: 'list() filter cookbook', link: '/filters' },
          { text: 'CLI', link: '/cli' },
          { text: 'Manifest schema', link: '/manifest' },
          { text: 'Reference values', link: '/values' },
          { text: 'Worker endpoints', link: '/worker' },
        ],
      },
    ],
    socialLinks: [
      { icon: 'github', link: 'https://github.com/Hum2a/persona5-assets' },
      { icon: 'npm', link: 'https://www.npmjs.com/package/@hum2a/persona5-assets' },
    ],
    outline: { level: [2, 3] },
    footer: {
      message:
        'Personal use only. Assets © ATLUS / SEGA / P-Studio. Code + manifest only — never commit P5_ASSETS_KEY or asset binaries.',
      copyright: '© Humza Butt · docs at personaassets.humza.website · API at p5.humza.website',
    },
  },
});
