export class LogWebSocket {
  private ws: WebSocket | null = null;
  private url: string;
  private onMessage: (line: string) => void;
  private onEnd: (status: string) => void;
  private onError: (error: Event) => void;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private stopped = false;

  constructor(
    jobId: string,
    onMessage: (line: string) => void,
    onEnd: (status: string) => void,
    onError: (error: Event) => void = () => {}
  ) {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    this.url = `${protocol}//${window.location.host}/api/jobs/${jobId}/logs/ws`;
    this.onMessage = onMessage;
    this.onEnd = onEnd;
    this.onError = onError;
  }

  connect() {
    if (this.stopped) return;
    this.ws = new WebSocket(this.url);

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'end') {
          this.stopped = true;
          this.onEnd(data.status);
          return;
        }
      } catch {
        // Not JSON — it's a log line
      }
      this.onMessage(event.data);
    };

    this.ws.onerror = (event) => {
      this.onError(event);
    };

    this.ws.onclose = () => {
      // Only auto-reconnect if not intentionally stopped
      if (!this.stopped) {
        this.reconnectTimer = setTimeout(() => {
          this.connect();
        }, 3000);
      }
    };
  }

  disconnect() {
    this.stopped = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}
