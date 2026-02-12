export class QuizSocket {
  private socket: WebSocket | null = null;
  private listeners: Map<string, Function[]> = new Map();

  connect() {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    this.socket = new WebSocket(wsUrl);

    this.socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      const handlers = this.listeners.get(data.type) || [];
      handlers.forEach(handler => handler(data));
    };

    this.socket.onclose = () => {
      setTimeout(() => this.connect(), 1000);
    };
  }

  on(type: string, callback: Function) {
    const handlers = this.listeners.get(type) || [];
    handlers.push(callback);
    this.listeners.set(type, handlers);
  }

  off(type: string, callback: Function) {
    const handlers = this.listeners.get(type) || [];
    const idx = handlers.indexOf(callback);
    if (idx !== -1) {
      handlers.splice(idx, 1);
      this.listeners.set(type, handlers);
    }
  }
}

export const quizSocket = new QuizSocket();
