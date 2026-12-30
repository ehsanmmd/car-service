import { getOccupancy } from "./storage";
import { connection } from "next/server";
import Finder from "./finder";
export default async function Page() {
  await connection();
  return <Finder occupied={await getOccupancy()} initial={Date.now()} />;
}
