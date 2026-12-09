type ImageProps = React.ImgHTMLAttributes<HTMLImageElement>

/**
 * Full URL for a picture stored by the API.
 * Server paths ("/images/x.jpg") get the API base prepended, absolute URLs are returned as is,
 * and an empty value falls back to the default profile picture.
 */
export const mediaUrl = (src?: string | null): string => {
    if (!src) return import.meta.env.VITE_DEFAULT_PIC
    if (/^(https?:)?\/\//.test(src) || src.startsWith('data:') || src.startsWith('blob:')) return src
    return import.meta.env.VITE_BASE + src
}

export const Image: React.FC<ImageProps> = ({src, ...rest}) => {
    return (
        <img
            src={mediaUrl(src)}
            {...rest}
        />
    )
}
