import { readFile, writeFile } from 'node:fs/promises';

const template = await readFile(new URL('./index.template.html', import.meta.url), 'utf8');
const css = await readFile(new URL('./style.css', import.meta.url), 'utf8');
const engine = await readFile(new URL('./engine.js', import.meta.url), 'utf8');
const app = await readFile(new URL('./app.js', import.meta.url), 'utf8');

const output = template
  .replace('<link rel="stylesheet" href="./style.css">', `<style>\n${css}\n</style>`)
  .replace('<script defer src="./engine.js"></script>', `<script>\n${engine}\n</script>`)
  .replace('<script defer src="./app.js"></script>', `<script>\n${app}\n</script>`);

if (output === template || /(?:href="\.\/style\.css"|src="\.\/(?:engine|app)\.js")/.test(output)) {
  throw new Error('Não foi possível embutir todos os arquivos no HTML.');
}
await writeFile(new URL('./index.html', import.meta.url), output);
console.log('index.html pronto para abrir e publicar.');
