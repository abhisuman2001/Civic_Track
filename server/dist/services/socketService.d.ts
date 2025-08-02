import { Server } from 'socket.io';
import { Server as HttpServer } from 'http';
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
export declare class SocketService {
    private static instance;
    private io;
    private constructor();
    static initialize(httpServer: HttpServer): SocketService;
    static getInstance(): SocketService;
    private setupEventHandlers;
    emitNewIssue(issue: Issue): void;
    emitIssueUpdate(issue: Issue): void;
    emitIssueResolution(issue: Issue): void;
    emitNewComment(comment: Comment): void;
    emitVoteUpdate(voteData: any): void;
    emitNotificationToUser(userId: string, notification: Notification): void;
    emitNotificationToAdmins(notification: Notification): void;
    getIO(): Server;
    getConnectedClientsCount(): number;
    close(): void;
}
export {};
//# sourceMappingURL=socketService.d.ts.map