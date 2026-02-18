import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getJobs, getJob, createJob, cancelJob, getJobLogs, getResults } from '../services/api';
import type { JobCreateRequest } from '../types/job';

export function useJobs(params?: { status?: string; page?: number; page_size?: number }) {
  return useQuery({
    queryKey: ['jobs', params],
    queryFn: () => getJobs(params),
    refetchInterval: 5000,
  });
}

export function useJob(id: string) {
  return useQuery({
    queryKey: ['job', id],
    queryFn: () => getJob(id),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === 'running' || status === 'pending' ? 3000 : false;
    },
  });
}

export function useCreateJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: JobCreateRequest) => createJob(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
    },
  });
}

export function useCancelJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cancelJob(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
    },
  });
}

export function useJobLogs(id: string) {
  return useQuery({
    queryKey: ['job-logs', id],
    queryFn: () => getJobLogs(id),
  });
}

export function useJobResults(jobId: string) {
  return useQuery({
    queryKey: ['results', jobId],
    queryFn: () => getResults(jobId),
    enabled: !!jobId,
  });
}
