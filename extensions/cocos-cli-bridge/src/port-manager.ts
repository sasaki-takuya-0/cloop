import * as net from 'net';
import * as fs from 'fs';
import * as path from 'path';

interface PortFileContent {
    port: number;
    isRunning: boolean;
    pid: number;
    startedAt: string;
}

export class PortManager {
    private portFilePath: string;

    constructor(projectPath: string) {
        this.portFilePath = path.join(projectPath, 'settings', 'cocos-cli-bridge.json');
    }

    async allocatePort(preferredPort: number = 19527): Promise<number> {
        for (let port = preferredPort; port < preferredPort + 100; port++) {
            const available = await this.isPortAvailable(port);
            if (available) return port;
        }
        throw new Error(`No available port found in range ${preferredPort}-${preferredPort + 99}`);
    }

    writePortFile(port: number): void {
        const dir = path.dirname(this.portFilePath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        const content: PortFileContent = {
            port,
            isRunning: true,
            pid: process.pid,
            startedAt: new Date().toISOString(),
        };
        fs.writeFileSync(this.portFilePath, JSON.stringify(content, null, 2), 'utf-8');
    }

    removePortFile(): void {
        if (!fs.existsSync(this.portFilePath)) return;
        try {
            const raw = fs.readFileSync(this.portFilePath, 'utf-8');
            const content: PortFileContent = JSON.parse(raw);
            content.isRunning = false;
            fs.writeFileSync(this.portFilePath, JSON.stringify(content, null, 2), 'utf-8');
        } catch {
            // ファイルが壊れている場合は無視
        }
    }

    private isPortAvailable(port: number): Promise<boolean> {
        return new Promise((resolve) => {
            const server = net.createServer();
            server.once('error', () => resolve(false));
            server.once('listening', () => {
                server.close(() => resolve(true));
            });
            server.listen(port, '127.0.0.1');
        });
    }
}