import { useJobResults } from '../../hooks/useJobs';
import { getDownloadUrl } from '../../services/api';

interface Props {
  jobId: string;
}

export default function ResultBrowser({ jobId }: Props) {
  const { data, isLoading } = useJobResults(jobId);

  if (isLoading) return <div className="text-gray-500">Loading results...</div>;
  if (!data || data.files.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center text-gray-400">
        No output files found
      </div>
    );
  }

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getIcon = (type: string) => {
    if (type.includes('tiff') || type.includes('tif')) return 'M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z';
    if (type.includes('png') || type.includes('jpeg')) return 'M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z';
    if (type.includes('json')) return 'M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4';
    return 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z';
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200">
      <div className="px-4 py-3 border-b border-gray-200">
        <h4 className="text-sm font-medium text-gray-700">Output Files ({data.files.length})</h4>
      </div>
      <div className="divide-y divide-gray-100">
        {data.files.map((file) => (
          <div key={file.path} className="flex items-center px-4 py-3 hover:bg-gray-50">
            <svg className="w-5 h-5 text-gray-400 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={getIcon(file.type)} />
            </svg>
            <div className="flex-1 min-w-0">
              <div className="text-sm text-gray-900 truncate">{file.name}</div>
              <div className="text-xs text-gray-500">{file.path}</div>
            </div>
            <span className="text-xs text-gray-400 mx-4">{formatSize(file.size)}</span>
            <a
              href={getDownloadUrl(jobId, file.path)}
              className="text-xs text-primary-600 hover:text-primary-700 font-medium"
              download
            >
              Download
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
