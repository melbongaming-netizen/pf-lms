import express from "express";
import { randomUUID } from "node:crypto";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { isInitializeRequest } from "@modelcontextprotocol/sdk/types.js";
import { server } from "./index.js";
import cors from "cors";

const app = express();
app.use(cors({
    origin: "*",
    exposedHeaders: ["Mcp-Session-Id"],
    allowedHeaders: ["Content-Type", "Mcp-Session-Id", "Authorization"],
}));
app.use(express.json());

// Map of sessionId -> transport
const transports: Record<string, StreamableHTTPServerTransport> = {};

const mcpHandler = async (req: express.Request, res: express.Response) => {
    const sessionId = req.headers["mcp-session-id"] as string | undefined;
    let transport: StreamableHTTPServerTransport;

    if (sessionId && transports[sessionId]) {
        transport = transports[sessionId];
    }
    else if (!sessionId && req.method === "POST" && isInitializeRequest(req.body)) {
        transport = new StreamableHTTPServerTransport({
            sessionIdGenerator: () => randomUUID(),
            onsessioninitialized: (sid) => {
                transports[sid] = transport;
            },
        });
        
        transport.onclose = () => {
            if (transport.sessionId)
                delete transports[transport.sessionId];
        };
        
        try {
            await server.close();
        } catch (e) {
            // ignore
        }
        await server.connect(transport);
    }
    else {
        res.status(400).json({
            jsonrpc: "2.0",
            error: { code: -32000, message: "Bad Request: no valid session" },
            id: null,
        });
        return;
    }
    
    await transport.handleRequest(req, res, req.body);
};

// Streamable HTTP uses a single endpoint for POST/GET/DELETE
app.all("/mcp", mcpHandler);
app.all("/", mcpHandler);

const PORT = process.env.PORT || 3003;
app.listen(PORT, () => {
    console.log(`📡 MCP Server (Streamable HTTP) on port ${PORT}`);
    console.log(`Paste your ngrok URL (root, no /sse) into Claude Custom Connectors`);
});
