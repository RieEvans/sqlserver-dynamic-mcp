
import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';

import { registerDatabaseTools }
    from './tools/database.tools.js';

import { registerQueryTools }
    from './tools/query.tools.js';

function createServer() {

    const server = new McpServer({
        name: 'sqlserver-dynamic-mcp',
        version: '1.0.0'
    });

    registerDatabaseTools(server);
    registerQueryTools(server);

    return server;
}

void serveStdio(createServer);

console.error('SQL Server Dynamic MCP started.');
