import { Link } from 'react-router-dom';
import { useJobs } from '../hooks/useJobs';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { format } from 'date-fns';

const STATUS_COLORS: Record<string, string> = {
  completed: '#22c55e',
  failed: '#ef4444',
  running: '#3b82f6',
  pending: '#eab308',
  cancelled: '#6b7280',
};

export default function DashboardPage() {
  const { data } = useJobs({ page_size: 100 });
  const jobs = data?.jobs || [];

  // Stats
  const stats = {
    total: jobs.length,
    running: jobs.filter((j) => j.status === 'running').length,
    completed: jobs.filter((j) => j.status === 'completed').length,
    failed: jobs.filter((j) => j.status === 'failed').length,
  };

  // Pie chart data
  const pieData = Object.entries(
    jobs.reduce((acc, j) => {
      acc[j.status] = (acc[j.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>)
  ).map(([name, value]) => ({ name, value }));

  // Recent jobs
  const recentJobs = jobs.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total Jobs', value: stats.total, color: 'bg-gray-900' },
          { label: 'Running', value: stats.running, color: 'bg-blue-600' },
          { label: 'Completed', value: stats.completed, color: 'bg-green-600' },
          { label: 'Failed', value: stats.failed, color: 'bg-red-600' },
        ].map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <div className="text-sm text-gray-500">{stat.label}</div>
            <div className="text-3xl font-bold text-gray-900 mt-1">{stat.value}</div>
            <div className={`mt-3 h-1 rounded-full ${stat.color}`} style={{ width: `${Math.min(100, (stat.value / Math.max(stats.total, 1)) * 100)}%` }} />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Status distribution */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h3 className="text-sm font-medium text-gray-700 mb-4">Job Status Distribution</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || '#6b7280'} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-gray-400 text-center py-8">No data</div>
          )}
        </div>

        {/* Recent jobs */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-gray-700">Recent Jobs</h3>
            <Link to="/jobs" className="text-xs text-primary-600 hover:text-primary-700">View all</Link>
          </div>
          <div className="space-y-3">
            {recentJobs.map((job) => (
              <Link
                key={job.id}
                to={`/jobs/${job.id}`}
                className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 border border-gray-100"
              >
                <div>
                  <div className="text-sm font-medium text-gray-900">
                    {job.sensor} — {job.wkt_name}
                  </div>
                  <div className="text-xs text-gray-500">
                    {job.created_at ? format(new Date(job.created_at), 'MMM d, HH:mm') : ''}
                  </div>
                </div>
                <span
                  className="px-2 py-1 rounded-full text-xs font-medium"
                  style={{
                    backgroundColor: (STATUS_COLORS[job.status] || '#6b7280') + '20',
                    color: STATUS_COLORS[job.status] || '#6b7280',
                  }}
                >
                  {job.status}
                </span>
              </Link>
            ))}
            {recentJobs.length === 0 && (
              <div className="text-gray-400 text-center py-4 text-sm">No jobs yet</div>
            )}
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
        <h3 className="text-sm font-medium text-gray-700 mb-4">Quick Actions</h3>
        <div className="flex gap-3">
          <Link
            to="/create"
            className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700"
          >
            Create New Job
          </Link>
          <Link
            to="/schedule"
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Manage Schedules
          </Link>
          <Link
            to="/stac"
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Browse STAC Catalog
          </Link>
        </div>
      </div>
    </div>
  );
}
