# Leonida companion requirements

This is the cumulative product specification for McQango/gta6-map. Later requests add to this list unless the owner explicitly withdraws or replaces a requirement. See [ROADMAP.md](ROADMAP.md) for delivery status and [AGENTS.md](AGENTS.md) for the development workflow.

## R1 · Purpose and preservation

Build a personal, ongoing GTA VI playthrough companion. The first screen should show the map and only information relevant to the current objective. Preserve original map imagery, attribution, game coordinate system, optional landmark directory, search, languages, pins, measurements, overlays, sharing, legacy saves and backups. Retain the existing GitHub Pages workflow and https://mcqango.github.io/gta6-map/. Prioritise usable iPhone map area, collapsible menus, simple toggles and easy access to progress, search and completion.

## R2 · Personal state

Start the original profile at chapter 4, 72.3%, last story mission “Making Gainz” and Randy’s reported 16 of 22 deliveries pending confirmation. These are player-supplied defaults. Make all editable without source changes. Store personal progress, discovery, notes, ownership, completion, exact custom pins and preferences locally, separate from shared knowledge. Support JSON backup and recovery. Never publish private saves with catalogue exports.

Create, switch, duplicate, rename, archive, restore, import and export individual playthroughs. Start new games with clean progress. Offer per-category and full personal resets with explicit confirmation and a recoverable backup before replacement. Retain all shared knowledge. Each run has its own spoiler policy. Reassess visibility, unlocks, missable windows and suggestions immediately on changes.

## R3 · Objectives and visibility

Prioritise story, side and hidden missions, random encounters, permanently missable activities, secrets, Easter eggs, rare and unique vehicles, Randy requests, hidden weapons, collectibles and unique rewards. Offer dedicated vehicle tracking including reliable imagery, sightings and confirmed spawn locations. Details include name, description, character, chapter window, prerequisites, time, reward, missability, verification and completion when known.

Hide ordinary shops, food, garages, transport, services, generic buildings and landmarks by default. Retain optional layers. Hide completed and future spoilers by default. Include available now, completed, undiscovered, missable, later and all locations. Each category, subcategory and marker can be toggled independently. Provide blank and exclusive views, default reset, editable saved presets and built-ins for vehicle hunting, completionist gameplay, missable opportunities, collectibles, hidden discoveries and current objectives. Apply visibility to exports and temporary external views without rewriting preferences.

## R4 · Knowledge and ingestion

Maintain an editable, versioned, separately importable and exportable gameplay JSON catalogue with persistent IDs and confirmed, community-reported and unverified claims. Support structured JSON and CSV research with validation, duplicate and conflict handling, coordinate conversion and documentation for ChatGPT. Distinguish exact and approximate multiple locations, sightings and verified spawns. Record evidence, source URLs, verification dates, disputes, compatible game versions and patches. Respect third-party rights. Never invent missing game data.

Represent full mission sequences including branches, unlocks, earliest and latest windows, temporary or repeatable encounters, character, time, day, weather, spawn conditions, collectibles, hidden discoveries, unique weapons and rewards. Evaluate against active progress. Unknown conditions must stay unknown. Report coverage by category as complete, incomplete, unverified or awaiting research. Keep the full database accessible behind spoiler-aware views.

## R5 · Integration and snapshots

External links must independently control centre, zoom, one or more ID highlights, named temporary points with descriptions and save actions, numbered routes, categories, search, chapter, availability, exclusive visibility, individual markers and presets. Multiple temporary markers must be distinguishable from permanent ones. Document working URLs and coordinate conventions in CHATGPT_INTEGRATION.md. Export current, full and cropped PNGs with real imagery, accurate positions, visible markers, labels and route numbering. Provide a lightweight URL preview path for external applications without manual screenshots. Explain extra hosting and how ChatGPT can obtain previews.

## R6 · Location-aware recommendations

Support searches by street, neighbourhood, landmark, business, mission and alias. Select and share a current game location, search by radius and along routes, rank and cluster nearby objectives using character, chapter, completed missions, time, day, weather and play budget. Exclude completed activities. Prioritise permanent misses, closing mission windows, rare encounters, unique vehicles and rewards. Provide location, distance when known, conditions, reason, reward, verification and missability. Support exclusive recommendation views and annotated exports. Keep the engine independent of UI, provide a machine-readable knowledge index, and export the active profile and position for assistants. Retain spoiler protection and uncertainty.

## R7 · Delivery

Inspect existing data before changes. Work in tested phases, keep these documents current, check regressions, production build and mobile behavior. Prepare a PR against the fork. Summarise implemented work, limitations, missing data and infrastructure before merge. Do not merge without a subsequent request.

## R8 · Optional automatic synchronisation research

Investigate supported Xbox authentication, gamertags, profile, achievements, per-title statistics and Rockstar account access. Assess authorised APIs, public profile limits and official exports for story completion, missions, activities, collectibles and vehicle collections. Document infrastructure, costs and unresolved permissions. Design opt-in active-run sync with preview, provenance, timestamps, conflict review, manual overrides and protected confirmed progress. Never ask for or store account passwords, expose tokens or bypass restrictions. Establish feasibility before implementing any account connection. See [SYNC_RESEARCH.md](SYNC_RESEARCH.md).
