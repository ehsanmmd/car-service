# ServiceFlow

**Persian car-service booking for Tehran** · Next.js App Router · React · SQLite · Playwright

Compare service prices and appointment times across eight sample centers, choose a Jalali date and manage a reservation in a right-to-left interface.

[Engineering case study and architecture](docs/case-study.md) · [Performance and accessibility report](reports/README.md) · [Hosted adapter](deploy/README.md)

![ServiceFlow finder with Persian service filters, prices and Google Maps](docs/finder.png)

## Try the booking flow

1. Start the app locally and open [the finder](http://localhost:3000/). Select a service or search for ونک. The map and cards update together.
2. Open [Parsian's periodic service](http://localhost:3000/centers/parsian?service=6). Choose a day and time, then enter sample details and review the price.
3. Confirm and visit [رزروهای من](http://localhost:3000/bookings) to see the tracking code. Cancel the booking to release the slot.

[Open the live demo on Vercel](https://car-service-sepia.vercel.app/). All centers, ratings, prices and opening hours are fictional. Google Maps shows approximate neighborhood coordinates, not verified garage locations. No request goes to a real service center.

<p>
  <img src="docs/calendar.png" width="265" alt="Jalali calendar with a selected appointment">
  <img src="docs/history.png" width="265" alt="Confirmed reservation and cancellation action">
</p>

## Engineering highlights

| Question | Implementation and evidence |
| --- | --- |
| Can two drivers reserve the same bay? | [Four concurrent processes](database.test.mjs) produced one booking. The database also rejects partially overlapping appointments. |
| What if the connection drops after confirmation? | [Browser tests](test.mjs) simulate a lost response and verify that the receipt returns without a duplicate. |
| How much data does the finder need? | [Cold-load measurements](reports/README.md) show a 46% reduction in median transfer at both tested widths. |
| How does the calendar handle midnight? | [Tehran time and Jalali formatting](app/schedule.js) are shared across search, date selection and server validation. |

## Run

Use Node 24 and run `npm ci`, then `npm run dev`. For production run `npm run build` then `npm start`. For tests use a separate database. Start the built app with `SERVICEFLOW_DB="$(mktemp -d)/test.sqlite" npm start` on port 3000 and run `npm test` in another terminal. The tests create and cancel bookings. Set CHROME to your Chromium executable if it differs from /usr/bin/chromium.

## Local architecture

```mermaid
flowchart LR
  User["Driver"] --> Finder["Search and map"]
  Finder --> Center["Server-rendered center"]
  Center --> Calendar["Jalali calendar"]
  Calendar --> Form["Review"]
  Form --> API["Booking API"]
  User --> History["My bookings"]
  History --> API
  API --> DB[("SQLite")]
```

## Google Maps

Select a card address or use the center selector above the map. The [map component](app/google-map.js) embeds one location at a time. Google handles dragging, zooming and map controls. Changing centers loads a different location. Availability refreshes leave the current viewport intact. Mobile browsers load the embed only after opening the map. The external link opens the selected point in Google Maps.

The embed uses no project API key. It sends the selected sample coordinates to Google, requires network access and may be blocked by privacy settings. Booking and list search work independently of map rendering.

## Center details

Open a card or the booking link below the map to visit a server-rendered route such as `/centers/parsian?service=6`. The slug identifies the center. The optional service number selects an offer, falling back to the primary service if unsupported. The directory and detail page share the pricing in `app/catalog.js` and availability in `app/schedule.js`. Hours, durations and available times are illustrative.

## Jalali calendar

The picker shows 28 days from today in Tehran, seven at a time. It uses Intl for the Persian calendar and the Asia/Tehran time zone. The finder and picker refresh at each minute boundary and on tab visibility changes. Sample capacity depends on the date, center and service. Changing the day or service clears the selected time. The selection stays in memory and does not reserve capacity.

## Demo booking and cancellation

Use sample vehicle and contact data. These fields are for the review screen only and are never submitted. Confirmation sends the center slug, service number, Tehran day and start minute to the server. No real center is contacted.

On Vercel, use Node 24 and connect a private Vercel Blob store with `BLOB_READ_WRITE_TOKEN`. Each request reads a snapshot into SQLite. Writes check the snapshot version and retry on conflicts. This design is for small demos because every change rewrites the booking history.

Local development uses Node 24 and a writable persistent filesystem. The default database is `.data/serviceflow.sqlite`. Override it with `SERVICEFLOW_DB`. Use one host with one shared database file. Separate serverless instances with ephemeral storage will not coordinate capacity.

- `GET /api/bookings` returns occupied intervals without personal identifiers and the current browser's own reservations. A 60-day HttpOnly cookie identifies that browser. Clearing cookies loses access. This demo has no account recovery or cross-device login.
- `POST /api/bookings` validates the service, date and time against the demo schedule and derives price and duration from the catalog. Each center has one bay. A single conditional SQLite insert prevents overlapping active intervals, even for different services. Identical active requests from the same browser return the existing receipt. Other conflicts return HTTP 409.
- `DELETE /api/bookings` takes a JSON body with the tracking code. Only the owning browser can cancel a future reservation. Cancelled rows remain visible in `/bookings` and stop blocking availability.
- Visible pages refresh every four seconds and on tab activation. BroadcastChannel notifies same-origin tabs after confirmation and cancellation. The server makes the final decision if two customers select the same slot.

## Sample photography

- p2 https://images.unsplash.com/photo-1625047509248-ec889cbff17f
- p7 https://images.unsplash.com/photo-1487754180451-c456f719a1fc
- q6 https://images.unsplash.com/photo-1613214149922-f1809c99b414
- q8 https://images.unsplash.com/photo-1520340356584-f9917d1eea6f
- p1 https://images.unsplash.com/photo-1486262715619-67b85e0b08d3
- p6 https://images.unsplash.com/photo-1607860108855-64acf2078ed9
- p3 https://images.unsplash.com/photo-1530046339160-ce3e530c7d2f
- q4 https://images.unsplash.com/photo-1599256872237-5dcc0fbe9668
