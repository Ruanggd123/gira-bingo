# Gira Bingo

Sorteador de bingo para celular, com modos de 75 e 90 pedras, animação, painel, últimas pedras chamadas, histórico em ordem e opção de tela cheia. A partida é salva no navegador do aparelho.

Na disputa **pedra maior**, cada ganhador puxa uma pedra por toque. Os números são mostrados sem letra e não se repetem. Quando todos jogarem, encerre a disputa para ver quem tirou o maior. A pedra máxima (75 ou 90, conforme o modo) encerra a disputa imediatamente. Esse sorteio usa um conjunto separado e não altera o bingo principal; seu resultado fica salvo no aparelho. Há efeitos sonoros, sem voz.

## Usar

Abra `index.html` diretamente ou publique-o na raiz de um repositório GitHub. Em **Settings → Pages**, escolha **Deploy from a branch**, a branch principal e a pasta **/(root)**. O endereço será `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.

O sorteio usa `crypto.getRandomValues`, embaralhamento Fisher–Yates e rejeição de valores fora da faixa para evitar viés. Cada pedra aparece uma única vez por partida. O GitHub Pages fornece HTTPS, necessário para a API criptográfica em navegadores modernos.

## Testes

```sh
node --test engine.test.mjs
node build.mjs
```

`index.html` já vem pronto. Após alterar CSS ou JavaScript, rode `node build.mjs` para atualizar o arquivo único. Não há dependências externas para instalar.
