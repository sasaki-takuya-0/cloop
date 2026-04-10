import * as net from 'net';
import { BridgeTcpServer } from '../tcp-server';
import { ToolRegistry } from '../tool-registry';

function sendRaw(port: number, data: string | Buffer): Promise<string> {
    return new Promise((resolve, reject) => {
        const socket = net.createConnection({ port, host: '127.0.0.1' }, () => {
            socket.write(data);
        });
        let buf = Buffer.alloc(0);
        socket.on('data', (chunk) => { buf = Buffer.concat([buf, chunk]); });
        socket.on('end', () => resolve(buf.toString('utf-8')));
        socket.on('error', reject);
        socket.setTimeout(5000);
        socket.on('timeout', () => { socket.destroy(); reject(new Error('timeout')); });
    });
}

function makeMessage(body: string): string {
    const bodyBuf = Buffer.from(body, 'utf-8');
    return `Content-Length: ${bodyBuf.length}\r\n\r\n${body}`;
}

function parseResponse(raw: string): any {
    const headerEnd = raw.indexOf('\r\n\r\n');
    return JSON.parse(raw.slice(headerEnd + 4));
}

describe('BridgeTcpServer', () => {
    let registry: ToolRegistry;
    let server: BridgeTcpServer;

    beforeEach(async () => {
        registry = new ToolRegistry();
        server = new BridgeTcpServer(registry);
        await server.start(0); // OS自動割当
    });

    afterEach(async () => {
        await server.stop();
    });

    function getPort(): number {
        return server.port!;
    }

    it('正常なJSON-RPCリクエストで結果を返す', async () => {
        registry.register('echo', 'Echo tool', async (params) => params);

        const body = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'echo', params: { hello: 'world' } });
        const raw = await sendRaw(getPort(), makeMessage(body));
        const res = parseResponse(raw);

        expect(res.jsonrpc).toBe('2.0');
        expect(res.id).toBe(1);
        expect(res.result).toEqual({ hello: 'world' });
    });

    it('未登録メソッドで -32601 エラー', async () => {
        const body = JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'nonexistent' });
        const raw = await sendRaw(getPort(), makeMessage(body));
        const res = parseResponse(raw);

        expect(res.error.code).toBe(-32601);
    });

    it('不正なJSONで -32700 エラー', async () => {
        const raw = await sendRaw(getPort(), makeMessage('{not json'));
        const res = parseResponse(raw);

        expect(res.error.code).toBe(-32700);
        expect(res.error.message).toContain('invalid JSON');
    });

    it('不正ヘッダーで -32700 エラー', async () => {
        const raw = await sendRaw(getPort(), 'Bad-Header: nope\r\n\r\n{}');
        const res = parseResponse(raw);

        expect(res.error.code).toBe(-32700);
        expect(res.error.message).toContain('invalid header');
    });

    it('ハンドラ例外で -32000 エラー', async () => {
        registry.register('fail', 'Failing tool', async () => { throw new Error('boom'); });

        const body = JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'fail' });
        const raw = await sendRaw(getPort(), makeMessage(body));
        const res = parseResponse(raw);

        expect(res.error.code).toBe(-32000);
        expect(res.error.message).toBe('boom');
    });

    it('レスポンスにリクエストIDが保持される', async () => {
        registry.register('ping', 'Ping', async () => 'pong');

        const body = JSON.stringify({ jsonrpc: '2.0', id: 'abc-123', method: 'ping' });
        const raw = await sendRaw(getPort(), makeMessage(body));
        const res = parseResponse(raw);

        expect(res.id).toBe('abc-123');
    });

    it('stop() の冪等性', async () => {
        await server.stop();
        await expect(server.stop()).resolves.toBeUndefined();
    });
});