import { apiFetch, getApiBaseUrl } from '@src/services/apiBase';

/**
 * Permanently delete the signed-in user's account and everything the server
 * stores for it (App Store Guideline 5.1.1(v)). The caller signs out locally
 * afterwards. History kept on this device is not touched.
 *
 * Resolves on success, including when the account was already gone; throws an
 * Error whose message is fit to show the user otherwise.
 */
export async function deleteAccount(): Promise<void> {
  let res: Response;
  try {
    res = await apiFetch(`${getApiBaseUrl()}/me`, { method: 'DELETE' });
  } catch {
    throw new Error('No connection. Check your network and try again.');
  }

  if (res.status === 204 || res.ok) return;
  if (res.status === 401) {
    throw new Error('Your session has expired. Sign in again, then delete your account.');
  }
  throw new Error("We couldn't delete your account right now. Please try again later.");
}
