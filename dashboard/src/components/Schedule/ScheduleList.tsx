import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getSchedules, deleteSchedule } from '../../services/api';
import { format } from 'date-fns';

export default function ScheduleList() {
  const queryClient = useQueryClient();
  const { data: schedules, isLoading } = useQuery({
    queryKey: ['schedules'],
    queryFn: getSchedules,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteSchedule,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['schedules'] }),
  });

  if (isLoading) return <div className="text-gray-500">Loading schedules...</div>;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 border-b border-gray-200">
          <tr>
            <th className="text-left px-4 py-3 font-medium text-gray-500">Name</th>
            <th className="text-left px-4 py-3 font-medium text-gray-500">Cron</th>
            <th className="text-left px-4 py-3 font-medium text-gray-500">Enabled</th>
            <th className="text-left px-4 py-3 font-medium text-gray-500">Lookback</th>
            <th className="text-left px-4 py-3 font-medium text-gray-500">Last Run</th>
            <th className="text-left px-4 py-3 font-medium text-gray-500"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {schedules?.map((sched) => (
            <tr key={sched.id} className="hover:bg-gray-50">
              <td className="px-4 py-3 text-gray-900 font-medium">{sched.name}</td>
              <td className="px-4 py-3 text-gray-600 font-mono text-xs">{sched.cron_expression}</td>
              <td className="px-4 py-3">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  sched.enabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                }`}>
                  {sched.enabled ? 'Active' : 'Disabled'}
                </span>
              </td>
              <td className="px-4 py-3 text-gray-600">{sched.lookback_days} days</td>
              <td className="px-4 py-3 text-gray-500 text-xs">
                {sched.last_run_at ? format(new Date(sched.last_run_at), 'MMM d, HH:mm') : 'Never'}
              </td>
              <td className="px-4 py-3">
                <button
                  onClick={() => deleteMutation.mutate(sched.id)}
                  className="text-red-500 hover:text-red-700 text-xs"
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
          {schedules?.length === 0 && (
            <tr>
              <td colSpan={6} className="text-center text-gray-400 py-8">
                No schedules configured
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
