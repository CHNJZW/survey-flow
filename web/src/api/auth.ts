import http from './http';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  name: string;
}

/** 登录：后端返回 { token, user } */
export function loginApi(payload: LoginPayload) {
  return http.post('/auth/login', payload);
}

/** 注册：后端返回用户信息 */
export function registerApi(payload: RegisterPayload) {
  return http.post('/auth/register', payload);
}