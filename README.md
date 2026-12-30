# Downshire shot tracker

Golf shot tracker for Downshire, Wokingham: 3D map of all 18 holes, GPS distances, shot logging for four players and a report per player.

- `index.html` is the finished page. It needs no server code, but GPS only works from an `https://` address.
- `src/` holds the parts. Run `python3 build.py` after changing them.
- `tools/` has the scripts that turned the LIDAR into heights and placed the holes. They expect the raw LIDAR file, which isn't included.

Shots are saved in the browser on your own phone. If you start or join a shared round (Family tab), names and shots also go to a Supabase database; `supabase/schema.sql` sets it up and `src/config.js` points to it.

## Sources

- Ground heights, tees and greens: Environment Agency LIDAR 2023, © Environment Agency, Open Government Licence v3.0.
- Hole outlines were traced from course maps on pocketyardage.com. Get permission or redraw them before releasing this as a product.
- 3D: three.js r128 (MIT).
