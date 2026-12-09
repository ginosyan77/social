import { useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router-dom";
import axios from "axios";
import { Camera, ImageIcon } from "lucide-react";
import { Axios } from "../../../lib/api";
import { IContext, IResponse, IUser } from "../../../types";
import { mediaUrl } from "../../../lib/helpers/image";

/** The verified user may carry a cover photo, which the shared IUser type does not declare. */
type UserWithCover = IUser & { cover?: string | null };

interface Status {
  type: "success" | "error";
  text: string;
}

const errorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string } | undefined;
    if (data?.message) return data.message;
  }
  return fallback;
};

/** Holds a picked file plus an object URL for previewing it. */
const useFilePreview = () => {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");

  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return { file, preview, setFile };
};

const StatusAlert = ({ status }: { status: Status | null }) =>
  status && (
    <div
      className={`alert mt-4 ${status.type === "success" ? "alert-success" : "alert-error"}`}
      role={status.type === "error" ? "alert" : "status"}
    >
      {status.text}
    </div>
  );

const ImagePicker: React.FC = () => {
  const { user, setUser } = useOutletContext<IContext>();
  const current = user as UserWithCover;

  const pictureInput = useRef<HTMLInputElement | null>(null);
  const coverInput = useRef<HTMLInputElement | null>(null);

  const picture = useFilePreview();
  const cover = useFilePreview();

  const [savingPicture, setSavingPicture] = useState(false);
  const [savingCover, setSavingCover] = useState(false);
  const [pictureStatus, setPictureStatus] = useState<Status | null>(null);
  const [coverStatus, setCoverStatus] = useState<Status | null>(null);

  const pickFile = (
    e: React.ChangeEvent<HTMLInputElement>,
    setFile: (file: File | null) => void,
    setStatus: (status: Status | null) => void,
  ) => {
    const selected = e.target.files?.[0];
    e.target.value = ""; // allow picking the same file again
    if (!selected) return;
    if (!selected.type.startsWith("image/")) {
      setStatus({ type: "error", text: "Please choose an image file." });
      return;
    }
    setStatus(null);
    setFile(selected);
  };

  const savePicture = () => {
    if (!picture.file || savingPicture) return;
    const form = new FormData();
    form.append("picture", picture.file);

    setSavingPicture(true);
    setPictureStatus(null);
    Axios.patch<IResponse<string>>("/profile/upload", form)
      .then((res) => {
        const path = res.data.payload;
        if (typeof path === "string" && path) setUser({ ...user, picture: path });
        picture.setFile(null);
        setPictureStatus({ type: "success", text: "Your profile picture has been updated." });
      })
      .catch((err) =>
        setPictureStatus({
          type: "error",
          text: errorMessage(err, "Could not upload your profile picture. Try again."),
        }),
      )
      .finally(() => setSavingPicture(false));
  };

  const saveCover = () => {
    if (!cover.file || savingCover) return;
    const form = new FormData();
    form.append("cover", cover.file);

    setSavingCover(true);
    setCoverStatus(null);
    Axios.patch<IResponse<string>>("/cover/upload", form)
      .then((res) => {
        const path = res.data.payload;
        if (typeof path === "string" && path) {
          const updated: UserWithCover = { ...user, cover: path };
          setUser(updated);
        }
        cover.setFile(null);
        setCoverStatus({ type: "success", text: "Your cover photo has been updated." });
      })
      .catch((err) =>
        setCoverStatus({ type: "error", text: errorMessage(err, "Could not upload your cover photo. Try again.") }),
      )
      .finally(() => setSavingCover(false));
  };

  const coverSrc = cover.preview || (current.cover ? mediaUrl(current.cover) : "");

  return (
    <div>
      {/* Profile picture */}
      <h2 className="section-title">Profile picture</h2>
      <p className="mt-1 text-sm text-muted">Shown next to your name on posts, comments and messages.</p>

      <div className="mt-4 flex flex-wrap items-center gap-4 sm:gap-5">
        <img
          src={picture.preview || mediaUrl(user.picture)}
          alt={picture.preview ? "New profile picture preview" : "Current profile picture"}
          className="avatar h-24 w-24"
        />
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2">
            {picture.file ? (
              <>
                <button type="button" className="btn btn-primary" onClick={savePicture} disabled={savingPicture}>
                  {savingPicture ? "Saving…" : "Save picture"}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => picture.setFile(null)}
                  disabled={savingPicture}
                >
                  Cancel
                </button>
              </>
            ) : (
              <button type="button" className="btn btn-secondary" onClick={() => pictureInput.current?.click()}>
                <Camera className="h-4 w-4" aria-hidden="true" />
                Choose picture
              </button>
            )}
          </div>
          <p className="field-hint">
            {picture.file ? `Preview of ${picture.file.name}. Save to apply it.` : "JPG or PNG. A square image works best."}
          </p>
        </div>
        <input
          type="file"
          accept="image/*"
          ref={pictureInput}
          className="hidden"
          aria-hidden="true"
          tabIndex={-1}
          onChange={(e) => pickFile(e, picture.setFile, setPictureStatus)}
        />
      </div>
      <StatusAlert status={pictureStatus} />

      <div className="divider my-6" />

      {/* Cover photo */}
      <h2 className="section-title">Cover photo</h2>
      <p className="mt-1 text-sm text-muted">The wide image at the top of your profile.</p>

      <div className="mt-4 overflow-hidden rounded-xl border border-line bg-subtle">
        {coverSrc ? (
          <img
            src={coverSrc}
            alt={cover.preview ? "New cover photo preview" : "Current cover photo"}
            className="aspect-[3/1] w-full object-cover"
          />
        ) : (
          <div className="flex aspect-[3/1] w-full flex-col items-center justify-center gap-2 text-muted">
            <ImageIcon className="h-6 w-6" aria-hidden="true" />
            <span className="text-[13px]">No cover photo yet</span>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {cover.file ? (
          <>
            <button type="button" className="btn btn-primary" onClick={saveCover} disabled={savingCover}>
              {savingCover ? "Saving…" : "Save cover"}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => cover.setFile(null)} disabled={savingCover}>
              Cancel
            </button>
          </>
        ) : (
          <button type="button" className="btn btn-secondary" onClick={() => coverInput.current?.click()}>
            <ImageIcon className="h-4 w-4" aria-hidden="true" />
            Choose cover
          </button>
        )}
      </div>
      <p className="field-hint">
        {cover.file ? `Preview of ${cover.file.name}. Save to apply it.` : "A wide image, around 3:1, works best."}
      </p>
      <input
        type="file"
        accept="image/*"
        ref={coverInput}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
        onChange={(e) => pickFile(e, cover.setFile, setCoverStatus)}
      />
      <StatusAlert status={coverStatus} />
    </div>
  );
};

export default ImagePicker;
