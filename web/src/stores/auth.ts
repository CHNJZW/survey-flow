import { defineStore } from 'pinia';
import { ref } from 'vue';
import { loginApi, registerApi } from '../api/auth';

export interface User {
  id: number;
  email: string;
  name: string | null;
}

/**
 * 认证状态：
 * - token / user 在内存里，同时写到 localStorage，刷新页面也不丢
 */
export const useAuthStore = defineStore('auth', () => {
  const token = ref<string>(localStorage.getItem('token') ?? '');
  const user = ref<User | null>(
    JSON.parse(localStorage.getItem('user') ?? 'null') as User | null,
  );

  function setAuth(newToken: string, newUser: User) {
    token.value = newToken;
    user.value = newUser;
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(newUser));
  }

  /** 登录 */
  async function login(email: string, password: string) {
    const { data } = await loginApi({ email, password });
    setAuth(data.token, data.user);
  }

  /** 注册成功后自动登录 */
  async function register(email: string, password: string, name: string) {
    await registerApi({ email, password, name });
    await login(email, password);
  }

  /** 退出登录 */
  function logout() {
    token.value = '';
    user.value = null;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }

  return { token, user, login, register, logout };
});