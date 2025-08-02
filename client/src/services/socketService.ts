import { io, Socket } from 'socket.io-client';

class SocketService {
  private static instance: SocketService;
  private socket: Socket | null = null;
  private token: string | null = null;

  private constructor() {}

  public static getInstance(): SocketService {
    if (!SocketService.instance) {
      SocketService.instance = new SocketService();
    }
    return SocketService.instance;
  }

  public connect(token: string): void {
    if (this.socket && this.socket.connected) {
      return;
    }

    this.token = token;
    const serverUrl = process.env.REACT_APP_SERVER_URL || 'http://localhost:5000';

    this.socket = io(serverUrl, {
      auth: {
        token: token
      },
      autoConnect: true,
      transports: ['websocket', 'polling']
    });

    this.setupEventListeners();
  }

  public disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  private setupEventListeners(): void {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('🔌 Connected to server');
    });

    this.socket.on('disconnect', (reason) => {
      console.log('🔌 Disconnected from server:', reason);
    });

    this.socket.on('authenticated', (data) => {
      console.log('✅ Socket authenticated:', data);
    });

    this.socket.on('auth_error', (error) => {
      console.error('❌ Socket authentication failed:', error);
    });
  }

  // Event listener methods
  public onIssueCreated(callback: (data: any) => void): void {
    if (this.socket) {
      this.socket.on('issue_created', callback);
    }
  }

  public onAdminIssueUpdate(callback: (data: any) => void): void {
    if (this.socket) {
      this.socket.on('admin_issue_update', callback);
    }
  }

  public onIssueStatusUpdated(callback: (data: any) => void): void {
    if (this.socket) {
      this.socket.on('issue_status_updated', callback);
    }
  }

  // Remove event listeners
  public offIssueCreated(callback?: (data: any) => void): void {
    if (this.socket) {
      this.socket.off('issue_created', callback);
    }
  }

  public offAdminIssueUpdate(callback?: (data: any) => void): void {
    if (this.socket) {
      this.socket.off('admin_issue_update', callback);
    }
  }

  public offIssueStatusUpdated(callback?: (data: any) => void): void {
    if (this.socket) {
      this.socket.off('issue_status_updated', callback);
    }
  }

  public isConnected(): boolean {
    return this.socket?.connected || false;
  }
}

export default SocketService;
