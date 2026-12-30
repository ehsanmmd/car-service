import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  MapPin,
  Star,
  Clock3,
  CalendarDays,
  CheckCircle2,
  Circle,
} from "lucide-react";
import Brand from "../../brand";
import { centers, offer, fa, services, times } from "../../catalog";
const durations = [0, 30, 45, 40, 30, 90, 60];
async function getCenter(params) {
  const { slug } = await params;
  const center = centers.find((c) => c.slug === slug);
  if (!center) notFound();
  return center;
}
export async function generateMetadata({ params }) {
  const c = await getCenter(params);
  return {
    title: c.name + " | خدمات خودرو تهران | سرویس‌فلو",
    description:
      "قیمت و زمان‌های آزاد " +
      c.types.map((t) => services[t]).join("، ") +
      " در " +
      c.name +
      "، تهران، " +
      c.address,
  };
}
export default async function Details({ params, searchParams }) {
  const c = await getCenter(params);
  const { service } = await searchParams;
  const selected = c.types.find((t) => String(t) === service) ?? c.type;
  const current = offer(c, selected);
  return (
    <>
      <header>
        <div className="wrap bar detailBar">
          <Link href="/">
            <Brand />
          </Link>
          <Link className="back" href="/">
            <ArrowRight />
            جستجوی مراکز
          </Link>
        </div>
      </header>
      <main className="wrap details">
        <section className="profile">
          <img src={"/" + c.img + ".webp"} alt="" />
          <div>
            <div className="rating">
              <Star />
              {fa(c.rating)} <small>از {fa(c.reviews)} نظر</small>
            </div>
            <h1>{c.name}</h1>
            <p>
              <MapPin />
              تهران، {c.address}
            </p>
            <p>
              <Clock3 />
              ساعت کاری امروز از ۹ تا ۲۱
            </p>
          </div>
        </section>
        <div className="detailGrid">
          <section>
            <h2>خدمات این مرکز</h2>
            {c.types.map((t) => {
              const option = offer(c, t);
              return (
                <Link
                  className="option"
                  aria-current={selected === t ? "true" : undefined}
                  key={t}
                  href={option.href}
                  scroll={false}
                  replace
                >
                  {selected === t ? <CheckCircle2 /> : <Circle />}
                  <div>
                    <strong>{services[t]}</strong>
                    <small>حدود {fa(durations[t])} دقیقه</small>
                  </div>
                  <span>
                    از <b>{fa(option.price * 1000)}</b> تومان
                  </span>
                </Link>
              );
            })}
          </section>
          <section aria-live="polite">
            <h2>
              <CalendarDays />
              نوبت‌های امروز
            </h2>
            <p>
              {services[selected]} · {fa(durations[selected])} دقیقه
            </p>
            <div className="slots">
              {times.slice(current.time, current.time + 3).map((t) => (
                <b key={t}>{t}</b>
              ))}
            </div>
            <div className="row estimate">
              <span>قیمت پایه</span>
              <strong>{fa(current.price * 1000)} تومان</strong>
            </div>
            <small>
              این زمان‌ها نمونه هستند و هنوز امکان ثبت رزرو وجود ندارد.
            </small>
          </section>
        </div>
      </main>
    </>
  );
}
