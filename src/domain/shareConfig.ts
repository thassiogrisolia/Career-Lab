/** Public Firebase web identifiers, not passwords or service-account keys. Empty disables sharing until an isolated project is configured. */
export const SHARE_PROJECT_ID='';
export const SHARE_API_KEY='';
export const SHARE_CONFIGURED=Boolean(SHARE_PROJECT_ID&&SHARE_API_KEY);
