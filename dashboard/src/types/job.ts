export interface SummaryItem {
  group: string;
  input: string;
  output: string;
  type: string;
  name: string;
  status: string;
  time: string | number;
  message: string;
}

export interface Job {
  id: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  created_at: string | null;
  started_at: string | null;
  completed_at: string | null;
  sensor: string;
  start_date: string;
  end_date: string;
  wkt_name: string;
  resolution: string | null;
  processors: string[];
  adapters: string[];
  params_file: string | null;
  env_file: string | null;
  log_file: string | null;
  pid: number | null;
  summary: SummaryItem[] | null;
  error: string | null;
}

export interface JobCreateRequest {
  sensor: string;
  start_date: string;
  end_date: string;
  wkt_name: string;
  resolution?: string;
  processors: string[];
  adapters?: string[];
  remote_dias_api?: string;
  mosaic?: boolean;
  remove_inputs?: boolean;
  remove_outputs?: boolean;
  processor_config?: Record<string, Record<string, string>>;
  adapter_config?: Record<string, Record<string, string>>;
  general_config?: Record<string, string>;
  env_file?: string;
}

export interface JobListResponse {
  jobs: Job[];
  total: number;
  page: number;
  page_size: number;
}

export interface ResultFile {
  name: string;
  path: string;
  size: number;
  type: string;
}

export interface JobResults {
  job_id: string;
  files: ResultFile[];
}
