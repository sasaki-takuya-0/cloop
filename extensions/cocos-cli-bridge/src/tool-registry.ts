type ToolHandler = (params: Record<string, unknown>) => Promise<unknown>;

interface ToolDefinition {
    name: string;
    description: string;
    handler: ToolHandler;
}

export class ToolRegistry {
    private tools: Map<string, ToolDefinition> = new Map();

    register(name: string, description: string, handler: ToolHandler): void {
        this.tools.set(name, { name, description, handler });
    }

    async dispatch(method: string, params?: Record<string, unknown>): Promise<unknown> {
        const tool = this.tools.get(method);
        if (!tool) {
            const error = new Error(`Method not found: ${method}`);
            (error as any).code = -32601;
            throw error;
        }
        return tool.handler(params ?? {});
    }

    listTools(): Array<{ name: string; description: string }> {
        return Array.from(this.tools.values()).map(({ name, description }) => ({ name, description }));
    }
}