import { configure } from 'react-native-shared-container';

/** The sibling apps (App A + App B) that take part in the shared session. */
export const PEER_APP_IDS = [
  'com.technoidentity.shared.container',
  'com.technoidentity.shared.container.two',
];

/** iOS App Group container backing the `shared` scope. */
export const APP_GROUP_ID = 'group.com.technoidentity.shared.container';

let configured: Promise<boolean> | null = null;

/** Register the shared-session peers / App Group. Safe to call more than once. */
export function initSharedSession(): Promise<boolean> {
  if (!configured) {
    configured = configure({
      peerAppIds: PEER_APP_IDS,
      appGroupId: APP_GROUP_ID,
    });
  }
  return configured;
}
