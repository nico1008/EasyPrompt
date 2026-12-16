/* Copy text to the clipboard with a legacy fallback. Returns whether it worked.
 * Shared by the prompt cards, the prompt detail, and the prompt editor so the
 * copy behavior (and the execCommand fallback for older/embedded browsers) stays
 * in one place. */

export async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the legacy path */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    (document.querySelector("dialog[open]") ?? document.body).appendChild(ta);
    try {
      ta.select();
      return document.execCommand("copy");
    } finally {
      ta.remove();
    }
  } catch {
    return false;
  }
}
