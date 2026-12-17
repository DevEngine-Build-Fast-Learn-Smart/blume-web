/** The site may live under a folder, such as /blume-web/ on GitHub Pages. */
export const base = import.meta.env.BASE_URL.replace(/\/$/, '');
/** Turns "/art/x.svg" into an address that works wherever the site lives. */
export const withBase = (path: string) => (path.startsWith('/') && !path.startsWith('//') ? base + path : path);
