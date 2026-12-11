/**
 * Turn a failed API call into a sentence that names what is actually wrong.
 *
 * "Request failed" and "Something went wrong" leave the farmer guessing whether
 * their input was bad. A 5xx or a connection that never landed means the service
 * on this deployment is not answering, and the message should say exactly that.
 */
export function describeApiFailure(error: unknown, what: string): string {
  const status = typeof (error as { status?: unknown })?.status === "number"
    ? (error as { status: number }).status
    : undefined;
  const hadSession = (error as { hadSession?: unknown })?.hadSession === true;

  if (status === undefined || status === 0) {
    return `${what} is unavailable right now: this browser could not reach the service. Nothing was sent, so nothing changed.`;
  }
  if (status === 404) {
    return `${what} is not available on this deployment. Nothing was loaded or changed.`;
  }
  if (status >= 500) {
    // A server fault is not the farmer's fault, and it is not something signing
    // in again would fix. Say which side failed.
    return `${what} could not be completed because the server failed to answer. Nothing was changed. Try again in a moment.`;
  }
  if (status === 401 || status === 403) {
    // A 401 on a request that carried a session is the server refusing a
    // session the browser still holds, which is a server problem, not a
    // sign-in prompt. Only ask for a sign-in when there was no session.
    if (hadSession) {
      return `${what} could not verify this session on the server. You are still signed in here, and nothing was changed.`;
    }
    return `${what} needs you to sign in again.`;
  }
  if (status === 429) {
    return `${what} is being asked for too often right now. Wait a moment and try again.`;
  }
  const message = (error as { message?: unknown })?.message;
  return typeof message === "string" && message.trim() ? message : `${what} could not be completed.`;
}
