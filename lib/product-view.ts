// Only send catalog identifiers. Names and photos come from the server.
export function trackProductView(productId: string, option?: string) {
  void fetch("/api/catalog-cake-view", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ productId, option }),
    keepalive: true,
  }).catch(() => {});
}
