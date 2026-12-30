CREATE TABLE IF NOT EXISTS bookings(
 code TEXT PRIMARY KEY, owner TEXT NOT NULL, slug TEXT NOT NULL,
 service INTEGER NOT NULL, day INTEGER NOT NULL, minute INTEGER NOT NULL,
 end INTEGER NOT NULL, price INTEGER NOT NULL, cancelled INTEGER NOT NULL DEFAULT 0
 );
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS occupied ON bookings(slug,day,minute,end) WHERE cancelled=0;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS personal ON bookings(owner,day);
