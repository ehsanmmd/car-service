const dayMs = 86400000;
const local = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Tehran",
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  hourCycle: "h23",
});
// Store Tehran calendar dates as day numbers so browser timezone never shifts the date.
export function tehranClock(now) {
  const parts = Object.fromEntries(
    local.formatToParts(now).map((p) => [p.type, Number(p.value)]),
  );
  return {
    today: Date.UTC(parts.year, parts.month - 1, parts.day) / dayMs,
    minute: parts.hour * 60 + parts.minute,
  };
}
const persian = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  timeZone: "UTC",
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric",
});
export function dateParts(day) {
  return Object.fromEntries(
    persian.formatToParts(day * dayMs).map((p) => [p.type, p.value]),
  );
}
const digits = new Intl.NumberFormat("fa-IR", { minimumIntegerDigits: 2 });
const starts = [630, 660, 690, 720, 840, 930, 960, 1050, 1110, 1140];
export function slotsFor(day, clock, seed, busy = [], duration = 30) {
  return starts.map((minute, i) => {
    const elapsed =
      day < clock.today || (day === clock.today && minute <= clock.minute);
    const taken =
      busy.some(
        (b) => b.day === day && b.minute < minute + duration && b.end > minute,
      ) ||
      (day + seed) % 11 === 0 ||
      (day + seed + i) % 4 === 0;
    return {
      minute,
      label:
        digits.format(Math.floor(minute / 60)) +
        ":" +
        digits.format(minute % 60),
      reason: elapsed ? "گذشته" : taken ? "تکمیل ظرفیت" : "",
    };
  });
}
export function earliest(
  clock,
  seed,
  start = clock.today,
  busy = [],
  duration = 30,
  range = 28,
) {
  for (let day = start; day < start + range; day++) {
    const slot = slotsFor(day, clock, seed, busy, duration).find(
      (s) => !s.reason,
    );
    if (slot) {
      const offset = day - clock.today;
      const date = dateParts(day);
      return {
        day,
        time: offset * 1440 + slot.minute,
        when:
          (["امروز", "فردا"][offset] ?? date.day + " " + date.month) +
          "، " +
          slot.label,
      };
    }
  }
}
