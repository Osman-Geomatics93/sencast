import { useParams } from 'react-router-dom';
import { useJob, useJobResults } from '../hooks/useJobs';
import JobDetail from '../components/JobMonitor/JobDetail';
import LogViewer from '../components/JobMonitor/LogViewer';
import ResultBrowser from '../components/ResultViewer/ResultBrowser';
import QuickLookGallery from '../components/ResultViewer/QuickLookGallery';

export default function JobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: job } = useJob(id!);
  const { data: results } = useJobResults(id!);

  if (!id) return <div>No job ID</div>;

  const isRunning = job?.status === 'running' || job?.status === 'pending';

  return (
    <div className="space-y-6 max-w-6xl">
      <JobDetail jobId={id} />
      <LogViewer jobId={id} isRunning={isRunning} />
      {job?.status === 'completed' && (
        <>
          <ResultBrowser jobId={id} />
          {results?.files && (
            <QuickLookGallery jobId={id} files={results.files} />
          )}
        </>
      )}
    </div>
  );
}
