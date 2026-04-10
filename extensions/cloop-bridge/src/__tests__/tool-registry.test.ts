import { ToolRegistry } from '../tool-registry';

describe('ToolRegistry', () => {
    let registry: ToolRegistry;

    beforeEach(() => {
        registry = new ToolRegistry();
    });

    describe('dispatch', () => {
        it('登録済みツールのハンドラが呼ばれ結果が返る', async () => {
            const handler = jest.fn().mockResolvedValue({ ok: true });
            registry.register('test-tool', 'A test tool', handler);

            const result = await registry.dispatch('test-tool', { key: 'value' });

            expect(handler).toHaveBeenCalledWith({ key: 'value' });
            expect(result).toEqual({ ok: true });
        });

        it('未登録メソッドで -32601 エラー', async () => {
            try {
                await registry.dispatch('unknown-method');
                fail('should have thrown');
            } catch (err: any) {
                expect(err.code).toBe(-32601);
                expect(err.message).toContain('Method not found');
            }
        });

        it('params省略時に空オブジェクトが渡される', async () => {
            const handler = jest.fn().mockResolvedValue(null);
            registry.register('no-params', 'No params tool', handler);

            await registry.dispatch('no-params');

            expect(handler).toHaveBeenCalledWith({});
        });
    });

    describe('listTools', () => {
        it('登録なしで空配列を返す', () => {
            expect(registry.listTools()).toEqual([]);
        });

        it('複数ツールの名前と説明が全て含まれる', () => {
            registry.register('tool-a', 'Description A', jest.fn());
            registry.register('tool-b', 'Description B', jest.fn());

            const tools = registry.listTools();

            expect(tools).toHaveLength(2);
            expect(tools).toContainEqual({ name: 'tool-a', description: 'Description A' });
            expect(tools).toContainEqual({ name: 'tool-b', description: 'Description B' });
        });
    });
});