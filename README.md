# Get My Finances

App móvel (Android/iOS) para controlar despesas de cartão de crédito, dividir
contas com outras pessoas e acompanhar a fatura de cada cartão pelo ciclo real
de fechamento — sem depender de planilha.

## Funcionalidades

- **Resumo**: visão geral das faturas abertas de todos os cartões, quanto cada
  pessoa te deve e quanto sobra pra você pagar.
- **Despesas**: cadastro de despesas com categoria, cartão, parcelamento e
  divisão entre pessoas. Filtro por fatura (respeitando o dia de fechamento de
  cada cartão) e por pessoa, com edição e exclusão via swipe.
- **Cartões**: cadastro de cartões (dia de fechamento, vencimento e limite) com
  o total da fatura aberta calculado pelo ciclo real, incluindo apenas a
  parcela do mês em compras parceladas. Notificação no dia do fechamento.
- **Pessoas**: cadastro de quem participa das divisões de despesa.
- **Relatórios**: exportação em PDF (fatura atual, tudo ou o filtro aplicado em
  Despesas), com detalhamento de divisão por pessoa.
- **Login com Google** via Firebase Authentication; dados sincronizados no
  Firestore por usuário.

## Tecnologias

- [React Native](https://reactnative.dev/) + [Expo](https://docs.expo.dev/) (SDK 56) — [Expo Router](https://docs.expo.dev/router/introduction/) para navegação por arquivos
- [TypeScript](https://www.typescriptlang.org/)
- [Firebase](https://firebase.google.com/) (Authentication + Firestore) para autenticação e persistência de dados
- [NativeWind](https://www.nativewind.dev/) (Tailwind CSS para React Native) + [React Native Paper](https://reactnativepaper.com/)
- [React Native Reanimated](https://docs.swmansion.com/react-native-reanimated/) e [Gesture Handler](https://docs.swmansion.com/react-native-gesture-handler/) para animações e gestos (swipe nas despesas)
- [Zustand](https://zustand-demo.pmnd.rs/) para estado global
- [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/) para formulários e validação
- [date-fns](https://date-fns.org/) para manipulação de datas
- [Jest](https://jestjs.io/) + [Testing Library](https://testing-library.com/) para testes
- [EAS](https://docs.expo.dev/eas/) para build e distribuição

## Estrutura do projeto

```
src/
  app/                 # Rotas (Expo Router): tabs, login, layouts
  features/            # Um diretório por domínio (auth, cards, expenses,
                        # dashboard, people, reports), cada um com seus
                        # components, hooks, utils e testes
  shared/               # Código compartilhado: tipos, contexto de dados,
                        # serviços (Firebase/Firestore), componentes de UI
```

## Como rodar

### Pré-requisitos

- [Node.js](https://nodejs.org/) 20+
- [Xcode](https://developer.apple.com/xcode/) (para iOS) e/ou [Android Studio](https://developer.android.com/studio) (para Android) configurados
- Um projeto [Firebase](https://console.firebase.google.com/) com Authentication (Google) e Firestore habilitados

### Configuração

1. Instale as dependências:

   ```bash
   npm install
   ```

2. Copie `.env.example` para `.env` e preencha as credenciais do Firebase e do
   Google Sign-In:

   ```bash
   cp .env.example .env
   ```

3. Coloque o `google-services.json` (Android) na raiz do projeto — ou aponte a
   variável `GOOGLE_SERVICES_JSON` pra ele (usado em builds no EAS, onde o
   arquivo não fica versionado).

### Rodando o app

```bash
npm run android   # build + roda no Android (emulador ou dispositivo)
npm run ios       # build + roda no iOS (simulador ou dispositivo)
npm run web       # roda no navegador
npm start         # inicia o Metro bundler (Expo Go / dev client já instalado)
```

### Testes e lint

```bash
npx jest          # roda a suíte de testes (Jest)
npm run lint      # roda o ESLint (expo lint)
```

## Build e distribuição

Builds de desenvolvimento e preview são feitos via [EAS Build](https://docs.expo.dev/build/introduction/) (configuração em `eas.json`).

### Build de produção 100% local (Android)

O app também builda e assina localmente, sem depender do EAS. A assinatura de
release usa uma keystore própria em `android-signing/` (fora de `android/`,
que é sempre regenerada pelo `expo prebuild` — por isso a keystore fica fora
dela). O plugin [plugins/withAndroidReleaseSigning.js](plugins/withAndroidReleaseSigning.js)
reinjeta essa configuração no `build.gradle` a cada prebuild.

1. Gere a keystore (só precisa fazer isso **uma vez**; guarde o arquivo e as
   senhas em backup seguro — perdê-los impede atualizar o app publicado sob a
   mesma ficha na Play Store):

   ```bash
   mkdir -p android-signing
   keytool -genkeypair -v -storetype JKS -keystore android-signing/release.keystore \
     -alias getmyfinances-release -keyalg RSA -keysize 2048 -validity 10000
   ```

   Crie `android-signing/release.keystore.properties` com as senhas escolhidas:

   ```
   storeFile=android-signing/release.keystore
   storePassword=<senha da keystore>
   keyAlias=getmyfinances-release
   keyPassword=<senha da chave>
   ```

2. Gere os arquivos nativos e builde:

   ```bash
   npx expo prebuild --platform android
   echo "sdk.dir=$ANDROID_HOME" > android/local.properties   # se ainda não existir
   cd android
   ./gradlew bundleRelease   # gera o .aab (Play Store), em app/build/outputs/bundle/release/
   ./gradlew assembleRelease # gera o .apk (instalação direta), em app/build/outputs/apk/release/
   ```

Sem a keystore configurada, o build de release cai automaticamente para a
assinatura de debug (não serve pra publicar, mas não quebra o build).
