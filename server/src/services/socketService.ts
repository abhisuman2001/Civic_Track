import { Server } from 'socket.io';
import { Server as HttpServer } from 'http';
import dotenv from 'dotenv';

dotenv.config();

interface Issue {
  id: string;
  title: string;
  [key: string]: any;
}

interface Comment {
  id: string;
  content: string;
  [key: string]: any;
}

interface Notification {
  id: string;
  message: string;
  [key: string]: any;
}

/**
 * Socket Service - Manages real-time communication via Socket.IO
 */
export class SocketService {
  private static instance: SocketService;
  private io: Server;

  private constructor(httpServer: HttpServer) {
    this.io = new Server(httpServer, {
      cors: {
        origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
        methods: ['GET', 'POST'],
        credentials: true
      },
      transports: ['websocket', 'polling']
    });

    this.setupEventHandlers();
  }

  public static initialize(httpServer: HttpServer): SocketService {
    if (!SocketService.instance) {
      SocketService.instance = new SocketService(httpServer);
    }
    return SocketService.instance;
  }

  public static getInstance(): SocketService {
    if (!SocketService.instance) {
      throw new Error('SocketService not initialized. Call initialize() first.');
    }
    return SocketService.instance;
  }

  private setupEventHandlers(): void {
    this.io.on('connection', (socket) => {
      console.log(`👤 User connected: ${socket.id}`);

      // Join room based on user role or location
      socket.on('join:room', (roomId: string) => {
        void socket.join(roomId);
        console.log(`📍 User ${socket.id} joined room: ${roomId}`);
      });

      // Leave room
      socket.on('leave:room', (roomId: string) => {
        void socket.leave(roomId);
        console.log(`📤 User ${socket.id} left room: ${roomId}`);
      });

      // Handle disconnect
      socket.on('disconnect', () => {
        console.log(`👋 User disconnected: ${socket.id}`);
      });

      // Handle errors
      socket.on('error', (error) => {
        console.error(`🔥 Socket error for ${socket.id}:`, error);
      });
    });

    console.log('✅ Socket.IO event handlers setup complete');
  }

  /**
   * Emit new issue creation to all connected clients
   */
  public emitNewIssue(issue: Issue): void {
    this.io.emit('issue:new', issue);
    console.log(`📢 Emitted new issue: ${issue.id}`);
  }

  /**
   * Emit issue update to all connected clients
   */
  public emitIssueUpdate(issue: Issue): void {
    this.io.emit('issue:updated', issue);
    console.log(`📢 Emitted issue update: ${issue.id}`);
  }

  /**
   * Emit issue resolution to all connected clients
   */
  public emitIssueResolution(issue: Issue): void {
    this.io.emit('issue:resolved', issue);
    console.log(`📢 Emitted issue resolution: ${issue.id}`);
  }

  /**
   * Emit new comment to all connected clients
   */
  public emitNewComment(comment: Comment): void {
    this.io.emit('comment:new', comment);
    console.log(`📢 Emitted new comment: ${comment.id}`);
  }

  /**
   * Emit vote update to all connected clients
   */
  public emitVoteUpdate(voteData: any): void {
    this.io.emit('vote:updated', voteData);
    console.log(`📢 Emitted vote update for issue: ${voteData.issue_id}`);
  }

  /**
   * Emit notification to specific user
   */
  public emitNotificationToUser(userId: string, notification: Notification): void {
    this.io.to(`user:${userId}`).emit('notification:new', notification);
    console.log(`📢 Emitted notification to user ${userId}: ${notification.id}`);
  }

  /**
   * Emit notification to all admins
   */
  public emitNotificationToAdmins(notification: Notification): void {
    this.io.to('admins').emit('notification:new', notification);
    console.log(`📢 Emitted notification to all admins: ${notification.id}`);
  }

  /**
   * Get the Socket.IO server instance
   */
  public getIO(): Server {
    return this.io;
  }

  /**
   * Get connected clients count
   */
  public getConnectedClientsCount(): number {
    return this.io.engine.clientsCount;
  }

  /**
   * Close socket server
   */
  public close(): void {
    this.io
      .close()
      .then(() => {
        console.log('✅ Socket.IO server closed');
      })
      .catch((error: unknown) => {
        console.error('❌ Failed to close Socket.IO server:', error);
      });
  }
}
