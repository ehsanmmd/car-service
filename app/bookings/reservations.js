"use client";
import { useState } from "react";
import { CalendarDays, MapPin, CalendarCheck } from "lucide-react";
import Link from "next/link";
import { centers, services, fa } from "../catalog";
import { dateParts, tehranClock } from "../schedule";
import { refreshBookings, useBookings } from "../use-bookings";
export default function Reservations() {
  const { mine, loading, offline } = useBookings();
  const [confirm, setConfirm] = useState(null),
    [pending, setPending] = useState(false),
    [error, setError] = useState("");
  async function cancel(code) {
    setPending(true);
    setError("");
    try {
      const res = await fetch("/api/bookings", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) throw Error();
      setConfirm(null);
    } catch {
      setError("لغو رزرو تأیید نشد. وضعیت رزرو را بررسی کنید.");
    } finally {
      setPending(false);
      refreshBookings();
    }
  }
  const clock = tehranClock(Date.now());
  if (loading) return <p role="status">در حال دریافت رزروها…</p>;
  return (
    <>
      {offline && (
        <p role="alert">
          ارتباط با سرور برقرار نشد.
          <button onClick={refreshBookings}>تلاش مجدد</button>
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {!mine.length && !offline && (
        <aside>
          <CalendarCheck />
          هنوز رزروی ندارید.
          <Link className="myLink" href="/">
            انتخاب مرکز خدماتی
          </Link>
        </aside>
      )}
      {mine.map((b) => {
        const c = centers.find((c) => c.slug === b.slug);
        const d = dateParts(b.day);
        const past =
          b.day < clock.today ||
          (b.day === clock.today && b.minute <= clock.minute);
        const active = !b.cancelled && !past;
        const time = [Math.floor(b.minute / 60), b.minute % 60]
          .map((n) => n.toLocaleString("fa-IR", { minimumIntegerDigits: 2 }))
          .join(":");
        return (
          <section key={b.code}>
            <div className="row">
              <h2>{services[b.service]}</h2>
              <span className={active ? "confirmed" : ""}>
                {b.cancelled ? "لغو شده" : past ? "گذشته" : "تأیید شده"}
              </span>
            </div>
            <Link
              className="myLink"
              href={"/centers/" + b.slug + "?service=" + b.service}
            >
              {c.name}
            </Link>
            <p>
              <MapPin />
              {c.address}
            </p>
            <p>
              <CalendarDays />
              {d.weekday} {d.day} {d.month} {d.year}، ساعت {time}
            </p>
            <div className="row ticket">
              <span>
                کد پیگیری <b dir="ltr">{b.code}</b>
              </span>
              <strong>{fa(b.price * 1000)} تومان</strong>
            </div>
            {active &&
              (confirm === b.code ? (
                <div className="cancelBox">
                  <strong>این نوبت لغو شود؟</strong>
                  <button disabled={pending} onClick={() => setConfirm(null)}>
                    انصراف
                  </button>
                  <button disabled={pending} onClick={() => cancel(b.code)}>
                    تأیید لغو
                  </button>
                </div>
              ) : (
                <button disabled={pending} onClick={() => setConfirm(b.code)}>
                  لغو رزرو
                </button>
              ))}
          </section>
        );
      })}
    </>
  );
}
