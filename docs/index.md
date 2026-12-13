---
layout: home

hero:
  name: "@hum2a/persona5-assets"
  text: API & CLI reference
  tagline: "Look things up and copy snippets: manifest queries, pull downloads and the CLI."
  actions:
    - theme: brand
      text: Getting started
      link: /getting-started
    - theme: alt
      text: JavaScript API
      link: /api
    - theme: alt
      text: CLI
      link: /cli

features:
  - title: JavaScript API
    details: Every export with its signature, TypeScript types and a copyable example.
    link: /api
  - title: Filter cookbook
    details: Ready-made list() filters for games, characters, categories and platforms.
    link: /filters
  - title: CLI
    details: pull, list, copy, info, games, characters and categories, with every flag.
    link: /cli
  - title: Recipes
    details: Download assets into Vite, Next or Astro, run a postinstall download, build on Cloudflare Pages.
    link: /recipes
---

<script setup>
import Stats from './.vitepress/theme/components/Stats.vue';
</script>

<div style="max-width: 1152px; margin: 0 auto; padding: 0 24px;">

## What's in the package

<Stats />

The counts above are generated from `manifest.json` when the site is built. See [Reference values](/values) for the full lists of games, categories, characters and platforms.

::: warning Personal use only
All artwork and 3D models are © ATLUS / SEGA / P-Studio. Keep downloaded asset files private. This docs site only contains text and code, never the asset files.
:::

</div>
