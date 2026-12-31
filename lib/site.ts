// Use a stable production origin even in preview builds.
export const SITE = new URL(process.env.SITE_URL || "https://easy-prompt-theta.vercel.app").origin;
