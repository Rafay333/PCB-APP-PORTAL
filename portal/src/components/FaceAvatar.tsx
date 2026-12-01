import { resolveUploadUrl } from '../utils/uploadUrl';

type Props = {
  name: string;
  photoUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
};

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? '').join('');
}

export function FaceAvatar({ name, photoUrl, size = 'md' }: Props) {
  const src = resolveUploadUrl(photoUrl);
  if (src) {
    return <img className={`face-avatar face-avatar-${size}`} src={src} alt="" />;
  }
  return (
    <div className={`face-avatar face-avatar-${size} face-avatar-fallback`} aria-hidden>
      {initials(name)}
    </div>
  );
}
