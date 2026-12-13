import { useState } from 'react';

const ACCENT_STYLES = {
  terracotta: { bg: '#1B1514', bar: '#E05A3A', text: '#F4ECE8' },
  sage: { bg: '#141B18', bar: '#3D7A5A', text: '#E6F1EC' },
  cobalt: { bg: '#14171F', bar: '#3B68B8', text: '#E7EEF9' },
  ochre: { bg: '#1C1913', bar: '#C78A28', text: '#F5EFE2' },
};

export default function ProductCover({
  coverUrl,
  title = '',
  format = 'FILE',
  accent = 'terracotta',
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const theme = ACCENT_STYLES[accent] || ACCENT_STYLES.terracotta;
  const showImage = Boolean(coverUrl) && !imgFailed;

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none"
      style={{ backgroundColor: theme.bg }}
    >
      {showImage ? (
        <img
          src={coverUrl}
          alt={title}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      ) : (
        <div className="w-full h-full p-4 flex flex-col justify-between border-b border-white/5">
          <div
            className="w-8 h-1"
            style={{ backgroundColor: theme.bar }}
          />
          <div
            className="font-mono text-xs leading-snug line-clamp-2 opacity-80 pr-4"
            style={{ color: theme.text }}
          >
            {title || 'DIGITAL ASSET'}
          </div>
        </div>
      )}

      {/* Format Badge */}
      <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 text-[10px] font-mono font-medium tracking-wider bg-[#0D0D0F]/90 text-zinc-100 border border-zinc-700">
        {format}
      </span>
    </div>
  );
}