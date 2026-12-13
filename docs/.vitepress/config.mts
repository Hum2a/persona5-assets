import { defineConfig } from 'vitepress';

export default defineConfig({
  title: 'persona5-assets docs',
  titleTemplate: ':title | persona5-assets docs',
  description: 'API and CLI reference for the private @hum2a/persona5-assets package.',
  lang: 'en-GB',
  cleanUrls: true,
  lastUpdated: false,
  head: [
    ['meta', { name: 'robots', content: 'noindex, nofollow' }],
    ['meta', { name: 'theme-color', content: '#c8102e' }],
  ],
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
    outline: { level: [2, 3] },
    footer: {
      message: 'Personal use only. Assets © ATLUS / SEGA / P-Studio. This site contains no artwork or model files.',
    },
  },
});
