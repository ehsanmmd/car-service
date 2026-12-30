import Brand from "../brand";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Reservations from "./reservations";
export const metadata = {
  title: "رزروهای من | سرویس‌فلو",
  robots: { index: false },
};
export default function Page() {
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
      <main id="content" tabIndex={-1} className="wrap history">
        <h1>رزروهای من</h1>
        <p>رزروهای آزمایشی این مرورگر را اینجا پیگیری کنید.</p>
        <Reservations />
      </main>
    </>
  );
}
