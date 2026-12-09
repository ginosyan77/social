import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import axios from "axios";
import { Check, ChevronLeft, ChevronRight, Eye, Images, Pause, Play, Plus, Send, X } from "lucide-react";
import { Axios } from "../../lib/api";
import { IContext, IResponse, IUser } from "../../types";
import { mediaUrl } from "../../lib/helpers/image";
import { Avatar, EmptyState, PageHeader, timeAgo } from "../../components/ui";

interface IStory {
  id: number;
  userId: number;
  picture: string;
  createdAt: number;
  expiresAt: number;
  /** Seconds this story stays on screen before the next one opens */
  duration?: number;
  user?: IUser;
  /** The logged-in user has already opened this story */
  seen?: boolean;
  /** Only on your own stories: how many people opened it */
  viewsCount?: number;
}

interface IStoryGroup {
  user: IUser;
  stories: IStory[];
}

interface ViewerPosition {
  group: number;
  story: number;
}

type Viewer = IUser & { viewedAt?: number };

/** Seconds a story stays on screen when its author did not choose a duration */
const DEFAULT_SECONDS = 6;
const MIN_SECONDS = 3;
const MAX_SECONDS = 30;
const DURATION_PRESETS = [5, 10, 15, 20, 30];

const storySeconds = (story: IStory) => {
  const value = Number(story.duration);
  return Number.isFinite(value) && value > 0 ? Math.min(MAX_SECONDS, Math.max(MIN_SECONDS, value)) : DEFAULT_SECONDS;
};

const errorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string } | undefined;
    if (data?.message) return data.message;
  }
  return fallback;
};

const fullName = (user: IUser) => `${user.name ?? ""} ${user.surname ?? ""}`.trim() || "User";

const viewerButton =
  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/10 text-white backdrop-blur transition-colors duration-200 hover:bg-white/20 disabled:opacity-0";

/** Ring around a story avatar: gold while there is something new, grey once everything was watched. */
const ringClass = (allSeen: boolean) =>
  allSeen
    ? "bg-line-strong"
    : "story-ring";

/** The stories page. With `bar` only the row of rings is rendered (plus the viewer), for the top of the feed. */
export const Stories = ({ bar = false }: { bar?: boolean }) => {
  const { user } = useOutletContext<IContext>();

  const [groups, setGroups] = useState<IStoryGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [viewer, setViewer] = useState<ViewerPosition | null>(null);
  const [paused, setPaused] = useState(false);
  const [viewers, setViewers] = useState<Viewer[] | null>(null);
  // Replying to someone else's story sends them a message
  const [reply, setReply] = useState("");
  const [replying, setReplying] = useState(false);
  const [replyState, setReplyState] = useState<{ type: "sent" | "error"; text: string } | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [duration, setDuration] = useState(10);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isMine = (group: IStoryGroup) => group.user.id === user.id;
  const isSeen = (story: IStory, owner: IUser) => owner.id === user.id || !!story.seen;
  const allSeen = (group: IStoryGroup) => group.stories.every((story) => isSeen(story, group.user));

  const fetchStories = (silent = false) => {
    if (!silent) setLoading(true);
    Axios.get<IResponse<IStoryGroup[]>>("/stories")
      .then((res) => {
        const payload = Array.isArray(res.data.payload) ? res.data.payload : [];
        const valid = payload.filter((g) => g && g.user && Array.isArray(g.stories) && g.stories.length > 0);
        // Own stories first, then people with something new, then the ones already watched
        const rank = (g: IStoryGroup) => (g.user.id === user.id ? 0 : g.stories.some((s) => !s.seen) ? 1 : 2);
        valid.sort((a, b) => rank(a) - rank(b));
        setGroups(valid);
        setError("");
      })
      .catch((err) => {
        if (!silent) setError(errorMessage(err, "Could not load stories."));
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchStories();
  }, []);

  // Release the object URL of the selected picture
  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  /** Opens a person's stories at the first one that has not been watched yet. */
  const openGroup = (groupIndex: number) => {
    const group = groups[groupIndex];
    if (!group) return;
    const firstNew = group.stories.findIndex((story) => !isSeen(story, group.user));
    setViewer({ group: groupIndex, story: Math.max(0, firstNew) });
  };

  const closeViewer = () => {
    setViewer(null);
    // Put watched people at the end of the row once the viewer is closed
    fetchStories(true);
  };

  const nextStory = () =>
    setViewer((v) => {
      if (!v) return v;
      const group = groups[v.group];
      if (!group) return null;
      if (v.story < group.stories.length - 1) return { group: v.group, story: v.story + 1 };
      if (v.group < groups.length - 1) return { group: v.group + 1, story: 0 };
      return null;
    });

  const prevStory = () =>
    setViewer((v) => {
      if (!v) return v;
      if (v.story > 0) return { group: v.group, story: v.story - 1 };
      if (v.group > 0) {
        const previous = groups[v.group - 1];
        return { group: v.group - 1, story: Math.max(0, (previous?.stories.length ?? 1) - 1) };
      }
      return v;
    });

  const viewerOpen = viewer !== null;
  const currentGroup = viewer ? groups[viewer.group] : undefined;
  const currentStory = viewer ? currentGroup?.stories[viewer.story] : undefined;
  const currentIsMine = !!currentGroup && isMine(currentGroup);
  const isFirst = !!viewer && viewer.group === 0 && viewer.story === 0;

  // The viewer was open on the last story and it ended
  useEffect(() => {
    if (viewer && !currentStory) closeViewer();
  }, [viewer, currentStory]);

  useEffect(() => {
    if (!viewerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      // Typing a reply must not skip or pause the story
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA") && e.key !== "Escape") return;
      if (e.key === "Escape") closeViewer();
      else if (e.key === "ArrowRight") nextStory();
      else if (e.key === "ArrowLeft") prevStory();
      else if (e.key === " ") {
        e.preventDefault();
        setPaused((value) => !value);
      }
    };
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [viewerOpen, groups]);

  // Opening a story marks it as seen, on the server and in the rings behind the viewer
  const currentStoryId = currentStory?.id;
  useEffect(() => {
    setPaused(false);
    setViewers(null);
    setReply("");
    setReplyState(null);
    if (!currentStoryId || !currentStory || currentIsMine || currentStory.seen) return;

    setGroups((list) =>
      list.map((group) => ({
        ...group,
        stories: group.stories.map((story) => (story.id === currentStoryId ? { ...story, seen: true } : story)),
      })),
    );
    Axios.post(`/stories/${currentStoryId}/view`).catch(() => undefined);
  }, [currentStoryId]);

  const toggleViewers = () => {
    if (!currentStory) return;
    if (viewers) {
      setViewers(null);
      setPaused(false);
      return;
    }
    setPaused(true);
    Axios.get<IResponse<Viewer[]>>(`/stories/${currentStory.id}/viewers`)
      .then((res) => setViewers(Array.isArray(res.data.payload) ? res.data.payload : []))
      .catch(() => setViewers([]));
  };

  const sendReply = (e: React.FormEvent) => {
    e.preventDefault();
    const content = reply.trim();
    if (!content || replying || !currentStory || !currentGroup) return;
    setReplying(true);
    setReplyState(null);
    Axios.post<IResponse>("/messages", { receiverId: currentGroup.user.id, content, storyId: currentStory.id })
      .then(() => {
        setReply("");
        setReplyState({ type: "sent", text: `Sent to ${fullName(currentGroup.user)}` });
        setPaused(false);
      })
      .catch((err) => setReplyState({ type: "error", text: errorMessage(err, "Your reply could not be sent.") }))
      .finally(() => setReplying(false));
  };

  const openPicker = () => fileInputRef.current?.click();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    e.target.value = ""; // allow picking the same file again
    if (!selected) return;
    if (!selected.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    setError("");
    setUploadError("");
    setFile(selected);
  };

  const cancelUpload = () => {
    if (uploading) return;
    setFile(null);
    setUploadError("");
  };

  const handleUpload = () => {
    if (!file || uploading) return;
    const form = new FormData();
    form.append("photo", file);
    form.append("duration", String(duration));

    setUploading(true);
    setUploadError("");
    Axios.post<IResponse<IStory>>("/stories", form)
      .then(() => {
        setFile(null);
        fetchStories(true);
      })
      .catch((err) => setUploadError(errorMessage(err, "Your story could not be shared. Try again.")))
      .finally(() => setUploading(false));
  };

  const recent = useMemo(
    () =>
      groups
        .flatMap((group, groupIndex) =>
          group.stories.map((story, storyIndex) => ({ story, owner: group.user, groupIndex, storyIndex })),
        )
        .sort((a, b) => Number(b.story.createdAt) - Number(a.story.createdAt)),
    [groups],
  );

  const newCount = recent.filter(({ story, owner }) => !isSeen(story, owner)).length;

  return (
    <div className={bar ? "mb-5" : "page-wide"}>
      {!bar && <PageHeader
        title="Stories"
        subtitle={
          newCount > 0
            ? `${newCount} new ${newCount === 1 ? "story" : "stories"} from the people you follow.`
            : "Photos from you and the people you follow. They disappear after 24 hours."
        }
        actions={
          <button type="button" className="btn btn-primary" onClick={openPicker}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add story
          </button>
        }
      />}
      <input
        type="file"
        accept="image/*"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />

      {error && (
        <div className="alert alert-error mb-4" role="alert">
          {error}
        </div>
      )}

      {/* Story rings */}
      <div className="card card-pad">
        <div className="flex gap-4 overflow-x-auto px-1 py-2 [scrollbar-width:none] sm:gap-5 [&::-webkit-scrollbar]:hidden">
          <button type="button" onClick={openPicker} className="flex w-20 shrink-0 flex-col items-center gap-2.5 rounded-xl">
            <span className="relative rounded-full border border-dashed border-brand-400 p-[3px]">
              <Avatar src={user.picture} name={fullName(user)} size="lg" className="h-16 w-16" />
              <span className="absolute -right-0.5 -bottom-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-brand-600 text-on-brand ring-2 ring-surface">
                <Plus className="h-4 w-4" aria-hidden="true" />
              </span>
            </span>
            <span className="w-full truncate text-center text-[13px] font-medium text-body">Add story</span>
          </button>

          {loading
            ? Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex w-20 shrink-0 flex-col items-center gap-2.5" aria-hidden="true">
                  <div className="skeleton h-[70px] w-[70px] rounded-full" />
                  <div className="skeleton h-3 w-12" />
                </div>
              ))
            : groups.map((group, groupIndex) => {
                const watched = allSeen(group) && !isMine(group);
                return (
                  <button
                    key={group.user.id}
                    type="button"
                    data-shot="story"
                    onClick={() => openGroup(groupIndex)}
                    className="group flex w-20 shrink-0 flex-col items-center gap-2.5 rounded-xl"
                    aria-label={`View ${isMine(group) ? "your" : `${fullName(group.user)}'s`} story${watched ? " (seen)" : ""}`}
                  >
                    <span
                      className={`rounded-full p-[2.5px] transition-transform duration-200 group-hover:scale-105 ${ringClass(watched)}`}
                    >
                      <span className="block rounded-full bg-surface p-[3px]">
                        <Avatar
                          src={group.user.picture}
                          name={fullName(group.user)}
                          size="lg"
                          className={`h-16 w-16 ring-0 ${watched ? "opacity-60 grayscale-[35%]" : ""}`}
                        />
                      </span>
                    </span>
                    <span
                      className={`w-full truncate text-center text-[13px] font-medium ${watched ? "text-faint" : "text-ink"}`}
                    >
                      {isMine(group) ? "Your story" : group.user.name}
                    </span>
                  </button>
                );
              })}
        </div>
      </div>

      {/* Recent stories */}
      {!bar && <div className="mt-10">
        {loading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton aspect-[9/14] rounded-3xl" aria-hidden="true" />
            ))}
          </div>
        ) : groups.length === 0 ? (
          !error && (
            <EmptyState
              icon={Images}
              title="No active stories"
              description="Nobody you follow has shared a story in the last 24 hours. Be the first."
              action={
                <button type="button" className="btn btn-secondary" onClick={openPicker}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add story
                </button>
              }
            />
          )
        ) : (
          <>
            <div className="mb-5 flex items-baseline justify-between gap-3">
              <h2 className="section-title">Recent</h2>
              <p className="text-[13px] text-muted">
                {newCount > 0 ? `${newCount} new` : "You're all caught up"}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {recent.map(({ story, owner, groupIndex, storyIndex }) => {
                const mine = owner.id === user.id;
                const seen = isSeen(story, owner) && !mine;
                return (
                  <button
                    key={story.id}
                    type="button"
                    onClick={() => setViewer({ group: groupIndex, story: storyIndex })}
                    className={`group relative aspect-[9/14] overflow-hidden rounded-3xl border bg-subtle text-left transition-all duration-300 hover:-translate-y-1 ${
                      seen ? "border-line" : "border-brand-400/60 shadow-gold"
                    }`}
                    aria-label={`View story by ${fullName(owner)}${seen ? " (seen)" : ""}`}
                  >
                    <img
                      src={mediaUrl(story.picture)}
                      alt=""
                      loading="lazy"
                      className={`absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                        seen ? "opacity-55 grayscale-[45%]" : ""
                      }`}
                    />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/40" aria-hidden="true" />

                    <span className="absolute top-3 left-3">
                      {mine ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
                          <Eye className="h-3 w-3" aria-hidden="true" />
                          {story.viewsCount ?? 0}
                        </span>
                      ) : seen ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white/80 backdrop-blur">
                          <Check className="h-3 w-3" aria-hidden="true" />
                          Seen
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-2.5 py-1 text-[11px] font-bold tracking-wide text-on-brand uppercase">
                          New
                        </span>
                      )}
                    </span>

                    <span className="absolute inset-x-0 bottom-0 flex items-center gap-2.5 p-3.5">
                      <Avatar src={owner.picture} name={fullName(owner)} size="sm" className="ring-2 ring-white/30" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-semibold text-white">
                          {mine ? "Your story" : fullName(owner)}
                        </span>
                        <span className="block text-[11px] text-white/65">{timeAgo(story.createdAt)}</span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>}

      {/* Viewer: the photo stays in a centered frame, everything around it goes dark */}
      {viewer && currentGroup && currentStory && (
        <div
          className="story-viewer-in fixed inset-0 z-50 overflow-hidden bg-black text-white"
          role="dialog"
          aria-modal="true"
          aria-label={`Story by ${fullName(currentGroup.user)}`}
          onClick={closeViewer}
        >
          {/* Soft glow of the photo itself behind the frame, heavily dimmed */}
          <img
            key={`glow-${currentStory.id}`}
            src={mediaUrl(currentStory.picture)}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-30 blur-3xl"
          />
          <div className="pointer-events-none absolute inset-0 bg-black/70" aria-hidden="true" />
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: "radial-gradient(ellipse at center, transparent 20%, rgb(0 0 0 / 0.85) 75%)" }}
            aria-hidden="true"
          />

          <button
            type="button"
            className={`${viewerButton} absolute top-4 right-4 z-20`}
            onClick={closeViewer}
            aria-label="Close story"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="relative flex h-full items-center justify-center gap-3 px-3 py-4 sm:gap-6 sm:px-6">
            <button
              type="button"
              className={`${viewerButton} absolute left-3 z-20 sm:static`}
              onClick={(e) => {
                e.stopPropagation();
                prevStory();
              }}
              disabled={isFirst}
              aria-label="Previous story"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>

            {/* The frame */}
            <div
              className="relative aspect-[9/16] h-full max-h-[min(92dvh,860px)] max-w-full overflow-hidden rounded-[1.75rem] bg-black shadow-[0_40px_120px_-20px_rgb(0_0_0/0.9)] ring-1 ring-white/15"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                key={currentStory.id}
                src={mediaUrl(currentStory.picture)}
                alt={`Story by ${fullName(currentGroup.user)}`}
                className="story-image-in absolute inset-0 h-full w-full object-cover"
              />

              {/* Tap zones: left third goes back, the rest goes forward; holding pauses */}
              <button
                type="button"
                className="absolute inset-y-0 left-0 z-10 w-1/3 cursor-default"
                aria-label="Previous story"
                tabIndex={-1}
                onClick={prevStory}
                onPointerDown={() => setPaused(true)}
                onPointerUp={() => setPaused(false)}
                onPointerLeave={() => setPaused(false)}
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 z-10 w-2/3 cursor-default"
                aria-label="Next story"
                tabIndex={-1}
                onClick={nextStory}
                onPointerDown={() => setPaused(true)}
                onPointerUp={() => setPaused(false)}
                onPointerLeave={() => setPaused(false)}
              />

              {/* Top: progress and author */}
              <div className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/75 via-black/30 to-transparent px-4 pt-4 pb-12">
                <div className="flex gap-1.5" aria-hidden="true">
                  {currentGroup.stories.map((story, index) => (
                    <span key={story.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25">
                      {index < viewer.story && <span className="block h-full w-full bg-white" />}
                      {index === viewer.story && (
                        <span
                          key={`${story.id}-${viewer.group}`}
                          className="story-progress block h-full w-full origin-left bg-white"
                          style={{
                            animationDuration: `${storySeconds(story)}s`,
                            animationPlayState: paused ? "paused" : "running",
                          }}
                          onAnimationEnd={nextStory}
                        />
                      )}
                    </span>
                  ))}
                </div>
                <div className="pointer-events-auto mt-3.5 flex items-center gap-3">
                  <Link
                    to={currentIsMine ? "/profile" : `/profile/${currentGroup.user.id}`}
                    className="flex min-w-0 flex-1 items-center gap-3"
                    onClick={() => setViewer(null)}
                  >
                    <Avatar src={currentGroup.user.picture} name={fullName(currentGroup.user)} className="ring-2 ring-white/40" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-white">
                        {currentIsMine ? "Your story" : fullName(currentGroup.user)}
                      </span>
                      <span className="block text-xs text-white/70">
                        {timeAgo(currentStory.createdAt)} · {storySeconds(currentStory)}s
                      </span>
                    </span>
                  </Link>
                  <button
                    type="button"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full text-white/90 transition-colors duration-200 hover:bg-white/15"
                    onClick={() => setPaused((value) => !value)}
                    aria-label={paused ? "Play" : "Pause"}
                  >
                    {paused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>

              {/* Bottom: seen state */}
              <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/80 via-black/30 to-transparent px-4 pt-14 pb-4">
                {currentIsMine ? (
                  <button
                    type="button"
                    onClick={toggleViewers}
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 text-[13px] font-semibold text-white backdrop-blur transition-colors duration-200 hover:bg-white/20"
                    aria-expanded={!!viewers}
                  >
                    <Eye className="h-4 w-4" aria-hidden="true" />
                    Seen by {currentStory.viewsCount ?? 0}
                  </button>
                ) : (
                  <div className="space-y-2.5">
                    {replyState ? (
                      <span
                        role={replyState.type === "error" ? "alert" : "status"}
                        className={`story-seen-in inline-flex h-9 items-center gap-2 rounded-full border bg-black/45 px-3.5 text-[13px] font-medium backdrop-blur ${
                          replyState.type === "error" ? "border-danger/50 text-danger" : "border-brand-400/40 text-brand-700"
                        }`}
                      >
                        {replyState.type === "sent" && <Send className="h-4 w-4" aria-hidden="true" />}
                        {replyState.text}
                      </span>
                    ) : (
                      <span
                        key={`seen-${currentStory.id}`}
                        className="story-seen-in pointer-events-none inline-flex h-9 items-center gap-2 rounded-full border border-brand-400/40 bg-black/45 px-3.5 text-[13px] font-medium text-brand-700 backdrop-blur"
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                        Seen
                      </span>
                    )}
                    <form onSubmit={sendReply} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={reply}
                        onChange={(e) => setReply(e.target.value)}
                        onFocus={() => setPaused(true)}
                        onBlur={() => !reply.trim() && setPaused(false)}
                        placeholder={`Reply to ${currentGroup.user.name ?? fullName(currentGroup.user)}…`}
                        aria-label={`Reply to ${fullName(currentGroup.user)}`}
                        maxLength={2000}
                        autoComplete="off"
                        className="h-11 min-w-0 flex-1 rounded-full border border-white/25 bg-black/35 px-4 text-sm text-white placeholder:text-white/60 backdrop-blur focus:border-white/60 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={replying || !reply.trim()}
                        aria-label="Send reply"
                        className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white text-black transition-opacity duration-150 disabled:cursor-default disabled:opacity-40"
                      >
                        <Send className="h-[18px] w-[18px]" aria-hidden="true" />
                      </button>
                    </form>
                  </div>
                )}
              </div>

              {/* People who viewed your story */}
              {viewers && (
                <div className="absolute inset-x-0 bottom-0 z-30 max-h-[60%] overflow-y-auto rounded-t-3xl border-t border-white/10 bg-surface/95 p-4 backdrop-blur-xl">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-sm font-semibold text-ink">
                      Seen by {viewers.length}
                    </p>
                    <button type="button" className="icon-btn h-8 w-8" onClick={toggleViewers} aria-label="Close viewers">
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  {viewers.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted">Nobody has opened this story yet.</p>
                  ) : (
                    <ul className="divide-y divide-line">
                      {viewers.map((person) => (
                        <li key={person.id}>
                          <Link
                            to={`/profile/${person.id}`}
                            className="flex items-center gap-3 py-2.5"
                            onClick={() => setViewer(null)}
                          >
                            <Avatar src={person.picture} name={fullName(person)} size="sm" />
                            <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{fullName(person)}</span>
                            <span className="shrink-0 text-xs text-muted">{timeAgo(person.viewedAt)}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              className={`${viewerButton} absolute right-3 z-20 sm:static`}
              onClick={(e) => {
                e.stopPropagation();
                nextStory();
              }}
              aria-label="Next story"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Upload flow */}
      {file && preview && (
        <div className="modal-backdrop" onClick={cancelUpload}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-story-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="new-story-title" className="section-title">
              New story
            </h2>
            <p className="mt-1 text-sm text-muted">Your followers can see it for 24 hours.</p>
            <img
              src={preview}
              alt="Selected picture preview"
              className="mt-5 max-h-[42dvh] w-full rounded-2xl bg-subtle object-contain"
            />

            {/* How long the story stays on screen for each viewer */}
            <div className="mt-5">
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor="story-duration" className="label mb-0">
                  Show for
                </label>
                <span className="font-display text-2xl text-brand-600 tabular-nums">
                  {duration} <span className="font-sans text-[13px] text-muted">seconds</span>
                </span>
              </div>
              <input
                id="story-duration"
                type="range"
                min={MIN_SECONDS}
                max={MAX_SECONDS}
                step={1}
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                disabled={uploading}
                className="range mt-3 w-full"
              />
              <div className="mt-3 flex flex-wrap gap-2">
                {DURATION_PRESETS.map((seconds) => (
                  <button
                    key={seconds}
                    type="button"
                    onClick={() => setDuration(seconds)}
                    disabled={uploading}
                    aria-pressed={duration === seconds}
                    className={`chip h-8 ${duration === seconds ? "chip-brand" : ""}`}
                  >
                    {seconds}s
                  </button>
                ))}
              </div>
              <p className="field-hint">After this time the viewer moves on to the next story.</p>
            </div>
            {uploadError && (
              <div className="alert alert-error mt-4" role="alert">
                {uploadError}
              </div>
            )}
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className="btn btn-secondary" onClick={cancelUpload} disabled={uploading}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={handleUpload} disabled={uploading}>
                {uploading ? "Sharing…" : "Share story"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/** Row of story rings shown above the feed. */
export const StoriesBar = () => <Stories bar />;
