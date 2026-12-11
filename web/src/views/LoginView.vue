<template>
  <div class="login-page">
    <el-card class="login-card">
      <h1 class="brand">SurveyFlow</h1>
      <p class="subtitle">低代码问卷与数据洞察平台</p>

      <el-tabs v-model="activeTab">
        <el-tab-pane label="登录" name="login">
          <el-form label-width="64px" :model="loginForm" @submit.prevent="onLogin">
            <el-form-item label="邮箱">
              <el-input v-model="loginForm.email" placeholder="请输入邮箱" />
            </el-form-item>
            <el-form-item label="密码">
              <el-input
                v-model="loginForm.password"
                type="password"
                placeholder="请输入密码"
                show-password
              />
            </el-form-item>
            <el-button
              type="primary"
              native-type="submit"
              :loading="loading"
              class="submit"
            >
              登录
            </el-button>
          </el-form>
        </el-tab-pane>

        <el-tab-pane label="注册" name="register">
          <el-form label-width="64px" :model="registerForm" @submit.prevent="onRegister">
            <el-form-item label="昵称">
              <el-input v-model="registerForm.name" placeholder="你的昵称" />
            </el-form-item>
            <el-form-item label="邮箱">
              <el-input v-model="registerForm.email" placeholder="如 lisi5@example.com" />
            </el-form-item>
            <el-form-item label="密码">
              <el-input
                v-model="registerForm.password"
                type="password"
                placeholder="至少 8 位"
                show-password
              />
            </el-form-item>
            <el-button
              type="primary"
              native-type="submit"
              :loading="loading"
              class="submit"
            >
              注册并登录
            </el-button>
          </el-form>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { useAuthStore } from '../stores/auth';

const router = useRouter();
const auth = useAuthStore();

const activeTab = ref<'login' | 'register'>('login');
const loading = ref(false);

const loginForm = reactive({ email: '', password: '' });
const registerForm = reactive({ name: '', email: '', password: '' });

function errorMessage(e: unknown, fallback: string): string {
  const err = e as { response?: { data?: { message?: string } } };
  return err.response?.data?.message ?? fallback;
}

async function onLogin() {
  if (!loginForm.email || !loginForm.password) {
    ElMessage.warning('请填写邮箱和密码');
    return;
  }
  loading.value = true;
  try {
    await auth.login(loginForm.email, loginForm.password);
    ElMessage.success('登录成功');
    router.push('/surveys');
  } catch (e) {
    ElMessage.error(errorMessage(e, '登录失败'));
  } finally {
    loading.value = false;
  }
}

async function onRegister() {
  // 三个字段都必须填
  if (!registerForm.name || !registerForm.email || !registerForm.password) {
    ElMessage.warning('请填写昵称、邮箱和密码');
    return;
  }
  // 前端先检查邮箱格式，避免徒劳请求
  if (!registerForm.email.includes('@')) {
    ElMessage.warning('邮箱格式不正确（缺少 @）');
    return;
  }
  loading.value = true;
  try {
    await auth.register(
      registerForm.email,
      registerForm.password,
      registerForm.name,
    );
    ElMessage.success('注册成功，已自动登录');
    router.push('/surveys');
  } catch (e) {
    ElMessage.error(errorMessage(e, '注册失败'));
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #e0eafc, #cfdef3);
}
.login-card {
  width: 420px;
  padding: 8px 12px 20px;
}
.brand {
  text-align: center;
  margin: 8px 0 4px;
  font-size: 26px;
}
.subtitle {
  text-align: center;
  color: #909399;
  margin: 0 0 16px;
  font-size: 13px;
}
.submit {
  width: 100%;
}
</style>