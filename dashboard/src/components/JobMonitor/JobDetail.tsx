import { useJob, useCancelJob } from '../../hooks/useJobs';
import { format } from 'date-fns';

const STATUS_COLORS: Record<string, string> = {
  pending: 'text-yellow-600',
  running: 'text-blue-600',
  completed: 'text-green-600',
  failed: 'text-red-600',
  cancelled: 'text-gray-600',
};

interface Props {
  jobId: string;
}

export default function JobDetail({ jobId }: Props) {
  const { data: job, isLoading } = useJob(jobId);
  const cancelJob = useCancelJob();

  if (isLoading) return <div className="text-gray-500">Loading...</div>;
  if (!job) return <div className="text-red-500">Job not found</div>;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Job {job.id.slice(0, 8)}...</h3>
          <span className={`text-sm font-medium ${STATUS_COLORS[job.status]}`}>
            {job.status.toUpperCase()}
          </span>
        </div>
        {(job.status === 'running' || job.status === 'pending') && (
          <button
            onClick={() => cancelJob.mutate(job.id)}
            className="px-4 py-2 text-sm font-medium text-red-600 bg-red-50 rounded-lg hover:bg-red-100"
          >
            Cancel
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 text-sm">
        <Field label="Sensor" value={job.sensor} />
        <Field label="Resolution" value={job.resolution ? `${job.resolution}m` : '—'} />
        <Field label="Area" value={job.wkt_name} />
        <Field label="Date Range" value={`${job.start_date?.slice(0, 10)} — ${job.end_date?.slice(0, 10)}`} />
        <Field label="Processors" value={job.processors?.join(', ') || '—'} />
        <Field label="Adapters" value={job.adapters?.join(', ') || '—'} />
        <Field label="Created" value={job.created_at ? format(new Date(job.created_at), 'MMM d, yyyy HH:mm:ss') : '—'} />
        <Field label="Started" value={job.started_at ? format(new Date(job.started_at), 'MMM d, yyyy HH:mm:ss') : '—'} />
        <Field label="Completed" value={job.completed_at ? format(new Date(job.completed_at), 'MMM d, yyyy HH:mm:ss') : '—'} />
        <Field label="PID" value={job.pid?.toString() || '—'} />
      </div>

      {job.error && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          <strong>Error:</strong> {job.error}
        </div>
      )}

      {job.summary && job.summary.length > 0 && (
        <div className="mt-6">
          <h4 className="text-sm font-medium text-gray-700 mb-3">Processing Summary</h4>
          <div className="overflow-auto">
            <table className="w-full text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-3 py-2">Group</th>
                  <th className="text-left px-3 py-2">Type</th>
                  <th className="text-left px-3 py-2">Name</th>
                  <th className="text-left px-3 py-2">Status</th>
                  <th className="text-left px-3 py-2">Time</th>
                  <th className="text-left px-3 py-2">Message</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {job.summary.map((item, i) => (
                  <tr key={i}>
                    <td className="px-3 py-2 text-gray-600">{item.group}</td>
                    <td className="px-3 py-2">{item.type}</td>
                    <td className="px-3 py-2">{item.name}</td>
                    <td className="px-3 py-2">
                      <span className={item.status === 'Succeeded' ? 'text-green-600' : 'text-red-600'}>
                        {item.status}
                      </span>
                    </td>
                    <td className="px-3 py-2">{item.time ? `${item.time}s` : '—'}</td>
                    <td className="px-3 py-2 text-gray-500 max-w-xs truncate">{item.message || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="text-gray-500 text-xs">{label}</span>
      <div className="text-gray-900 mt-0.5">{value}</div>
    </div>
  );
}
