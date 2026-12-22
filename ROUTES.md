# Google Routes setup

Use a browser key from a billing-enabled Google Cloud project with Maps JavaScript API and Routes API enabled. Apply website referrer restrictions for the exact production site and development origins and restrict the key to those APIs. Set quotas and monitor billing. Never put a server key in a Vite variable.

Set `VITE_GOOGLE_MAPS_API_KEY` in the ignored local `.env.local` and in the Netlify build environment. Restart Vite or rebuild after changing it. The key is public in the built client. Without it the app shows a configuration notice and no route.

The dashboard uses Google's Maps JavaScript Routes library. Select the start and a municipality-confirmed shelter on Google Maps. A selected pin is not a verified entrance. The app does not maintain a list of open shelters. Google receives the selected points when computing routes.

Normal mode compares the walking candidates Google returns by distance. Flood mode takes manually marked circles, tests every path segment including the connectors to the pins, and excludes candidates intersecting any circle. It can also request a route through a manually selected via point. Google may return only one candidate. No suitable result means no path is shown. A route can stay unchanged if the shortest candidate avoids all marked areas.

This local planar filter is for neighborhood-scale comparisons in Japan. It does not detect floods, verify roads, predict future water levels, or determine whether walking is appropriate. It cannot guarantee safety or a globally shortest path. Follow local authorities.

Run `node --experimental-strip-types --test tests/routes.test.mjs` on Node 22.6+ for the candidate selection tests. With a restricted key, also verify a real walking route, mark a circle across it and recalculate, then cover the destination and confirm no route remains.

- [Google Maps JavaScript Routes](https://developers.google.com/maps/documentation/javascript/routes/get-a-route)
- [Google Maps Platform key security](https://developers.google.com/maps/api-security-best-practices)
