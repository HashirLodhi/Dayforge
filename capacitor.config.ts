import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.dayforge.app',
  appName: 'DAYFORGE',
  webDir: 'dist',
  server: { androidScheme: 'https' },
  plugins: {
    StatusBar: { style: 'LIGHT', backgroundColor: '#101012' },
    SplashScreen: { launchShowDuration: 1200, backgroundColor: '#101012', showSpinner: false },
  },
}

export default config
