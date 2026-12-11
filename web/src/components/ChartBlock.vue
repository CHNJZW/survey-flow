<template>
  <div ref="el" class="chart" :style="{ height: height + 'px' }" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as echarts from 'echarts';

const props = withDefaults(
  defineProps<{ option: Record<string, unknown>; height?: number }>(),
  { height: 260 },
);

const el = ref<HTMLDivElement | null>(null);
let chart: echarts.ECharts | null = null;

function resize() {
  chart?.resize();
}

onMounted(() => {
  if (!el.value) return;
  chart = echarts.init(el.value);
  chart.setOption(props.option as echarts.EChartsOption);
  window.addEventListener('resize', resize);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', resize);
  chart?.dispose();
  chart = null;
});

watch(
  () => props.option,
  (opt) => {
    chart?.setOption(opt as echarts.EChartsOption, true);
  },
  { deep: true },
);
</script>

<style scoped>
.chart {
  width: 100%;
}
</style>