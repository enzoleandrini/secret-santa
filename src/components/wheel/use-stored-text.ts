import { useSyncExternalStore } from "react";

const KEY = "wheel-names";
const EVENT = "wheel-names-change";
// Keeps the text in memory when the browser blocks localStorage.
let memory = "";

function read() {
  try {
    return localStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}

function write(value: string) {
  memory = value;
  try {
    localStorage.setItem(KEY, value);
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useStoredText() {
  return [useSyncExternalStore(subscribe, read, () => ""), write] as const;
}
