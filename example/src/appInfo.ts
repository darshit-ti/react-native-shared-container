import { appId } from 'react-native-shared-container';

/** Maps each known bundle id / applicationId to a friendly label shown in the UI. */
const APP_LABELS: Record<string, string> = {
  'com.technoidentity.shared.container': 'App A',
  'com.technoidentity.shared.container.two': 'App B',
};

const APP_ACCENTS: Record<string, string> = {
  'com.technoidentity.shared.container': '#1877F2', // Facebook blue
  'com.technoidentity.shared.container.two': '#C13584', // Instagram magenta
};

export const APP_ID = appId;
export const APP_LABEL = APP_LABELS[appId] ?? 'This App';
export const APP_ACCENT = APP_ACCENTS[appId] ?? '#1877F2';
