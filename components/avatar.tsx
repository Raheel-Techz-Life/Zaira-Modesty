/* eslint-disable @next/next/no-img-element */
export default function Avatar({ name, src, size = 36, className = '' }: { name: string; src?: string; size?: number; className?: string }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'Z';
  return src ? (
    <img src={src} alt="" referrerPolicy="no-referrer" width={size} height={size}
      className={`shrink-0 rounded-full object-cover ring-2 ring-white ${className}`} style={{ width: size, height: size }} />
  ) : (
    <span aria-hidden="true" className={`inline-flex shrink-0 items-center justify-center rounded-full bg-clay font-medium text-ivory ring-2 ring-white ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.38 }}>{initials}</span>
  );
}
