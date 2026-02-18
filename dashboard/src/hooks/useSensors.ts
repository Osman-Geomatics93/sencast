import { useQuery } from '@tanstack/react-query';
import { getSatellites } from '../services/api';

export function useSensors() {
  return useQuery({
    queryKey: ['satellites'],
    queryFn: getSatellites,
    staleTime: 60 * 60 * 1000, // 1 hour
  });
}
