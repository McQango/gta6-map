import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE,
} from '@modelcontextprotocol/ext-apps/server';
import { schemas, execute, descriptions, runSchema, type Tool } from './query';
import { parseCatalogue } from '../src/data/gameplay';
const stdio = process.argv.includes('--stdio');
const { MCP_RUN, MCP_CATALOGUE } = process.env;
if (!stdio && (MCP_RUN || MCP_CATALOGUE)) throw Error('Private files require --stdio');
const run = MCP_RUN ? runSchema.parse(JSON.parse(readFileSync(MCP_RUN, 'utf8'))) : undefined;
const data = MCP_CATALOGUE
  ? parseCatalogue(JSON.parse(readFileSync(MCP_CATALOGUE, 'utf8')))
  : undefined;
const asset = (name: string) =>
  readFileSync(new URL('./dist/widget.' + name, import.meta.url), 'utf8');
const uri = 'ui://leonida/map-v1.html';
const html =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>' +
  asset('css') +
  '</style></head><body><div id="root">Loading map…</div><script type="module">' +
  asset('js').replace(/<\/script/gi, '<\\/script') +
  '</script></body></html>';
const domains = ['https://mcqango.github.io'];
function make() {
  const server = new McpServer({ name: 'leonida-companion', version: '1.0.0' });
  registerAppResource(server, 'Leonida interactive map', uri, {}, async () => ({
    contents: [
      {
        uri,
        mimeType: RESOURCE_MIME_TYPE,
        text: html,
        _meta: {
          ui: { prefersBorder: true, csp: { resourceDomains: domains, connectDomains: domains } },
        },
      },
    ],
  }));
  for (const name of Object.keys(schemas) as Tool[]) {
    const widget = !name.endsWith('_progress');
    const config = {
      title: name.replaceAll('_', ' '),
      description: descriptions[name],
      inputSchema: schemas[name],
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false,
        idempotentHint: true,
      },
    };
    const callback = async (input: unknown) => {
      try {
        const { result, view } = execute(name, input, run, data);
        return {
          structuredContent: result,
          content: [{ type: 'text' as const, text: JSON.stringify(result) }],
          _meta: view ? { view } : {},
        };
      } catch (err) {
        return {
          isError: true,
          content: [
            { type: 'text' as const, text: err instanceof Error ? err.message : 'Invalid request' },
          ],
        };
      }
    };
    if (widget)
      registerAppTool(server, name, { ...config, _meta: { ui: { resourceUri: uri } } }, callback);
    else server.registerTool(name, config, callback);
  }
  return server;
}
if (stdio) await make().connect(new StdioServerTransport());
else {
  const port = Number(process.env.PORT ?? 8788);
  const host = process.env.PUBLIC_HOST;
  if (host && !/^[a-z0-9.-]+$/.test(host)) throw Error('Expected bare public hostname');
  createServer(async (req, res) => {
    const origin = req.headers.origin;
    if (
      !['localhost:' + port, '127.0.0.1:' + port, host]
        .filter(Boolean)
        .includes(req.headers.host) ||
      (origin &&
        !['https://chatgpt.com', 'http://localhost:6274', 'http://127.0.0.1:6274'].includes(origin))
    ) {
      res.writeHead(403).end();
      return;
    }
    if (origin) res.setHeader('Access-Control-Allow-Origin', origin);
    if (req.url === '/health') {
      res.end('ok');
      return;
    }
    if (req.url !== '/mcp') {
      res.writeHead(404).end();
      return;
    }
    if (req.method === 'OPTIONS') {
      res
        .writeHead(204, {
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers':
            'Content-Type, Mcp-Session-Id, MCP-Protocol-Version, Last-Event-ID',
        })
        .end();
      return;
    }
    if (req.method !== 'POST') {
      res.writeHead(405, { Allow: 'POST, OPTIONS' }).end();
      return;
    }
    const server = make(),
      transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
        enableJsonResponse: true,
      });
    res.on('close', () => {
      void server.close();
    });
    try {
      await server.connect(transport);
      await transport.handleRequest(req, res);
    } catch {
      if (!res.headersSent) res.writeHead(500);
      res.end();
    }
  }).listen(port, host ? '0.0.0.0' : '127.0.0.1');
}
