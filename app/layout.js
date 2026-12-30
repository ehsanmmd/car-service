import localFont from "next/font/local";
const vazir = localFont({
  src: "../node_modules/@fontsource-variable/vazirmatn/files/vazirmatn-arabic-wght-normal.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--vazir",
  adjustFontFallback: false,
});
import "./style.css";
export const metadata = {
  title: "سرویس‌فلو | رزرو آنلاین خدمات خودرو در تهران",
  description:
    "مراکز خدمات خودرو در تهران را روی نقشه پیدا کنید و قیمت، امتیاز و زمان‌های آزاد را مقایسه کنید.",
};
export default function Layout({ children }) {
  return (
    <html lang="fa" dir="rtl">
      <body className={vazir.variable}>
        <a className="skip" href="#content">
          پرش به محتوای اصلی
        </a>
        {children}
      </body>
    </html>
  );
}
