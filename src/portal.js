// Which game portal this copy of the game runs on, if any ('' on our own sites). The portal's
// package (tools/portal.mjs) sets window.DW_PORTAL in its index.html. On a portal the game keeps to
// the portal's rules: no links out of the game (the home button, the website's dashboard, the
// address in shared results), no sign-in of our own (accounts and the cloud save), and none of our
// own statistics or online boards (the portal measures play itself).
export const PORTAL = typeof window !== 'undefined' && typeof window.DW_PORTAL === 'string' ? window.DW_PORTAL : '';
