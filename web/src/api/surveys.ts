import http from './http';

export interface SurveyOption {
  id: string;
  label: string;
}

export interface SurveyQuestion {
  id: string;
  type: string;
  title: string;
  required?: boolean;
  options?: SurveyOption[];
  max?: number;
}

export interface SurveySchema {
  version: number;
  questions: SurveyQuestion[];
}

export interface Survey {
  id: number;
  title: string;
  description: string | null;
  schema: SurveySchema;
  status: 'draft' | 'published' | 'closed';
  createdAt: string;
  updatedAt: string;
}

export interface StatsOption {
  id: string;
  label: string;
  count: number;
  percent: number;
}

export interface StatsQuestion {
  id: string;
  type: string;
  title: string;
  total: number;
  answered: number;
  options?: StatsOption[];
  average?: number;
  distribution?: { value: number; count: number }[];
  samples?: string[];
}

export interface SurveyStats {
  surveyId: number;
  title: string;
  status: string;
  totalResponses: number;
  questions: StatsQuestion[];
}

export function listSurveysApi() {
  return http.get<Survey[]>('/surveys');
}

export function getSurveyApi(id: number) {
  return http.get<Survey>(`/surveys/${id}`);
}

export function createSurveyApi(payload: {
  title: string;
  description?: string;
  schema?: SurveySchema;
}) {
  return http.post<Survey>('/surveys', payload);
}

export function updateSurveyApi(
  id: number,
  payload: { title?: string; description?: string; schema?: SurveySchema },
) {
  return http.patch<Survey>(`/surveys/${id}`, payload);
}

export function publishSurveyApi(id: number) {
  return http.post<Survey>(`/surveys/${id}/publish`);
}

export function deleteSurveyApi(id: number) {
  return http.delete(`/surveys/${id}`);
}

export function getStatsApi(id: number) {
  return http.get<SurveyStats>(`/surveys/${id}/stats`);
}

export async function exportSurveyCsv(id: number) {
  const res = await http.get(`/surveys/${id}/export`, { responseType: 'blob' });
  return res.data as Blob;
}