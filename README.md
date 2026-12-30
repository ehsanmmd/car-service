# ServiceFlow

Persian, RTL service finder built with Next.js. The directory is rendered on request to show the next available appointment. Search, service selection, sorting, map pins and saved centers run locally. Prices are in thousands of tomans in the dataset. The map is an original schematic illustration generated with `node map.mjs`. All listings, locations and times are fictional. Demo reservations are persisted locally in SQLite.

## Run

Use Node 24 and run `npm ci`, then `npm run dev`. For production run `npm run build` then `npm start`. For tests use a separate database. Start the built app with `SERVICEFLOW_DB="$(mktemp -d)/test.sqlite" npm start` on port 3000 and run `npm test` in another terminal. The tests create and cancel bookings. Set CHROME to your Chromium executable if it differs from /usr/bin/chromium.

## Sample photography

- p2 https://images.unsplash.com/photo-1625047509248-ec889cbff17f
- p7 https://images.unsplash.com/photo-1487754180451-c456f719a1fc
- q6 https://images.unsplash.com/photo-1613214149922-f1809c99b414
- q8 https://images.unsplash.com/photo-1520340356584-f9917d1eea6f
- p1 https://images.unsplash.com/photo-1486262715619-67b85e0b08d3
- p6 https://images.unsplash.com/photo-1607860108855-64acf2078ed9
- p3 https://images.unsplash.com/photo-1530046339160-ce3e530c7d2f
- q4 https://images.unsplash.com/photo-1599256872237-5dcc0fbe9668

## Center details

Open a card or map pin to visit a server-rendered route such as `/centers/parsian?service=6`. The slug identifies the center. The optional service number selects an offer, falling back to the primary service if unsupported. The directory and detail page share the pricing in `app/catalog.js` and availability in `app/schedule.js`. Hours, durations and available times are illustrative.

## Jalali calendar

The picker shows 28 days from today in Tehran, seven at a time. It uses Intl for the Persian calendar and the Asia/Tehran time zone. The finder and picker refresh at each minute boundary and on tab visibility changes. Sample capacity depends on the date, center and service. Changing the day or service clears the selected time. The selection stays in memory and does not reserve capacity.

## Demo booking and cancellation

Use sample vehicle and contact data. These fields are for the review screen only and are never submitted. Confirmation sends the center slug, service number, Tehran day and start minute to the server. No real center is contacted.

The server requires Node 24 and a writable persistent filesystem. The default database is `.data/serviceflow.sqlite`. Override it with `SERVICEFLOW_DB`. Use one host with one shared database file. Separate serverless instances with ephemeral storage will not coordinate capacity.

- `GET /api/bookings` returns occupied intervals without personal identifiers and the current browser's own reservations. A 60-day HttpOnly cookie identifies that browser. Clearing cookies loses access. This demo has no account recovery or cross-device login.
- `POST /api/bookings` validates the service, date and time against the demo schedule and derives price and duration from the catalog. Each center has one bay. A single conditional SQLite insert prevents overlapping active intervals, even for different services. Identical active requests from the same browser return the existing receipt. Other conflicts return HTTP 409.
- `DELETE /api/bookings` takes a JSON body with the tracking code. Only the owning browser can cancel a future reservation. Cancelled rows remain visible in `/bookings` and stop blocking availability.
- Visible pages refresh every four seconds and on tab activation. BroadcastChannel notifies same-origin tabs after confirmation and cancellation. The server makes the final decision if two customers select the same slot.

## Performance and accessibility

See the [engineering report](reports/README.md) for the before-and-after measurements, automated accessibility scans, failure recovery tests and reproduction commands.
