<template>
  <div class="fill-page">
    <div v-if="loading" class="tip">加载中...</div>

    <!-- 提交成功 -->
    <el-result
      v-else-if="submitted"
      icon="success"
      title="提交成功"
      sub-title="感谢你的参与！"
    />

    <!-- 问卷不可访问 -->
    <el-result
      v-else-if="error"
      icon="warning"
      title="无法访问"
      :sub-title="error"
    />

    <!-- 填写表单 -->
    <el-card v-else-if="survey" class="fill-card">
      <h2 class="survey-title">{{ survey.title }}</h2>
      <p v-if="survey.description" class="survey-desc">
        {{ survey.description }}
      </p>

      <el-form label-position="top" @submit.prevent="onSubmit">
        <div
          v-for="(q, i) in survey.schema.questions"
          :key="q.id"
          class="question"
        >
          <div class="q-title">
            <span v-if="q.required" class="required">*</span>
            {{ i + 1 }}. {{ q.title }}
          </div>

          <!-- 单选 -->
          <el-radio-group
            v-if="q.type === 'single'"
            v-model="answers[q.id]"
            class="answer"
          >
            <el-radio
              v-for="opt in q.options || []"
              :key="opt.id"
              :value="opt.id"
            >
              {{ opt.label }}
            </el-radio>
          </el-radio-group>

          <!-- 多选 -->
          <el-checkbox-group
            v-else-if="q.type === 'multiple'"
            v-model="answers[q.id]"
            class="answer"
          >
            <el-checkbox
              v-for="opt in q.options || []"
              :key="opt.id"
              :value="opt.id"
            >
              {{ opt.label }}
            </el-checkbox>
          </el-checkbox-group>

          <!-- 填空 -->
          <el-input
            v-else-if="q.type === 'text'"
            v-model="answers[q.id]"
            placeholder="请输入"
            class="answer"
          />

          <!-- 评分 -->
          <el-rate
            v-else-if="q.type === 'rating'"
            v-model="answers[q.id]"
            :max="q.max || 5"
            class="answer"
          />
        </div>

        <el-button
          type="primary"
          native-type="submit"
          :loading="submitting"
          class="submit"
        >
          提交
        </el-button>
      </el-form>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import {
  getPublicSurveyApi,
  submitResponseApi,
  type PublicSurvey,
} from '../api/public';

const route = useRoute();

const survey = ref<PublicSurvey | null>(null);
const answers = reactive<Record<string, any>>({});
const loading = ref(false);
const submitting = ref(false);
const submitted = ref(false);
const error = ref('');

function errorMessage(e: unknown, fallback: string): string {
  const err = e as { response?: { data?: { message?: string } } };
  return err.response?.data?.message ?? fallback;
}

async function load() {
  const id = Number(route.params.id);
  loading.value = true;
  try {
    const { data } = await getPublicSurveyApi(id);
    survey.value = data;
    // 按题型初始化答案容器
    for (const q of data.schema.questions) {
      if (q.type === 'multiple') {
        answers[q.id] = [];
      } else if (q.type === 'rating') {
        answers[q.id] = 0;
      } else {
        answers[q.id] = '';
      }
    }
  } catch (e) {
    error.value = errorMessage(e, '问卷不存在或未发布');
  } finally {
    loading.value = false;
  }
}

async function onSubmit() {
  if (!survey.value) return;

  // 前端先做必填校验（后端还会再校验一次）
  for (const q of survey.value.schema.questions) {
    const value = answers[q.id];
    const isEmpty =
      value === undefined ||
      value === null ||
      value === '' ||
      (Array.isArray(value) && value.length === 0) ||
      (q.type === 'rating' && value === 0);
    if (q.required && isEmpty) {
      ElMessage.warning(`请填写必填题：${q.title}`);
      return;
    }
  }

  submitting.value = true;
  try {
    await submitResponseApi(survey.value.id, answers);
    submitted.value = true;
  } catch (e) {
    ElMessage.error(errorMessage(e, '提交失败'));
  } finally {
    submitting.value = false;
  }
}

onMounted(load);
</script>

<style scoped>
.fill-page {
  min-height: 100vh;
  padding: 32px 16px;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  background: #f5f7fa;
}
.fill-card {
  width: 680px;
  max-width: 100%;
}
.survey-title {
  margin: 0 0 6px;
}
.survey-desc {
  color: #909399;
  margin: 0 0 20px;
  font-size: 14px;
}
.question {
  margin-bottom: 22px;
}
.q-title {
  font-weight: 500;
  margin-bottom: 10px;
}
.required {
  color: #f56c6c;
  margin-right: 2px;
}
.answer {
  display: block;
}
.submit {
  width: 100%;
}
.tip {
  color: #909399;
  padding: 40px;
}
</style>