import * as net from 'net';
import { ToolRegistry } from './tool-registry';

interface JsonRpcRequest {
    jsonrpc: string;
    id: number | string;
    method: string;
    params?: Record<string, unknown>;
}

interface JsonRpcResponse {
    jsonrpc: string;
    id: number | string | null;
    result?: unknown;
    error?: { code: number; message: string; data?: unknown };
}

export class BridgeTcpServer {
    private server: net.Server | null = null;
    private registry: ToolRegistry;

    constructor(registry: ToolRegistry) {
        this.registry = registry;
    }

    get port(): number | null {
        return (this.server?.address() as net.AddressInfo)?.port ?? null;
    }

    start(port: number): Promise<void> {
        return new Promise((resolve, reject) => {
            this.server = net.createServer((socket) => this.handleConnection(socket));
            this.server.once('error', reject);
            this.server.listen(port, '127.0.0.1', () => {
                this.server!.removeListener('error', reject);
                console.log(`[cocos-cli-bridge] TCP server listening on 127.0.0.1:${port}`);
                resolve();
            });
        });
    }

    stop(): Promise<void> {
        return new Promise((resolve) => {
            if (!this.server) {
                resolve();
                return;
            }
            this.server.close(() => {
                this.server = null;
                console.log('[cocos-cli-bridge] TCP server stopped');
                resolve();
            });
        });
    }

    private handleConnection(socket: net.Socket): void {
        socket.setTimeout(30000);
        let buffer = Buffer.alloc(0);

        socket.on('data', (chunk: Buffer) => {
            buffer = Buffer.concat([buffer, chunk]);
            this.tryParseMessage(buffer, socket);
        });

        socket.on('timeout', () => {
            socket.destroy();
        });

        socket.on('error', () => {
            socket.destroy();
        });
    }

    private tryParseMessage(buffer: Buffer, socket: net.Socket): void {
        const headerEnd = buffer.indexOf('\r\n\r\n');
        if (headerEnd === -1) return;

        const header = buffer.slice(0, headerEnd).toString('utf-8');
        const match = header.match(/^Content-Length:\s*(\d+)$/i);
        if (!match) {
            this.sendResponse(socket, {
                jsonrpc: '2.0',
                id: null,
                error: { code: -32700, message: 'Parse error: invalid header' },
            });
            return;
        }

        const contentLength = parseInt(match[1], 10);
        const bodyStart = headerEnd + 4;
        const totalLength = bodyStart + contentLength;

        if (buffer.length < totalLength) return; // まだ全データが揃っていない

        const body = buffer.slice(bodyStart, totalLength).toString('utf-8');
        this.processRequest(body, socket);
    }

    private async processRequest(body: string, socket: net.Socket): Promise<void> {
        let request: JsonRpcRequest;
        try {
            request = JSON.parse(body);
        } catch {
            this.sendResponse(socket, {
                jsonrpc: '2.0',
                id: null,
                error: { code: -32700, message: 'Parse error: invalid JSON' },
            });
            return;
        }

        try {
            const result = await this.registry.dispatch(request.method, request.params);
            this.sendResponse(socket, {
                jsonrpc: '2.0',
                id: request.id,
                result,
            });
        } catch (err: any) {
            const code = err.code === -32601 ? -32601 : -32000;
            this.sendResponse(socket, {
                jsonrpc: '2.0',
                id: request.id,
                error: { code, message: err.message || 'Server error' },
            });
        }
    }

    private sendResponse(socket: net.Socket, response: JsonRpcResponse): void {
        const payload = JSON.stringify(response);
        const payloadBytes = Buffer.byteLength(payload, 'utf-8');
        const message = `Content-Length: ${payloadBytes}\r\n\r\n${payload}`;
        socket.end(message);
    }
}