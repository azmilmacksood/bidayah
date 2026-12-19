import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.alqari.bidayah',
  appName: 'Bidayah',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    minWebViewVersion: 111,
  },
  ios: {
    contentInset: 'never',
    preferredContentMode: 'mobile',
    scrollEnabled: false,
  },
}

export default config
