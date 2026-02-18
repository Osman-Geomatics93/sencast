import { useSensors } from '../../hooks/useSensors';
import type { JobCreateRequest } from '../../types/job';

interface Props {
  formData: Partial<JobCreateRequest>;
  updateForm: (u: Partial<JobCreateRequest>) => void;
}

export default function AdapterStep({ formData, updateForm }: Props) {
  const { data: catalog } = useSensors();

  const toggleAdapter = (name: string) => {
    const current = formData.adapters || [];
    const updated = current.includes(name)
      ? current.filter((a) => a !== name)
      : [...current, name];
    updateForm({ adapters: updated });
  };

  return (
    <div>
      <h3 className="text-lg font-medium text-gray-900 mb-4">Select Output Adapters</h3>
      <div className="space-y-2">
        {catalog?.adapters.map((adapter) => (
          <label
            key={adapter.name}
            className={`flex items-center p-3 rounded-lg border-2 cursor-pointer transition-all ${
              formData.adapters?.includes(adapter.name)
                ? 'border-primary-500 bg-primary-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <input
              type="checkbox"
              checked={formData.adapters?.includes(adapter.name) || false}
              onChange={() => toggleAdapter(adapter.name)}
              className="h-4 w-4 text-primary-600 rounded border-gray-300"
            />
            <div className="ml-3">
              <span className="font-medium text-sm text-gray-900">{adapter.name}</span>
              <span className="ml-2 text-xs text-gray-500">{adapter.description}</span>
            </div>
          </label>
        ))}
      </div>
    </div>
  );
}
