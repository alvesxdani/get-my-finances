# Testes das regras do Firestore

`firestore.rules` (na raiz) é a fonte das regras do Cloud Firestore. Estes
testes rodam contra o **emulador local**, com o projeto fictício
`demo-get-my-finances`. Eles nunca falam com o projeto real.

## Como rodar

Pré-requisitos:

- Firebase CLI (`npm i -g firebase-tools`, testado com 15.24);
- Java 21+ no `PATH` (o do Android Studio serve).

```bash
npm run test:rules
```

O script sobe o emulador do Firestore, roda
`jest -c jest.rules.config.js` e desliga o emulador. Com o emulador já
aberto (`firebase emulators:start --only firestore --project demo-get-my-finances`),
dá para rodar só `npx jest -c jest.rules.config.js`.

O `npx jest` padrão ignora esta pasta, porque ela precisa do emulador.

## Publicar

Só com autorização da dona do projeto, e depois de rodar os testes:

```bash
firebase deploy --only firestore:rules --project cadastro-financas
```
