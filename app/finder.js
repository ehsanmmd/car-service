"use client";
import { useState, useEffect, useRef } from "react";
import {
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
  X,
  Map as MapIcon,
  List,
  Sparkles,
  Settings2,
} from "lucide-react";
import Link from "next/link";
import GoogleMap from "./google-map";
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
    [selectedSlug, selectSlug] = useState(null),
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
  const current = items.find((c) => c.slug === selectedSlug) ?? items[0];
  function showMap(slug) {
    selectSlug(slug);
    P(true);
  }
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
        <button
          className={"mobile primary" + (map ? " returnList" : "")}
          aria-expanded={map}
          onClick={() => P(!map)}
        >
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
              <article key={c.id} className={current === c ? "hover" : ""}>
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
                  <button
                    className="locateCenter"
                    aria-label={c.address + "، نمایش روی نقشه"}
                    onClick={() => showMap(c.slug)}
                  >
                    <MapPin />
                    {c.address}
                  </button>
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
          <GoogleMap
            items={items}
            current={current}
            mobile={map}
            onSelect={selectSlug}
          />
        </div>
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
              محله را جستجو کنید. روی نشانی مرکز بزنید تا محدودهٔ آن را در نقشه
              گوگل ببینید. از فهرست بالای نقشه برای تغییر مرکز استفاده کنید. با
              انتخاب قلب، مرکز در همین مرورگر ذخیره می‌شود. اطلاعات مراکز و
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
