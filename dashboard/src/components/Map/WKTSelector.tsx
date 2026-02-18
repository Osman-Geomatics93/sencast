import { useQuery } from '@tanstack/react-query';
import { getWktFiles } from '../../services/api';

interface WKTSelectorProps {
  value: string;
  onChange: (name: string) => void;
}

export default function WKTSelector({ value, onChange }: WKTSelectorProps) {
  const { data: wktFiles, isLoading } = useQuery({
    queryKey: ['wkt-files'],
    queryFn: () => getWktFiles(false),
  });

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        Area of Interest (WKT)
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border-gray-300 border px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
      >
        <option value="">Select a geometry...</option>
        {isLoading && <option disabled>Loading...</option>}
        {wktFiles?.map((f) => (
          <option key={f.name} value={f.name}>
            {f.name}
          </option>
        ))}
      </select>
    </div>
  );
}
