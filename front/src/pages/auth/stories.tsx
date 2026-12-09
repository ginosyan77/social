import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import axios from "axios";
import { ChevronLeft, ChevronRight, Clock, Images, Plus, X } from "lucide-react";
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
  user?: IUser;
}

interface IStoryGroup {
  user: IUser;
  stories: IStory[];
}

interface ViewerPosition {
  group: number;
  story: number;
}

const errorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string } | undefined;
    if (data?.message) return data.message;
  }
  return fallback;
};

const fullName = (user: IUser) => `${user.name ?? ""} ${user.surname ?? ""}`.trim() || "User";

const timeRemaining = (expiresAt: number): string => {
  const expires = Number(expiresAt);
  if (!expires) return "";
  const seconds = (expires < 1e12 ? expires : Math.floor(expires / 1000)) - Math.floor(Date.now() / 1000);
  if (seconds <= 0) return "Expired";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return hours > 0 ? `Expires in ${hours}h ${minutes}m` : `Expires in ${Math.max(1, minutes)}m`;
};

const viewerButton =
  "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors duration-150 hover:bg-white/20 disabled:opacity-30";

export const Stories = () => {
  const { user } = useOutletContext<IContext>();

  const [groups, setGroups] = useState<IStoryGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [viewer, setViewer] = useState<ViewerPosition | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchStories = (silent = false) => {
    if (!silent) setLoading(true);
    Axios.get<IResponse<IStoryGroup[]>>("/stories")
      .then((res) => {
        const payload = Array.isArray(res.data.payload) ? res.data.payload : [];
        const valid = payload.filter((g) => g && g.user && Array.isArray(g.stories) && g.stories.length > 0);
        // Own stories first
        valid.sort((a, b) => Number(b.user.id === user.id) - Number(a.user.id === user.id));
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

  useEffect(() => {
    if (!viewerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setViewer(null);
      else if (e.key === "ArrowRight") nextStory();
      else if (e.key === "ArrowLeft") prevStory();
    };
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [viewerOpen, groups]);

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

  const currentGroup = viewer ? groups[viewer.group] : undefined;
  const currentStory = viewer ? currentGroup?.stories[viewer.story] : undefined;
  const isFirst = !!viewer && viewer.group === 0 && viewer.story === 0;

  return (
    <div className="page-wide">
      <PageHeader
        title="Stories"
        subtitle="Photos from you and the people you follow. They disappear after 24 hours."
        actions={
          <button type="button" className="btn btn-primary" onClick={openPicker}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add story
          </button>
        }
      />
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
        <div className="flex gap-3 overflow-x-auto px-1 py-2 sm:gap-4">
          <button
            type="button"
            onClick={openPicker}
            className="flex w-[76px] shrink-0 flex-col items-center gap-2 rounded-lg"
          >
            <span className="relative">
              <Avatar src={user.picture} name={fullName(user)} size="lg" />
              <span className="absolute -right-0.5 -bottom-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-brand-600 text-on-brand ring-2 ring-surface">
                <Plus className="h-4 w-4" aria-hidden="true" />
              </span>
            </span>
            <span className="w-full truncate text-center text-[13px] font-medium text-body">Add story</span>
          </button>

          {loading
            ? Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex w-[76px] shrink-0 flex-col items-center gap-2" aria-hidden="true">
                  <div className="skeleton h-14 w-14 rounded-full" />
                  <div className="skeleton h-3 w-12" />
                </div>
              ))
            : groups.map((group, groupIndex) => (
                <button
                  key={group.user.id}
                  type="button"
                  onClick={() => setViewer({ group: groupIndex, story: 0 })}
                  className="flex w-[76px] shrink-0 flex-col items-center gap-2 rounded-lg"
                  aria-label={`View ${group.user.id === user.id ? "your" : `${fullName(group.user)}'s`} story`}
                >
                  <Avatar
                    src={group.user.picture}
                    name={fullName(group.user)}
                    size="lg"
                    className="ring-2 ring-brand-500 ring-offset-2 ring-offset-surface"
                  />
                  <span className="w-full truncate text-center text-[13px] font-medium text-ink">
                    {group.user.id === user.id ? "Your story" : group.user.name}
                  </span>
                </button>
              ))}
        </div>
      </div>

      {/* Recent stories */}
      <div className="mt-6">
        {loading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton aspect-[3/4] rounded-2xl" aria-hidden="true" />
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
            <h2 className="section-title mb-3">Recent</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {recent.map(({ story, owner, groupIndex, storyIndex }) => (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => setViewer({ group: groupIndex, story: storyIndex })}
                  className="card overflow-hidden text-left transition-colors duration-150 hover:border-line-strong"
                  aria-label={`View story by ${fullName(owner)}`}
                >
                  <img
                    src={mediaUrl(story.picture)}
                    alt=""
                    loading="lazy"
                    className="aspect-[3/4] w-full bg-subtle object-cover"
                  />
                  <span className="flex items-center gap-2 px-3 py-2.5">
                    <Avatar src={owner.picture} name={fullName(owner)} size="xs" />
                    <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">
                      {owner.id === user.id ? "You" : fullName(owner)}
                    </span>
                    <span className="shrink-0 text-xs text-muted">{timeAgo(story.createdAt)}</span>
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Viewer: the one dark surface in the app, because it is a media viewer */}
      {viewer && currentGroup && currentStory && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-scrim/95 text-white"
          role="dialog"
          aria-modal="true"
          aria-label={`Story by ${fullName(currentGroup.user)}`}
        >
          <div className="mx-auto w-full max-w-2xl shrink-0 px-4 pt-4">
            <div className="flex gap-1" aria-hidden="true">
              {currentGroup.stories.map((story, index) => (
                <span
                  key={story.id}
                  className={`h-1 flex-1 rounded-full ${index <= viewer.story ? "bg-white" : "bg-white/25"}`}
                />
              ))}
            </div>
            <div className="mt-3 flex items-center gap-3">
              <Link
                to={`/profile/${currentGroup.user.id}`}
                className="flex min-w-0 flex-1 items-center gap-3"
                onClick={() => setViewer(null)}
              >
                <Avatar src={currentGroup.user.picture} name={fullName(currentGroup.user)} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-white">
                    {fullName(currentGroup.user)}
                  </span>
                  <span className="flex items-center gap-1.5 text-xs text-white/70">
                    <span>{timeAgo(currentStory.createdAt)}</span>
                    {timeRemaining(currentStory.expiresAt) && (
                      <>
                        <span aria-hidden="true">·</span>
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        <span>{timeRemaining(currentStory.expiresAt)}</span>
                      </>
                    )}
                  </span>
                </span>
              </Link>
              <span className="shrink-0 text-xs text-white/70 tabular-nums">
                {viewer.story + 1} / {currentGroup.stories.length}
              </span>
              <button type="button" className={viewerButton} onClick={() => setViewer(null)} aria-label="Close story">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div
            className="relative flex min-h-0 flex-1 items-center justify-center gap-3 px-4 py-4"
            onClick={() => setViewer(null)}
          >
            <button
              type="button"
              className={`${viewerButton} absolute left-3 z-10 sm:static`}
              onClick={(e) => {
                e.stopPropagation();
                prevStory();
              }}
              disabled={isFirst}
              aria-label="Previous story"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <img
              key={currentStory.id}
              src={mediaUrl(currentStory.picture)}
              alt={`Story by ${fullName(currentGroup.user)}`}
              className="max-h-[80dvh] max-w-full min-w-0 rounded-xl object-contain"
              onClick={(e) => {
                e.stopPropagation();
                nextStory();
              }}
            />
            <button
              type="button"
              className={`${viewerButton} absolute right-3 z-10 sm:static`}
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
            <h2 id="new-story-title" className="text-lg font-semibold text-ink">
              New story
            </h2>
            <p className="mt-1 text-sm text-muted">Your followers can see it for 24 hours.</p>
            <img
              src={preview}
              alt="Selected picture preview"
              className="mt-4 max-h-[50dvh] w-full rounded-xl bg-subtle object-contain"
            />
            {uploadError && (
              <div className="alert alert-error mt-4" role="alert">
                {uploadError}
              </div>
            )}
            <div className="mt-5 flex justify-end gap-2">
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
