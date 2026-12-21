import {
  FormEvent,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type TouchEvent as ReactTouchEvent,
} from "react";
import { Link, useOutletContext } from "react-router-dom";
import axios from "axios";
import {
  ArrowLeft,
  Check,
  CheckCheck,
  Copy,
  ImagePlus,
  MessageCircle,
  MoreVertical,
  Plus,
  Reply,
  Search,
  Send,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { Axios } from "../../lib/api";
import { IContext, IResponse, IUser } from "../../types";
import { mediaUrl } from "../../lib/helpers/image";
import { refreshCounters } from "./layout";
import { Avatar, EmptyState, Loader, PageHeader, timeAgo } from "../../components/ui";

interface IReaction {
  emoji: string;
  userId: number;
}

interface IMessage {
  id: number;
  senderId: number;
  receiverId: number;
  content: string;
  /** Photo sent with (or instead of) the text */
  picture?: string | null;
  read: number | boolean;
  createdAt: number | string;
  sender?: IUser;
  receiver?: IUser;
  /** The message this one answers (null when it was deleted for everyone) */
  replyTo?: { id: number; senderId: number; content: string | null; picture?: string | null } | null;
  /** The story this message answers */
  story?: { id: number; userId: number; picture: string; isExpired: boolean } | null;
  reactions?: IReaction[];
}

interface IConversation {
  user: IUser;
  lastMessage?: IMessage | null;
  unreadCount: number;
}

type DeleteScope = "me" | "everyone";

/** Right-click / long-press menu on a message or on a conversation */
/** What a right click / long press asks to open (Omit<> on the union would drop `message` and `user`). */
type MenuRequest = { x: number; y: number } & ({ kind: "message"; message: IMessage } | { kind: "chat"; user: IUser });
type Menu = MenuRequest & { openedAt: number };

/** Must match the emoji the API accepts */
const REACTIONS = ["❤️", "😂", "😮", "😢", "👍", "🔥"];
const LONG_PRESS_MS = 450;
const MAX_MESSAGE_LENGTH = 2000;

const errorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string } | undefined;
    if (data?.message) return data.message;
  }
  return fallback;
};

const fullName = (user: IUser) => `${user.name ?? ""} ${user.surname ?? ""}`.trim() || "User";

/** createdAt comes as unix seconds; tolerate milliseconds and ISO strings too. */
const toDate = (value: number | string): Date => {
  const numeric = Number(value);
  if (!Number.isNaN(numeric)) return new Date(numeric < 1e12 ? numeric * 1000 : numeric);
  return new Date(value);
};

const messageTime = (value: number | string): string => {
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return "";
  const time = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (date.toDateString() === new Date().toDateString()) return time;
  return `${date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}, ${time}`;
};

/** One line describing a message, for previews (conversation list, reply quotes). */
const snippet = (message?: { content?: string | null; picture?: string | null } | null): string =>
  message?.content?.trim() || (message?.picture ? "📷 Photo" : "Message");

/** Reactions grouped by emoji, in the order they were first used. */
const groupReactions = (reactions: IReaction[] = []) => {
  const groups = new Map<string, number[]>();
  reactions.forEach(({ emoji, userId }) => groups.set(emoji, [...(groups.get(emoji) ?? []), userId]));
  return [...groups.entries()].map(([emoji, userIds]) => ({ emoji, userIds }));
};

/**
 * Right click on desktop, long press on touch screens.
 * `bind(open)` gives the handlers; `swallowClick()` is true once for the click that ends a long press.
 */
const useLongPress = () => {
  const timer = useRef<number | undefined>(undefined);
  const fired = useRef(false);

  const cancel = () => window.clearTimeout(timer.current);

  const bind = (open: (x: number, y: number, target: HTMLElement) => void) => ({
    onContextMenu: (event: ReactMouseEvent<HTMLElement>) => {
      event.preventDefault();
      cancel();
      // The keyboard menu key sends no position: open next to the element
      if (event.clientX === 0 && event.clientY === 0) {
        const rect = event.currentTarget.getBoundingClientRect();
        open(rect.left + rect.width / 2, rect.top + rect.height / 2, event.currentTarget);
      } else {
        open(event.clientX, event.clientY, event.currentTarget);
      }
    },
    onTouchStart: (event: ReactTouchEvent<HTMLElement>) => {
      fired.current = false;
      const touch = event.touches[0];
      const target = event.currentTarget;
      cancel();
      timer.current = window.setTimeout(() => {
        fired.current = true;
        navigator.vibrate?.(10);
        open(touch.clientX, touch.clientY, target);
      }, LONG_PRESS_MS);
    },
    onTouchMove: cancel,
    onTouchEnd: (event: ReactTouchEvent<HTMLElement>) => {
      cancel();
      // The menu is open: do not let the finger lift count as a tap
      if (fired.current) event.preventDefault();
    },
    onTouchCancel: cancel,
  });

  const swallowClick = () => {
    if (!fired.current) return false;
    fired.current = false;
    return true;
  };

  return { bind, swallowClick };
};

interface NewMessageModalProps {
  onClose: () => void;
  onPick: (user: IUser) => void;
}

/** Lists the people the user follows so a new conversation can be started. */
const NewMessageModal = ({ onClose, onPick }: NewMessageModalProps) => {
  const [people, setPeople] = useState<IUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    let cancelled = false;
    Axios.get<IResponse<IUser[]>>("/following")
      .then((res) => {
        if (cancelled) return;
        const payload = res.data.payload;
        setPeople(Array.isArray(payload) ? payload.filter(Boolean) : []);
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err, "Could not load the people you follow."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return people;
    return people.filter((person) => fullName(person).toLowerCase().includes(q));
  }, [people, query]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-message-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="new-message-title" className="text-lg font-semibold text-ink">
            New message
          </h2>
          <button type="button" className="icon-btn -mr-2" onClick={onClose} aria-label="Close">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {loading ? (
          <Loader label="Loading people" />
        ) : error ? (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        ) : people.length === 0 ? (
          <EmptyState
            icon={Users}
            title="You don't follow anyone yet"
            description="Follow people to start a conversation with them."
            action={
              <Link to="/profile/search" className="btn btn-secondary">
                Find people
              </Link>
            }
          />
        ) : (
          <>
            <div className="relative mb-3">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-faint"
                aria-hidden="true"
              />
              <input
                type="search"
                className="input pl-10"
                placeholder="Search people you follow"
                aria-label="Search people you follow"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoFocus
              />
            </div>
            <div className="-mx-2 max-h-80 overflow-y-auto">
              {filtered.length === 0 ? (
                <p className="px-2 py-6 text-center text-sm text-muted">No one matches "{query.trim()}".</p>
              ) : (
                filtered.map((person) => (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => onPick(person)}
                    className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors duration-150 hover:bg-subtle"
                  >
                    <Avatar src={person.picture} name={fullName(person)} />
                    <span className="min-w-0 truncate text-sm font-medium text-ink">{fullName(person)}</span>
                  </button>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export const Messages = () => {
  const { user: me } = useOutletContext<IContext>();

  const [conversations, setConversations] = useState<IConversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");

  const [activeUser, setActiveUser] = useState<IUser | null>(null);
  const [messages, setMessages] = useState<IMessage[]>([]);
  const [threadLoading, setThreadLoading] = useState(false);
  const [threadError, setThreadError] = useState("");

  const [draft, setDraft] = useState("");
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  const [replyTo, setReplyTo] = useState<IMessage | null>(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [deletingChat, setDeletingChat] = useState(false);
  const [menu, setMenu] = useState<Menu | null>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<number | null>(null);

  const activeIdRef = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const lastCount = useRef(0);
  const { bind, swallowClick } = useLongPress();

  const loadConversations = () => {
    setLoading(true);
    setListError("");
    Axios.get<IResponse<IConversation[]>>("/messages/conversations")
      .then((res) => {
        const payload = res.data.payload;
        setConversations(Array.isArray(payload) ? payload.filter((c) => c && c.user) : []);
      })
      .catch((err) => setListError(errorMessage(err, "Could not load your conversations.")))
      .finally(() => setLoading(false));
  };

  const loadThread = (otherUserId: number) => {
    setThreadLoading(true);
    setThreadError("");
    Axios.get<IResponse<IMessage[]>>(`/messages/conversation/${otherUserId}`)
      .then((res) => {
        if (activeIdRef.current !== otherUserId) return;
        const payload = res.data.payload;
        setMessages(Array.isArray(payload) ? payload : []);
      })
      .catch((err) => {
        if (activeIdRef.current !== otherUserId) return;
        setThreadError(errorMessage(err, "Could not load this conversation."));
      })
      .finally(() => {
        if (activeIdRef.current === otherUserId) setThreadLoading(false);
      });
  };

  useEffect(() => {
    loadConversations();
  }, []);

  const clearPhoto = () => {
    setPhoto((current) => {
      if (current) URL.revokeObjectURL(current.url);
      return null;
    });
    if (fileRef.current) fileRef.current.value = "";
  };

  // Open a thread: load its messages and mark them as read
  useEffect(() => {
    const id = activeUser?.id ?? null;
    activeIdRef.current = id;
    lastCount.current = 0;
    setMessages([]);
    setThreadError("");
    setSendError("");
    setDraft("");
    setReplyTo(null);
    clearPhoto();
    if (id === null) return;

    loadThread(id);
    Axios.patch(`/messages/read/${id}`)
      .then(() => {
        setConversations((prev) => prev.map((c) => (c.user.id === id ? { ...c, unreadCount: 0 } : c)));
        refreshCounters();
      })
      .catch(() => undefined);
  }, [activeUser?.id]);

  // Jump to the newest message when the thread opens or a message is added (not on reactions)
  useEffect(() => {
    const el = scrollRef.current;
    if (el && messages.length > lastCount.current) el.scrollTop = el.scrollHeight;
    lastCount.current = messages.length;
  }, [messages, threadLoading]);

  // Close the menu on a click elsewhere, scroll, resize or Escape
  useEffect(() => {
    if (!menu) return;
    const close = () => {
      // The tap that ended a long press arrives right after the menu opened
      if (Date.now() - menu.openedAt > 350) setMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(null);
    };
    window.addEventListener("click", close);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  // Keep the menu inside the window
  useLayoutEffect(() => {
    if (!menu || !menuRef.current) {
      setMenuPos(null);
      return;
    }
    const { width, height } = menuRef.current.getBoundingClientRect();
    const margin = 8;
    setMenuPos({
      left: Math.max(margin, Math.min(menu.x, window.innerWidth - width - margin)),
      top: menu.y + height + margin > window.innerHeight ? Math.max(margin, menu.y - height) : menu.y,
    });
  }, [menu]);

  // Escape closes the photo viewer, or cancels the reply
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (lightbox) setLightbox(null);
      else if (replyTo && !menu) setReplyTo(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox, replyTo, menu]);

  const openMenu = (next: MenuRequest) => setMenu({ ...next, openedAt: Date.now() });

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setSendError("Choose an image file.");
      return;
    }
    setSendError("");
    clearPhoto();
    setPhoto({ file, url: URL.createObjectURL(file) });
    inputRef.current?.focus();
  };

  const upsertConversation = (other: IUser, lastMessage: IMessage) =>
    setConversations((prev) => [
      { user: other, lastMessage, unreadCount: 0 },
      ...prev.filter((c) => c.user.id !== other.id),
    ]);

  const sendMessage = (e: FormEvent) => {
    e.preventDefault();
    const content = draft.trim();
    if ((!content && !photo) || !activeUser || sending) return;
    const receiver = activeUser;

    // A photo goes as multipart form data, text alone as JSON
    let body: FormData | Record<string, unknown>;
    if (photo) {
      body = new FormData();
      body.append("receiverId", String(receiver.id));
      body.append("content", content);
      body.append("photo", photo.file);
      if (replyTo) body.append("replyToId", String(replyTo.id));
    } else {
      body = { receiverId: receiver.id, content, replyToId: replyTo?.id };
    }

    setSending(true);
    setSendError("");
    Axios.post<IResponse<IMessage>>("/messages", body)
      .then((res) => {
        const message = res.data.payload;
        if (!message || typeof message !== "object" || !message.id) {
          setSendError(res.data.message || "Your message could not be sent. Try again.");
          return;
        }
        if (activeIdRef.current === receiver.id) {
          setMessages((prev) => [...prev, message]);
          setDraft("");
          setReplyTo(null);
          clearPhoto();
        }
        upsertConversation(receiver, message);
      })
      .catch((err) => setSendError(errorMessage(err, "Your message could not be sent. Try again.")))
      .finally(() => {
        setSending(false);
        inputRef.current?.focus();
      });
  };

  const isMine = (message: { senderId: number }) => Number(message.senderId) === Number(me.id);

  /** After messages left the thread: the conversation preview follows, an empty chat leaves the list. */
  const afterRemoval = (otherId: number, rest: IMessage[]) => {
    if (activeIdRef.current === otherId) setMessages(rest);
    setConversations((prev) =>
      rest.length === 0
        ? prev.filter((c) => c.user.id !== otherId)
        : prev.map((c) => (c.user.id === otherId ? { ...c, lastMessage: rest[rest.length - 1] } : c)),
    );
  };

  const deleteMessage = (message: IMessage, scope: DeleteScope) => {
    setMenu(null);
    if (busyId !== null) return;
    const otherId = isMine(message) ? message.receiverId : message.senderId;
    setBusyId(message.id);
    setSendError("");
    Axios.delete(`/messages/${message.id}`, { params: { scope } })
      .then(() => {
        if (replyTo?.id === message.id) setReplyTo(null);
        afterRemoval(
          otherId,
          messages
            .filter((item) => item.id !== message.id)
            // Replies keep their text; the quote of a message deleted for everyone disappears
            .map((item) => (scope === "everyone" && item.replyTo?.id === message.id ? { ...item, replyTo: null } : item)),
        );
      })
      .catch((err) => setSendError(errorMessage(err, "The message could not be deleted. Try again.")))
      .finally(() => setBusyId(null));
  };

  /** Deletes the chat and every message in it, for you only or for both people. */
  const deleteConversation = (other: IUser, scope: DeleteScope) => {
    setMenu(null);
    if (deletingChat) return;
    setDeletingChat(true);
    setSendError("");
    Axios.delete(`/messages/conversation/${other.id}`, { params: { scope } })
      .then(() => {
        setConversations((prev) => prev.filter((c) => c.user.id !== other.id));
        if (activeIdRef.current === other.id) setActiveUser(null);
        refreshCounters();
      })
      .catch((err) => setSendError(errorMessage(err, "The chat could not be deleted. Try again.")))
      .finally(() => setDeletingChat(false));
  };

  const react = (message: IMessage, emoji: string) => {
    setMenu(null);
    const mineBefore = message.reactions?.find((reaction) => reaction.userId === me.id);
    // Show it straight away, then take the server's answer
    const optimistic = [
      ...(message.reactions ?? []).filter((reaction) => reaction.userId !== me.id),
      ...(mineBefore?.emoji === emoji ? [] : [{ emoji, userId: me.id }]),
    ];
    const setReactions = (reactions: IReaction[]) =>
      setMessages((prev) => prev.map((item) => (item.id === message.id ? { ...item, reactions } : item)));
    setReactions(optimistic);
    Axios.post<IResponse<IReaction[]>>(`/messages/${message.id}/react`, { emoji })
      .then((res) => Array.isArray(res.data.payload) && setReactions(res.data.payload))
      .catch((err) => {
        setReactions(message.reactions ?? []);
        setSendError(errorMessage(err, "Could not add the reaction. Try again."));
      });
  };

  const startReply = (message: IMessage) => {
    setMenu(null);
    setReplyTo(message);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const copyText = (message: IMessage) => {
    setMenu(null);
    navigator.clipboard?.writeText(message.content).catch(() => undefined);
  };

  /** Scrolls to a quoted message and flashes it. */
  const showOriginal = (id: number) => {
    const el = document.getElementById(`message-${id}`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setHighlightId(id);
    window.setTimeout(() => setHighlightId((current) => (current === id ? null : current)), 1600);
  };

  const startConversation = (person: IUser) => {
    setPickerOpen(false);
    const existing = conversations.find((c) => c.user.id === person.id);
    setActiveUser(existing ? existing.user : person);
  };

  const replyAuthor = (senderId: number) => (isMine({ senderId }) ? "You" : activeUser ? activeUser.name || fullName(activeUser) : "");

  const newMessageButton = (primary: boolean) => (
    <button
      type="button"
      className={`btn ${primary ? "btn-primary" : "btn-secondary"}`}
      onClick={() => setPickerOpen(true)}
    >
      <Plus className="h-4 w-4" aria-hidden="true" />
      New message
    </button>
  );

  const menuMessage = menu?.kind === "message" ? menu.message : null;
  const myReaction = useMemo(
    () => menuMessage?.reactions?.find((reaction) => reaction.userId === me.id)?.emoji,
    [menuMessage, me.id],
  );
  const menuItem =
    "flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors";

  return (
    <div className="page-wide">
      <PageHeader
        title="Messages"
        subtitle="Chat privately with the people you follow."
        actions={newMessageButton(true)}
      />

      <div className="card flex h-[calc(100dvh-11rem)] min-h-[28rem] overflow-hidden">
        {/* Conversation list */}
        <aside
          className={`${
            activeUser ? "hidden md:flex" : "flex"
          } w-full min-w-0 flex-col md:w-80 md:shrink-0 md:border-r md:border-line`}
          aria-label="Conversations"
        >
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-line px-4 sm:px-5">
            <h2 className="section-title">Conversations</h2>
            {conversations.length > 0 && (
              <span className="text-[13px] text-muted tabular-nums">{conversations.length}</span>
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {loading ? (
              <Loader label="Loading conversations" />
            ) : listError ? (
              <div className="space-y-3 p-4">
                <div className="alert alert-error" role="alert">
                  {listError}
                </div>
                <button type="button" className="btn btn-secondary btn-block" onClick={loadConversations}>
                  Try again
                </button>
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  icon={MessageCircle}
                  title="No conversations yet"
                  description="Send a message to someone you follow to get started."
                />
              </div>
            ) : (
              <ul>
                {conversations.map((conversation) => {
                  const other = conversation.user;
                  const last = conversation.lastMessage;
                  const selected = activeUser?.id === other.id;
                  const unread = conversation.unreadCount > 0;
                  return (
                    <li key={other.id}>
                      <button
                        type="button"
                        onClick={() => !swallowClick() && setActiveUser(other)}
                        {...bind((x, y) => openMenu({ x, y, kind: "chat", user: other }))}
                        aria-current={selected ? "true" : undefined}
                        aria-haspopup="menu"
                        style={{ WebkitTouchCallout: "none" }}
                        className={`list-row w-full text-left select-none ${selected ? "bg-brand-50 hover:bg-brand-50" : ""}`}
                      >
                        <Avatar src={other.picture} name={fullName(other)} />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-2">
                            <span
                              className={`truncate text-sm text-ink ${unread ? "font-semibold" : "font-medium"}`}
                            >
                              {fullName(other)}
                            </span>
                            {last && (
                              <span className="shrink-0 text-xs text-muted">{timeAgo(last.createdAt)}</span>
                            )}
                          </span>
                          <span className="mt-0.5 flex items-center justify-between gap-2">
                            <span className={`truncate text-[13px] ${unread ? "text-body" : "text-muted"}`}>
                              {last ? `${isMine(last) ? "You: " : ""}${snippet(last)}` : "No messages yet"}
                            </span>
                            {unread && (
                              <span className="badge shrink-0" aria-label={`${conversation.unreadCount} unread`}>
                                {conversation.unreadCount > 99 ? "99+" : conversation.unreadCount}
                              </span>
                            )}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>

        {/* Thread */}
        <section className={`${activeUser ? "flex" : "hidden md:flex"} min-w-0 flex-1 flex-col`}>
          {activeUser ? (
            <>
              <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-2 sm:px-4">
                <button
                  type="button"
                  className="icon-btn md:hidden"
                  onClick={() => setActiveUser(null)}
                  aria-label="Back to conversations"
                >
                  <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <Link
                  to={`/profile/${activeUser.id}`}
                  className="flex min-w-0 items-center gap-3 rounded-lg py-1 pr-2 md:pl-1"
                >
                  <Avatar src={activeUser.picture} name={fullName(activeUser)} size="sm" />
                  <span className="truncate text-sm font-semibold text-ink hover:underline">
                    {fullName(activeUser)}
                  </span>
                </Link>
                {messages.length > 0 && (
                  <button
                    type="button"
                    className="icon-btn ml-auto"
                    onClick={(e) => {
                      e.stopPropagation();
                      const rect = e.currentTarget.getBoundingClientRect();
                      openMenu({ x: rect.right - 224, y: rect.bottom + 4, kind: "chat", user: activeUser });
                    }}
                    disabled={deletingChat}
                    aria-label={`Chat options for ${fullName(activeUser)}`}
                    aria-haspopup="menu"
                    title="Chat options"
                  >
                    <MoreVertical className="h-[18px] w-[18px]" aria-hidden="true" />
                  </button>
                )}
              </header>

              <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto bg-canvas px-3 py-4 sm:px-5">
                {threadLoading ? (
                  <Loader label="Loading messages" />
                ) : threadError ? (
                  <div className="mx-auto max-w-sm space-y-3">
                    <div className="alert alert-error" role="alert">
                      {threadError}
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-block"
                      onClick={() => loadThread(activeUser.id)}
                    >
                      Try again
                    </button>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <Avatar src={activeUser.picture} name={fullName(activeUser)} size="lg" />
                    <p className="mt-3 text-sm font-semibold text-ink">{fullName(activeUser)}</p>
                    <p className="mt-1 text-sm text-muted">No messages yet. Say hello.</p>
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {messages.map((message) => {
                      const mine = isMine(message);
                      const reactions = groupReactions(message.reactions);
                      return (
                        <li
                          key={message.id}
                          id={`message-${message.id}`}
                          className={`flex flex-col ${mine ? "items-end" : "items-start"} ${reactions.length ? "pb-3" : ""}`}
                        >
                          {message.story && (
                            <div className={`mb-1 flex max-w-[80%] flex-col gap-1 ${mine ? "items-end" : "items-start"}`}>
                              <span className="text-xs text-muted">
                                {message.story.userId === me.id
                                  ? `${mine ? "You" : activeUser.name} replied to your story`
                                  : `You replied to ${activeUser.name}'s story`}
                              </span>
                              {message.story.isExpired ? (
                                <span className="rounded-xl border border-dashed border-line px-3 py-2 text-xs text-muted">
                                  Story no longer available
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setLightbox(message.story!.picture)}
                                  className="cursor-pointer overflow-hidden rounded-xl border border-line"
                                  aria-label="Open the story"
                                >
                                  <img
                                    src={mediaUrl(message.story.picture)}
                                    alt="Story"
                                    loading="lazy"
                                    className="h-36 w-24 object-cover"
                                  />
                                </button>
                              )}
                            </div>
                          )}

                          <div
                            {...bind((x, y) => openMenu({ x, y, kind: "message", message }))}
                            tabIndex={0}
                            aria-haspopup="menu"
                            aria-label={`${mine ? "Your message" : `Message from ${activeUser.name}`}: ${snippet(message)}`}
                            style={{ WebkitTouchCallout: "none" }}
                            className={`relative max-w-[80%] overflow-hidden transition-[box-shadow,opacity] duration-300 focus-visible:outline-2 sm:max-w-[70%] [@media(pointer:coarse)]:select-none ${
                              busyId === message.id ? "opacity-50" : ""
                            } ${highlightId === message.id ? "ring-4 ring-brand-400/60" : ""} ${
                              mine
                                ? "rounded-2xl rounded-br-md bg-brand-600 text-on-brand"
                                : "rounded-2xl rounded-bl-md border border-line bg-surface text-ink"
                            }`}
                          >
                            {message.replyTo && (
                              <button
                                type="button"
                                onClick={() => showOriginal(message.replyTo!.id)}
                                className={`mx-2 mt-2 block w-[calc(100%-1rem)] cursor-pointer rounded-lg border-l-[3px] px-2.5 py-1.5 text-left text-[13px] ${
                                  mine ? "border-on-brand/50 bg-black/10" : "border-brand-500 bg-subtle"
                                }`}
                              >
                                <span className="block font-semibold">{replyAuthor(message.replyTo.senderId)}</span>
                                <span className="line-clamp-2 opacity-80">{snippet(message.replyTo)}</span>
                              </button>
                            )}

                            {message.picture && (
                              <button
                                type="button"
                                onClick={() => setLightbox(message.picture!)}
                                className={`block cursor-pointer ${message.replyTo ? "mt-2" : ""}`}
                                aria-label="Open the photo"
                              >
                                <img
                                  src={mediaUrl(message.picture)}
                                  alt="Photo"
                                  loading="lazy"
                                  className="max-h-80 w-full min-w-40 object-cover"
                                />
                              </button>
                            )}

                            <div className="px-3.5 py-2">
                              {message.content && (
                                <p className="text-[15px] leading-snug break-words whitespace-pre-wrap">
                                  {message.content}
                                </p>
                              )}
                              <div
                                className={`mt-1 flex items-center justify-end gap-1 text-[11px] ${
                                  mine ? "text-on-brand/70" : "text-muted"
                                }`}
                              >
                                <span>{messageTime(message.createdAt)}</span>
                                {mine &&
                                  (Number(message.read) === 1 ? (
                                    <CheckCheck className="h-3.5 w-3.5" aria-label="Read" />
                                  ) : (
                                    <Check className="h-3.5 w-3.5" aria-label="Sent" />
                                  ))}
                              </div>
                            </div>
                          </div>

                          {reactions.length > 0 && (
                            <div className={`-mt-2 flex flex-wrap gap-1 ${mine ? "mr-2 justify-end" : "ml-2"}`}>
                              {reactions.map(({ emoji, userIds }) => {
                                const reacted = userIds.includes(me.id);
                                return (
                                  <button
                                    key={emoji}
                                    type="button"
                                    onClick={() => react(message, emoji)}
                                    aria-pressed={reacted}
                                    aria-label={`${emoji} ${userIds.length}${reacted ? ", including you" : ""}`}
                                    className={`relative inline-flex h-6 cursor-pointer items-center gap-1 rounded-full border px-1.5 text-xs shadow-sm ${
                                      reacted ? "border-brand-400 bg-brand-100 text-brand-700" : "border-line bg-surface text-body"
                                    }`}
                                  >
                                    <span>{emoji}</span>
                                    {userIds.length > 1 && <span className="tabular-nums">{userIds.length}</span>}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="shrink-0 border-t border-line p-3">
                {sendError && (
                  <div className="alert alert-error mb-3" role="alert">
                    {sendError}
                  </div>
                )}

                {(replyTo || photo) && (
                  <div className="mb-2 flex items-stretch gap-2">
                    {replyTo && (
                      <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border-l-[3px] border-brand-500 bg-subtle px-3 py-2">
                        <Reply className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                        <span className="min-w-0 flex-1 text-[13px]">
                          <span className="block font-semibold text-ink">
                            Replying to {replyAuthor(replyTo.senderId) === "You" ? "yourself" : replyAuthor(replyTo.senderId)}
                          </span>
                          <span className="block truncate text-muted">{snippet(replyTo)}</span>
                        </span>
                        <button type="button" className="icon-btn h-8 w-8" onClick={() => setReplyTo(null)} aria-label="Cancel reply">
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                    {photo && (
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-line">
                        <img src={photo.url} alt="Photo to send" className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={clearPhoto}
                          className="absolute top-1 right-1 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white"
                          aria-label="Remove photo"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <form onSubmit={sendMessage} className="flex items-center gap-2">
                  <button
                    type="button"
                    className="icon-btn h-11 w-11 shrink-0"
                    onClick={() => fileRef.current?.click()}
                    disabled={sending}
                    aria-label="Add a photo"
                    title="Add a photo"
                  >
                    <ImagePlus className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhoto}
                    tabIndex={-1}
                    aria-hidden="true"
                  />
                  <input
                    ref={inputRef}
                    type="text"
                    className="input"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={photo ? "Add a caption…" : `Message ${activeUser.name ?? ""}`.trim()}
                    aria-label="Message"
                    maxLength={MAX_MESSAGE_LENGTH}
                    autoComplete="off"
                  />
                  <button
                    type="submit"
                    className="btn btn-primary h-11 w-11 shrink-0 px-0"
                    disabled={sending || (!draft.trim() && !photo) || threadLoading}
                    aria-label="Send message"
                  >
                    <Send className="h-[18px] w-[18px]" aria-hidden="true" />
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center bg-canvas p-6">
              <EmptyState
                icon={MessageCircle}
                title="No conversation selected"
                description="Choose a conversation from the list or start a new one."
                action={newMessageButton(false)}
              />
            </div>
          )}
        </section>
      </div>

      {menu && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={menu.kind === "chat" ? `Chat with ${fullName(menu.user)}` : "Message options"}
          className="fixed z-50 w-56 rounded-xl border border-line bg-surface p-1 shadow-pop"
          style={{
            top: menuPos?.top ?? menu.y,
            left: menuPos?.left ?? menu.x,
            visibility: menuPos ? "visible" : "hidden",
          }}
          onClick={(e) => e.stopPropagation()}
          onContextMenu={(e) => e.preventDefault()}
        >
          {menu.kind === "message" ? (
            <>
              <div className="flex justify-between px-1 pt-1 pb-1.5" role="group" aria-label="React">
                {REACTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={myReaction === emoji}
                    aria-label={`React with ${emoji}`}
                    onClick={() => react(menu.message, emoji)}
                    className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-lg transition-transform hover:scale-125 ${
                      myReaction === emoji ? "bg-brand-100 ring-1 ring-brand-400" : ""
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
              <div className="divider my-1" />
              <button type="button" role="menuitem" autoFocus className={`${menuItem} text-body hover:bg-subtle`} onClick={() => startReply(menu.message)}>
                <Reply className="h-4 w-4" aria-hidden="true" />
                Reply
              </button>
              {menu.message.content && (
                <button type="button" role="menuitem" className={`${menuItem} text-body hover:bg-subtle`} onClick={() => copyText(menu.message)}>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  Copy text
                </button>
              )}
              <button
                type="button"
                role="menuitem"
                className={`${menuItem} text-danger hover:bg-danger-soft`}
                onClick={() => deleteMessage(menu.message, "me")}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Delete for me
              </button>
              {isMine(menu.message) && (
                <button
                  type="button"
                  role="menuitem"
                  className={`${menuItem} text-danger hover:bg-danger-soft`}
                  onClick={() => deleteMessage(menu.message, "everyone")}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Delete for everyone
                </button>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                role="menuitem"
                autoFocus
                className={`${menuItem} text-danger hover:bg-danger-soft`}
                onClick={() => deleteConversation(menu.user, "me")}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Delete chat for me
              </button>
              <button
                type="button"
                role="menuitem"
                className={`${menuItem} text-danger hover:bg-danger-soft`}
                onClick={() => deleteConversation(menu.user, "everyone")}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Delete chat for everyone
              </button>
            </>
          )}
        </div>
      )}

      {lightbox && (
        <div className="modal-backdrop" onClick={() => setLightbox(null)} role="dialog" aria-modal="true" aria-label="Photo">
          <button
            type="button"
            className="icon-btn absolute top-3 right-3 text-white/80 hover:text-white"
            onClick={() => setLightbox(null)}
            aria-label="Close photo"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          <img
            src={mediaUrl(lightbox)}
            alt="Photo"
            className="max-h-[90dvh] max-w-full rounded-xl object-contain shadow-pop"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {pickerOpen && <NewMessageModal onClose={() => setPickerOpen(false)} onPick={startConversation} />}
    </div>
  );
};
