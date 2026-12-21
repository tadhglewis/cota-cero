# Real map data for the course district

Everything in this folder describes the real hills of Valparaíso where the race is held (Cerro Cárcel, Cerro Alegre, Cerro Concepción and their neighbours), in one local frame:

- x = metres east, z = metres south (north is -z), y = metres above sea level.
- Origin: latitude -33.0450, longitude -71.6290. Coverage: about 1.87 km east-west by 1.55 km north-south (x from -1028 to 841, z from -774 to 774).

## Files

- `streets.json`: 1,111 ways from OpenStreetMap: streets, lanes, footways and 176 stair flights (`kind: "steps"`), each with its real name where mapped, surface (`concrete`, `asphalt`, `paving_stones`, `sett`, `unpaved`; missing on about half), and a polyline of `[x, y, z]` points. `nodes` are OpenStreetMap node ids: two ways sharing a node id meet there, which gives you the street graph.
- `buildings.json`: 2,020 building footprints (`pts` = `[x, z]` corners, `ground` = terrain height at the centroid). 66 have a `levels` tag; none has a height.
- `elevation.json`: terrain height on a 10 m grid (`heights[row][col]`, row along z from `z0`, col along x from `x0`), 5 m to 292 m.
- `map_overview.png`: the whole extract at 1 px per metre. `map_course_area.png`: the course corridor at 1.7 px per metre with every street name. Black = streets, grey = service lanes, orange = footways, red = stairs, purple = funicular, brown lines = 10 m contours, beige blocks = mapped buildings, 100 m grid labelled in local x and z. Look at both before designing anything.
- `build_data.py`: the script that produced the files (for the record; the raw inputs are not here).

## What the data is good for, and where it is thin

- The street and stair network, the names and the shape of the hill are real and should be used as they are: this is what makes the place Valparaíso and not a generic hill town.
- The elevation comes from a roughly 30 m radar terrain model, resampled and smoothed. It gives the right hill, the right total drop and the right average gradients, but it does not know about retaining walls, terraces, the cut of a street into the slope or the true profile of a stair flight. Use it as the base and then shape the ground along the course by hand: streets locally levelled across their width, stairs given a steady pitch between their real top and bottom, terraces and retaining walls where the cross slope is steep.
- Building footprints are complete in some blocks and missing in others (only 377 footprints lie in the course corridor, where in reality every street is lined with houses). Where footprints exist, build on them. Where a street has none, fill both sides with generated houses of the same grain as the mapped blocks and as the reference frames: small, narrow, stepped up the slope. The ex-prison (the large footprints beside the street named Cárcel) is now a cultural park with a long hall and open ground.
- Nothing here says what a facade looks like. Colours, corrugated cladding, windows, murals, cables and street furniture come from the reference frames and your own design.

## The real race route

The race runs from the top of Cerro Cárcel to Plaza Aníbal Pinto. Press descriptions of recent editions give about 1.6 to 2 km and just over 200 m of descent, and name these places in order. Coordinates are from `streets.json`:

1. Start high on Cerro Cárcel, about 225 m above the sea: the top of the Bocaccio stairs and lane, around (-600, 228, 615), or the top of Carlos Lyon, around (-430, 210, 700).
2. The first long stair flight: the Bocaccio stairs, from (-492, 180, 494) down to (-421, 149, 422), used in most years; one recent edition used the Carlos Lyon stairs instead, from (-418, 207, 687) down to (-326, 155, 549). Around here the real course also has a drop off a terrace with the ocean in front, a jump from one garage roof to another, and a jump over parked pickup trucks.
3. Down the streets José Joaquín Pérez and Carlos Lyon to Avenida Alemania, around (-200, 119, 330).
4. Along Ricardo Cumming, from (-124, 108, 321) past (140, 69, 232) to Plaza Bismarck, the junction of Ricardo Cumming, Dinamarca and Ecuador at (199, 70, 164). There is a big jump off the plaza.
5. Down to the street Atahualpa, which has a wooden wall ride, and on to Plaza El Descanso at about (220, 46, -32).
6. Down the lower part of Ricardo Cumming, with a jump onto and off a shipping container and a whale-tail ramp, through a pergola of flower stalls with a final drop.
7. Finish in Plaza Aníbal Pinto, by its fountain, at (391, 29, -176).

The sources do not give the route street by street between these places, and the real course also leaves the streets (through a house, over roofs and terraces, down dirt banks between walls). Join the named places with the streets, stairs and footways that the map shows actually connect them, choosing the steepest and narrowest plausible way, and place the off-street sections where the map and the slope make them believable. Say in the README which parts follow named places and which are your reconstruction.

## Licence

Street and building data © OpenStreetMap contributors, Open Database License (ODbL). Terrain from the Mapzen/AWS Terrain Tiles (SRTM and other public sources). The game's credits screen and the README must say so.
