<script setup lang="ts">
import { computed } from 'vue';
import ref from '../../data/reference.json';

type Row = { value: string | null; total: number; art: number; model: number };

const props = withDefaults(
  defineProps<{
    field: 'games' | 'categories' | 'characters' | 'platforms' | 'modelFolders' | 'extensions';
    label?: string;
    /** Show art / model split columns. */
    split?: boolean;
    /** Only rows that have at least one entry of this type. */
    only?: 'art' | 'model';
  }>(),
  { label: 'Value', split: true }
);

const rows = computed<Row[]>(() => {
  const all = (ref as any)[props.field] as Row[];
  return props.only ? all.filter((r) => r[props.only!] > 0) : all;
});
const showSplit = computed(() => props.split && props.field !== 'platforms');
</script>

<template>
  <div class="p5-table-wrap">
    <table class="p5-table">
      <thead>
        <tr>
          <th>{{ label }}</th>
          <th class="num">Total</th>
          <th v-if="showSplit" class="num">Art</th>
          <th v-if="showSplit" class="num">Models</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="r in rows" :key="String(r.value)">
          <td>
            <code v-if="r.value !== null">{{ r.value }}</code>
            <span v-else class="p5-muted">null (no value)</span>
          </td>
          <td class="num">{{ r.total }}</td>
          <td v-if="showSplit" class="num">{{ r.art }}</td>
          <td v-if="showSplit" class="num">{{ r.model }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
