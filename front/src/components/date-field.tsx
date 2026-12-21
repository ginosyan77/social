import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const YEARS_PER_PAGE = 12;
const SEPARATOR_AT_END = /[/.\-\s]$/;

const pad = (n: number) => String(n).padStart(2, "0");
/** YYYY-MM-DD of a calendar day (month counted from 0). */
const toIso = (year: number, month: number, day: number) => `${year}-${pad(month + 1)}-${pad(day)}`;
const isIso = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);
const isoToText = (iso: string) => iso.split("-").reverse().join("/");

/** "dd/mm/yyyy" to YYYY-MM-DD, or null while the text is not a real date yet. */
const parseText = (text: string) => {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!match) return null;
  const [day, month, year] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day);
  const real = date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  return real ? toIso(year, month - 1, day) : null;
};

/**
 * Shows the typed digits as dd/mm/yyyy. A slash appears once the next part starts, so Backspace
 * works as expected; typing a separator after a single digit pads it ("1/" becomes "01/").
 */
const maskInput = (raw: string) => {
  if (isIso(raw.trim())) return isoToText(raw.trim()); // pasted as 1998-03-21
  const endsWithSeparator = SEPARATOR_AT_END.test(raw);
  let digits = raw.replace(/\D/g, "");
  if (endsWithSeparator && (digits.length === 1 || digits.length === 3)) {
    digits = `${digits.slice(0, -1)}0${digits.slice(-1)}`;
  }
  digits = digits.slice(0, 8);
  const text = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join("/");
  return endsWithSeparator && (digits.length === 2 || digits.length === 4) ? `${text}/` : text;
};

const todayIso = () => {
  const now = new Date();
  return toIso(now.getFullYear(), now.getMonth(), now.getDate());
};

type View = "days" | "months" | "years";

interface DateFieldProps {
  id: string;
  /** YYYY-MM-DD once a whole real date is entered, "" when empty, the typed text otherwise */
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  /** Earliest and latest dates the calendar offers, YYYY-MM-DD */
  min?: string;
  max?: string;
  /** Year the calendar opens at while no date is chosen */
  initialYear?: number;
  invalid?: boolean;
  describedBy?: string;
}

/** Date input typed as dd/mm/yyyy, with a calendar in the site's own style. */
export const DateField = ({ id, value, onChange, onBlur, min, max, initialYear, invalid, describedBy }: DateFieldProps) => {
  const [text, setText] = useState(() => (isIso(value) ? isoToText(value) : ""));
  const [open, setOpen] = useState(false);
  const [upward, setUpward] = useState(false);
  const [view, setView] = useState<View>("years");
  const [cursor, setCursor] = useState({ year: initialYear ?? new Date().getFullYear(), month: 0 });
  const wrapper = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  const selected = isIso(value) ? value : null;
  const today = todayIso();
  const tooEarly = (iso: string) => Boolean(min && iso < min);
  const tooLate = (iso: string) => Boolean(max && iso > max);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  const openCalendar = () => {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = wrapper.current?.getBoundingClientRect();
    if (rect) {
      const below = window.innerHeight - rect.bottom;
      setUpward(below < 380 && rect.top > below);
    }
    // A chosen date opens on its month; otherwise start by picking the year
    if (selected) {
      const [year, month] = selected.split("-").map(Number);
      setCursor({ year, month: month - 1 });
      setView("days");
    } else {
      setCursor({ year: initialYear ?? new Date().getFullYear(), month: 0 });
      setView("years");
    }
    setOpen(true);
  };

  const type = (raw: string) => {
    const next = maskInput(raw);
    setText(next);
    onChange(next ? (parseText(next) ?? next) : "");
  };

  const choose = (iso: string) => {
    setText(isoToText(iso));
    onChange(iso);
    setOpen(false);
    input.current?.focus();
  };

  const closeOnEscape = (event: React.KeyboardEvent) => {
    if (event.key === "Escape" && open) {
      event.stopPropagation();
      setOpen(false);
      input.current?.focus();
    }
  };

  // ── What the calendar shows ─────────────────────────────────
  const { year, month } = cursor;
  const pageStart = Math.floor(year / YEARS_PER_PAGE) * YEARS_PER_PAGE;
  const minYear = min ? Number(min.slice(0, 4)) : -Infinity;
  const maxYear = max ? Number(max.slice(0, 4)) : Infinity;
  const monthKey = (y: number, m: number) => `${y}-${pad(m + 1)}`;

  const header = {
    days: {
      title: `${MONTHS[month]} ${year}`,
      next: () => setCursor(month === 11 ? { year: year + 1, month: 0 } : { year, month: month + 1 }),
      prev: () => setCursor(month === 0 ? { year: year - 1, month: 11 } : { year, month: month - 1 }),
      canNext: !max || monthKey(month === 11 ? year + 1 : year, (month + 1) % 12) <= max.slice(0, 7),
      canPrev: !min || monthKey(month === 0 ? year - 1 : year, (month + 11) % 12) >= min.slice(0, 7),
      up: () => setView("months"),
    },
    months: {
      title: String(year),
      next: () => setCursor({ year: year + 1, month }),
      prev: () => setCursor({ year: year - 1, month }),
      canNext: year + 1 <= maxYear,
      canPrev: year - 1 >= minYear,
      up: () => setView("years"),
    },
    years: {
      title: `${pageStart} – ${pageStart + YEARS_PER_PAGE - 1}`,
      next: () => setCursor({ year: year + YEARS_PER_PAGE, month }),
      prev: () => setCursor({ year: year - YEARS_PER_PAGE, month }),
      canNext: pageStart + YEARS_PER_PAGE <= maxYear,
      canPrev: pageStart - 1 >= minYear,
      up: undefined,
    },
  }[view];

  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7; // Monday first
  const days = Array.from({ length: 42 }, (_, i) => {
    const date = new Date(year, month, 1 - firstWeekday + i);
    const iso = toIso(date.getFullYear(), date.getMonth(), date.getDate());
    return { iso, day: date.getDate(), outside: date.getMonth() !== month, disabled: tooEarly(iso) || tooLate(iso) };
  });

  /** One button of the calendar grid; `shape` gives its size and corners, `muted` dims days of other months. */
  const cell = (isSelected: boolean, disabled: boolean, shape: string, muted = false) =>
    `flex items-center justify-center text-sm tabular-nums transition-colors duration-150 ${shape} ${
      isSelected
        ? "font-semibold text-on-brand shadow-gold"
        : disabled
          ? "cursor-not-allowed text-faint/40"
          : `${muted ? "text-faint" : "text-body"} hover:bg-subtle hover:text-ink`
    }`;
  const gold = (isSelected: boolean) => (isSelected ? { backgroundImage: "var(--gold-gradient)" } : undefined);

  return (
    <div ref={wrapper} className="relative" onKeyDown={closeOnEscape}>
      <input
        ref={input}
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="dd/mm/yyyy"
        maxLength={10}
        value={text}
        onChange={(event) => type(event.target.value)}
        onBlur={onBlur}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        className={`input pr-14 tabular-nums tracking-wide ${invalid ? "input-error" : ""}`}
      />
      <button
        type="button"
        onClick={openCalendar}
        className={`icon-btn absolute top-1/2 right-1.5 h-9 w-9 -translate-y-1/2 ${open ? "bg-subtle text-brand-600" : ""}`}
        aria-label="Choose from a calendar"
        aria-expanded={open}
        aria-controls={`${id}-calendar`}
      >
        <CalendarDays className="h-[18px] w-[18px]" aria-hidden="true" />
      </button>

      {open && (
        <div
          id={`${id}-calendar`}
          role="dialog"
          aria-label="Calendar"
          className={`date-pop-in absolute left-0 z-30 w-[19.5rem] rounded-2xl border border-line bg-raised p-3 shadow-pop ${
            upward ? "bottom-full mb-2 origin-bottom-left" : "top-full mt-2 origin-top-left"
          }`}
        >
          <div className="mb-2 flex items-center justify-between gap-1">
            <button type="button" className="icon-btn h-9 w-9" onClick={header.prev} disabled={!header.canPrev} aria-label="Previous">
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            {header.up ? (
              <button
                type="button"
                onClick={header.up}
                className="rounded-lg px-3 py-1 font-display text-xl text-ink transition-colors hover:bg-subtle hover:text-brand-600"
              >
                {header.title}
              </button>
            ) : (
              <span className="px-3 py-1 font-display text-xl text-ink">{header.title}</span>
            )}
            <button type="button" className="icon-btn h-9 w-9" onClick={header.next} disabled={!header.canNext} aria-label="Next">
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="gold-rule mb-2" />

          {view === "years" && (
            <div className="grid grid-cols-3 gap-1.5">
              {Array.from({ length: YEARS_PER_PAGE }, (_, i) => pageStart + i).map((y) => {
                const isSelected = selected?.startsWith(`${y}-`) ?? false;
                const disabled = y < minYear || y > maxYear;
                return (
                  <button
                    key={y}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setCursor({ year: y, month });
                      setView("months");
                    }}
                    className={cell(isSelected, disabled, "h-12 rounded-xl")}
                    style={gold(isSelected)}
                  >
                    {y}
                  </button>
                );
              })}
            </div>
          )}

          {view === "months" && (
            <div className="grid grid-cols-3 gap-1.5">
              {MONTHS.map((name, m) => {
                const isSelected = selected?.startsWith(monthKey(year, m)) ?? false;
                const disabled = tooLate(toIso(year, m, 1)) || tooEarly(toIso(year, m, new Date(year, m + 1, 0).getDate()));
                return (
                  <button
                    key={name}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setCursor({ year, month: m });
                      setView("days");
                    }}
                    className={cell(isSelected, disabled, "h-12 rounded-xl")}
                    style={gold(isSelected)}
                  >
                    {name.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          )}

          {view === "days" && (
            <>
              <div className="grid grid-cols-7 pb-1">
                {WEEKDAYS.map((name) => (
                  <span key={name} className="flex h-8 items-center justify-center text-[11px] font-medium tracking-wider text-faint uppercase">
                    {name}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-y-0.5">
                {days.map(({ iso, day, outside, disabled }) => {
                  const isSelected = iso === selected;
                  const isToday = iso === today && !isSelected;
                  return (
                    <button
                      key={iso}
                      type="button"
                      disabled={disabled}
                      onClick={() => choose(iso)}
                      aria-label={isoToText(iso)}
                      aria-pressed={isSelected}
                      className={cell(
                        isSelected,
                        disabled,
                        `mx-auto h-9 w-9 rounded-full ${isToday ? "ring-1 ring-brand-500/60 ring-inset" : ""}`,
                        outside,
                      )}
                      style={gold(isSelected)}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
