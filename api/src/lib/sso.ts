// SSO Authelia (auth.rivierenathan.fr). In "sso" auth mode, nginx asks Authelia before every request and
// forwards the logged-in user in the Remote-User header, always overwriting any client-supplied value.
// The API is only reachable through nginx (published on 127.0.0.1 only), so the header can be trusted.
// No valid header = refused (fail closed).

export type AuthMode = 'password' | 'sso';

export const SSO_HEADER = 'remote-user';
export const DEFAULT_SSO_LOGOUT_URL = 'https://auth.rivierenathan.fr/logout';

export function parseAllowedUsers(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((user) => user.trim())
    .filter(Boolean);
}

/** Allowed SSO user, or null. An empty allow-list accepts any user Authelia let through. */
export function ssoUser(remoteUser: string | null | undefined, allowedUsers: string[]): string | null {
  const user = remoteUser?.trim();
  if (!user) {
    return null;
  }
  if (allowedUsers.length > 0 && !allowedUsers.includes(user)) {
    return null;
  }
  return user;
}
