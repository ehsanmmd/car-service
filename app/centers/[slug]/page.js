import { getOccupancy } from "../../storage";
import { notFound } from "next/navigation";
import CenterView from "../../center-view";
import { centers, services } from "../../catalog";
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
  return (
    <CenterView
      c={c}
      service={service}
      occupied={await getOccupancy()}
      initial={Date.now()}
    />
  );
}
