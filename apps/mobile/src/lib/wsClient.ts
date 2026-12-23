import type { ClientWsMessage, ServerWsMessage } from '@qvizora/shared';

export type WsConnectionState = 'connecting' | 'connected' | 'reconnecting' | 'closed';

const DEFAULT_API_BASE =
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  'https://ais-pre-nnljnue5y2z7ebdw7uix4k-961915503679.europe-west2.run.app';

export function getApiBaseUrl(): string {
  return DEFAULT_API_BASE.replace(/\/$/, '');
}

export function getWsUrl(): string {
  if (process.env.EXPO_PUBLIC_WS_URL) return process.env.EXPO_PUBLIC_WS_URL;
  return `${getApiBaseUrl().replace(/^http/i, 'ws')}/ws`;
}

const BACKOFF_STEPS_MS = [1500, 3000, 6000, 10000];

/**
 * Native React Native WebSocket client sharing the exact same typed protocol
 * (`ClientWsMessage` / `ServerWsMessage`) as the QVIZORA web app.
 * Includes clock-offset sync, exponential reconnect backoff, and foreground
 * resume support for Android & iOS lifecycle transitions.
 */
export class QvizoraMobileWsClient {
  private ws: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private disposed = false;
  private clockOffsetMs = 0;
  private reconnectAttempt = 0;

  constructor(
    private handlers: {
      onMessage: (msg: ServerWsMessage) => void;
      onStateChange: (state: WsConnectionState) => void;
      onOpen?: (isReconnect: boolean) => void;
      onReconnect?: () => void;
    }
  ) {}

  getServerNow(): number {
    return Date.now() + this.clockOffsetMs;
  }

  isOpen(): boolean {
    return Boolean(this.ws && this.ws.readyState === WebSocket.OPEN);
  }

  connect(): void {
    this.disposed = false;
    this.openSocket(false);
  }

  /**
   * Immediately verify/restore the WebSocket when the app returns to the foreground
   * on Android or iOS, instead of waiting for a long reconnect timer.
   */
  ensureConnected(): void {
    if (this.disposed) return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      if (this.ws.readyState === WebSocket.OPEN) {
        this.send({ type: 'ping', clientTime: Date.now() });
      }
      return;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.openSocket(true);
  }

  private openSocket(isReconnect: boolean): void {
    if (this.disposed) return;
    this.handlers.onStateChange(isReconnect ? 'reconnecting' : 'connecting');

    try {
      this.ws?.close();
    } catch {
      // Ignore prior socket close race
    }

    const socket = new WebSocket(getWsUrl());
    this.ws = socket;

    socket.onopen = () => {
      if (this.ws !== socket || this.disposed) {
        socket.close();
        return;
      }
      this.reconnectAttempt = 0;
      this.handlers.onStateChange('connected');
      this.send({ type: 'ping', clientTime: Date.now() });
      this.handlers.onOpen?.(isReconnect);
      if (isReconnect) this.handlers.onReconnect?.();

      if (this.pingTimer) clearInterval(this.pingTimer);
      this.pingTimer = setInterval(() => {
        this.send({ type: 'ping', clientTime: Date.now() });
      }, 15000);
    };

    socket.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as ServerWsMessage;
        if (msg.type === 'pong') {
          const rtt = Math.max(0, Date.now() - msg.clientTime);
          this.clockOffsetMs = msg.serverNow + Math.round(rtt / 2) - Date.now();
        }
        this.handlers.onMessage(msg);
      } catch {
        // Ignore malformed packets
      }
    };

    socket.onerror = () => {
      // onclose handles reconnect
    };

    socket.onclose = () => {
      if (this.ws !== socket) return;
      if (this.pingTimer) {
        clearInterval(this.pingTimer);
        this.pingTimer = null;
      }
      if (this.disposed) {
        this.handlers.onStateChange('closed');
        return;
      }
      this.handlers.onStateChange('reconnecting');
      const delay = BACKOFF_STEPS_MS[Math.min(this.reconnectAttempt, BACKOFF_STEPS_MS.length - 1)];
      this.reconnectAttempt += 1;
      this.reconnectTimer = setTimeout(() => this.openSocket(true), delay);
    };
  }

  send(msg: ClientWsMessage): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    try {
      this.ws.send(JSON.stringify(msg));
      return true;
    } catch {
      return false;
    }
  }

  disconnect(): void {
    this.disposed = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    try {
      this.ws?.close();
    } catch {
      // Ignore close race
    }
    this.ws = null;
  }
}
