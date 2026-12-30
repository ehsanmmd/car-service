import Link from "next/link";
export default function Missing() {
  return (
    <main id="content" tabIndex={-1} className="wrap details">
      <h1>صفحه پیدا نشد</h1>
      <Link className="back" href="/">
        بازگشت به جستجوی مراکز
      </Link>
    </main>
  );
}
