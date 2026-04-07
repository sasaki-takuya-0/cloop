import * as net from 'net';
import { resolvePort } from './port-resolver';

export interface BridgeResponse<T = unknown> {
    success: boolean;
    data?: T;
    error?: { code: number; message: string };
}

export async function sendBridgeRequest<T>(options: {
    port: number;
    method: string;
    params?: Record<string, unknown>;
    timeout?: number;
}): Promise<BridgeResponse<T>> {
    const { port, method, params, timeout = 10000 } = options;

    const rpcRequest = JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method,
        params: params ?? {},
    });

    const payload = Buffer.from(rpcRequest, 'utf-8');
    const message = `Content-Length: ${payload.length}\r\n\r\n${rpcRequest}`;

    return new Promise((resolve, reject) => {
        const socket = net.createConnection({ port, host: '127.0.0.1' }, () => {
            socket.write(message);
        });

        socket.setTimeout(timeout);
        let buffer = Buffer.alloc(0);

        socket.on('data', (chunk: Buffer) => {
            buffer = Buffer.concat([buffer, chunk]);
        });

        socket.on('end', () => {
            try {
                const text = buffer.toString('utf-8');
                const headerEnd = text.indexOf('\r\n\r\n');
                if (headerEnd === -1) {
                    resolve({ success: false, error: { code: -32700, message: 'Invalid response: no header' } });
                    return;
                }
                const body = text.slice(headerEnd + 4);
                const response = JSON.parse(body);
                if (response.error) {
                    resolve({ success: false, error: response.error });
                } else {
                    resolve({ success: true, data: response.result as T });
                }
            } catch (err: any) {
                resolve({ success: false, error: { code: -32700, message: `Parse error: ${err.message}` } });
            }
        });

        socket.on('timeout', () => {
            socket.destroy();
            reject(new Error('Connection timed out'));
        });

        socket.on('error', (err: any) => {
            reject(err);
        });
    });
}

async function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function sendProjectRequest<T>(
    projectPath: string,
    method: string,
    params?: Record<string, unknown>,
    options?: { timeout?: number; maxRetries?: number },
): Promise<BridgeResponse<T>> {
    const { port } = resolvePort(projectPath);
    const timeout = options?.timeout ?? 10000;
    const maxRetries = options?.maxRetries ?? 3;

    let lastError: Error | null = null;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
            return await sendBridgeRequest<T>({ port, method, params, timeout });
        } catch (err: any) {
            lastError = err;
            // 接続エラーのみリトライ
            if (err.code === 'ECONNREFUSED' || err.code === 'ETIMEDOUT' || err.message === 'Connection timed out') {
                if (attempt < maxRetries - 1) {
                    await sleep(500);
                    continue;
                }
            }
            break;
        }
    }

    return {
        success: false,
        error: { code: -32000, message: lastError?.message || 'Connection failed' },
    };
}