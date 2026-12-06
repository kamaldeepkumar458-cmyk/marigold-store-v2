const FALLBACK =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="#E1E9E4"/><text x="200" y="208" font-family="sans-serif" font-size="20" fill="#7A8B83" text-anchor="middle">No image</text></svg>'
  );

export default function Img({ src, alt = '', ...rest }) {
  return (
    <img
      src={src || FALLBACK}
      alt={alt}
      loading="lazy"
      onError={(e) => {
        e.currentTarget.onerror = null;
        e.currentTarget.src = FALLBACK;
      }}
      {...rest}
    />
  );
}
