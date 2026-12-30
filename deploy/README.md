# Hosted Worker adapter

The public source runs as Next.js by default. This directory contains the adapter for the separate private Sites deployment. It reuses the finder, center view, calendar, history, styles and public assets. A React server render and a hydrated browser bundle replace the Next.js runtime on Workers. The booking API uses the platform's authenticated user ID and the D1 binding named DB. No production identity or database is included here.

## Build in a separate staging directory

From the root of this repository, use Node 24. The following creates a disposable staging directory outside the checkout.

```sh
stage="$(mktemp -d)"
cp -R app public deploy "$stage/"
cp deploy/package*.json "$stage/"
cp -R deploy/drizzle "$stage/"
cd "$stage"
mkdir -p .openai
printf '%s\n' '{"project_id":"local-check","d1":"DB","r2":null}' > .openai/hosting.json
npm ci
npm run build
npm test
```

The test invokes the bundled Worker with an in-memory SQLite stand-in for D1. It checks rendered routes, static assets, conflicts, repeated submissions, ownership and cancellation. It cannot verify the live authentication gateway or browser hydration.

For hosting, replace the local placeholder with the actual Site ID in the staging area before building. Keep the hosting manifest, root drizzle migrations and build output together. The entry point is `dist/server/index.js`. Sites supplies the identity header and database. A different host must establish trusted identity before forwarding requests.

The adapter has its own dependency lockfile. Changes to booking rules must be tested against both [Node SQLite](../app/database.js) and [Worker D1](api.js). Local and hosted reservations are independent.
