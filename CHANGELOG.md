# Changelog

Todas as mudanças relevantes deste projeto são documentadas aqui.

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/),
e o projeto segue o [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [1.1.0] - 2026-06-27

### Adicionado

- **Edição de despesas:** edite qualquer despesa arrastando o item para o lado
  (botão **Editar** ao lado de Excluir) ou pelo lápis na tela de detalhes. Valor,
  categoria, cartão, parcelas e divisão são editáveis.
- **Aviso de fechamento de fatura:** notificação no dia em que o cartão fecha,
  com um toque para abrir o app e se organizar (conferir o valor e cobrar quem
  te deve).
- **Nova forma de dividir "Sem você":** o valor total fica com as pessoas
  selecionadas e a sua parte fica zerada — ideal pra quando você só adiantou o
  pagamento.
- **Cor preta para cartões** na criação de cartões.

### Alterado

- **Resumo fiel às faturas:** o card de fatura na tela inicial passou a somar as
  **faturas reais dos cartões** (respeitando o ciclo de fechamento e contando só
  a parcela do mês), batendo com a aba Cartões.
- **Cores e layout:** novos marcadores de cartão e de pessoas nas despesas,
  painel de divisão repaginado, títulos das telas em semibold e a aba
  **Relatórios** movida para o fim da navegação.

### Corrigido

- **Fatura atual do cartão:** o valor passou a considerar o **ciclo de
  fechamento** e a contar apenas **uma parcela** das compras parceladas (antes
  somava o valor cheio).
- **"Você recebe" e "Sua parte" no Resumo:** corrigido o cálculo para respeitar
  a fatura atual e escalar a divisão de compras parceladas pela parcela
  (acabaram os valores negativos).
- **Teclado cobrindo o formulário:** ao criar uma despesa, o teclado deixou de
  cobrir os campos no Android.

[1.1.0]: https://github.com/alvesxdani/get-my-finances/releases/tag/v1.1.0
