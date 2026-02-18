import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createSchedule } from '../../services/api';
import { useSensors } from '../../hooks/useSensors';
import type { ScheduleCreateRequest } from '../../types/schedule';

const CRON_PRESETS = [
  { label: 'Every hour', value: '0 * * * *' },
  { label: 'Every 6 hours', value: '0 */6 * * *' },
  { label: 'Daily at midnight', value: '0 0 * * *' },
  { label: 'Daily at noon', value: '0 12 * * *' },
  { label: 'Weekly (Monday)', value: '0 0 * * 1' },
];

export default function ScheduleForm({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const { data: catalog } = useSensors();

  const [form, setForm] = useState({
    name: '',
    cron_expression: '0 0 * * *',
    sensor: 'OLCI',
    wkt_name: '',
    processors: [] as string[],
    lookback_days: 7,
  });

  const mutation = useMutation({
    mutationFn: (data: ScheduleCreateRequest) => createSchedule(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schedules'] });
      onClose();
    },
  });

  const handleSubmit = () => {
    mutation.mutate({
      name: form.name,
      cron_expression: form.cron_expression,
      lookback_days: form.lookback_days,
      auto_date: true,
      job_template: {
        sensor: form.sensor,
        start_date: '', // Will be auto-set
        end_date: '',
        wkt_name: form.wkt_name,
        processors: form.processors,
        adapters: ['GEOTIFF'],
      },
    });
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="text-lg font-medium text-gray-900 mb-4">New Schedule</h3>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Schedule Name</label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-lg border-gray-300 border px-3 py-2 text-sm"
            placeholder="Daily OLCI processing"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Cron Expression</label>
          <input
            type="text"
            value={form.cron_expression}
            onChange={(e) => setForm({ ...form, cron_expression: e.target.value })}
            className="w-full rounded-lg border-gray-300 border px-3 py-2 text-sm font-mono"
          />
          <div className="flex gap-2 mt-2">
            {CRON_PRESETS.map((preset) => (
              <button
                key={preset.value}
                onClick={() => setForm({ ...form, cron_expression: preset.value })}
                className="px-2 py-1 text-xs rounded bg-gray-100 text-gray-600 hover:bg-gray-200"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Sensor</label>
            <select
              value={form.sensor}
              onChange={(e) => setForm({ ...form, sensor: e.target.value, processors: [] })}
              className="w-full rounded-lg border-gray-300 border px-3 py-2 text-sm"
            >
              {catalog?.sensors.map((s) => (
                <option key={s.name} value={s.name}>{s.display_name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Lookback Days</label>
            <input
              type="number"
              value={form.lookback_days}
              onChange={(e) => setForm({ ...form, lookback_days: parseInt(e.target.value) || 7 })}
              className="w-full rounded-lg border-gray-300 border px-3 py-2 text-sm"
              min={1}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">WKT Name</label>
          <input
            type="text"
            value={form.wkt_name}
            onChange={(e) => setForm({ ...form, wkt_name: e.target.value })}
            className="w-full rounded-lg border-gray-300 border px-3 py-2 text-sm"
            placeholder="brienz"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Processors</label>
          <div className="flex flex-wrap gap-2">
            {catalog?.processors
              .filter((p) => p.compatible_sensors.includes(form.sensor))
              .map((p) => (
                <button
                  key={p.name}
                  onClick={() => {
                    const procs = form.processors.includes(p.name)
                      ? form.processors.filter((x) => x !== p.name)
                      : [...form.processors, p.name];
                    setForm({ ...form, processors: procs });
                  }}
                  className={`px-3 py-1 text-xs rounded-full ${
                    form.processors.includes(p.name)
                      ? 'bg-primary-100 text-primary-700'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {p.name}
                </button>
              ))}
          </div>
        </div>

        <div className="flex gap-3 pt-4">
          <button
            onClick={handleSubmit}
            disabled={!form.name || !form.wkt_name || form.processors.length === 0}
            className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50"
          >
            Create Schedule
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
