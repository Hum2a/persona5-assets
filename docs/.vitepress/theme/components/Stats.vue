<script setup lang="ts">
import ref from '../../data/reference.json';

const fmt = (n: number) => n.toLocaleString('en-GB');
const gb = (n: number) => (n / 1024 / 1024 / 1024).toFixed(2) + ' GB';
const items = [
  { v: fmt(ref.entries), l: 'assets in manifest' },
  { v: fmt(ref.art), l: 'artwork images' },
  { v: fmt(ref.model), l: '3D model zips' },
  { v: fmt(ref.games.length), l: 'games' },
  { v: gb(ref.bytes.total), l: 'total size' },
];
</script>

<template>
  <div class="p5-stats">
    <div v-for="i in items" :key="i.l" class="p5-stat">
      <div class="v">{{ i.v }}</div>
      <div class="l">{{ i.l }}</div>
    </div>
  </div>
</template>
