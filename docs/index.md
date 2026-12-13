---
layout: home

hero:
  name: "@hum2a/persona5-assets"
  text: Manifest · API · CLI
  tagline: "Code-only npm package for Humza’s private Persona 5 asset vault. Query offline; pull licence-gated files from p5.humza.website."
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
    - theme: alt
      text: Worker
      link: /worker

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

| Link | Purpose |
| --- | --- |
| [npm](https://www.npmjs.com/package/@hum2a/persona5-assets) | Install `@hum2a/persona5-assets` |
| [Worker health](https://p5.humza.website/health) | Live API base `https://p5.humza.website` |
| [GitHub](https://github.com/Hum2a/persona5-assets) | Source (code + manifest only) |

### Related

| Project | URL |
| --- | --- |
| Playground | [playground.humza.website](https://playground.humza.website) |
| One More! | [one-more.humza.website](https://one-more.humza.website) |
| Take Your Day | [take-your-day.humza.website](https://take-your-day.humza.website) |
| Humza | [humza.website](https://humza.website) |

::: warning Personal use only
All artwork and 3D models are © ATLUS / SEGA / P-Studio. Keep downloaded asset files private. This docs site only contains text and code, never the asset files. Never commit `P5_ASSETS_KEY`.
:::

</div>
