import "@fontsource-variable/vazirmatn";
import "./style.css";
export const metadata = {
  title: "سرویس‌فلو | رزرو آنلاین خدمات خودرو در تهران",
  description:
    "مراکز خدمات خودرو در تهران را روی نقشه پیدا کنید و قیمت، امتیاز و زمان‌های آزاد را مقایسه کنید.",
};
export default function Layout({ children }) {
  return (
    <html lang="fa" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
