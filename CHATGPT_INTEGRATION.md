# ChatGPT map integration

Use [the fork’s Pages site](https://mcqango.github.io/gta6-map/) after the PR is deployed. Until then run the production preview locally and substitute `http://127.0.0.1:4173/gta6-map/`. No API key or sign-in is required. Construct a new URL for each view. Use the query before any hash. The original hash format continues to support viewport, language, view mode and selected POI.

## Get the right data first

1. Retrieve the machine-readable [gameplay index](https://mcqango.github.io/gta6-map/data/gameplay.json) and the [community landmark index](https://mcqango.github.io/gta6-map/data/landmarks-cn.json). The former contains version and entries. The latter contains landmarks with id, nameEn, nameZh, category, blipType and coords. Read [RESEARCH.md](RESEARCH.md) for the full format. Empty gameplay entries mean no gameplay claims have been published.
2. If the player uses a local catalogue, use their **Export gameplay JSON** instead. A link can reference a local ID only in a browser with matching records. Never infer missions, rewards, spawns or availability from ordinary landmark names.
3. For personalised assistance request **Nearby & route → Export assistant profile** only if the player chooses to share it. The JSON has version, chapter, percent, mission, Randy count, spoiler policy, context including position and planned route, completed, discovered and owned IDs, and ranked recommendations. It excludes private notes, other runs, backups and custom pins. Do not request credentials or account archives.
4. Use [recommend.ts](src/data/recommend.ts) independently of React, or interpret the exported recommendations. Pass the journal, completed ID set, entry map and optional search text. Results require confirmed, known conditions, exclude completed items, use metre distances to the player or closest segment, and favour missable and expiring windows, rare encounters, vehicles and rewards. With a budget only documented activity durations count. Route ordering groups up to twelve mapped suggestions by straight-line proximity while deferring known cutoff missions. It does not calculate roads, traffic or travel time. Check for conflicting routes before advising the player.
5. Prefer `only=1` with ordered stop IDs from that list. Never reveal locked names, alternative branches or future requirements without the player’s consent. Avoid embedding personal notes, credentials or private account information in a URL. Query strings can appear in history and server logs.

## Coordinates and query parameters

Coordinates are game metres, X increasing east and Y north, each from −16384 to +16384. The origin is the centre. Leaflet CRS.Simple uses latitude (gy − 16384) / 32 and longitude (gx + 16384) / 32. These are not GPS values. The world is 1024 pixels square at zoom 0. At zoom z, global pixel x = (gx + 16384) × 2^z / 32 and y = (16384 − gy) × 2^z / 32. The original tile filename order is z,y,x. Imagery covers only the published tile ranges.

| Query | Input and behaviour |
| --- | --- |
| highlight | One ID, repeated keys or comma-separated IDs. Public landmarks use L followed by digits. Gameplay uses stable g- IDs. Teal stars indicate permanent highlights. |
| pin | Repeat with a URL-encoded JSON object containing gx, gy, name (1–80 characters) and optional description (up to 300). Dashed gold markers are temporary. Tap to save a copy in personal pins. |
| stop | Repeat in travel order with either an ID or the same point JSON. Comma-separated IDs also work. Numbers follow request order. Up to 100 total targets across pin, stop and highlight. Malformed points are ignored. Unknown, hidden or unavailable IDs may produce gaps. |
| center, zoom | Centre is gx,gy. Zoom is 0 through 7.5, with native imagery to 6. Without an explicit centre, targets or search results are fitted automatically. |
| q | Search location, street, business, district, alias, mission, vehicle or ID. Search can surface ordinary layers. Clear it to return to the objective view. |
| chapter, availability | Positive chapter override and one of in-progress, available-now, completed, undiscovered, missable, available-later, all-locations. Strict spoiler protection caps the chapter and hides future entries. Do not request spoiler views by default. |
| enable, disable | Comma-separated keys listed below. Disable wins over enable. |
| sub, noSub | Force a subcategory on or off using a gameplay subcategory slug or a landmark blipType such as hotel. |
| show, hide | Comma-separated permanent IDs or local pin IDs. Show overrides category visibility. Hide overrides show. Chapter, completion and spoiler restrictions still apply. |
| only | 1 selects an exclusive view. Combine with requested targets, search, enabled categories, subcategories, or a preset. Personal pins are off unless requested. |
| blank, pins, labels | Use 1 or 0. Blank suppresses all markers and area labels. Labels controls area names. Pins controls saved personal markers. |
| preset | vehicles, completionist, missable, collectibles, discoveries, objectives, or the exact name of a locally saved view. |
| preview | view, crop or full opens the browser PNG preview. This returns HTML on Pages. |
| lang | Existing en or zh language preference. Companion controls currently use English. |

Gameplay category keys are `story side hidden encounter missable secret rare unique randy weapon collectible reward`. Geographic layer keys are `personal weapons_crime vehicle_services shops_style food_nightlife activities transport emergency_gov landmarks_events world_buildings`.

Link views are temporary. **Exit link view** reopens the site with the saved preferences. Explicit personal actions, including saving a pin or marking an objective completed, still persist. An ID highlight is a request to display the marker. Availability restrictions take priority. Use a fresh URL without the old viewport hash when generating a route.

## Examples

These use community reference points or illustrative navigation annotations only. They make no gameplay claims.

- [Highlight L1](https://mcqango.github.io/gta6-map/?highlight=L1&only=1)
- [Highlight L1 and L2](https://mcqango.github.io/gta6-map/?highlight=L1,L2&only=1)
- [Numbered three-stop route](https://mcqango.github.io/gta6-map/?stop=L1,L2,L3&only=1&labels=0)
- [Two temporary annotations](https://mcqango.github.io/gta6-map/?only=1&pin=%7B%22gx%22%3A1409.4%2C%22gy%22%3A2803.2%2C%22name%22%3A%22Start%22%2C%22description%22%3A%22Reference%20point%22%7D&pin=%7B%22gx%22%3A1491.6%2C%22gy%22%3A2633.3%2C%22name%22%3A%22End%22%7D)
- [Search Vice Regal](https://mcqango.github.io/gta6-map/?q=Vice%20Regal&only=1)
- [Optional transport layer](https://mcqango.github.io/gta6-map/?enable=transport&disable=shops_style&only=1&center=1409,2803&zoom=3)
- [Chapter 4 vehicle focus](https://mcqango.github.io/gta6-map/?preset=vehicles&chapter=4&availability=available-now&only=1) can be empty pending research.
- [PNG preview of a highlighted region](https://mcqango.github.io/gta6-map/?stop=L1,L2&only=1&preview=view)

```js
const url = new URL('https://mcqango.github.io/gta6-map/')
url.searchParams.set('only', '1')
url.searchParams.append('stop', 'L1')
url.searchParams.append('stop', JSON.stringify({
  gx: 1491.6, gy: 2633.3, name: 'Meet here', description: 'Suggested stop'
}))
url.searchParams.set('preview', 'view')
console.log(url.href)
```

## PNGs and hosting

On iPhone tap **Tools → camera**. On desktop use the camera directly. Pan and zoom first for a region. Current view uses the viewport, centre crop uses its central 60% in each dimension, and full map uses the 2048 × 2048 world. The canvas redraws real tiles, area labels, filtered markers and numbered stops. Labels may be shortened or omitted where crowded. Full-map pins close together can overlap. The output excludes UI, measurement lines and debugging grids. External tile servers need CORS. Arbitrary custom tile templates are excluded. Attribution applies to all exports.

Pages cannot return dynamic image bytes. An assistant with browser execution can open a preview link and download the PNG. The browser’s blob URL only works inside that page. Another option is the included single-worker [preview service](preview/server.py). Run these commands from the repository root with Python 3.11+ and Node 22.

```sh
npm ci
npm run sync:gtadb
npm run build:data
VITE_BASE_PATH=/gta6-map/ npm run build
VITE_BASE_PATH=/gta6-map/ npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

In a second terminal run the following commands.

```sh
python -m venv /tmp/leonida-preview
/tmp/leonida-preview/bin/python -m pip install -r preview/requirements.txt
/tmp/leonida-preview/bin/python -m playwright install chromium
/tmp/leonida-preview/bin/python preview/server.py
```

Set CHROMIUM_PATH to a compatible installed Chromium if preferred. Retrieve a PNG directly with this example.

```sh
curl -f 'http://127.0.0.1:8787/map.png?stop=L1,L2&only=1&preview=view' -o route.png
```

For ChatGPT or another external client, an operator must host the renderer on a reachable HTTPS origin. Replace the Pages origin and path with that operator’s /map.png endpoint and keep the same query. No public endpoint has been provisioned. The reference worker uses a fixed local production build, bundled tiles, a fresh browser context and a 960 × 640 viewport. It does not read player storage or imported local-only records. Use temporary coordinate points for a portable annotation if the recipient consents. The worker is a local prototype. Production needs a hardened HTTP gateway, rate and concurrency limits, timeouts, an isolated browser process, health checks and budget for compute, tile storage and traffic. Never accept a caller-supplied page origin. Limit requests to 8192 bytes. Do not expose the Vite preview server directly.

## Native ChatGPT view

See [private plugin setup](CHATGPT_SETUP.md) and [architecture](ARCHITECTURE.md). Resolve names with search_locations before passing IDs to show_map. For example, use `{"ids":["L527","L914"],"route":true}` to number the prison and tower. Send the same arguments to export_map_snapshot to open a PNG preview in the widget. Use the structured website URL as a fallback. Tool results never grant access to website storage.
