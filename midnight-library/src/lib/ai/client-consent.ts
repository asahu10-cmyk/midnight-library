import { useSyncExternalStore } from "react";

const CONSENT_KEY = "midnight-library:muse-consent-v1";
let acceptedInSession = false;
const listeners = new Set<() => void>();

export function hasMuseConsent() {
  if (acceptedInSession) return true;
  try {
    acceptedInSession = localStorage.getItem(CONSENT_KEY) === "accepted";
  } catch {
    return false;
  }
  return acceptedInSession;
}

export function acceptMuseConsent() {
  acceptedInSession = true;
  try {
    localStorage.setItem(CONSENT_KEY, "accepted");
  } catch {
    listeners.forEach((listener) => listener());
    return;
  }
  listeners.forEach((listener) => listener());
}

export function useMuseConsent() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    hasMuseConsent,
    () => false,
  );
}
