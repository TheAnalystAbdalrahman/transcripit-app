import { useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';

/**
 * Whether the device currently has usable connectivity.
 *
 * Starts optimistic. NetInfo's first emission can take a moment, and briefly
 * claiming the user is offline before anything has been tried is worse than
 * briefly assuming they are online and surfacing a real request failure.
 *
 * `isInternetReachable` is null while undetermined, which is treated as online
 * for the same reason — being attached to a network with reachability unknown is
 * not grounds for blocking the user.
 */
export function useNetworkStatus(): { isOffline: boolean } {
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    return NetInfo.addEventListener((state) => {
      const offline = state.isConnected === false || state.isInternetReachable === false;
      setIsOffline(offline);
    });
  }, []);

  return { isOffline };
}
