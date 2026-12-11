<template>
  <div class="designer">
    <div class="topbar">
      <el-button @click="router.push('/surveys')">← 返回</el-button>
      <h2>{{ survey?.title || '加载中...' }}</h2>
      <el-tag v-if="survey" :type="survey.status === 'published' ? 'success' : 'info'">
        {{ survey.status === 'published' ? '已发布' : '草稿' }}
      </el-tag>
      <span class="spacer" />
      <el-button type="primary" :loading="saving" @click="onSave">保存</el-button>
    </div>

    <div class="body" v-loading="loading">
      <!-- 左栏：题型 -->
      <div class="sidebar">
        <div class="sidebar-title">添加题目</div>
        <el-button class="type-btn" @click="addQuestion('single')">单选题</el-button>
        <el-button class="type-btn" @click="addQuestion('multiple')">多选题</el-button>
        <el-button class="type-btn" @click="addQuestion('text')">填空题</el-button>
        <el-button class="type-btn" @click="addQuestion('rating')">评分题</el-button>
      </div>

      <!-- 中间：画布 -->
      <div class="canvas">
        <el-empty
          v-if="questions.length === 0"
          description="点击左侧按钮添加第一道题"
        />

        <div v-for="(q, i) in questions" :key="q.id" class="q-card">
          <div class="q-head">
            <span class="q-index">Q{{ i + 1 }}</span>
            <el-tag size="small">{{ typeLabel(q.type) }}</el-tag>
            <span class="spacer" />
            <el-button size="small" text :disabled="i === 0" @click="moveUp(i)">
              上移
            </el-button>
            <el-button
              size="small"
              text
              :disabled="i === questions.length - 1"
              @click="moveDown(i)"
            >
              下移
            </el-button>
            <el-button size="small" text type="danger" @click="removeQuestion(i)">
              删除
            </el-button>
          </div>

          <el-input v-model="q.title" placeholder="题目标题" class="q-title" />

          <div class="q-meta">
            <el-checkbox v-model="q.required">必填</el-checkbox>
          </div>

          <!-- 单选/多选：编辑选项 -->
          <div
            v-if="q.type === 'single' || q.type === 'multiple'"
            class="options"
          >
            <div
              v-for="(opt, oi) in (q.options || [])"
              :key="opt.id"
              class="option-row"
            >
              <span class="option-dot">{{ oi + 1 }}</span>
              <el-input v-model="opt.label" placeholder="选项文字" />
              <el-button
                size="small"
                text
                type="danger"
                @click="removeOption(q, oi)"
              >
                删除
              </el-button>
            </div>
            <el-button size="small" @click="addOption(q)">+ 添加选项</el-button>
          </div>

          <!-- 评分：设置满分 -->
          <div v-if="q.type === 'rating'" class="options">
            <span>满分：</span>
            <el-input-number v-model="q.max" :min="1" :max="10" size="small" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import {
  getSurveyApi,
  updateSurveyApi,
  type Survey,
  type SurveyQuestion,
} from '../api/surveys';

const route = useRoute();
const router = useRouter();

const survey = ref<Survey | null>(null);
const questions = ref<SurveyQuestion[]>([]);
const loading = ref(false);
const saving = ref(false);

/** 生成唯一 id（题干/选项都用） */
function newId(prefix: string) {
  return `${prefix}${Date.now().toString(36)}${Math.random()
    .toString(36)
    .slice(2, 5)}`;
}

const defaultTitles: Record<string, string> = {
  single: '单选题',
  multiple: '多选题',
  text: '填空题',
  rating: '评分题',
};

function typeLabel(type: string) {
  return defaultTitles[type] ?? type;
}

/** 添加一道题 */
function addQuestion(type: string) {
  const q: SurveyQuestion = {
    id: newId('q'),
    type,
    title: defaultTitles[type] ?? '题目',
    required: false,
  };
  if (type === 'single' || type === 'multiple') {
    q.options = [
      { id: newId('o'), label: '选项 1' },
      { id: newId('o'), label: '选项 2' },
    ];
  }
  if (type === 'rating') {
    q.max = 5;
  }
  questions.value.push(q);
}

function removeQuestion(index: number) {
  questions.value.splice(index, 1);
}

/** 上移一道题 */
function moveUp(index: number) {
  if (index === 0) return;
  const arr = questions.value;
  [arr[index - 1], arr[index]] = [arr[index], arr[index - 1]];
}

/** 下移一道题 */
function moveDown(index: number) {
  if (index === questions.value.length - 1) return;
  const arr = questions.value;
  [arr[index], arr[index + 1]] = [arr[index + 1], arr[index]];
}

function addOption(q: SurveyQuestion) {
  if (!q.options) q.options = [];
  q.options.push({ id: newId('o'), label: `选项 ${q.options.length + 1}` });
}

function removeOption(q: SurveyQuestion, index: number) {
  q.options?.splice(index, 1);
}

/** 加载问卷及其 schema */
async function load() {
  const id = Number(route.params.id);
  loading.value = true;
  try {
    const { data } = await getSurveyApi(id);
    survey.value = data;
    // 深拷贝一份，避免直接改到接口返回对象
    questions.value = JSON.parse(
      JSON.stringify(data.schema.questions ?? []),
    ) as SurveyQuestion[];
  } catch {
    ElMessage.error('加载问卷失败');
    router.push('/surveys');
  } finally {
    loading.value = false;
  }
}

/** 保存 schema 到后端 */
async function onSave() {
  if (!survey.value) return;

  // 前端先校验
  for (const q of questions.value) {
    if (!q.title || q.title.trim().length === 0) {
      ElMessage.warning('题目标题不能为空');
      return;
    }
    if (
      (q.type === 'single' || q.type === 'multiple') &&
      (!q.options || q.options.length === 0)
    ) {
      ElMessage.warning('选择题至少需要一个选项');
      return;
    }
  }

  saving.value = true;
  try {
    await updateSurveyApi(survey.value.id, {
      schema: { version: 1, questions: questions.value },
    });
    ElMessage.success('保存成功');
  } catch {
    ElMessage.error('保存失败');
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<style scoped>
.designer {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
.topbar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 20px;
  border-bottom: 1px solid #ebeef5;
  background: #fff;
}
.topbar h2 {
  margin: 0;
  font-size: 18px;
}
.spacer {
  flex: 1;
}
.body {
  flex: 1;
  display: flex;
  gap: 16px;
  padding: 16px 20px;
  min-height: 0;
}
.sidebar {
  width: 180px;
  flex-shrink: 0;
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  padding: 12px;
  height: fit-content;
}
.sidebar-title {
  font-size: 13px;
  color: #909399;
  margin-bottom: 8px;
}
.type-btn {
  width: 100%;
  margin: 0 0 8px;
}
.canvas {
  flex: 1;
  min-width: 0;
}
.q-card {
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  padding: 14px 16px;
  margin-bottom: 12px;
}
.q-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}
.q-index {
  font-weight: 600;
  color: #409eff;
}
.q-title {
  margin-bottom: 8px;
}
.q-meta {
  margin-bottom: 8px;
}
.options {
  padding-left: 4px;
}
.option-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}
.option-dot {
  width: 18px;
  text-align: center;
  color: #909399;
  font-size: 13px;
}
</style>