import * as net from 'net';
import { sendBridgeRequest, sendProjectRequest } from '../../../src/core/editor/bridge-client';

// JSON-RPCエコーサーバーヘルパー
function createEchoServer(handler?: (req: any) => any): Promise<{ server: net.Server; port: number }> {
    return new Promise((resolve) => {
        const server = net.createServer((socket) => {
            let buf = Buffer.alloc(0);
            socket.on('data', (chunk) => {
                buf = Buffer.concat([buf, chunk]);
                const text = buf.toString('utf-8');
                const headerEnd = text.indexOf('\r\n\r\n');
                if (headerEnd === -1) return;

                const headerStr = text.slice(0, headerEnd);
                const match = headerStr.match(/Content-Length:\s*(\d+)/i);
                if (!match) return;

                const contentLength = parseInt(match[1], 10);
                const bodyStart = headerEnd + 4;
                if (buf.length < Buffer.byteLength(text.slice(0, bodyStart), 'utf-8') + contentLength) return;

                const body = text.slice(bodyStart, bodyStart + contentLength);
                const request = JSON.parse(body);

                const response = handler
                    ? handler(request)
                    : { jsonrpc: '2.0', id: request.id, result: request.params };

                const payload = JSON.stringify(response);
                const payloadBytes = Buffer.byteLength(payload, 'utf-8');
                socket.end(`Content-Length: ${payloadBytes}\r\n\r\n${payload}`);
            });
        });
        server.listen(0, '127.0.0.1', () => {
            const port = (server.address() as net.AddressInfo).port;
            resolve({ server, port });
        });
    });
}

describe('sendBridgeRequest', () => {
    let echoServer: net.Server;
    let echoPort: number;

    beforeEach(async () => {
        const s = await createEchoServer();
        echoServer = s.server;
        echoPort = s.port;
    });

    afterEach(async () => {
        await new Promise<void>((resolve) => echoServer.close(() => resolve()));
    });

    it('正常リクエストで成功レスポンスを返す', async () => {
        const res = await sendBridgeRequest({
            port: echoPort,
            method: 'echo',
            params: { key: 'value' },
        });

        expect(res.success).toBe(true);
        expect(res.data).toEqual({ key: 'value' });
    });

    it('サーバーがJSON-RPCエラーを返した場合', async () => {
        await new Promise<void>((resolve) => echoServer.close(() => resolve()));

        const errServer = await createEchoServer((req) => ({
            jsonrpc: '2.0',
            id: req.id,
            error: { code: -32601, message: 'Method not found' },
        }));
        echoServer = errServer.server;
        echoPort = errServer.port;

        const res = await sendBridgeRequest({
            port: echoPort,
            method: 'unknown',
        });

        expect(res.success).toBe(false);
        expect(res.error?.code).toBe(-32601);
    });

    it('タイムアウトで reject される', async () => {
        // レスポンスを返さないサーバー
        await new Promise<void>((resolve) => echoServer.close(() => resolve()));
        const connections: net.Socket[] = [];
        const silentServer = net.createServer((socket) => { connections.push(socket); });
        await new Promise<void>((resolve) => {
            silentServer.listen(0, '127.0.0.1', () => resolve());
        });
        echoServer = silentServer;
        echoPort = (silentServer.address() as net.AddressInfo).port;

        await expect(
            sendBridgeRequest({ port: echoPort, method: 'test', timeout: 500 }),
        ).rejects.toThrow('Connection timed out');

        // クリーンアップ: 残存接続を破棄
        connections.forEach((s) => s.destroy());
    });

    it('ECONNREFUSED で reject される', async () => {
        await new Promise<void>((resolve) => echoServer.close(() => resolve()));

        await expect(
            sendBridgeRequest({ port: echoPort, method: 'test' }),
        ).rejects.toThrow();
    });
});

jest.mock('../../../src/core/editor/port-resolver');

describe('sendProjectRequest', () => {
    const { resolvePort } = require('../../../src/core/editor/port-resolver') as {
        resolvePort: jest.Mock;
    };

    let echoServer: net.Server;
    let echoPort: number;

    beforeEach(async () => {
        const s = await createEchoServer();
        echoServer = s.server;
        echoPort = s.port;
        resolvePort.mockReturnValue({ port: echoPort, pid: process.pid });
    });

    afterEach(async () => {
        await new Promise<void>((resolve) => echoServer.close(() => resolve()));
        resolvePort.mockReset();
    });

    it('resolvePort で取得したポートにリクエストを送る', async () => {
        const res = await sendProjectRequest('/fake/project', 'ping', { data: 1 });

        expect(resolvePort).toHaveBeenCalledWith('/fake/project');
        expect(res.success).toBe(true);
    });

    it('ECONNREFUSED で maxRetries 回リトライする', async () => {
        await new Promise<void>((resolve) => echoServer.close(() => resolve()));
        // 閉じたポートへ接続→全リトライ失敗
        const res = await sendProjectRequest('/fake/project', 'ping', undefined, {
            maxRetries: 2,
            timeout: 1000,
        });

        expect(res.success).toBe(false);
    });
});