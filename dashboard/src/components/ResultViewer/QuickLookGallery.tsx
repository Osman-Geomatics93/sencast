import { getDownloadUrl } from '../../services/api';
import type { ResultFile } from '../../types/job';

interface Props {
  jobId: string;
  files: ResultFile[];
}

export default function QuickLookGallery({ jobId, files }: Props) {
  const imageFiles = files.filter(
    (f) => f.type.includes('png') || f.type.includes('jpeg') || f.type.includes('jpg')
  );

  if (imageFiles.length === 0) return null;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200">
      <div className="px-4 py-3 border-b border-gray-200">
        <h4 className="text-sm font-medium text-gray-700">Quick Looks ({imageFiles.length})</h4>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 p-4">
        {imageFiles.map((file) => (
          <div key={file.path} className="rounded-lg overflow-hidden border border-gray-200">
            <img
              src={getDownloadUrl(jobId, file.path)}
              alt={file.name}
              className="w-full h-48 object-cover"
              loading="lazy"
            />
            <div className="px-3 py-2 bg-gray-50">
              <div className="text-xs text-gray-700 truncate">{file.name}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
