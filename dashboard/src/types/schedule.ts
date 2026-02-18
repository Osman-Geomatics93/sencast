import { JobCreateRequest } from './job';

export interface Schedule {
  id: string;
  name: string;
  cron_expression: string;
  enabled: boolean;
  job_template: JobCreateRequest;
  lookback_days: number;
  auto_date: boolean;
  last_run_at: string | null;
  next_run_at: string | null;
  created_at: string | null;
}

export interface ScheduleCreateRequest {
  name: string;
  cron_expression: string;
  enabled?: boolean;
  job_template: JobCreateRequest;
  lookback_days?: number;
  auto_date?: boolean;
}

export interface Webhook {
  id: string;
  url: string;
  events: string[];
  secret: string | null;
  enabled: boolean;
  failure_count: number;
  created_at: string | null;
}

export interface WebhookCreateRequest {
  url: string;
  events?: string[];
  secret?: string;
  enabled?: boolean;
}
