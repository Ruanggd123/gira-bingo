# Gira Bingo

Sorteador de bingo para celular, com modos de 75 e 90 pedras, animação, painel, últimas pedras chamadas, histórico em ordem e opção de tela cheia. A partida é salva no navegador do aparelho.

O desempate **pedra maior** sorteia duas pedras de um conjunto separado, uma para cada ganhador. O maior número vence. Esse sorteio não consome pedras nem altera a ordem do bingo principal; o resultado do desempate também fica salvo no aparelho.

## Usar

Abra `index.html` diretamente ou publique-o na raiz de um repositório GitHub. Em **Settings → Pages**, escolha **Deploy from a branch**, a branch principal e a pasta **/(root)**. O endereço será `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.

O sorteio usa `crypto.getRandomValues`, embaralhamento Fisher–Yates e rejeição de valores fora da faixa para evitar viés. Cada pedra aparece uma única vez por partida. O GitHub Pages fornece HTTPS, necessário para a API criptográfica em navegadores modernos.

## Testes

```sh
node --test engine.test.mjs
node build.mjs
```

`index.html` já vem pronto. Após alterar CSS ou JavaScript, rode `node build.mjs` para atualizar o arquivo único. Não há dependências externas para instalar.
