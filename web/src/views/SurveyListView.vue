<template>
  <div class="list-page">
    <div class="topbar">
      <h2>我的问卷</h2>
      <div class="user-area">
        <span class="user">{{ auth.user?.name || auth.user?.email }}</span>
        <el-button size="small" @click="onLogout">退出登录</el-button>
      </div>
    </div>

    <div class="toolbar">
      <el-button type="primary" @click="openCreate">新建问卷</el-button>
    </div>

    <el-table v-loading="loading" :data="surveys" style="width: 100%">
      <el-table-column prop="id" label="#" width="60" />
      <el-table-column prop="title" label="标题" min-width="180" />
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="row.status === 'published' ? 'success' : 'info'">
            {{ statusText(row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="创建时间" width="180" />
      <el-table-column label="操作" width="460">
        <template #default="{ row }">
          <el-button size="small" @click="goDesign(row.id)">设计</el-button>
          <el-button
            size="small"
            type="success"
            :disabled="row.status === 'published'"
            @click="onPublish(row.id)"
          >
            发布
          </el-button>
          <el-button size="small" @click="onExport(row.id)">导出</el-button>
          <el-button size="small" @click="goStats(row.id)">统计</el-button>
          <el-button size="small" type="danger" @click="onDelete(row.id)">
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 新建问卷弹窗 -->
    <el-dialog v-model="dialogVisible" title="新建问卷" width="420px">
      <el-form label-width="64px">
        <el-form-item label="标题">
          <el-input v-model="createForm.title" placeholder="如：社团招新报名表" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input
            v-model="createForm.description"
            type="textarea"
            :rows="2"
            placeholder="选填"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="creating" @click="onCreate">
          创建
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useAuthStore } from '../stores/auth';
import {
  createSurveyApi,
  deleteSurveyApi,
  exportSurveyCsv,
  listSurveysApi,
  publishSurveyApi,
  type Survey,
} from '../api/surveys';

const router = useRouter();
const auth = useAuthStore();

const loading = ref(false);
const creating = ref(false);
const surveys = ref<Survey[]>([]);
const dialogVisible = ref(false);
const createForm = reactive({ title: '', description: '' });

function statusText(status: string) {
  if (status === 'published') return '已发布';
  if (status === 'closed') return '已结束';
  return '草稿';
}

async function loadSurveys() {
  loading.value = true;
  try {
    const { data } = await listSurveysApi();
    surveys.value = data;
  } catch {
    ElMessage.error('加载问卷列表失败');
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  createForm.title = '';
  createForm.description = '';
  dialogVisible.value = true;
}

async function onCreate() {
  if (!createForm.title.trim()) {
    ElMessage.warning('请填写标题');
    return;
  }
  creating.value = true;
  try {
    const { data } = await createSurveyApi({
      title: createForm.title.trim(),
      description: createForm.description.trim() || undefined,
      schema: { version: 1, questions: [] },
    });
    ElMessage.success('创建成功');
    dialogVisible.value = false;
    await loadSurveys();
    // 创建后直接进入设计器
    router.push(`/surveys/${data.id}/design`);
  } catch {
    ElMessage.error('创建失败');
  } finally {
    creating.value = false;
  }
}

async function onPublish(id: number) {
  try {
    await publishSurveyApi(id);
    ElMessage.success('已发布');
    await loadSurveys();
  } catch {
    ElMessage.error('发布失败');
  }
}

async function onExport(id: number) {
  try {
    const blob = await exportSurveyCsv(id);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `survey-${id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  } catch {
    ElMessage.error('导出失败');
  }
}

async function onDelete(id: number) {
  try {
    await ElMessageBox.confirm('确定删除这个问卷吗？', '提示', {
      type: 'warning',
    });
  } catch {
    return; // 用户点了取消
  }
  try {
    await deleteSurveyApi(id);
    ElMessage.success('已删除');
    await loadSurveys();
  } catch {
    ElMessage.error('删除失败');
  }
}

function goDesign(id: number) {
  router.push(`/surveys/${id}/design`);
}

function goStats(id: number) {
  router.push(`/surveys/${id}/stats`);
}

function onLogout() {
  auth.logout();
  router.push('/login');
}

onMounted(loadSurveys);
</script>

<style scoped>
.list-page {
  min-height: 100vh;
  padding: 20px 28px;
}
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #ebeef5;
  padding-bottom: 12px;
  margin-bottom: 16px;
}
.topbar h2 {
  margin: 0;
}
.user-area {
  display: flex;
  align-items: center;
  gap: 12px;
}
.user {
  color: #606266;
}
.toolbar {
  margin-bottom: 16px;
}
</style>