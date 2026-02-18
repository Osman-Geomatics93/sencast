import { useSensors } from '../../hooks/useSensors';
import type { JobCreateRequest } from '../../types/job';

interface Props {
  formData: Partial<JobCreateRequest>;
  updateForm: (u: Partial<JobCreateRequest>) => void;
}

export default function SensorStep({ formData, updateForm }: Props) {
  const { data: catalog, isLoading } = useSensors();

  if (isLoading) return <div className="text-gray-500">Loading sensors...</div>;

  return (
    <div>
      <h3 className="text-lg font-medium text-gray-900 mb-4">Select Sensor</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {catalog?.sensors.map((sensor) => (
          <button
            key={sensor.name}
            onClick={() => updateForm({
              sensor: sensor.name,
              resolution: sensor.resolution[0],
              processors: [],
            })}
            className={`p-4 rounded-lg border-2 text-left transition-all ${
              formData.sensor === sensor.name
                ? 'border-primary-500 bg-primary-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="font-medium text-gray-900">{sensor.display_name}</div>
            <div className="text-sm text-gray-500 mt-1">
              Satellites: {sensor.satellites.join(', ')}
            </div>
            <div className="text-sm text-gray-500">
              Resolution: {sensor.resolution.join(', ')}m
            </div>
          </button>
        ))}
      </div>

      {formData.sensor && catalog?.sensors.find((s) => s.name === formData.sensor)?.resolution.length! > 1 && (
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Resolution</label>
          <select
            value={formData.resolution || ''}
            onChange={(e) => updateForm({ resolution: e.target.value })}
            className="w-48 rounded-lg border-gray-300 border px-3 py-2 text-sm"
          >
            {catalog?.sensors
              .find((s) => s.name === formData.sensor)
              ?.resolution.map((r) => (
                <option key={r} value={r}>{r}m</option>
              ))}
          </select>
        </div>
      )}
    </div>
  );
}
