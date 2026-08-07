import { Stack } from 'expo-router';

/**
 * Auth screens are presented modally over the app rather than replacing it.
 *
 * Signing in is optional — the YouTube reader is free and anonymous — so these
 * are somewhere a user chooses to go and can always back out of, not a wall in
 * front of the product.
 */
export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false, presentation: 'modal' }} />;
}
