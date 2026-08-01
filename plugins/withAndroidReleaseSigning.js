const { withAppBuildGradle } = require('expo/config-plugins');

// A pasta android/ é inteira regenerada pelo `expo prebuild` (não é
// versionada), então a keystore de produção e a config de assinatura de
// release não podem viver lá dentro — seriam apagadas no próximo prebuild.
// Este plugin reinjeta a leitura de android-signing/release.keystore.properties
// (fora de android/, no .gitignore) toda vez que o build.gradle é gerado.

const PROPERTIES_MARKER = '// [withAndroidReleaseSigning]';

const PROPERTIES_LOADER = `${PROPERTIES_MARKER}
def releaseKeystorePropertiesFile = rootProject.file('../android-signing/release.keystore.properties')
def releaseKeystoreProperties = new Properties()
if (releaseKeystorePropertiesFile.exists()) {
    releaseKeystoreProperties.load(new FileInputStream(releaseKeystorePropertiesFile))
}
`;

const DEBUG_SIGNING_CONFIG = `        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }`;

const RELEASE_SIGNING_CONFIG = `
        release {
            if (releaseKeystoreProperties.getProperty('storeFile')) {
                storeFile rootProject.file('../' + releaseKeystoreProperties.getProperty('storeFile'))
                storePassword releaseKeystoreProperties.getProperty('storePassword')
                keyAlias releaseKeystoreProperties.getProperty('keyAlias')
                keyPassword releaseKeystoreProperties.getProperty('keyPassword')
            }
        }`;

const RELEASE_BUILD_TYPE_ANCHOR = `        release {
            // Caution! In production, you need to generate your own keystore file.
            // see https://reactnative.dev/docs/signed-apk-android.
            signingConfig signingConfigs.debug`;

function withAndroidReleaseSigning(config) {
  return withAppBuildGradle(config, (config) => {
    let contents = config.modResults.contents;

    if (!contents.includes(PROPERTIES_MARKER)) {
      contents = contents.replace(
        'apply plugin: "com.facebook.react"\n',
        `apply plugin: "com.facebook.react"\n\n${PROPERTIES_LOADER}`,
      );
    }

    if (!contents.includes(DEBUG_SIGNING_CONFIG + RELEASE_SIGNING_CONFIG)) {
      contents = contents.replace(DEBUG_SIGNING_CONFIG, DEBUG_SIGNING_CONFIG + RELEASE_SIGNING_CONFIG);
    }

    if (contents.includes(RELEASE_BUILD_TYPE_ANCHOR)) {
      contents = contents.replace(
        RELEASE_BUILD_TYPE_ANCHOR,
        RELEASE_BUILD_TYPE_ANCHOR.replace(
          'signingConfig signingConfigs.debug',
          "signingConfig releaseKeystoreProperties.getProperty('storeFile') ? signingConfigs.release : signingConfigs.debug",
        ),
      );
    } else if (!contents.includes("releaseKeystoreProperties.getProperty('storeFile') ? signingConfigs.release")) {
      throw new Error(
        '[withAndroidReleaseSigning] Não encontrei o bloco padrão de signingConfig do buildType "release" em ' +
        'android/app/build.gradle pra substituir. O template do React Native/Expo pode ter mudado — ajuste o ' +
        'plugin em plugins/withAndroidReleaseSigning.js manualmente.',
      );
    }

    config.modResults.contents = contents;
    return config;
  });
}

module.exports = withAndroidReleaseSigning;
