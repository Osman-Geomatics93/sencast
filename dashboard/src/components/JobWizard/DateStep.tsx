import type { JobCreateRequest } from '../../types/job';

interface Props {
  formData: Partial<JobCreateRequest>;
  updateForm: (u: Partial<JobCreateRequest>) => void;
}

export default function DateStep({ formData, updateForm }: Props) {
  const startValue = formData.start_date?.slice(0, 10) || '';
  const endValue = formData.end_date?.slice(0, 10) || '';

  return (
    <div>
      <h3 className="text-lg font-medium text-gray-900 mb-4">Select Date Range</h3>
      <div className="grid grid-cols-2 gap-6 max-w-md">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
          <input
            type="date"
            value={startValue}
            onChange={(e) => updateForm({ start_date: e.target.value + 'T00:00:00.000Z' })}
            className="w-full rounded-lg border-gray-300 border px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
          <input
            type="date"
            value={endValue}
            onChange={(e) => updateForm({ end_date: e.target.value + 'T23:59:59.999Z' })}
            className="w-full rounded-lg border-gray-300 border px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="mt-4 flex gap-2">
        {[
          { label: 'Today', days: 0 },
          { label: 'Last 7 days', days: 7 },
          { label: 'Last 30 days', days: 30 },
          { label: 'Last 90 days', days: 90 },
        ].map(({ label, days }) => (
          <button
            key={label}
            onClick={() => {
              const end = new Date();
              const start = new Date();
              start.setDate(start.getDate() - days);
              updateForm({
                start_date: start.toISOString().slice(0, 10) + 'T00:00:00.000Z',
                end_date: end.toISOString().slice(0, 10) + 'T23:59:59.999Z',
              });
            }}
            className="px-3 py-1.5 text-xs rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200"
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
