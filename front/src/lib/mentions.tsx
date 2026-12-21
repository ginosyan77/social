import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { Axios } from "./api";
import { IContext, IResponse, IUser } from "../types";
import { Avatar } from "../components/ui";

/**
 * Mentions are stored in a text as `@[Name Surname](id)` (the API notifies the people mentioned).
 * In an input the user sees `@Name Surname`; `useMentionField` remembers who was picked and
 * turns the text back into the stored form on submit.
 */
const MENTION = /@\[([^\]\n]{1,80})\]\((\d{1,10})\)/g;
const TOKEN = /(@\[[^\]\n]{1,80}\]\(\d{1,10}\)|#[\p{L}\p{N}_]+)/gu;

export interface MentionPick {
  id: number;
  label: string;
}

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const cleanLabel = (label: string) => label.replace(/[\]\n]/g, "").trim().slice(0, 80) || "User";

/** `@[Ann Lee](4)` → `@Ann Lee`, for previews that show plain text. */
export const plainText = (text?: string | null): string => (text || "").replace(MENTION, (_, label: string) => `@${label}`);

/** Stored text → what the input shows, plus the people that were mentioned. */
export const fromMarkup = (text?: string | null): { text: string; picks: MentionPick[] } => {
  const picks: MentionPick[] = [];
  const shown = (text || "").replace(MENTION, (_, label: string, id: string) => {
    picks.push({ id: Number(id), label });
    return `@${label}`;
  });
  return { text: shown, picks };
};

/** What the input shows → stored text: every `@Label` of a picked person becomes a mention. */
export const toMarkup = (text: string, picks: MentionPick[]): string => {
  // Longest names first, so "@Ann Lee" is not taken for "@Ann"
  const ordered = [...new Map(picks.map((pick) => [pick.label, pick])).values()].sort(
    (a, b) => b.label.length - a.label.length,
  );
  return ordered.reduce(
    (result, pick) =>
      result.replace(new RegExp(`@${escapeRegExp(pick.label)}(?![\\p{L}\\p{N}_])`, "gu"), `@[${pick.label}](${pick.id})`),
    text,
  );
};

/** State of a text field that supports @mentions. */
export const useMentionField = (initial = "") => {
  const parsed = useMemo(() => fromMarkup(initial), []);
  const [text, setText] = useState(parsed.text);
  const [picks, setPicks] = useState<MentionPick[]>(parsed.picks);
  return {
    text,
    setText,
    picks,
    addPick: (pick: MentionPick) => setPicks((current) => [...current.filter((item) => item.id !== pick.id), pick]),
    /** The text to send to the API */
    value: () => toMarkup(text.trim(), picks),
    reset: () => {
      setText("");
      setPicks([]);
    },
  };
};

export type MentionField = ReturnType<typeof useMentionField>;

const fullName = (user: IUser) => `${user.name ?? ""} ${user.surname ?? ""}`.trim() || "User";

/** The `@query` right before the caret, if the user is typing a mention. */
const queryAt = (text: string, caret: number) => {
  const match = /(?:^|\s)@([^\s@[\]]{0,30}(?: [^\s@[\]]{0,30})?)$/u.exec(text.slice(0, caret));
  return match ? { query: match[1], start: caret - match[1].length - 1 } : null;
};

interface MentionInputProps {
  field: MentionField;
  multiline?: boolean;
  rows?: number;
  id?: string;
  className?: string;
  placeholder?: string;
  disabled?: boolean;
  maxLength?: number;
  autoFocus?: boolean;
  /** Where the suggestions open: under the field (default) or above it (fields at the bottom of a dialog) */
  placement?: "bottom" | "top";
  inputRef?: RefObject<HTMLInputElement | HTMLTextAreaElement | null>;
  "aria-label"?: string;
}

/** A text input or textarea that suggests people to mention after "@". */
export const MentionInput = ({
  field,
  multiline,
  rows = 3,
  placement = "bottom",
  inputRef,
  className = "",
  ...rest
}: MentionInputProps) => {
  const outlet = useOutletContext<IContext | undefined>();
  const ownRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const ref = inputRef ?? ownRef;
  const [mention, setMention] = useState<{ query: string; start: number } | null>(null);
  const [results, setResults] = useState<IUser[]>([]);
  const [active, setActive] = useState(0);

  // People to suggest: the ones you follow for a bare "@", a search for anything typed after it
  useEffect(() => {
    if (!mention) return;
    const query = mention.query.trim();
    if (!query) {
      setResults((outlet?.user?.following ?? []).slice(0, 6));
      setActive(0);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      Axios.get<IResponse<IUser[]>>(`/search/${encodeURIComponent(query)}`)
        .then((res) => {
          if (cancelled) return;
          const people = Array.isArray(res.data.payload) ? res.data.payload : [];
          setResults(people.filter((person) => person && person.id !== outlet?.user?.id).slice(0, 6));
          setActive(0);
        })
        .catch(() => !cancelled && setResults([]));
    }, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [mention?.query]);

  const sync = (text: string, caret: number | null) => {
    field.setText(text);
    setMention(caret === null ? null : queryAt(text, caret));
  };

  const pick = (person: IUser) => {
    if (!mention) return;
    const label = cleanLabel(fullName(person));
    const before = field.text.slice(0, mention.start);
    const after = field.text.slice(mention.start + 1 + mention.query.length);
    const inserted = `@${label} `;
    field.setText(before + inserted + after.replace(/^ /, ""));
    field.addPick({ id: person.id, label });
    setMention(null);
    const caret = before.length + inserted.length;
    requestAnimationFrame(() => {
      ref.current?.focus();
      ref.current?.setSelectionRange(caret, caret);
    });
  };

  const open = !!mention && results.length > 0;

  const onKeyDown = (event: KeyboardEvent) => {
    if (!open) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((index) => (index + step + results.length) % results.length);
    } else if (event.key === "Enter" || event.key === "Tab") {
      event.preventDefault();
      pick(results[active]);
    } else if (event.key === "Escape") {
      event.stopPropagation();
      setMention(null);
    }
  };

  const common = {
    ...rest,
    className,
    value: field.text,
    autoComplete: "off",
    onKeyDown,
    onBlur: () => window.setTimeout(() => setMention(null), 150),
    "aria-autocomplete": "list" as const,
    "aria-expanded": open,
  };

  return (
    <div className="relative min-w-0 flex-1">
      {multiline ? (
        <textarea
          {...common}
          ref={ref as RefObject<HTMLTextAreaElement>}
          rows={rows}
          onChange={(event) => sync(event.target.value, event.target.selectionStart)}
          onSelect={(event) => setMention(queryAt(field.text, event.currentTarget.selectionStart))}
        />
      ) : (
        <input
          {...common}
          ref={ref as RefObject<HTMLInputElement>}
          type="text"
          onChange={(event) => sync(event.target.value, event.target.selectionStart)}
          onSelect={(event) => setMention(queryAt(field.text, event.currentTarget.selectionStart ?? 0))}
        />
      )}
      {open && (
        <ul
          role="listbox"
          aria-label="People to mention"
          className={`absolute left-0 z-50 w-full max-w-xs overflow-hidden rounded-xl border border-line bg-surface p-1 shadow-pop ${
            placement === "top" ? "bottom-full mb-2" : "top-full mt-2"
          }`}
        >
          {results.map((person, index) => (
            <li key={person.id} role="option" aria-selected={index === active}>
              <button
                type="button"
                // Keep the focus in the field
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => pick(person)}
                onMouseEnter={() => setActive(index)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm ${
                  index === active ? "bg-subtle text-ink" : "text-body"
                }`}
              >
                <Avatar src={person.picture} name={fullName(person)} size="xs" />
                <span className="truncate font-medium">{fullName(person)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

/** Text with #hashtags and @mentions turned into links. */
export const RichText = ({ text }: { text?: string | null }): ReactNode => {
  if (!text) return null;
  return text.split(TOKEN).map((part, index) => {
    if (index % 2 === 0) return part;
    if (part.startsWith("#")) {
      return (
        <Link
          key={index}
          to={`/profile/hashtag/${encodeURIComponent(part.slice(1))}`}
          className="font-medium text-brand-600 hover:text-brand-700 hover:underline"
        >
          {part}
        </Link>
      );
    }
    const [, label, id] = /^@\[(.+)\]\((\d+)\)$/.exec(part) ?? [];
    return (
      <Link key={index} to={`/profile/${id}`} className="font-medium text-brand-600 hover:text-brand-700 hover:underline">
        @{label}
      </Link>
    );
  });
};
