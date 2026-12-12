const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 2 });

export const formatPrice = (value: number) => money.format(value);

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

/** "FRI 19 MAR" as on the Figma event cards. */
export const formatCardDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase().replace(',', '');

export const formatCategory = (category: string) => category.charAt(0) + category.slice(1).toLowerCase();

/** Short, readable booking reference, e.g. "Q-3F9A2C". */
export const bookingCode = (id: string) => `Q-${id.replace(/-/g, '').slice(0, 6).toUpperCase()}`;

export const daysUntil = (iso: string, now = new Date()) =>
  Math.max(0, Math.ceil((new Date(iso).getTime() - now.getTime()) / (24 * 60 * 60 * 1000)));

/** ISO string -> value for <input type="datetime-local"> in the user's timezone. */
export const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
