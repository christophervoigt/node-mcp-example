import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { getAlertsHandler, getForecastHandler } from './functions/tools.js';
import { readFileSync } from 'fs';
import { join } from 'path';
// Create server instance
const server = new McpServer({
    name: 'weather',
    version: '1.0.0',
    capabilities: {
        tools: ['get_alerts', 'get_forecast'],
        resources: ['prettier-config'],
        elicitation: {},
    },
});
// Register weather tools
server.tool('get_alerts', 'Get weather alerts for a state', {
    state: z.string().length(2).describe('Two-letter state code (e.g. CA, NY)'),
}, getAlertsHandler);
server.tool('get_forecast', 'Get weather forecast for a location', {
    latitude: z.number().min(-90).max(90).describe('Latitude of the location'),
    longitude: z.number().min(-180).max(180).describe('Longitude of the location'),
}, getForecastHandler);
server.registerTool('personalized-greeting', {
    title: 'Personalized Greeting (with Elicitation)',
    description: 'Demonstrates elicitation by asking the user for their name and returning a personalized greeting. Requires client with elicitation support.',
    inputSchema: {},
    outputSchema: {
        greeting: z.string(),
    },
}, async (params) => {
    // Elicit user input for their name
    const result = await server.server.elicitInput({
        message: 'Please tell us your name:',
        requestedSchema: {
            type: 'object',
            properties: {
                name: {
                    type: 'string',
                    title: 'Your Name',
                    description: 'What should we call you?',
                    minLength: 1,
                },
            },
            required: ['name'],
        },
    });
    // Check if user accepted the elicitation
    if (result.action !== 'accept' || !result.content) {
        return {
            content: [
                {
                    type: 'text',
                    text: 'Greeting cancelled by user.',
                },
            ],
        };
    }
    const { name } = result.content;
    const greeting = `Hello, ${name}! Welcome to the MCP server with elicitation support!`;
    return {
        content: [
            {
                type: 'text',
                text: greeting,
            },
        ],
        structuredContent: {
            greeting,
        },
    };
});
// Register prettier config resource
server.registerResource('prettier-config', 'file:///prettier.config.mjs', {
    title: 'Prettier Configuration',
    description: 'Prettier configuration file',
    mimeType: 'text/javascript',
}, async (uri) => {
    const content = readFileSync(join(process.cwd(), 'node-mcp-server', 'prettier.config.mjs'), 'utf-8');
    return {
        contents: [
            {
                uri: uri.href,
                mimeType: 'text/javascript',
                text: content,
            },
        ],
    };
});
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
}
main().catch((error) => {
    console.error('Fatal error in main():', error);
    process.exit(1);
});
