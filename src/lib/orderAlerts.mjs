// The API returns a moving window of up to 100 orders, newest first.
// Keep IDs at the newest timestamp because orders can share a creation time.
export function createOrderTracker() {
  let initialized = false;
  let latest = -Infinity;
  const latestIds = new Set();

  return (orders) => {
    const arrivals = [];
    // Walk from oldest to newest so the cutoff advances through the whole batch.
    for (let i = orders.length - 1; i >= 0; i--) {
      const order = orders[i];
      const time = Date.parse(order.createdAt);
      if (!order.id || !order.orderNumber || !Number.isFinite(time) || time < latest) continue;
      if (time > latest) latestIds.clear();
      if (latestIds.has(order.id)) continue;
      latest = time;
      latestIds.add(order.id);
      if (initialized) arrivals.push(order);
    }
    initialized = true;
    return arrivals.reverse();
  };
}

export function orderAlertUrl(order) {
  const params = new URLSearchParams({ q: order.orderNumber, open: order.id });
  return `/admin/orders?${params}`;
}
