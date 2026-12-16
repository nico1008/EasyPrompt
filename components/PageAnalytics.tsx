"use client";

import { Analytics, type BeforeSend } from "@vercel/analytics/next";

// Catalog filters and sign-in return URLs can include private search terms or draft IDs.
const publicPage: BeforeSend = event => {
  const url = new URL(event.url, window.location.origin);
  if (/^\/(?:my|settings|account|auth|login|signup|forgot-password|reset-password)(?:\/|$)/.test(url.pathname)) {
    return null;
  }
  return { ...event, url: url.origin + url.pathname };
};

export function PageAnalytics() {
  return <Analytics beforeSend={publicPage} />;
}
