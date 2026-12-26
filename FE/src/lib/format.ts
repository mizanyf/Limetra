const WIB_TIME_ZONE = "Asia/Jakarta";

export function formatWibTime(
  value: string | number | Date,
  options: { seconds?: boolean } = {}
): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const formatted = date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    ...(options.seconds ? { second: "2-digit" } : {}),
    hour12: false,
    timeZone: WIB_TIME_ZONE,
  });
  return `${formatted} WIB`;
}

export function getCurrentWibTime(options?: { seconds?: boolean }): string {
  return formatWibTime(new Date(), options);
}

export function formatDateTimeId(
  value: string | number | Date,
  options?: Intl.DateTimeFormatOptions
): string {
  return new Date(value).toLocaleString("id-ID", options);
}

export function formatApprovedAt(value?: string | null): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return formatDateTimeId(date, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function formatIdr(value: number): string {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);
}

export function formatNumberId(value: number): string {
  return new Intl.NumberFormat('id-ID').format(value);
}
