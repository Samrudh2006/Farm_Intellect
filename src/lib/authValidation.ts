/**
 * Format checks for the login form.
 *
 * These only cover what can be checked locally, so a mistyped number is
 * caught before a round trip and the reason is shown under the field.
 */

/** Indian mobile numbers: 10 digits, first digit 6-9. Empty means "not entered". */
export function phoneError(value: string): string {
  let digits = value.replace(/\D/g, "");
  // People paste the number with its country code; the field itself shows +91.
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  if (!digits) return "";
  if (digits.length !== 10) return "Enter a 10-digit mobile number";
  if (!/^[6-9]/.test(digits)) return "Indian mobile numbers start with 6, 7, 8 or 9";
  return "";
}

/** Aadhaar numbers are 12 digits. */
export function aadhaarError(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "Enter your 12-digit Aadhaar number";
  if (digits.length !== 12) return `Aadhaar number must be 12 digits, you entered ${digits.length}`;
  return "";
}

/** The passkey is the account password, so it follows the same 4 character floor. */
export function passkeyError(value: string): string {
  if (!value) return "Enter your passkey";
  if (value.length < 4) return "Passkey must be at least 4 characters";
  return "";
}

/** Real email addresses, for the sign-up and sign-in that replaced the Aadhaar field. */
export function emailError(value: string): string {
  const v = value.trim();
  if (!v) return "Enter your email address";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return "Enter a valid email address";
  return "";
}
