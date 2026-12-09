import { useRef, useState, type MouseEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { mediaUrl } from "../lib/helpers/image";

interface PhotoCarouselProps {
  images: string[];
  alt: string;
  /** "cover" fills a fixed-height frame (feed), "contain" shows the whole photo (dialogs) */
  fit?: "cover" | "contain";
  /** Classes of the frame; set its height here when there is more than one photo */
  className?: string;
  /** Clicking a photo (not the arrows) */
  onOpen?: () => void;
}

const arrow =
  "absolute top-1/2 z-10 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white shadow-card backdrop-blur transition-opacity duration-150 hover:bg-black/70";

/**
 * One photo, or a swipeable row of photos with arrows and dots.
 * Built on CSS scroll snapping, so touch swiping and trackpads work natively.
 */
export const PhotoCarousel = ({ images, alt, fit = "cover", className = "", onOpen }: PhotoCarouselProps) => {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const many = images.length > 1;

  const go = (event: MouseEvent, next: number) => {
    event.stopPropagation();
    const el = track.current;
    if (el) el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
  };

  const imgClass = `h-full w-full ${fit === "contain" ? "object-contain" : "object-cover"}`;

  if (!many) {
    return images[0] ? (
      <img src={mediaUrl(images[0])} alt={alt} loading="lazy" className={`${imgClass} ${className}`} onClick={onOpen} />
    ) : null;
  }

  return (
    <div className={`group/carousel relative ${className}`} aria-roledescription="carousel" aria-label={alt}>
      <div
        ref={track}
        className="scroll-quiet flex h-full w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
        style={{ scrollbarWidth: "none" }}
        onScroll={(event) => {
          const el = event.currentTarget;
          setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
        }}
      >
        {images.map((src, position) => (
          <div
            key={`${src}-${position}`}
            className="h-full w-full shrink-0 snap-center"
            aria-roledescription="slide"
            aria-label={`${position + 1} of ${images.length}`}
          >
            <img
              src={mediaUrl(src)}
              alt={`${alt} (${position + 1} of ${images.length})`}
              loading="lazy"
              draggable={false}
              className={imgClass}
              onClick={onOpen}
            />
          </div>
        ))}
      </div>

      {index > 0 && (
        <button type="button" className={`${arrow} left-3`} onClick={(event) => go(event, index - 1)} aria-label="Previous photo">
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
      {index < images.length - 1 && (
        <button type="button" className={`${arrow} right-3`} onClick={(event) => go(event, index + 1)} aria-label="Next photo">
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      )}

      <span className="absolute top-3 right-3 rounded-full bg-black/55 px-2 py-0.5 text-xs font-semibold text-white tabular-nums backdrop-blur">
        {index + 1}/{images.length}
      </span>
      <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden="true">
        {images.map((src, position) => (
          <span
            key={`${src}-dot-${position}`}
            className={`h-1.5 rounded-full transition-all duration-200 ${position === index ? "w-4 bg-white" : "w-1.5 bg-white/55"}`}
          />
        ))}
      </div>
    </div>
  );
};

/** Every photo of a post: `images` from the API, or the single `picture` of older posts. */
export const postImages = (post: { images?: string[] | null; picture?: string | null }): string[] =>
  post.images?.length ? post.images : post.picture ? [post.picture] : [];
