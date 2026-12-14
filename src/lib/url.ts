/** Prefixes a site-relative path with the deploy base path (`/2p2c`). */
export const withBase = (path = ""): string =>
  `${import.meta.env.BASE_URL.replace(/\/$/, "")}/${path.replace(/^\//, "")}`;
