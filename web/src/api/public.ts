import http from './http';
import type { SurveySchema } from './surveys';

export interface PublicSurvey {
  id: number;
  title: string;
  description: string | null;
  schema: SurveySchema;
  status: string;
}

/** 公开获取已发布问卷（不需要登录） */
export function getPublicSurveyApi(id: number) {
  return http.get<PublicSurvey>(`/public/surveys/${id}`);
}

/** 提交答卷（不需要登录） */
export function submitResponseApi(
  id: number,
  answers: Record<string, unknown>,
) {
  return http.post(`/public/surveys/${id}/responses`, { answers });
}