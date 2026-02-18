import { useState } from 'react';
import { useSensors } from '../../hooks/useSensors';
import type { JobCreateRequest } from '../../types/job';

interface Props {
  formData: Partial<JobCreateRequest>;
  updateForm: (u: Partial<JobCreateRequest>) => void;
}

export default function ProcessorStep({ formData, updateForm }: Props) {
  const { data: catalog } = useSensors();
  const [expandedProcessor, setExpandedProcessor] = useState<string | null>(null);

  const compatibleProcessors = catalog?.processors.filter((p) =>
    p.compatible_sensors.includes(formData.sensor || '')
  ) || [];

  const toggleProcessor = (name: string) => {
    const current = formData.processors || [];
    const updated = current.includes(name)
      ? current.filter((p) => p !== name)
      : [...current, name];
    updateForm({ processors: updated });
  };

  const updateProcessorConfig = (processor: string, key: string, value: string) => {
    const config = { ...formData.processor_config };
    config[processor] = { ...(config[processor] || {}), [key]: value };
    updateForm({ processor_config: config });
  };

  return (
    <div>
      <h3 className="text-lg font-medium text-gray-900 mb-4">Select Processors</h3>
      <div className="space-y-2">
        {compatibleProcessors.map((proc) => (
          <div key={proc.name} className="border border-gray-200 rounded-lg overflow-hidden">
            <div className="flex items-center p-3">
              <input
                type="checkbox"
                checked={formData.processors?.includes(proc.name) || false}
                onChange={() => toggleProcessor(proc.name)}
                className="h-4 w-4 text-primary-600 rounded border-gray-300"
              />
              <div className="ml-3 flex-1">
                <span className="font-medium text-sm text-gray-900">{proc.name}</span>
                <span className="ml-2 text-xs text-gray-500">{proc.description}</span>
              </div>
              {Object.keys(proc.parameters).length > 0 && (
                <button
                  onClick={() => setExpandedProcessor(
                    expandedProcessor === proc.name ? null : proc.name
                  )}
                  className="text-xs text-primary-600 hover:text-primary-700"
                >
                  {expandedProcessor === proc.name ? 'Hide Config' : 'Config'}
                </button>
              )}
            </div>

            {expandedProcessor === proc.name && Object.keys(proc.parameters).length > 0 && (
              <div className="border-t border-gray-100 p-3 bg-gray-50 grid grid-cols-2 gap-3">
                {Object.entries(proc.parameters).map(([key, defaultVal]) => (
                  <div key={key}>
                    <label className="block text-xs font-medium text-gray-600 mb-1">{key}</label>
                    <input
                      type="text"
                      value={formData.processor_config?.[proc.name]?.[key] ?? defaultVal}
                      onChange={(e) => updateProcessorConfig(proc.name, key, e.target.value)}
                      placeholder={defaultVal}
                      className="w-full rounded border-gray-300 border px-2 py-1 text-xs"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
