import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useJobs } from '../../hooks/useJobs';
import { format } from 'date-fns';

const STATUS_BADGES: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  running: 'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
  failed: 'bg-red-100 text-red-800',
  cancelled: 'bg-gray-100 text-gray-800',
};

export default function JobList() {
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [page, setPage] = useState(1);
  const { data, isLoading } = useJobs({ status: statusFilter || undefined, page, page_size: 20 });

  return (
    <div>
      <div className="flex gap-2 mb-4">
        {['', 'pending', 'running', 'completed', 'failed', 'cancelled'].map((s) => (
          <button
            key={s}
            onClick={() => { setStatusFilter(s); setPage(1); }}
            className={`px-3 py-1.5 text-xs rounded-lg font-medium ${
              statusFilter === s ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {s || 'All'}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="text-gray-500 text-center py-8">Loading jobs...</div>
      ) : (
        <>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Status</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Sensor</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Area</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Date Range</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Processors</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Created</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data?.jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_BADGES[job.status]}`}>
                        {job.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-900">{job.sensor}</td>
                    <td className="px-4 py-3 text-gray-600">{job.wkt_name}</td>
                    <td className="px-4 py-3 text-gray-600 text-xs">
                      {job.start_date?.slice(0, 10)} — {job.end_date?.slice(0, 10)}
                    </td>
                    <td className="px-4 py-3 text-gray-600 text-xs">
                      {job.processors?.join(', ')}
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">
                      {job.created_at ? format(new Date(job.created_at), 'MMM d, HH:mm') : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/jobs/${job.id}`}
                        className="text-primary-600 hover:text-primary-700 text-xs font-medium"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
                {data?.jobs.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center text-gray-400 py-8">
                      No jobs found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {data && data.total > data.page_size && (
            <div className="flex items-center justify-between mt-4">
              <span className="text-sm text-gray-500">
                Showing {(page - 1) * data.page_size + 1}–{Math.min(page * data.page_size, data.total)} of {data.total}
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => p - 1)}
                  disabled={page === 1}
                  className="px-3 py-1 text-sm rounded border border-gray-300 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page * data.page_size >= data.total}
                  className="px-3 py-1 text-sm rounded border border-gray-300 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
