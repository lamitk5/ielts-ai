export const AUTH_PAUSED =
  import.meta.env.VITE_PAUSE_AUTH === 'true' ||
  (import.meta.env.VITE_PAUSE_AUTH !== 'false' && import.meta.env.MODE !== 'test')
