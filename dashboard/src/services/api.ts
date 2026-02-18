import axios from 'axios';
import type { SatelliteCatalog } from '../types/sensor';
import type { Job, JobCreateRequest, JobListResponse, JobResults } from '../types/job';
import type { Schedule, ScheduleCreateRequest, Webhook, WebhookCreateRequest } from '../types/schedule';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Add API key header if configured
const apiKey = localStorage.getItem('sencast_api_key');
if (apiKey) {
  api.defaults.headers.common['X-API-Key'] = apiKey;
}

export function setApiKey(key: string) {
  localStorage.setItem('sencast_api_key', key);
  api.defaults.headers.common['X-API-Key'] = key;
}

// Satellites
export const getSatellites = () =>
  api.get<SatelliteCatalog>('/satellites').then((r) => r.data);

// Jobs
export const createJob = (data: JobCreateRequest) =>
  api.post<Job>('/jobs', data).then((r) => r.data);

export const getJobs = (params?: { status?: string; page?: number; page_size?: number }) =>
  api.get<JobListResponse>('/jobs', { params }).then((r) => r.data);

export const getJob = (id: string) =>
  api.get<Job>(`/jobs/${id}`).then((r) => r.data);

export const cancelJob = (id: string) =>
  api.delete(`/jobs/${id}`).then((r) => r.data);

export const getJobLogs = (id: string) =>
  api.get<{ job_id: string; logs: string }>(`/jobs/${id}/logs`).then((r) => r.data);

// Results
export const getResults = (jobId: string) =>
  api.get<JobResults>(`/results/${jobId}`).then((r) => r.data);

export const getDownloadUrl = (jobId: string, filePath: string) =>
  `/api/results/${jobId}/download/${filePath}`;

// WKT
export const getWktFiles = (includeContent = false) =>
  api.get<{ name: string; content: string }[]>('/wkt', { params: { include_content: includeContent } }).then((r) => r.data);

export const getWktFile = (name: string) =>
  api.get<{ name: string; content: string }>(`/wkt/${name}`).then((r) => r.data);

export const uploadWkt = (name: string, content: string) =>
  api.post('/wkt', new URLSearchParams({ name, content }), {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  }).then((r) => r.data);

// STAC
export const getStacCatalog = () =>
  api.get('/stac/catalog').then((r) => r.data);

export const getStacCollections = () =>
  api.get('/stac/collections').then((r) => r.data);

export const searchStacItems = (params?: {
  collection?: string;
  bbox?: string;
  datetime?: string;
  limit?: number;
}) => api.get('/stac/items', { params }).then((r) => r.data);

// Schedules
export const createSchedule = (data: ScheduleCreateRequest) =>
  api.post<Schedule>('/schedule', data).then((r) => r.data);

export const getSchedules = () =>
  api.get<Schedule[]>('/schedule').then((r) => r.data);

export const deleteSchedule = (id: string) =>
  api.delete(`/schedule/${id}`).then((r) => r.data);

// Webhooks
export const createWebhook = (data: WebhookCreateRequest) =>
  api.post<Webhook>('/webhooks', data).then((r) => r.data);

export const getWebhooks = () =>
  api.get<Webhook[]>('/webhooks').then((r) => r.data);

export const deleteWebhook = (id: string) =>
  api.delete(`/webhooks/${id}`).then((r) => r.data);

export default api;
