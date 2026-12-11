import axios from 'axios';

/**
 * 统一 axios 实例：
 * - baseURL 用 /api，配合 vite 代理转发到 http://localhost:3000
 * - 请求自动带 token
 * - 响应遇 401 自动清登录态并跳登录页
 */
const http = axios.create({
  baseURL: '/api',
  timeout: 10000,
});

http.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  },
);

export default http;