"use client";
import { useEffect, useState } from "react";
export function refreshBookings() {
  window.dispatchEvent(new Event("sf-refresh"));
  if (typeof BroadcastChannel !== "undefined") {
    const channel = new BroadcastChannel("sf-bookings");
    channel.postMessage("refresh");
    channel.close();
  }
}
export function useBookings(initial = []) {
  const [data, setData] = useState({ busy: initial, mine: [], loading: true });
  useEffect(() => {
    const channel =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel("sf-bookings")
        : null;
    let controller,
      loading = false;
    async function update() {
      if (document.hidden) return;
      controller?.abort();
      const request = new AbortController();
      controller = request;
      loading = true;
      const timeout = setTimeout(() => request.abort(), 12000);
      try {
        const res = await fetch("/api/bookings", {
          cache: "no-store",
          signal: request.signal,
        });
        if (!res.ok) throw Error();
        const result = await res.json();
        if (!request.signal.aborted) setData({ ...result, loading: false });
      } catch {
        if (controller === request)
          setData((old) => ({ ...old, loading: false, offline: true }));
      } finally {
        clearTimeout(timeout);
        if (controller === request) loading = false;
      }
    }
    update();
    const timer = setInterval(() => {
      if (!loading) update();
    }, 4000);
    channel?.addEventListener("message", update);
    document.addEventListener("visibilitychange", update);
    window.addEventListener("sf-refresh", update);
    return () => {
      clearInterval(timer);
      channel?.close();
      controller?.abort();
      controller = null;
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("sf-refresh", update);
    };
  }, []);
  return data;
}
