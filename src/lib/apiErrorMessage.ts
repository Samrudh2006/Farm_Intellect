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

  if (status === undefined || status === 0) {
    return `${what} is unavailable right now: this browser could not reach the service. Nothing was sent, so nothing changed.`;
  }
  if (status === 404 || status >= 500) {
    return `${what} is unavailable on this deployment: the service is not answering, so nothing was loaded or changed.`;
  }
  if (status === 401 || status === 403) {
    return `${what} needs you to sign in again.`;
  }
  if (status === 429) {
    return `${what} is being asked for too often right now. Wait a moment and try again.`;
  }
  const message = (error as { message?: unknown })?.message;
  return typeof message === "string" && message.trim() ? message : `${what} could not be completed.`;
}
