import { cookies } from "next/headers";
import { CookieConsentControls } from "@/components/legal/cookie-consent-controls";

export async function CookieConsent() {
  const cookieStore = await cookies();
  const saved = cookieStore.get("ml-cookie-consent")?.value;
  const consent = saved === "accepted" || saved === "declined" ? saved : null;
  return <CookieConsentControls initialConsent={consent} />;
}
