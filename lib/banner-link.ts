/** Allow site-relative routes and ordinary web links; reject executable schemes. */
export function bannerLink(value: unknown): string {
  if (typeof value !== "string") return "";
  const link=value.trim();
  if (!link || link.length>2000 || /[\u0000-\u0020\\]/.test(link)) return "";
  if (link.startsWith("/") && !link.startsWith("//")) return link;
  try { const url=new URL(link);return ["https:","http:"].includes(url.protocol)?url.href:""; }
  catch { return ""; }
}
