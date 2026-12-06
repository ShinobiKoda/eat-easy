const formatters = new Map<string, Intl.NumberFormat>();

/** Formats integer minor units (kobo) as currency, e.g. 1040000 → "₦10,400". */
export function formatMoney(minor: number, currency = "NGN") {
  let f = formatters.get(currency);
  if (!f) {
    f = new Intl.NumberFormat("en-NG", { style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: 2 });
    formatters.set(currency, f);
  }
  return f.format(minor / 100);
}
