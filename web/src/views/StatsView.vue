<template>
  <div class="stats-page">
    <div class="topbar">
      <el-button @click="router.push('/surveys')">← 返回</el-button>
      <h2>{{ stats?.title || '统计' }}</h2>
      <span class="spacer" />
      <el-tag type="info">共 {{ stats?.totalResponses ?? 0 }} 份答卷</el-tag>
    </div>

    <div v-loading="loading">
      <el-empty
        v-if="!loading && stats && stats.totalResponses === 0"
        description="还没有答卷，先去填写一份吧"
      />

      <template v-if="stats && stats.totalResponses > 0">
        <el-card v-for="q in stats.questions" :key="q.id" class="q-card">
          <div class="q-head">
            <h3>{{ q.title }}</h3>
            <span class="q-meta">
              {{ typeLabel(q.type) }} · 作答 {{ q.answered }}/{{ q.total }}
            </span>
          </div>

          <!-- 单选/多选：饼图 -->
          <ChartBlock
            v-if="q.type === 'single' || q.type === 'multiple'"
            :option="pieOption(q)"
          />

          <!-- 评分：平均分 + 柱状图 -->
          <div v-else-if="q.type === 'rating'">
            <p class="avg">平均分：<strong>{{ q.average }}</strong></p>
            <ChartBlock :option="barOption(q)" />
          </div>

          <!-- 填空：样本列表 -->
          <div v-else-if="q.type === 'text'">
            <el-empty
              v-if="!q.samples || q.samples.length === 0"
              description="暂无填写"
            />
            <ul v-else class="samples">
              <li v-for="(s, i) in q.samples" :key="i">{{ s }}</li>
            </ul>
          </div>
        </el-card>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import ChartBlock from '../components/ChartBlock.vue';
import {
  getStatsApi,
  type StatsQuestion,
  type SurveyStats,
} from '../api/surveys';

const route = useRoute();
const router = useRouter();

const stats = ref<SurveyStats | null>(null);
const loading = ref(false);

function typeLabel(type: string) {
  const map: Record<string, string> = {
    single: '单选题',
    multiple: '多选题',
    text: '填空题',
    rating: '评分题',
  };
  return map[type] ?? type;
}

/** 饼图配置 */
function pieOption(q: StatsQuestion) {
  return {
    tooltip: { trigger: 'item' },
    legend: { bottom: 0, type: 'scroll' },
    series: [
      {
        type: 'pie',
        radius: ['40%', '65%'],
        data: (q.options ?? []).map((o) => ({
          name: o.label,
          value: o.count,
        })),
        label: { formatter: '{b}: {c} ({d}%)' },
      },
    ],
  };
}

/** 柱状图配置 */
function barOption(q: StatsQuestion) {
  return {
    tooltip: {},
    grid: { left: 40, right: 20, top: 20, bottom: 30 },
    xAxis: {
      type: 'category',
      data: (q.distribution ?? []).map((d) => String(d.value)),
    },
    yAxis: { type: 'value' },
    series: [
      {
        type: 'bar',
        data: (q.distribution ?? []).map((d) => d.count),
        barWidth: '40%',
      },
    ],
  };
}

async function load() {
  loading.value = true;
  try {
    const { data } = await getStatsApi(Number(route.params.id));
    stats.value = data;
  } catch {
    ElMessage.error('加载统计失败');
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<style scoped>
.stats-page {
  min-height: 100vh;
  padding: 20px 28px;
}
.topbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}
.topbar h2 {
  margin: 0;
}
.spacer {
  flex: 1;
}
.q-card {
  margin-bottom: 16px;
}
.q-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}
.q-head h3 {
  margin: 0 0 8px;
  font-size: 16px;
}
.q-meta {
  color: #909399;
  font-size: 13px;
}
.avg {
  margin: 0 0 8px;
  color: #606266;
}
.samples {
  margin: 0;
  padding-left: 20px;
  line-height: 1.9;
  color: #606266;
}
</style>