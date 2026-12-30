import {useEffect} from 'react';
import {AccessibilityInfo} from 'react-native';

/** Reads the message to screen-reader users each time it changes. */
export function useAnnouncement(message?: string) {
  useEffect(() => {
    if (message) {
      AccessibilityInfo.announceForAccessibility(message);
    }
  }, [message]);
}
