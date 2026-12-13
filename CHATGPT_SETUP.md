# Connect the Leonida map to ChatGPT

This is a private custom MCP server with an MCP Apps widget. No marketplace submission or API key in the website is needed. The first release is read-only. ChatGPT can preview a completion change. Only the player can create and import a changed copy.

## 1. Build locally

Use Node 24, npm and Git. Run in a terminal on a computer that can stay awake during use. An iPhone can use the connected plugin where the ChatGPT client supports it.

```sh
git clone --branch feature/player-companion https://github.com/McQango/gta6-map.git
cd gta6-map
npm ci
npm --prefix mcp ci
npm --prefix mcp run build
npm --prefix mcp test
npm --prefix mcp start
```

Use main after the review branch merges. The widget loads actual day tiles over HTTPS from the existing Pages site. No tile download is needed for normal use. The server reads the checkout's landmark file at startup. Pages regularly refreshes its copy. For the latest upstream data run `npm run sync:gtadb && npm run build:data` before starting the server. Review data drift separately.

In a second terminal run the following checks.

```sh
npx -y @modelcontextprotocol/inspector@2.19.0 --cli http://127.0.0.1:8788/mcp --transport http --method tools/list
npx -y @modelcontextprotocol/inspector@2.19.0 --cli http://127.0.0.1:8788/mcp --transport http --method tools/call --tool-name search_locations --tool-arg query=prison
```

Expect 13 tools and Leonida State Prison (L527). Stop the HTTP process with Ctrl+C if using the private stdio instructions below. Localhost by itself is unreachable from ChatGPT.

## 2. Choose one connection

### Private tunnel from your computer (recommended)

1. Check [Platform tunnel settings](https://platform.openai.com/settings/organization/tunnels) and your ChatGPT workspace's permission to create custom MCP servers. Create a tunnel associated only with your own workspace, copy its ID and download [OpenAI tunnel-client](https://github.com/openai/tunnel-client/releases/latest). Put the executable on PATH. See [permissions and setup](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels).
2. Use your secret manager to supply the tunnel runtime key to tunnel-client as CONTROL_PLANE_API_KEY. Keep it out of the project, chat, command history, screenshots and map URLs. This authenticates the tunnel. It does not authenticate each player.
3. From the repository root, substitute the actual tunnel ID. Use an absolute path without spaces for this example.

```sh
tunnel-client init --sample sample_mcp_stdio_local --profile leonida \
  --tunnel-id YOUR_TUNNEL_ID \
  --mcp-command "$PWD/mcp/node_modules/.bin/tsx $PWD/mcp/index.ts --stdio"
tunnel-client doctor --profile leonida --explain
tunnel-client run --profile leonida
```

Keep the client running. Stop it to disconnect. No inbound port or rented server is required. Workspace eligibility, connectivity, local power and any applicable provider charges remain your responsibility.

### Public data only on a managed Docker host

[Render Free](https://render.com/docs/free) is one option if eligible. Free services sleep after 15 idle minutes and cold starts can cause tool timeouts. Review current limits, bandwidth and charges before deploying. No service has been purchased or provisioned.

Create a Web Service from the fork and review branch. Choose Docker, repository root as build context, `./mcp/Dockerfile`, a free instance if available, and health path `/health`. Set PUBLIC_HOST to the exact assigned hostname without scheme, path or port and redeploy. The service uses PORT from the host. Test the HTTPS URL ending in /mcp with the Inspector commands above. Add rate limits at the edge before general use. Leave MCP_RUN and MCP_CATALOGUE unset. Anyone knowing this endpoint can query it, even if the plugin installation is private. Use a tunnel for private data.

For a local container check run `docker build -f mcp/Dockerfile -t leonida .` and `docker run --rm -p 127.0.0.1:8788:8788 -e PUBLIC_HOST=localhost leonida`. On a managed network the optional BuildKit secret `--secret id=ca,src=/path/to/trusted-ca.crt` supplies the operator's npm trust certificate during installation.

## 3. Install in ChatGPT

1. In [ChatGPT Plugins](https://chatgpt.com/plugins) select **+ → Add custom MCP server**. If missing, check account and workspace policy with your administrator.
2. Name it **Leonida Companion**. Use a description such as “Find GTA VI locations and display the interactive Leonida map using sourced records.”
3. Choose **Tunnel** and the tunnel ID, or enter your public HTTPS /mcp URL. Select no additional authentication for this read-only build. Never enter a personal password or a tunnel key in this form.
4. Review the risk notice. If acceptable, select **I understand and want to continue** and **Create as a plugin**. Review all 13 tools and install for yourself only.
5. Start a new conversation, type @ and choose Leonida Companion. Try the checks below. Refresh the server configuration in Plugins after rebuilding or changing metadata. If a stale widget persists, version the resource URI and refresh.
6. If the map appears blank check that the client supports MCP Apps, the tunnel is running and mcqango.github.io tiles are reachable. Text clients can use the returned website link. Equivalent filtered links require the companion PR on Pages and matching dataset IDs.

## 4. Optional private playthrough

Start with the disconnected map. Only use a private snapshot on a single-user machine and a tunnel that nobody else can invoke. If that cannot be guaranteed, leave files disconnected. Tool results including location, chapter and IDs can enter the conversation. The plugin has no per-user access control.

Export the active run from the companion website as **gta6-leonida-progress-v3.json**. Use the full single-run backup, not player-profile.json. Keep it outside Git in a private directory. For browser-only research changes also use **Export gameplay JSON**. The MCP process cannot read browser storage.

For a file-enabled tunnel, create an executable wrapper outside the repository with the following contents. Replace the absolute paths. Set permissions with `chmod 700 /absolute/path/start-leonida` and restrict exported files to your user. Repeat step 2 with a new profile name and `--mcp-command /absolute/path/start-leonida` in place of the tsx command. Stop the previous client first.

```sh
#!/bin/sh
set -eu
unset CONTROL_PLANE_API_KEY
export MCP_RUN=/private/path/gta6-leonida-progress-v3.json
# Optional replacement catalogue, validated on startup
# export MCP_CATALOGUE=/private/path/gameplay.json
cd /absolute/path/gta6-map
exec ./mcp/node_modules/.bin/tsx mcp/index.ts --stdio
```

Ask for the selected playthrough and check its name. Re-export and restart after switching runs or editing the website. Neither side receives live changes. No raw save, notes or personal pins are returned by the progress tool.

To accept a proposed 75% change, edit the website directly or create a separate copy from the repository root.

```sh
./mcp/node_modules/.bin/tsx mcp/copy.ts /private/path/gta6-leonida-progress-v3.json 75 /private/path/review-75.json
```

Verify the displayed run and percentage, then type COPY to confirm. The output path must be new. Import that copy on the website as a separate playthrough, verify it and retain the original backup. To undo, switch back to the original. There is no MCP write endpoint.

## 5. Acceptance checks

| Ask | Expected behaviour |
| --- | --- |
| Show me the prison | Search prison, then show_map with ids ["L527"]. Select the pin and compare coordinates. |
| Show me the remaining cars for Randy | find_vehicles with kind randy. Explain missing roster or unattached save. A total cannot identify cars. |
| I'm near Randy. What's nearby? | Resolve a sourced location or ask for a map position before find_nearby_activities. Never infer Randy from a business name. |
| What's missable before my next mission? | Check available missions and get_missable_opportunities. Ask which branch if unclear. |
| Update my completion to 75% | update_gameplay_progress reports saved false. Follow local confirmation above. |
| Show only current objectives | show_map with empty arguments uses eligible recommendations. Missing profile or evidence produces an explanation. |
| Number the prison and a tower | plan_exploration_route with ids ["L527","L914"]. Filter, pan, expand where supported and use PNG. |

The bundled gameplay catalogue starts empty. Confirmed recommendations require [research records](RESEARCH.md) and a selected run. A community map marker alone does not verify gameplay.

For repeatable UI checks run the loopback server, download tiles with npm run sync:gtadb, install Python Playwright with Chromium and put mcp-inspector 2.19.0 on PATH. Run `python mcp/smoke.py` from the root. Set WEBKIT=1 for Playwright WebKit. This test uses a local host simulator and original tiles. Test again in your actual ChatGPT account and on a physical iPhone.

References used for the private custom server flow include the [official app quickstart](https://developers.openai.com/plugins/build/app-quickstart) and [Connect from ChatGPT](https://developers.openai.com/plugins/deploy/connect-chatgpt). See [architecture and trust boundaries](ARCHITECTURE.md).
