"use client";
import { useBookings, ConnectionWarning } from "./use-bookings";
import Booking from "./booking";
import { useState } from "react";
import {
  ChevronRight,
  ChevronLeft,
  CalendarDays,
  CheckCircle2,
} from "lucide-react";
import { dateParts, slotsFor, earliest } from "./schedule";
import { useClock } from "./use-clock";
import { fa, services } from "./catalog";

export default function Calendar({
  slug,
  occupied,
  center,
  address,
  initial,
  seed,
  service,
  duration,
  price,
}) {
  const clock = useClock(initial);
  const { busy, offline, mine } = useBookings(occupied);
  const blocked = busy.filter((b) => b.slug === slug);
  function firstDay(start = clock.today, range = 28) {
    return earliest(clock, seed, start, blocked, duration, range)?.day ?? start;
  }
  const [selection, select] = useState(() => ({
    day: firstDay(),
  }));
  const day = selection.day < clock.today ? firstDay() : selection.day;
  const week = Math.floor((day - clock.today) / 7);
  const start = clock.today + week * 7;
  const days = Array.from({ length: 7 }, (_, i) => ({
    value: start + i,
    ...dateParts(start + i),
  }));
  const first = days[0],
    last = days[6],
    date = days[day - start];
  const slots = slotsFor(day, clock, seed, blocked, duration);
  const chosen = slots.find(
    (s) => selection.day === day && !s.reason && s.minute === selection.minute,
  );
  function changeWeek(delta) {
    select({ day: firstDay(start + delta * 7, 7) });
  }
  return (
    <section className="calendar">
      <h2>
        <CalendarDays />
        انتخاب تاریخ و ساعت
      </h2>
      <p>
        {services[service]} · {fa(duration)} دقیقه
      </p>
      <div className="row week">
        <button
          aria-label="هفته قبل"
          disabled={!week}
          onClick={() => changeWeek(-1)}
        >
          <ChevronRight />
        </button>
        <strong aria-live="polite">
          {first.month}
          {first.year !== last.year ? " " + first.year : ""}
          {first.month !== last.month ? " تا " + last.month : ""} {last.year}
        </strong>
        <button
          aria-label="هفته بعد"
          disabled={week === 3}
          onClick={() => changeWeek(1)}
        >
          <ChevronLeft />
        </button>
      </div>
      <div className="dates" role="group" aria-label="روز نوبت">
        {days.map((d) => {
          const short =
            d.value === clock.today
              ? "امروز"
              : ["شنبه", "۱ش", "۲ش", "۳ش", "۴ش", "۵ش", "جمعه"][
                  (d.value + 5) % 7
                ];
          const full = slotsFor(d.value, clock, seed, blocked, duration).every(
            (s) => s.reason,
          );
          return (
            <button
              key={d.value}
              aria-label={[
                short,
                d.day,
                short === d.weekday ? "" : d.weekday,
                d.month,
                d.year,
                full ? "بدون نوبت آزاد" : "",
              ].join(" ")}
              disabled={full}
              aria-pressed={day === d.value}
              onClick={() => select({ day: d.value })}
            >
              {short} <strong>{d.day}</strong>
            </button>
          );
        })}
      </div>
      <p aria-live="polite">
        {date.weekday} {date.day} {date.month} · ساعت تهران
      </p>
      <div className="slots" role="group" aria-label="ساعت نوبت">
        {slots.map((s) => (
          <button
            key={s.minute}
            disabled={!!s.reason}
            title={s.reason || undefined}
            aria-label={s.label + " " + s.reason}
            aria-pressed={chosen === s}
            onClick={() => select({ day, minute: s.minute })}
          >
            {s.label}
          </button>
        ))}
      </div>
      <div role="status">
        {chosen ? (
          <div className="choice">
            <CheckCircle2 />
            {date.day} {date.month}، ساعت {chosen.label}
          </div>
        ) : (
          <small>
            {slots.every((s) => s.reason)
              ? "نوبت آزاد نیست. روز دیگری انتخاب کنید."
              : selection.minute !== undefined
                ? "این نوبت دیگر آزاد نیست. زمان دیگری انتخاب کنید."
                : "یک ساعت آزاد را انتخاب کنید."}
          </small>
        )}
      </div>
      <div className="row estimate">
        <span>قیمت پایه</span>
        <strong>{fa(price * 1000)} تومان</strong>
      </div>
      {offline && <ConnectionWarning />}
      <Booking
        mine={mine}
        slug={slug}
        center={center}
        address={address}
        service={service}
        price={price}
        day={selection.day}
        chosen={chosen}
      />
    </section>
  );
}
