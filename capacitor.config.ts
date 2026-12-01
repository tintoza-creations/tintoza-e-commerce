import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.tintoza.owner',
  appName: 'TINTOZA Owner',
  webDir: 'out',
  android: {
    backgroundColor: '#F8F1E6',
    allowMixedContent: true,
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
