// MilletOps core logic: no dependencies, works in the browser and in Node.
(function (root) {
  const DAY = 86400000;
  const toDay = (s) => {
    const t = /^\d{4}-\d{2}-\d{2}$/.test(s) ? Date.parse(s + "T00:00:00Z") : NaN;
    if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== s) throw new Error("Invalid date: " + s);
    return t;
  };
  const round = (n) => Math.round(n * 1000) / 1000;

  // Returns a new batch list with the batch added.
  function addBatch(batches, b) {
    const id = String(b.id || "").trim();
    const product = String(b.product || "").trim();
    const qty = round(Number(b.qty));
    if (!id || !product) throw new Error("Batch code and product are required");
    if (!(qty > 0) || !Number.isFinite(qty)) throw new Error("Quantity must be more than zero");
    if (batches.some((x) => x.id === id)) throw new Error("Batch code already exists: " + id);
    if (toDay(b.expiry) <= toDay(b.made)) throw new Error("Expiry must be after the made date");
    return batches.concat({ id, product, made: b.made, expiry: b.expiry, qty, left: qty });
  }

  const daysLeft = (batch, today) => (toDay(batch.expiry) - toDay(today)) / DAY;

  // A batch can be used up to and including its expiry date.
  function status(batch, today, warnDays = 30) {
    if (batch.left <= 0) return "sold out";
    const d = daysLeft(batch, today);
    return d < 0 ? "expired" : d <= warnDays ? "expiring soon" : "ok";
  }

  // Sells from the batch that expires first (FEFO). Never uses expired stock.
  function sell(batches, product, amount, today) {
    let need = round(Number(amount));
    if (!(need > 0) || !Number.isFinite(need)) throw new Error("Quantity must be more than zero");
    const usable = batches
      .filter((b) => b.product === product && b.left > 0 && daysLeft(b, today) >= 0)
      .sort((a, b) => toDay(a.expiry) - toDay(b.expiry));
    const total = round(usable.reduce((s, b) => s + b.left, 0));
    if (total < need) throw new Error("Only " + total + " kg of " + product + " can be sold");
    const picks = [];
    for (const b of usable) {
      if (need <= 0) break;
      const qty = Math.min(b.left, need);
      picks.push({ id: b.id, qty });
      need = round(need - qty);
    }
    const next = batches.map((b) => {
      const p = picks.find((x) => x.id === b.id);
      return p ? { ...b, left: round(b.left - p.qty) } : b;
    });
    return { batches: next, picks };
  }

  function toCSV(batches, today) {
    const cell = (v) => {
      let s = String(v);
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // stop spreadsheets running it as a formula
      return '"' + s.replace(/"/g, '""') + '"';
    };
    const rows = batches.map((b) => [b.id, b.product, b.made, b.expiry, b.qty, b.left, status(b, today)]);
    return [["batch", "product", "made", "expiry", "qty_kg", "left_kg", "status"], ...rows]
      .map((r) => r.map(cell).join(",")).join("\n");
  }

  const api = { addBatch, sell, status, daysLeft, toCSV };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.MilletOps = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
