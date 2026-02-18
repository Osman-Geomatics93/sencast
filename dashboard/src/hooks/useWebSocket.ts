import { useEffect, useRef, useState, useCallback } from 'react';
import { LogWebSocket } from '../services/websocket';

export function useWebSocket(jobId: string | null) {
  const [lines, setLines] = useState<string[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef<LogWebSocket | null>(null);

  const clear = useCallback(() => setLines([]), []);

  useEffect(() => {
    if (!jobId) return;

    const ws = new LogWebSocket(
      jobId,
      (line) => setLines((prev) => [...prev, line]),
      (endStatus) => {
        setStatus(endStatus);
        setConnected(false);
      },
      () => setConnected(false)
    );

    ws.connect();
    setConnected(true);
    wsRef.current = ws;

    return () => {
      ws.disconnect();
      wsRef.current = null;
    };
  }, [jobId]);

  return { lines, status, connected, clear };
}
