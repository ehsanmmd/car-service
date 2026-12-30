"use client";
import { useState, useEffect, useRef } from "react";
import {
  CarFront,
  MapPin,
  Heart,
  ChevronDown,
  ChevronLeft,
  Search,
  Star,
  Clock3,
  SlidersHorizontal,
  ArrowDownWideNarrow,
  BadgeCheck,
  LayoutGrid,
  Droplets,
  BatteryCharging,
  Wrench,
  Disc3,
  Plus,
  Minus,
  LocateFixed,
  Maximize2,
  X,
  Map as MapIcon,
  List,
  Sparkles,
  Settings2,
} from "lucide-react";
import Link from "next/link";
import Brand from "./brand";
import { useClock } from "./use-clock";
import { useBookings, ConnectionWarning } from "./use-bookings";
import { durations } from "./catalog";
import { earliest } from "./schedule";
import { services, centers, fa, offer } from "./catalog";
const icons = [
  LayoutGrid,
  Droplets,
  Sparkles,
  Disc3,
  BatteryCharging,
  Wrench,
  Settings2,
];
const labels = [
  ["شهرک غرب", 23, 32],
  ["ونک", 55, 9],
  ["گیشا", 13, 49],
  ["امیرآباد", 34, 54],
  ["یوسف‌آباد", 50, 30],
  ["عباس‌آباد", 80, 64],
  ["فاطمی", 47, 66],
  ["جردن", 79, 17],
  ["انقلاب", 31, 86],
  ["پارک لاله", 27, 74],
  ["پارک آب و آتش", 69, 39],
  ["تهران", 59, 56],
];
function City({ items, focus, setFocus }) {
  const [zoom, Z] = useState(1),
    [offset, O] = useState([0, 0]),
    [full, F] = useState(false),
    drag = useRef();
  function reset(z = 1) {
    Z(z);
    O([0, 0]);
  }
  return (
    <section
      aria-label="نقشه مراکز"
      className={"city " + (full ? "full" : "")}
      onKeyDown={(e) => {
        if (e.key === "Escape") F(false);
      }}
      onPointerDown={(e) => {
        if (e.target.closest("button,a")) return;
        drag.current = [e.clientX - offset[0], e.clientY - offset[1]];
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onLostPointerCapture={() => (drag.current = null)}
      onPointerMove={(e) => {
        if (!drag.current) return;
        O(
          [e.clientX, e.clientY].map((p, i) => {
            let limit =
              ([e.currentTarget.clientWidth, e.currentTarget.clientHeight][i] *
                (zoom * 1.5 - 1)) /
              2;
            return Math.max(-limit, Math.min(limit, p - drag.current[i]));
          }),
        );
      }}
    >
      <div
        className="plane"
        style={{
          transform:
            "translate(" +
            offset[0] +
            "px," +
            offset[1] +
            "px) scale(" +
            zoom +
            ")",
        }}
      >
        {labels.map(([n, x, y]) => (
          <span
            key={n}
            style={{
              left: x + "%",
              top: y + "%",
              color: n.startsWith("پارک") ? "#378556" : undefined,
            }}
          >
            {n}
          </span>
        ))}
        <i />
        {items.map((c) => (
          <Link
            prefetch={false}
            href={c.href}
            aria-label={fa(c.price) + " هزار تومان، " + c.name}
            key={c.id}
            className={"pin " + (focus === c.id ? "lit" : "")}
            style={{
              left: c.x + "%",
              top: c.y + "%",
              transform: "translate(-50%,-50%) scale(" + 1 / zoom + ")",
            }}
            onMouseEnter={() => setFocus(c.id)}
            onMouseLeave={() => setFocus(null)}
          >
            {fa(c.price)} هزار
          </Link>
        ))}
      </div>
      <button
        className="expand"
        aria-label={full ? "بستن" : "نقشه بزرگ"}
        onClick={() => {
          F(!full);
          reset();
        }}
      >
        {full ? <X /> : <Maximize2 />}
      </button>
      <div className="zoom">
        <button
          aria-label="بزرگنمایی"
          disabled={zoom >= 2}
          onClick={() => Z(zoom + 0.5)}
        >
          <Plus />
        </button>
        <button
          aria-label="کوچک‌نمایی"
          disabled={zoom <= 1}
          onClick={() => reset(zoom - 0.5)}
        >
          <Minus />
        </button>
      </div>
      <button
        className="reset"
        aria-label="بازنشانی نقشه"
        onClick={() => reset()}
      >
        <LocateFixed />
      </button>
      <small>نقشه نمایشی تهران</small>
    </section>
  );
}
export default function Finder({ initial, occupied }) {
  const { busy, offline } = useBookings(occupied);
  const clock = useClock(initial);
  const [service, S] = useState(0),
    [q, Q] = useState(""),
    [saved, B] = useState([]),
    [only, A] = useState(false),
    [sort, T] = useState(0),
    [limit, L] = useState(900),
    [high, H] = useState(false),
    [modal, M] = useState(null),
    [focus, F] = useState(null),
    [map, P] = useState(false),
    dialog = useRef();
  useEffect(() => {
    try {
      B(JSON.parse(localStorage.centers || "[]"));
    } catch {}
  }, []);
  function save(id) {
    let next = saved.includes(id)
      ? saved.filter((i) => i !== id)
      : [...saved, id];
    B(next);
    try {
      localStorage.centers = JSON.stringify(next);
    } catch {}
  }
  function open(m) {
    M(m);
    dialog.current.showModal();
  }
  function clear() {
    S(0);
    Q("");
    L(900);
    H(false);
    T(0);
  }
  const normalize = (s) =>
    s.replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/[\s‌]/g, "");
  const items = centers
    .filter(
      (c) =>
        (!only || saved.includes(c.id)) &&
        (!service || c.types.includes(service)) &&
        (!high || c.rating >= 4.8) &&
        normalize(c.name + c.address).includes(normalize(q)),
    )
    .map((c) => offer(c, service))
    .map((c) => ({
      ...c,
      ...(earliest(
        clock,
        c.seed,
        clock.today,
        busy.filter((b) => b.slug === c.slug),
        durations[c.selected],
      ) ?? { time: Infinity, when: "ظرفیت تکمیل است" }),
    }))
    .filter((c) => c.price <= limit)
    .sort(
      (a, b) =>
        [a.id - b.id, a.price - b.price, b.rating - a.rating, a.time - b.time][
          sort
        ],
    );
  return (
    <>
      <header>
        <div className="wrap bar">
          <Brand />{" "}
          <nav>
            <button
              aria-pressed={!only}
              className={!only ? "active" : ""}
              onClick={() => {
                A(false);
                clear();
              }}
            >
              جستجوی مراکز
            </button>
            <button
              aria-pressed={only}
              className={only ? "active" : ""}
              onClick={() => {
                A(true);
                clear();
              }}
            >
              <Heart /> نشان‌شده‌ها
            </button>
            <Link className="myLink" href="/bookings">
              رزروهای من
            </Link>
            <button onClick={() => open("help")}>راهنما</button>
          </nav>
          <button className="location" onClick={() => open("city")}>
            <MapPin /> تهران <ChevronDown size={15} />
          </button>
        </div>
      </header>
      <main id="content" tabIndex={-1} className="wrap">
        <div className="title">
          <h1>{only ? "مراکز نشان‌شده" : "رزرو آنلاین خدمات خودرو"}</h1>
          <label>
            <Search />
            <input
              type="search"
              aria-label="جستجو"
              value={q}
              onChange={(e) => Q(e.target.value)}
              placeholder="جستجوی نام مرکز یا محله..."
            />
          </label>
        </div>
        {offline && <ConnectionWarning />}
        <div className="services">
          {services.map((n, i) => {
            let Icon = icons[i];
            return (
              <button key={n} aria-pressed={service === i} onClick={() => S(i)}>
                <Icon />
                {n}
              </button>
            );
          })}
        </div>
        <div className={"split " + (map ? "mobileMap" : "")}>
          <div className="results">
            <div className="tools">
              <strong aria-live="polite">{fa(items.length)} مرکز خدماتی</strong>
              <label>
                <ArrowDownWideNarrow />
                <select
                  aria-label="مرتب‌سازی"
                  value={sort}
                  onChange={(e) => T(+e.target.value)}
                >
                  {[
                    "پیشنهادی",
                    "ارزان‌ترین",
                    "بالاترین امتیاز",
                    "زودترین نوبت",
                  ].map((t, i) => (
                    <option key={t} value={i}>
                      {t}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} />
              </label>
              <button
                className={high || limit < 900 ? "enabled" : ""}
                onClick={() => open("filters")}
              >
                <SlidersHorizontal /> فیلترها
              </button>
            </div>
            {items.map((c) => (
              <article
                key={c.id}
                className={focus === c.id ? "hover" : ""}
                onMouseEnter={() => F(c.id)}
                onMouseLeave={() => F(null)}
              >
                <div className="photo">
                  <img
                    decoding="async"
                    fetchPriority={c === items[0] ? "high" : "low"}
                    loading={c === items[0] ? "eager" : "lazy"}
                    src={"/thumb/" + c.img + ".webp"}
                    alt=""
                  />
                  <button
                    aria-label={"نشان کردن " + c.name}
                    aria-pressed={saved.includes(c.id)}
                    onClick={() => save(c.id)}
                  >
                    <Heart
                      fill={saved.includes(c.id) ? "currentColor" : "none"}
                    />
                  </button>
                </div>
                <div className="info">
                  <div className="row">
                    <h2>
                      <Link prefetch={false} href={c.href}>
                        {c.name}
                      </Link>
                      <BadgeCheck />
                    </h2>
                    <div className="rating">
                      <Star />
                      {fa(c.rating)} <small>({fa(c.reviews)})</small>
                    </div>
                  </div>
                  <p>
                    <MapPin />
                    {c.address}
                  </p>
                  <p className="time">
                    <Clock3 />
                    اولین نوبت آزاد <b>{c.when}</b>
                  </p>
                  <footer>
                    <span>
                      از <b>{fa(c.price * 1000)}</b> تومان
                    </span>
                    <Link
                      aria-label={"مشاهده نوبت‌ها، " + c.name}
                      className="primary"
                      prefetch={false}
                      href={c.href}
                    >
                      {" "}
                      مشاهده نوبت‌ها <ChevronLeft />
                    </Link>{" "}
                  </footer>
                </div>
              </article>
            ))}
            {!items.length && (
              <aside>
                مرکزی پیدا نشد
                <button
                  onClick={() => {
                    clear();
                    A(false);
                  }}
                >
                  نمایش همه مراکز
                </button>
              </aside>
            )}
          </div>
          <City items={items} focus={focus} setFocus={F} />
        </div>
        <button className="mobile primary" onClick={() => P(!map)}>
          {map ? (
            <>
              <List />
              لیست مراکز
            </>
          ) : (
            <>
              <MapIcon />
              نمایش نقشه
            </>
          )}
        </button>
      </main>
      <dialog
        aria-label={
          modal === "filters"
            ? "فیلترها"
            : modal === "city"
              ? "شهر شما"
              : "راهنمای جستجو"
        }
        ref={dialog}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="inside">
          <button
            className="close"
            aria-label="بستن"
            onClick={() => dialog.current.close()}
          >
            <X />
          </button>
          {modal === "filters" ? (
            <>
              <h2>فیلترها</h2>
              <label>
                حداکثر قیمت {fa(limit * 1000)} تومان
                <input
                  type="range"
                  min="250"
                  max="900"
                  step="10"
                  value={limit}
                  onChange={(e) => L(+e.target.value)}
                />
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={high}
                  onChange={(e) => H(e.target.checked)}
                />{" "}
                امتیاز ۴٫۸ به بالا
              </label>
              <button
                onClick={() => {
                  H(false);
                  L(900);
                }}
              >
                پاک کردن فیلترها
              </button>
              <button
                className="primary"
                onClick={() => dialog.current.close()}
              >
                نمایش {fa(items.length)} مرکز
              </button>
            </>
          ) : modal === "help" ? (
            <>
              <h2>راهنمای جستجو</h2>خدمت مورد نظر را انتخاب کنید. نام مرکز یا
              محله را جستجو کنید و روی قیمت در نقشه بزنید تا نوبت‌ها را ببینید.
              با انتخاب قلب، مرکز در همین مرورگر ذخیره می‌شود. اطلاعات مراکز و
              نوبت‌ها نمونه هستند.
            </>
          ) : modal === "city" ? (
            <>
              <h2>شهر شما</h2>در نسخه نمایشی فقط مراکز تهران در دسترس هستند.
              <button
                className="primary"
                onClick={() => dialog.current.close()}
              >
                تهران
              </button>
            </>
          ) : null}{" "}
        </div>
      </dialog>
    </>
  );
}
