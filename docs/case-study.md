# ServiceFlow case study

## What happens when two drivers choose the same time?

A driver in Tehran compares centers by service, price and earliest appointment. While they fill out a form, another driver may take the slot. A useful booking experience needs to handle both a stale calendar and a confirmation that disappears on a weak connection.

The prototype uses eight fictional centers, one service bay per center and a 28-day booking window. The Google Maps embed shows one approximate neighborhood location at a time. These choices make it possible to test scheduling and recovery without involving a real business.

## Architecture

```mermaid
flowchart TD
  Catalog["Shared catalog and Tehran schedule"] --> Finder["Finder and map"]
  Catalog --> Calendar["Jalali calendar"]
  Finder -->|Center slug and service| Calendar
  Calendar --> Review["Vehicle, contact and review"]
  Review -->|POST appointment only| API["Booking API"]
  History["My bookings"] -->|GET or DELETE| API
  Catalog --> API
  API -->|Next.js| Local[("SQLite on one host")]
  API -->|Hosted Worker| Hosted[("Cloudflare D1")]
  API -->|Occupied intervals| Finder
  API -->|Occupied intervals| Calendar
```

The two deployments use separate databases. The [Next.js route](../app/api/bookings/route.js) identifies a browser through an HttpOnly cookie. The [hosted adapter](../deploy/api.js) uses the identity supplied by Sites. Both use the same React views, [catalog](../app/catalog.js) and [schedule](../app/schedule.js). The vehicle and contact fields exercise form validation and review. Neither backend receives them.

## Keeping an appointment consistent

The center URL carries a service number. The finder and calendar derive the price and first available time from the same rules. Tehran calendar days are integer day numbers and start times are minutes since midnight. The display layer formats dates in the Persian calendar. The browser's local time zone does not decide when today ends in Tehran.

Consider a 90-minute repair starting at 10:30. A different service starting at 11:00 needs the same bay. The database rejects that overlap. A visit starting at 12:00 can proceed if the schedule allows it. A unique constraint on the start time alone would miss the 11:00 conflict.

The [SQLite write](../app/database.js) tests both interval boundaries and inserts in one statement. A repeat request by the same owner for the same active appointment returns the existing receipt. Another owner receives HTTP 409. The [process test](../database.test.mjs) starts four independent writers and verifies that exactly one row survives.

## Handling a lost response

A failed request can mean that the server never received it or that the server committed the reservation and the response was lost. The [booking form](../app/booking.js) keeps the review intact. After a failure it refreshes the owner's reservations and matches the center, service, day and time. A match restores the receipt. Otherwise the user can retry while the time is available.

Visible tabs check capacity every four seconds. BroadcastChannel prompts an earlier refresh within the same browser. On network failure the last known availability remains visible with a warning. The server checks the appointment again at confirmation.

## Evidence and limits

- [Browser and API tests](../test.mjs) cover both failure paths, cancellation, owner isolation, server rendering, keyboard input and the Persian New Year boundary.
- [Performance report](../reports/README.md) records three cold loads per viewport per build. Median transfer fell from 539 to 291 kB on mobile. Desktop first paint increased by 36 ms. These measurements describe the local Next.js build.
- [Accessibility checks](../accessibility.mjs) found no automated violations in the 13 final scans. A Persian screen-reader review and real-device testing remain outstanding.

A real rollout would need verified center inventory, staff capacity by service, customer identity recovery and a policy for collecting and deleting contact details. The current demo cannot send reminders or dispatch work to a garage.
