// Longest name that still fits on the profile card (settings-profile BR-SET-001).
export const MAX_NAME_LENGTH = 40;

export type DisplayNameCheck = { ok: true; name: string } | { ok: false; error: string };

/**
 * Checks a name typed by the user before it's saved (settings-profile Story_001, BR-SET-001).
 * Spaces at the start and end are removed; what's left must be 1 to 40 characters.
 * Gives the cleaned-up name, or the message to show under the field.
 */
export function checkDisplayName(text: string): DisplayNameCheck {
  const name = text.trim();
  if (name === '') {
    return { ok: false, error: 'Enter a name.' };
  }
  if (name.length > MAX_NAME_LENGTH) {
    return { ok: false, error: `Use at most ${MAX_NAME_LENGTH} characters.` };
  }
  return { ok: true, name };
}
