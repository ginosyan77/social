type ImageProps = React.ImgHTMLAttributes<HTMLImageElement>

/**
 * Full URL for a picture stored by the API.
 * Server paths ("/images/x.jpg") get the API base prepended, absolute URLs are returned as is,
 * and an empty value falls back to the default profile picture.
 */
export const mediaUrl = (src?: string | null): string => {
    if (!src || src === 'null' || src === 'undefined') return import.meta.env.VITE_DEFAULT_PIC
    if (/^(https?:)?\/\//.test(src) || src.startsWith('data:') || src.startsWith('blob:')) return src
    return import.meta.env.VITE_BASE + src
}

/** <img> for API pictures: a picture that fails to load is replaced by the default one. */
export const Image: React.FC<ImageProps> = ({src, onError, ...rest}) => {
    return (
        <img
            src={mediaUrl(src)}
            onError={(event) => {
                const fallback = import.meta.env.VITE_DEFAULT_PIC
                const img = event.currentTarget
                if (fallback && img.src !== fallback && !img.dataset.fallback) {
                    img.dataset.fallback = '1'
                    img.src = fallback
                }
                onError?.(event)
            }}
            {...rest}
        />
    )
}
