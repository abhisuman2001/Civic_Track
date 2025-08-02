"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SocketService = void 0;
const socket_io_1 = require("socket.io");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
class SocketService {
    constructor(httpServer) {
        this.io = new socket_io_1.Server(httpServer, {
            cors: {
                origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
                methods: ['GET', 'POST'],
                credentials: true
            },
            transports: ['websocket', 'polling']
        });
        this.setupEventHandlers();
    }
    static initialize(httpServer) {
        if (!SocketService.instance) {
            SocketService.instance = new SocketService(httpServer);
        }
        return SocketService.instance;
    }
    static getInstance() {
        if (!SocketService.instance) {
            throw new Error('SocketService not initialized. Call initialize() first.');
        }
        return SocketService.instance;
    }
    setupEventHandlers() {
        this.io.on('connection', (socket) => {
            console.log(`👤 User connected: ${socket.id}`);
            socket.on('join:room', (roomId) => {
                socket.join(roomId);
                console.log(`📍 User ${socket.id} joined room: ${roomId}`);
            });
            socket.on('leave:room', (roomId) => {
                socket.leave(roomId);
                console.log(`📤 User ${socket.id} left room: ${roomId}`);
            });
            socket.on('disconnect', () => {
                console.log(`👋 User disconnected: ${socket.id}`);
            });
            socket.on('error', (error) => {
                console.error(`🔥 Socket error for ${socket.id}:`, error);
            });
        });
        console.log('✅ Socket.IO event handlers setup complete');
    }
    emitNewIssue(issue) {
        this.io.emit('issue:new', issue);
        console.log(`📢 Emitted new issue: ${issue.id}`);
    }
    emitIssueUpdate(issue) {
        this.io.emit('issue:updated', issue);
        console.log(`📢 Emitted issue update: ${issue.id}`);
    }
    emitIssueResolution(issue) {
        this.io.emit('issue:resolved', issue);
        console.log(`📢 Emitted issue resolution: ${issue.id}`);
    }
    emitNewComment(comment) {
        this.io.emit('comment:new', comment);
        console.log(`📢 Emitted new comment: ${comment.id}`);
    }
    emitVoteUpdate(voteData) {
        this.io.emit('vote:updated', voteData);
        console.log(`📢 Emitted vote update for issue: ${voteData.issue_id}`);
    }
    emitNotificationToUser(userId, notification) {
        this.io.to(`user:${userId}`).emit('notification:new', notification);
        console.log(`📢 Emitted notification to user ${userId}: ${notification.id}`);
    }
    emitNotificationToAdmins(notification) {
        this.io.to('admins').emit('notification:new', notification);
        console.log(`📢 Emitted notification to all admins: ${notification.id}`);
    }
    getIO() {
        return this.io;
    }
    getConnectedClientsCount() {
        return this.io.engine.clientsCount;
    }
    close() {
        this.io.close();
        console.log('✅ Socket.IO server closed');
    }
}
exports.SocketService = SocketService;
//# sourceMappingURL=socketService.js.map