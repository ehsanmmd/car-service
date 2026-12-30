import Finder from "../app/finder";
import Details from "../app/center-view";
import History from "../app/bookings/page";
import Missing from "../app/not-found";
import { centers } from "../app/catalog";
export function route(path) {
  if (path === "/") return { page: Finder, title: "رزرو آنلاین خدمات خودرو" };
  if (path === "/bookings") return { page: History, title: "رزروهای من" };
  const center = centers.find((c) => path === "/centers/" + c.slug);
  return center
    ? { page: Details, center, title: center.name }
    : { page: Missing, title: "صفحه پیدا نشد", status: 404 };
}
export function View({ path, service, initial, occupied }) {
  const { page: Page, center } = route(path);
  return (
    <>
      <a className="skip" href="#content">
        پرش به محتوای اصلی
      </a>
      <Page
        c={center}
        service={service}
        initial={initial}
        occupied={occupied}
      />
    </>
  );
}
