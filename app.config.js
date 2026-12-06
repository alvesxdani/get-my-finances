// Config dinâmica para permitir injetar o google-services.json via env var do
// EAS (arquivo fora do git). Em build local, cai no arquivo local.
const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || '311587292616-kdoasaioo8pu01ui43lel8o3sq28f0p2.apps.googleusercontent.com';
const iosUrlScheme = `com.googleusercontent.apps.${iosClientId.split('.')[0]}`;

export default {
  expo: {
    name: 'Get My Finances',
    slug: 'get-my-finances',
    version: '1.1.0',
    orientation: 'portrait',
    icon: './assets/icons/icon.png',
    scheme: 'getmyfinances',
    userInterfaceStyle: 'automatic',
    ios: {
      icon: './assets/icons/icon.png',
      bundleIdentifier: 'com.alvesxdani.getmyfinances',
    },
    android: {
      adaptiveIcon: {
        backgroundColor: '#5145CD',
        foregroundImage: './assets/icons/adaptive-foreground.png',
      },
      predictiveBackGestureEnabled: false,
      // Dados financeiros: sem backup automático/adb backup do AsyncStorage
      // (sessão do Firebase e cache do Firestore).
      allowBackup: false,
      // Permissão de overlay herdada das libs de debug; o app não usa.
      blockedPermissions: ['android.permission.SYSTEM_ALERT_WINDOW'],
      package: 'com.alvesxdani.getmyfinances',
      googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? './google-services.json',
    },
    web: {
      output: 'static',
      favicon: './assets/icons/favicon.png',
    },
    plugins: [
      'expo-router',
      [
        '@react-native-google-signin/google-signin',
        {
          iosUrlScheme,
        },
      ],
      'expo-notifications',
      [
        'expo-splash-screen',
        {
          backgroundColor: '#5145CD',
          image: './assets/images/splash-icon.png',
          imageWidth: 120,
          android: {
            image: './assets/images/splash-icon.png',
            imageWidth: 120,
          },
        },
      ],
      'expo-sharing',
      './plugins/withAndroidReleaseSigning',
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: true,
    },
    extra: {
      router: {},
      eas: {
        projectId: 'd31c6a39-968a-4d40-b04b-09d082544176',
      },
    },
    owner: 'alvesxdani',
  },
};
