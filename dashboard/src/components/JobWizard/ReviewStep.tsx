import type { JobCreateRequest } from '../../types/job';

interface Props {
  formData: Partial<JobCreateRequest>;
}

export default function ReviewStep({ formData }: Props) {
  return (
    <div>
      <h3 className="text-lg font-medium text-gray-900 mb-4">Review Job Configuration</h3>
      <div className="space-y-4">
        <Section title="Sensor" value={formData.sensor || ''} />
        <Section title="Resolution" value={formData.resolution ? `${formData.resolution}m` : 'Default'} />
        <Section title="Area of Interest" value={formData.wkt_name || ''} />
        <Section title="Start Date" value={formData.start_date?.slice(0, 10) || ''} />
        <Section title="End Date" value={formData.end_date?.slice(0, 10) || ''} />
        <Section title="Processors" value={formData.processors?.join(', ') || 'None'} />
        <Section title="Adapters" value={formData.adapters?.join(', ') || 'None'} />

        {formData.processor_config && Object.keys(formData.processor_config).length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-2">Processor Configuration</h4>
            <pre className="bg-gray-50 p-3 rounded-lg text-xs overflow-auto">
              {JSON.stringify(formData.processor_config, null, 2)}
            </pre>
          </div>
        )}

        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h4 className="text-sm font-medium text-blue-800 mb-2">JSON Payload Preview</h4>
          <pre className="text-xs text-blue-700 overflow-auto max-h-48">
            {JSON.stringify(formData, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
}

function Section({ title, value }: { title: string; value: string }) {
  return (
    <div className="flex items-center border-b border-gray-100 pb-2">
      <span className="text-sm font-medium text-gray-500 w-40">{title}</span>
      <span className="text-sm text-gray-900">{value}</span>
    </div>
  );
}
