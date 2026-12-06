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

// Sem a keystore, o buildType release cairia na chave de debug (senha pública
// "android") e geraria um APK/AAB "de produção" assinado com ela. Falha o build
// de release nesse caso. No EAS Build (EAS_BUILD=true) a assinatura é injetada
// pelo próprio EAS, então a checagem é ignorada.
const GUARD_MARKER = '// [withAndroidReleaseSigning:guard]';

const RELEASE_GUARD = `${GUARD_MARKER}
def isReleaseBuildRequested = gradle.startParameter.taskNames.any { it.toLowerCase().contains('release') }
if (isReleaseBuildRequested && !releaseKeystoreProperties.getProperty('storeFile') && System.getenv('EAS_BUILD') == null) {
    throw new GradleException('Build de release sem keystore: crie android-signing/release.keystore.properties (storeFile, storePassword, keyAlias, keyPassword). Recusando assinar com a chave de debug.')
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

function applyReleaseSigning(contents) {
    if (!contents.includes(PROPERTIES_MARKER)) {
      contents = contents.replace(
        'apply plugin: "com.facebook.react"\n',
        `apply plugin: "com.facebook.react"\n\n${PROPERTIES_LOADER}`,
      );
    }

    if (!contents.includes(GUARD_MARKER)) {
      const loaderEnd = contents.indexOf('releaseKeystoreProperties.load(new FileInputStream(releaseKeystorePropertiesFile))\n}\n');
      if (loaderEnd === -1) {
        throw new Error('[withAndroidReleaseSigning] Loader de propriedades não encontrado para inserir a checagem de release.');
      }
      const insertAt = loaderEnd + 'releaseKeystoreProperties.load(new FileInputStream(releaseKeystorePropertiesFile))\n}\n'.length;
      contents = contents.slice(0, insertAt) + RELEASE_GUARD + contents.slice(insertAt);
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

    return contents;
}

function withAndroidReleaseSigning(config) {
  return withAppBuildGradle(config, (config) => {
    config.modResults.contents = applyReleaseSigning(config.modResults.contents);
    return config;
  });
}

module.exports = withAndroidReleaseSigning;
module.exports.applyReleaseSigning = applyReleaseSigning;
