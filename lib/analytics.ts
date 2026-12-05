// Measurement IDs for Google Analytics and the Meta Pixel.
export const GA_MEASUREMENT_ID = "G-ZF55BZ91VZ";
export const META_PIXEL_ID = "1198055359450297";

type Win = Window & {
  gtag?: (...args: unknown[]) => void;
  fbq?: (...args: unknown[]) => void;
};

// Sends one event to Google Analytics (and Meta Pixel when its ID is set).
export function trackEvent(
  name: string,
  params: Record<string, string> = {},
  metaEvent?: string
) {
  if (typeof window === "undefined") return;
  const w = window as Win;
  try {
    w.gtag?.("event", name, params);
    if (metaEvent) w.fbq?.("track", metaEvent, params);
  } catch {
    // Tracking must never break the page.
  }
}
