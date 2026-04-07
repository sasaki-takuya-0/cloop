import { BridgeTcpServer } from '../../../extensions/cocos-cli-bridge/src/tcp-server';
import { ToolRegistry } from '../../../extensions/cocos-cli-bridge/src/tool-registry';
import { sendBridgeRequest } from '../../../src/core/editor/bridge-client';

describe('Bridge Integration (client ↔ server)', () => {
    let registry: ToolRegistry;
    let server: BridgeTcpServer;

    beforeEach(async () => {
        registry = new ToolRegistry();
        server = new BridgeTcpServer(registry);
        await server.start(0);
    });

    afterEach(async () => {
        await server.stop();
    });

    function getPort(): number {
        return server.port!;
    }

    it('ping 成功', async () => {
        registry.register('ping', 'Ping tool', async () => 'pong');

        const res = await sendBridgeRequest({ port: getPort(), method: 'ping' });

        expect(res.success).toBe(true);
        expect(res.data).toBe('pong');
    });

    it('パラメータの受け渡し', async () => {
        registry.register('greet', 'Greet tool', async (params) => `Hello, ${params.name}!`);

        const res = await sendBridgeRequest({
            port: getPort(),
            method: 'greet',
            params: { name: 'CocosCreator' },
        });

        expect(res.success).toBe(true);
        expect(res.data).toBe('Hello, CocosCreator!');
    });

    it('未知メソッドでエラー', async () => {
        const res = await sendBridgeRequest({ port: getPort(), method: 'nonexistent' });

        expect(res.success).toBe(false);
        expect(res.error?.code).toBe(-32601);
    });

    it('並行リクエスト（5並列）', async () => {
        registry.register('id', 'Return id', async (params) => params.id);

        const results = await Promise.all(
            Array.from({ length: 5 }, (_, i) =>
                sendBridgeRequest({ port: getPort(), method: 'id', params: { id: i } }),
            ),
        );

        for (let i = 0; i < 5; i++) {
            expect(results[i].success).toBe(true);
            expect(results[i].data).toBe(i);
        }
    });

    it('クライアントタイムアウト vs 遅いハンドラ', async () => {
        registry.register('slow', 'Slow tool', async () => {
            return new Promise((resolve) => setTimeout(() => resolve('done'), 5000));
        });

        await expect(
            sendBridgeRequest({ port: getPort(), method: 'slow', timeout: 300 }),
        ).rejects.toThrow('Connection timed out');
    });
});