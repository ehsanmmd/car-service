# ServiceFlow

Persian, RTL service finder built with Next.js. The directory is rendered on request to show the next available appointment. Search, service selection, sorting, map pins and saved centers run locally. Prices are in thousands of tomans in the dataset. The map is an original schematic illustration generated with `node map.mjs`. All listings, locations and times are fictional. No reservations are written.

## Run

Use Node 24 and run `npm ci`, then `npm run dev`. For production run `npm run build` then `npm start`. With the server running on port 3000, run `npm test` in another terminal. Set CHROME to your Chromium executable if it differs from /usr/bin/chromium.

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

## Demo booking

Choose a time and continue through vehicle details, contact information and review. Use sample data. The form accepts Persian, Arabic and Latin digits for Iranian mobile numbers. Confirmation rechecks the time and creates a demo code in sessionStorage keyed by center, service, day and minute. Reselect the same available slot in the same tab to reopen its receipt. If storage is unavailable, the code is only displayed. Contact and vehicle inputs stay in React state and are cleared on confirmation. No request goes to a center and no shared capacity is held.
