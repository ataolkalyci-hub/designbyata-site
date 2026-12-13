// Calendar for local previews. Move through calendar dates, not elapsed 24-hour intervals in a local zone.
window.previewCalendar = function ({ day, time, slots, days = 14, notice = 60 }) {
  const clock = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const firstDate = () => {
    const p = Object.fromEntries(clock.formatToParts().map((k) => [k.type, k.value]));
    return { iso: p.year + "-" + p.month + "-" + p.day, minutes: Number(p.hour) * 60 + Number(p.minute) };
  };
  function times(iso, now) {
    const noon = new Date(iso + "T12:00:00Z");
    if (!Number.isFinite(+noon) || iso < now.iso) return [];
    return slots(noon.getUTCDay(), iso).filter((start) => iso > now.iso || start >= now.minutes + notice);
  }
  const dateLabel = (iso) =>
    new Intl.DateTimeFormat(edition.pick("en-US", "tr-TR", "es-US"), {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(iso + "T12:00:00Z"));
  const hourLabel = (minutes) =>
    new Intl.DateTimeFormat(edition.pick("en-US", "tr-TR", "es-US"), {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "UTC",
      hour12: edition.lang === "en",
    }).format(new Date(Date.UTC(2026, 0, 1, 0, minutes)));
  function setTimes(now = firstDate()) {
    const selected = time.value;
    const values = times(day.value, now);
    time.replaceChildren(...values.map((n) => new Option(hourLabel(n), String(n))));
    if (values.includes(Number(selected))) time.value = selected;
  }
  function refresh() {
    const today = firstDate(),
      start = new Date(today.iso + "T12:00:00Z"),
      selected = day.value;
    const future = [];
    for (let n = 0; n < days; n++) {
      const iso = start.toISOString().slice(0, 10);
      if (times(iso, today).length) future.push(iso);
      start.setUTCDate(start.getUTCDate() + 1);
    }
    day.replaceChildren(...future.map((iso) => new Option(dateLabel(iso), iso)));
    if (future.includes(selected)) day.value = selected;
    setTimes(today);
  }
  day.addEventListener("change", () => setTimes());
  document.addEventListener("editionlanguage", refresh);
  refresh();
  return {
    refresh,
    dateLabel,
    hourLabel,
    valid() {
      const originalDay = day.value,
        originalTime = time.value;
      refresh();
      return Boolean(originalTime && day.value === originalDay && time.value === originalTime);
    },
  };
};
