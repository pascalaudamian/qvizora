import type { ClientWsMessage, ServerWsMessage } from '../shared/types';

export type WsConnectionState = 'connecting' | 'connected' | 'reconnecting' | 'closed';

interface WsCallbacks {
  onMessage: (msg: ServerWsMessage) => void;
  onStatusChange: (status: WsConnectionState) => void;
  onReconnect: () => void;
}

export class QvizoraWsClient {
  private ws: WebSocket | null = null;
  private callbacks: WsCallbacks;
  private queue: ClientWsMessage[] = [];
  private reconnectAttempts = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private destroyed = false;
  private hasConnectedOnce = false;
  public serverOffsetMs = 0;

  constructor(callbacks: WsCallbacks) {
    this.callbacks = callbacks;
    this.connect();
  }

  private getWsUrl(): string {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/ws`;
  }

  private connect(): void {
    if (this.destroyed) return;
    this.callbacks.onStatusChange(this.hasConnectedOnce ? 'reconnecting' : 'connecting');

    try {
      this.ws = new WebSocket(this.getWsUrl());
    } catch {
      this.scheduleReconnect();
      return;
    }

    this.ws.onopen = () => {
      const wasReconnect = this.hasConnectedOnce;
      this.hasConnectedOnce = true;
      this.reconnectAttempts = 0;
      this.callbacks.onStatusChange('connected');

      // Flush queued messages
      while (this.queue.length > 0) {
        const msg = this.queue.shift();
        if (msg) this.sendRaw(msg);
      }

      // Clock sync ping
      this.send({ type: 'ping', clientTime: Date.now() });
      if (this.pingTimer) clearInterval(this.pingTimer);
      this.pingTimer = setInterval(() => {
        this.send({ type: 'ping', clientTime: Date.now() });
      }, 25000);

      if (wasReconnect) {
        this.callbacks.onReconnect();
      }
    };

    this.ws.onmessage = (event) => {
      try {
        const parsed = JSON.parse(String(event.data)) as ServerWsMessage;
        if (parsed.type === 'pong') {
          const rtt = Math.max(0, Date.now() - parsed.clientTime);
          this.serverOffsetMs = parsed.serverNow - (Date.now() - rtt / 2);
          return;
        }
        this.callbacks.onMessage(parsed);
      } catch {
        // Ignore malformed server frames
      }
    };

    this.ws.onclose = () => {
      if (this.pingTimer) {
        clearInterval(this.pingTimer);
        this.pingTimer = null;
      }
      if (!this.destroyed) {
        this.scheduleReconnect();
      } else {
        this.callbacks.onStatusChange('closed');
      }
    };

    this.ws.onerror = () => {
      // onclose handles retry
    };
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer || this.destroyed) return;
    this.callbacks.onStatusChange('reconnecting');
    const delay = Math.min(8000, 600 * Math.pow(1.6, this.reconnectAttempts));
    this.reconnectAttempts += 1;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  private sendRaw(msg: ClientWsMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  public send(msg: ClientWsMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.sendRaw(msg);
    } else if (msg.type !== 'ping') {
      this.queue.push(msg);
    }
  }

  public getServerNow(): number {
    return Date.now() + this.serverOffsetMs;
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.pingTimer) clearInterval(this.pingTimer);
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
    }
  }
}
