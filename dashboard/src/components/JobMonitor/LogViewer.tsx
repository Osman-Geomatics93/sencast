import { useEffect, useRef, useState } from 'react';
import { useWebSocket } from '../../hooks/useWebSocket';
import { useJobLogs } from '../../hooks/useJobs';

interface Props {
  jobId: string;
  isRunning: boolean;
}

export default function LogViewer({ jobId, isRunning }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);

  // Use WebSocket for running jobs, REST for completed
  const ws = useWebSocket(isRunning ? jobId : null);
  const { data: restLogs } = useJobLogs(jobId);

  const lines = isRunning ? ws.lines : (restLogs?.logs || '').split('\n').filter(Boolean);

  useEffect(() => {
    if (autoScroll && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [lines, autoScroll]);

  const handleScroll = () => {
    if (!containerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
    setAutoScroll(scrollHeight - scrollTop - clientHeight < 50);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 bg-gray-900 text-gray-300">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Log Output</span>
          {isRunning && (
            <span className="flex items-center gap-1 text-xs">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              Live
            </span>
          )}
        </div>
        <span className="text-xs text-gray-500">{lines.length} lines</span>
      </div>
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="log-viewer bg-gray-950 text-gray-300 p-4 h-96 overflow-y-auto"
      >
        {lines.length === 0 ? (
          <div className="text-gray-600 text-sm">
            {isRunning ? 'Waiting for output...' : 'No log output available'}
          </div>
        ) : (
          lines.map((line, i) => (
            <div key={i} className="whitespace-pre-wrap hover:bg-gray-900/50">
              {line}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
