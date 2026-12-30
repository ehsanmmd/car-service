"use client";
import { memo, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ExternalLink, MapPin } from "lucide-react";
import { fa } from "./catalog";

// Keep Google's viewport alive across price sorting and availability refreshes.
const MapFrame = memo(function MapFrame({ point, name }) {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);
  return (
    <div className="mapCanvas">
      {online ? (
        <iframe
          key={point}
          title={"نقشه گوگل، محدوده " + name}
          src={
            "https://www.google.com/maps?q=" +
            point +
            "&z=15&hl=fa&output=embed"
          }
          loading="lazy"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <p role="status">برای نمایش نقشه به اینترنت متصل شوید.</p>
      )}
    </div>
  );
});
export default function GoogleMap({ items, current, onSelect, mobile }) {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 931px)");
    const sync = () => setWide(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  if (!current)
    return (
      <section className="city emptyMap">
        <p>مرکزی برای نمایش روی نقشه پیدا نشد.</p>
      </section>
    );
  const index = items.indexOf(current);
  const move = (step) =>
    onSelect(items[(index + step + items.length) % items.length].slug);
  const point = current.lat + "," + current.lng;
  return (
    <section className="city" aria-label="نقشه مراکز">
      <div className="mapPicker">
        <button
          aria-label="مرکز قبلی"
          disabled={items.length === 1}
          onClick={() => move(-1)}
        >
          <ChevronRight />
        </button>
        <select
          aria-label="مرکز روی نقشه"
          value={current.slug}
          onChange={(e) => onSelect(e.target.value)}
        >
          {items.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name} · {fa(c.price)} هزار
            </option>
          ))}
        </select>
        <button
          aria-label="مرکز بعدی"
          disabled={items.length === 1}
          onClick={() => move(1)}
        >
          <ChevronLeft />
        </button>
      </div>
      {(wide || mobile) && <MapFrame point={point} name={current.name} />}
      <div className="mapSummary" aria-live="polite">
        <div>
          <strong>
            <MapPin />
            {current.address}
          </strong>
          <small>
            موقعیت تقریبی · {fa(index + 1)} از {fa(items.length)} مرکز
          </small>
        </div>
        <a
          href={"https://www.google.com/maps/search/?api=1&query=" + point}
          target="_blank"
          rel="noopener noreferrer"
        >
          گوگل مپ <ExternalLink />
        </a>
        <Link className="primary" prefetch={false} href={current.href}>
          مشاهده نوبت‌ها <ChevronLeft />
        </Link>
      </div>
    </section>
  );
}
