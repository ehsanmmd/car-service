"use client";
import { useState, useEffect } from "react";
import { tehranClock } from "./schedule";
export function useClock(initial) {
  const [clock, setClock] = useState(() => tehranClock(initial));
  useEffect(() => {
    let timer;
    function update() {
      clearTimeout(timer);
      const now = Date.now();
      setClock(tehranClock(now));
      timer = setTimeout(update, 60000 - (now % 60000));
    }
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return clock;
}
