# Maintaining the gameplay catalogue

The canonical file is [src/data/gameplay.json](src/data/gameplay.json). Vite publishes the same data at [data/gameplay.json](https://mcqango.github.io/gta6-map/data/gameplay.json) after deployment. It starts empty because the geographical source does not provide verified gameplay records. Never edit generated landmarks to add game knowledge.

In the sidebar open **Gameplay data**. Export the current catalogue before editing it. A file import merges by stable ID, asking which version to keep on conflicts. The JSON editor replaces the catalogue after confirmation and supports deletion. Restoring bundled data clears the local override. Browser imports remain on this origin until exported and reviewed into the repository. They do not update other users or publish to GitHub. Export the catalogue and active playthrough separately before moving devices.

## Contract for research assistants

Produce UTF-8 JSON with exactly this envelope, filling entries only from attributable evidence.

```json
{"version":1,"entries":[]}
```

Each entry has the following fields. Omit missing fields. Never use a zero coordinate to mean unknown.

| Fields | Meaning |
| --- | --- |
| id, name, kind, status | Required. An immutable ID beginning with `g-` followed by 1–64 lower-case ASCII letters, digits, hyphens or underscores. Use the editor’s UUID generator or assign once. Never reuse an ID. |
| kind | One of story, side, hidden, encounter, missable, secret, rare, unique, randy, weapon, collectible, reward. Optional subcategory is a lower-case slug of up to 60 characters. |
| status | Exactly confirmed, community-reported or unverified. Confirmed records require source text. The importer checks structure, not the truth of a source. |
| source, sourceUrls, verifiedAt, evidenceNotes, license, conflicts | Source citation, array of HTTP(S) URLs, real non-future YYYY-MM-DD date, first-hand evidence summary, rights and attribution, and array of opposing reports. Keep disagreements explicit. Use only permissible summaries and licensed images. |
| description, rewards, image, aliases, business, street, neighbourhood | Plain text except aliases (string array) and image (HTTPS URL, displayed for confirmed records only). Avoid confidential addresses and session-bound image links. |
| coords, accuracy | Optional object with numeric gx and gy in game metres within ±16384. Accuracy is exact or approximate. Omit coordinates until known. |
| objectiveId | A separate point with its own ID and coordinates linking to a same-kind parent objective. Use one row per alternative location. Parent completion covers all alternatives and their constraints inherit parent gates. |
| vehicleId, evidence | A same-kind vehicle parent and a distinct point with coordinates. Evidence is sighting or spawn. Only a confirmed sourced record may use spawn. Each report retains its own verification. Do not combine with objectiveId. |
| fromChapter, throughChapter, prerequisites, anyOf, before | Positive inclusive chapter limits. All prerequisites must be complete and at least one anyOf entry must be complete when supplied. Any completed before entry closes the window. Use arrays of IDs. Model branch alternatives with anyOf and mutually exclusive closures with before. References must resolve without unlock cycles. |
| character, days, hours, weather, versions | Character string, arrays of accepted days, weather and versions, and two numeric hours in [0,24). Hours are start inclusive and end exclusive and can span midnight. Use 13.5 for 13:30. Match strings case-insensitively. |
| time, spawnConditions | Human-readable restrictions. Supply machine-readable conditions too. A time description alone cannot establish availability. |
| conditionsKnown, missable, temporary, repeatable, rare | Optional booleans. Set conditionsKnown true only when all restrictions are checked and encoded. An unrestricted confirmed record can explicitly set this true. False or absent remains uncertain. |
| duration | Positive estimated minutes for the activity, excluding travel. Omit unknown durations. |

Use the same names for CSV columns. Supply a comma-delimited header, quote fields containing commas, double embedded quotation marks and use JSON syntax for arrays, objects and booleans. Empty cells are omitted. A valid header template follows.

```csv
id,name,kind,status,x,y,space,zoom,accuracy,source,sourceUrls,verifiedAt,conditionsKnown,fromChapter,throughChapter,prerequisites,anyOf,before,character,hours,days,weather,versions,rewards,missable
```

For example the CSV encoding of an hours array is `"[20,4]"`. Use either coords or numeric x and y with space=game. For space=pixel supply integer zoom 0–6 and global top-left-origin pixels in the complete tile pyramid. With unit = 32768 / (1024 × 2^zoom), gx = x × unit − 16384 and gy = 16384 − y × unit. Do not pass GPS or screenshot coordinates. JSON imports accept the same conversion. Export always uses game metres.

Imports reject invalid fields, missing references, repeated IDs, and potential duplicates sharing kind, name and point. Resolve these in the source first. Conflicting updates are whole records. Choose to retain the existing row or accept the incoming one, then confirm the complete batch. Review the resulting coverage panel. “Complete” refers only to currently supplied rows with coordinates, accuracy, missability, confirmed status, a citation and source URLs, date, known conditions and no disputes. It makes no claim about the total number of objectives in GTA VI.

Use **Nearby & route** to enter the active run’s character, time, day, weather and version. The rules distinguish later, past, restricted, unknown and now. Missing required context or unresolved reports never qualify for recommendations. Marking a completed item suppresses it even if repeatable until the player undoes completion. Resetting a playthrough never removes this catalogue.
