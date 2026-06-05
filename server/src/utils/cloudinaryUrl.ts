export function withTransform(url: string | null | undefined, transform: string): string {
  if (!url || !url.includes('/upload/')) return url ?? '';
  return url.replace('/upload/', `/upload/${transform}/`);
}

export const feedImage = (url: string) => withTransform(url, 'f_auto,q_auto,w_700,c_limit');
export const thumbImage = (url: string) => withTransform(url, 'f_auto,q_auto,w_400,c_limit');
export const avatarImage = (url: string) => withTransform(url, 'f_auto,q_auto,w_96,h_96,c_fill,g_face');
