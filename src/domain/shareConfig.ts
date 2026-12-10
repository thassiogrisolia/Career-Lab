/** Public Firebase web identifiers, not passwords or service-account keys. Empty disables sharing until an isolated project is configured. */
export const SHARE_PROJECT_ID='career-lab-share';
export const SHARE_API_KEY='AIzaSyDYu5l0MASzOYnedomgKisQRvwA4n9g73E';
export const SHARE_CONFIGURED=Boolean(SHARE_PROJECT_ID&&SHARE_API_KEY);

/** Release enabled by owner after publishing Firestore rules; live security diagnostic remains available. */
export const SHARE_RELEASE_APPROVED=true;
