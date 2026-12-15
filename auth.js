import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';

// This static gate hides surprises only. Public files remain accessible.
// Replace with the lowercase SHA-256 hex of the trimmed UTF-8 password, then rebuild.
const expected = '27922830030fe07d34f82aa715eea049ccf61448081b3be72977ec3c55e3e405';
const key = 'birthday-paper-unlocked-v1';

export function isUnlocked() {
  try {
    return sessionStorage.getItem(key) === expected;
  } catch {
    return false;
  }
}

export function unlock(password) {
  const digest = bytesToHex(sha256(new TextEncoder().encode(password.trim())));
  if (digest !== expected) return false;
  try {
    sessionStorage.setItem(key, digest);
  } catch {
    // The current page can still open if the browser blocks storage.
  }
  return true;
}
