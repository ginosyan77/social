import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import axios from "axios";
import { ArrowLeft, Check, CheckCheck, MessageCircle, Plus, Search, Send, Trash2, Users, X } from "lucide-react";
import { Axios } from "../../lib/api";
import { IContext, IResponse, IUser } from "../../types";
import { refreshCounters } from "./layout";
import { Avatar, EmptyState, Loader, PageHeader, timeAgo } from "../../components/ui";

interface IMessage {
  id: number;
  senderId: number;
  receiverId: number;
  content: string;
  read: number | boolean;
  createdAt: number | string;
  sender?: IUser;
  receiver?: IUser;
}

interface IConversation {
  user: IUser;
  lastMessage?: IMessage | null;
  unreadCount: number;
}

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
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deletingChat, setDeletingChat] = useState(false);
  /** Right-click menu on one of my messages or on a conversation in the list */
  const [menu, setMenu] = useState<
    { x: number; y: number; message: IMessage; chat?: never } | { x: number; y: number; chat: IUser; message?: never } | null
  >(null);

  const activeIdRef = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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

  // Open a thread: load its messages and mark them as read
  useEffect(() => {
    const id = activeUser?.id ?? null;
    activeIdRef.current = id;
    setMessages([]);
    setThreadError("");
    setSendError("");
    setDraft("");
    if (id === null) return;

    loadThread(id);
    Axios.patch(`/messages/read/${id}`)
      .then(() => {
        setConversations((prev) => prev.map((c) => (c.user.id === id ? { ...c, unreadCount: 0 } : c)));
        refreshCounters();
      })
      .catch(() => undefined);
  }, [activeUser?.id]);

  // Keep the newest message in view
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, threadLoading]);

  const sendMessage = (e: FormEvent) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content || !activeUser || sending) return;
    const receiver = activeUser;

    setSending(true);
    setSendError("");
    Axios.post<IResponse<IMessage>>("/messages", { receiverId: receiver.id, content })
      .then((res) => {
        const created = res.data.payload;
        const message: IMessage =
          created && typeof created === "object" && created.id
            ? created
            : {
                id: Date.now(),
                senderId: me.id,
                receiverId: receiver.id,
                content,
                read: 0,
                createdAt: Math.floor(Date.now() / 1000),
              };
        if (activeIdRef.current === receiver.id) {
          setMessages((prev) => [...prev, message]);
          setDraft("");
        }
        setConversations((prev) => [
          { user: receiver, lastMessage: message, unreadCount: 0 },
          ...prev.filter((c) => c.user.id !== receiver.id),
        ]);
      })
      .catch((err) => setSendError(errorMessage(err, "Your message could not be sent. Try again.")))
      .finally(() => {
        setSending(false);
        inputRef.current?.focus();
      });
  };

  // Close the right-click menu on any click, scroll, resize or Escape
  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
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

  const deleteMessage = (message: IMessage) => {
    setMenu(null);
    if (deletingId !== null) return;
    const otherId = message.receiverId;
    setDeletingId(message.id);
    setThreadError("");
    Axios.delete(`/messages/${message.id}`)
      .then(() => {
        const rest = messages.filter((item) => item.id !== message.id);
        if (activeIdRef.current === otherId) setMessages(rest);
        // Keep the conversation preview in step with the new last message
        setConversations((prev) =>
          prev.map((c) =>
            c.user.id === otherId && c.lastMessage?.id === message.id
              ? { ...c, lastMessage: rest[rest.length - 1] ?? null }
              : c
          )
        );
      })
      .catch((err) => setSendError(errorMessage(err, "The message could not be deleted. Try again.")))
      .finally(() => setDeletingId(null));
  };

  /** Deletes the chat and every message in it, for both people. */
  const deleteConversation = (other: IUser | null = activeUser) => {
    setMenu(null);
    if (!other || deletingChat) return;
    const otherId = other.id;
    setDeletingChat(true);
    setSendError("");
    Axios.delete(`/messages/conversation/${otherId}`)
      .then(() => {
        setConversations((prev) => prev.filter((c) => c.user.id !== otherId));
        if (activeIdRef.current === otherId) setActiveUser(null);
        refreshCounters();
      })
      .catch((err) => setSendError(errorMessage(err, "The chat could not be deleted. Try again.")))
      .finally(() => setDeletingChat(false));
  };

  const startConversation = (person: IUser) => {
    setPickerOpen(false);
    const existing = conversations.find((c) => c.user.id === person.id);
    setActiveUser(existing ? existing.user : person);
  };

  const isMine = (message: IMessage) => Number(message.senderId) === Number(me.id);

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
                        onClick={() => setActiveUser(other)}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          setMenu({ x: e.clientX, y: e.clientY, chat: other });
                        }}
                        aria-current={selected ? "true" : undefined}
                        className={`list-row w-full text-left ${selected ? "bg-brand-50 hover:bg-brand-50" : ""}`}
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
                              {last ? `${isMine(last) ? "You: " : ""}${last.content}` : "No messages yet"}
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
                    className="icon-btn ml-auto hover:text-danger"
                    onClick={() => deleteConversation()}
                    disabled={deletingChat}
                    aria-label={`Delete chat with ${fullName(activeUser)}`}
                    title="Delete chat"
                  >
                    <Trash2 className="h-[18px] w-[18px]" aria-hidden="true" />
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
                      return (
                        <li key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                          <div
                            onContextMenu={
                              mine
                                ? (e) => {
                                    e.preventDefault();
                                    setMenu({ x: e.clientX, y: e.clientY, message });
                                  }
                                : undefined
                            }
                            className={`max-w-[80%] ${deletingId === message.id ? "opacity-50" : ""} px-3.5 py-2 sm:max-w-[70%] ${
                              mine
                                ? "rounded-2xl rounded-br-md bg-brand-600 text-on-brand"
                                : "rounded-2xl rounded-bl-md border border-line bg-surface text-ink"
                            }`}
                          >
                            <p className="text-[15px] leading-snug break-words whitespace-pre-wrap">
                              {message.content}
                            </p>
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
                <form onSubmit={sendMessage} className="flex items-center gap-2">
                  <input
                    ref={inputRef}
                    type="text"
                    className="input"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={`Message ${activeUser.name ?? ""}`.trim()}
                    aria-label="Message"
                    autoComplete="off"
                  />
                  <button
                    type="submit"
                    className="btn btn-primary h-11 w-11 shrink-0 px-0"
                    disabled={sending || !draft.trim() || threadLoading}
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
          role="menu"
          className="fixed z-50 min-w-44 rounded-xl border border-line bg-surface p-1 shadow-pop"
          style={{
            top: Math.min(menu.y, window.innerHeight - 56),
            left: Math.min(menu.x, window.innerWidth - 184),
          }}
          onClick={(e) => e.stopPropagation()}
          onContextMenu={(e) => e.preventDefault()}
        >
          <button
            type="button"
            role="menuitem"
            autoFocus
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-danger hover:bg-danger-soft"
            onClick={() => (menu.chat ? deleteConversation(menu.chat) : deleteMessage(menu.message))}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            {menu.chat ? "Delete chat" : "Delete message"}
          </button>
        </div>
      )}

      {pickerOpen && <NewMessageModal onClose={() => setPickerOpen(false)} onPick={startConversation} />}
    </div>
  );
};
