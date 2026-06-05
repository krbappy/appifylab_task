import { DEFAULT_AVATAR } from './constants';

interface NamedUser {
  firstName?: string;
  lastName?: string;
  avatarUrl?: string | null;
}

export function fullName(user: NamedUser | null | undefined): string {
  if (!user) return 'Unknown';
  return `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() || 'Unknown';
}

export function avatarOf(user: NamedUser | null | undefined): string {
  return user?.avatarUrl || DEFAULT_AVATAR;
}

export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const secs = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (secs < 45) return 'just now';
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d`;
  return new Date(iso).toLocaleDateString();
}
