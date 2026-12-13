# Companion roadmap

Last reviewed 13 December 2026 against [the cumulative requirements](REQUIREMENTS.md). Completed means implemented on the review branch. Publication and source verification are tracked separately.

## Completed

- **R9 · Read-only ChatGPT phase.** Added a TypeScript MCP service, 13 tools with structured results, the shared interactive map and PNG widget, website handoff, private offline run and catalogue input over stdio, percentage proposals and a confirmed local copy utility. Added a container build, Inspector harness and [setup instructions](CHATGPT_SETUP.md).

- **R1 + R2 · Companion and storage.** Inspected the legacy v2/v3 formats and landmark data. Preserved Leaflet, map tiles, game projection, search, region filters, pins, measurement tools, Pages path and deployment workflow. Added a collapsible phone toolbar, editable chapter, completion, last mission and pending Randy count. Personal notes and discovery, ownership and completion persist independently of catalogue imports.
- **R2 · Runs.** New, rename, duplicate, switch, archive and restore, active-run JSON export, import as a separate run, strict/standard/off spoiler protection and selective or full reset. A confirmed reset writes the recovery snapshot and replacement in one storage operation. A failed write cancels the reset. Switch away before archiving a run.
- **R3 · Objectives.** Gameplay layers, vehicle tracker and sourced imagery support, ordinary layers off initially, statuses, searchable places, chapter gating, map presets, per-marker and subtype overrides, exclusive and blank modes, default reset and separate personal pins. Vehicle totals are manually reconciled until the exact delivered list is known.
- **R4 · Knowledge.** Stable IDs, aliases, multiple linked positions, GPS-free game/pixel conversion, JSON and CSV review, validation, duplicate checks, explicit conflict choices, catalogue editor and export, coverage and attribution fields. Rule evaluation covers branching requirements, cutoffs, patch, character, hours, day and weather. Unknowns are excluded from confirmed recommendations. See [research format](RESEARCH.md).
- **R5 · URLs and export.** Session-only views, highlighted IDs, temporary saveable pins, numbered routes, visibility and search parameters. Canvas renderer for viewport, central crop and full map. Verified the separate local image endpoint with an HTTP PNG response. See [integration guide](CHATGPT_INTEGRATION.md).
- **R6 · Recommendation engine.** UI-independent rules, place search, player position, radius and route proximity, duration budget, missable/cutoff ranking, route ordering, exclusive route links and annotated previews. Added a public build-time JSON index and voluntary assistant profile export.
- **R7 · Maintenance.** Added permanent agent instructions, requirements, roadmap and focused regression tests. Checked the production subpath and simulated phone browsers. Synthetic test cases are isolated from the shipped catalogue.
- **R8 · Research.** Reviewed official Microsoft, Xbox and publisher materials. Recorded the proposed sync design, approval gates, data limits and operating costs in [SYNC_RESEARCH.md](SYNC_RESEARCH.md). No account integration is enabled.

## In progress

- **R9** · Draft review alongside R1–R8. The deployment and live ChatGPT acceptance checks remain open.

- **R7** · Review the proposed changes on the fork. Keep the PR unmerged for owner review. Confirm the personal defaults are appropriate for a public site.

## Pending

- **R9** · Install privately and run the [six acceptance scenarios](CHATGPT_SETUP.md) in ChatGPT on desktop and physical iPhone. Check actual tool selection, CSP, fullscreen, PNG saving and Pages links after release. The widget currently renders in English.

- **R1/R7** · Real iPhone Safari device testing including keyboard, share sheet, landscape, storage pressure and download behaviour. Automated mobile Chromium and WebKit checks do not cover native iOS UI.
- **R1** · Translate new English companion controls into Simplified Chinese for parity. The existing bilingual map remains available.
- **R4/R6** · Recheck coverage and rules as evidence arrives. Coverage measures imported records only. Time estimates currently exclude travel. Routes use straight-line distance and prioritisation rather than road navigation.
- **R7** · After explicit approval, merge and verify the published Pages site, JSON index, URL examples and tile loading. Keep the generated upstream landmark refresh separate from feature edits.
- **R8** · Revisit provider documentation, approval terms and official export samples when available. Do not begin an account adapter without documented authorisation and field mappings.

## Requires additional infrastructure

- **R9** · Connect a workspace-approved tunnel or host a public-data-only HTTPS endpoint. Live playthrough reads and writes need the OAuth, per-player storage, conflict and confirmation controls in [ARCHITECTURE.md](ARCHITECTURE.md). Current updates are proposals only. Server image bytes remain under R5.

- **R5** · Public dynamic PNG retrieval needs an HTTPS host running the renderer against a matching build, with browser isolation, request limits, caching policy and an operating budget. Pages supports client-side PNG generation. The local reference server is not publicly deployed.
- **R8** · Optional online sync remains conditional on platform permission, registration and an appropriately protected backend. No passwords, client-side token storage or unsupported endpoints. Local file import would require a documented, permitted format.

## Requires verified gameplay data

- **R9** · Match the companion and MCP catalogue versions. Source Randy’s location, requests and deliveries and verified mission windows before relying on personal results. Landmark search is available independently.

- **R2/R3** · Confirm the player’s 16/22 count and identify which vehicles are delivered. Obtain a sourced Randy roster, rare/unique vehicle names, licensed images, sightings, spawn conditions and coordinates.
- **R3/R4** · Source mission branches, side and hidden content, encounter windows, missability, secrets, collectibles, hidden weapons, unique rewards, locations, restrictions and patch compatibility. No geographic label alone establishes gameplay evidence.
- **R4/R6** · Obtain independent source references, verification dates, competing reports, aliases, durations, route opportunities and category denominators. The shipped catalogue intentionally starts empty. Without verified, eligible rows the engine returns no recommendations.
- **R8** · Validate any official per-save identifiers, completion fields and mappings before proposing a sync. Account achievements are insufficient evidence for a specific run.

## Verification record

Local checks on 12 December 2026 used a clean npm install, TypeScript, 66 passing tests and a production build with the Pages base path. A separate upstream sync and build-data run yielded 6,279 usable landmarks compared with 4,362 in the source checkout. Those generated changes are excluded. The local renderer returned a 1920 × 1280 PNG. Mobile Chromium and WebKit passed the 390 × 844 smoke test. A CSV fixture also passed the sequence from import through recommendation and assistant export to a numbered route PNG. No physical iPhone or live account was used.

On 13 December 2026 the site passed a clean install, typecheck, 66 tests, production subpath build and Chromium/WebKit phone checks. The MCP build passed six tests. Inspector 2.19.0 listed and invoked 13 tools and read the UI. A simulated host using original local tiles exercised selection, filters, website URL, display modes and PNGs in Chromium and WebKit at 390 and 1100 pixels. Inspector read a synthetic private save over stdio. HTTP startup refused a private file. The confirmed copy test preserved the input. Docker health and tool discovery passed. No live ChatGPT installation, account credentials or hosting purchase.
