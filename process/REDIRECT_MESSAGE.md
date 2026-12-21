I interrupted your turn on purpose: the brief has changed in one important way, and the owner of this project asked for it. Everything else stands, including the hard deadline DEADLINE_TEXT (about LEFT_MIN minutes from now) and all the working rules. Keep everything you have built so far that still fits.

The change: the course is no longer an invented layout. It must follow the real Valparaíso. There is now a folder `reference/valparaiso/` with the real map of the district in local metres: `streets.json` (1,111 streets, lanes and stair flights with their real names, surfaces and heights), `buildings.json` (2,020 building footprints), `elevation.json` (terrain on a 10 m grid), two overview maps as PNG, and `DATA.md`, which explains the data, where it is thin, the licence, and the real race route from the top of Cerro Cárcel down to Plaza Aníbal Pinto, place by place with coordinates. `PROMPT.md` has been updated to match: read its sections "What may and may not be taken from the real place", "The city" and "The course" again.

Do this now, in this order:
1. Append a JOURNAL.md entry noting the time and this change of brief.
2. Read `reference/valparaiso/DATA.md` and look at `map_course_area.png` and `map_overview.png` with your image viewer.
3. Build the course centre line through the real street graph along the real route, and the terrain from the real heights (shaped along the course as DATA.md describes). Render a top-down map of your course over the real streets and compare it with `map_course_area.png`. Keep your course data format, physics, timing and tools; replace the invented geometry, do not keep both.
4. Carry on with the plan in PROMPT.md: the real city around the real course, section names from the real streets, stairs and plazas.

The event, sponsors, brands, teams and riders stay invented, as before.
