# Market Street, 1906

A 10-second flight up Market Street, San Francisco, on the afternoon of April 17, 1906, the day before the earthquake. It starts behind the Ferry Building clock tower and ends at Third Street, facing the Call Building, the Chronicle clock tower and Lotta's Fountain.

Based on the prompt by @alexalbert__ in [awesome-opus5-5-videos](https://github.com/yihui-dev/awesome-opus5-5-videos/blob/main/prompts/alexalbert-274839.md).

## Files

| Path | What it is |
| --- | --- |
| `market-street-1906.mp4` | The rendered video (1280×720, 24 fps, 10 s) |
| `data/market_street_1906.json` | Source file: every landmark with footprint, height, facade, occupant, and the source and confidence for each fact |
| `js/scene.js` | Generators (Victorian commercial facade, mansard roof, bay windows, awnings, signage, gas and arc lamps, telegraph poles, cable car, horse wagon, early automobile, pedestrians) and the assembly of the street from the data file |
| `index.html` | Viewer: plays the video, renders the live 3D scene, and lists the source file |

## Differences from the original prompt

- **Three.js instead of Blender.** Blender isn't available in this environment. The scene is still 100% procedural: no downloaded meshes, textures or HDRIs. Paving, signs, clock faces and the flag are drawn on canvas in code.
- **Sources not opened.** The facts in the data file come from general knowledge of the cited sources (Sanborn maps, the Miles Brothers film, OpenSFHistory, the Library of Congress, David Rumsey, USGS). The archives themselves weren't consulted, so every record is marked `verified_against_source: false`.
- **Infill buildings are illustrative.** Blocks between the named landmarks are filled with generated buildings. Their signs show generic trades (DRY GOODS, HARDWARE…), not real tenants.
- **Early afternoon light.** The sun is set for about 1:15 pm. Later in the afternoon it shines straight down the street, which leaves the facades backlit.

## Running locally

Serve the folder with any static server (`npx serve .`) and open `index.html`. Three.js loads from jsDelivr.
