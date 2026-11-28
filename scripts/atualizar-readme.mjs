// Atualiza o bloco "Última atualização" do README com o commit do site que gerou os prints.
// Uso: node scripts/atualizar-readme.mjs <hash> <data ISO> <mensagem>

import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const README = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'README.md');
const [hash = '', dataIso = '', ...msg] = process.argv.slice(2);

const formatar = (d) => new Date(d).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo', dateStyle: 'long', timeStyle: 'short'
});
const geradoEm = formatar(Date.now());
const commitEm = dataIso ? formatar(dataIso) : '';
const mensagem = msg.join(' ').split('\n')[0].replace(/[<>]/g, '').trim();

const bloco = [
    '<!-- ATUALIZACAO:INICIO -->',
    `Prints gerados em **${geradoEm}**, a partir do commit \`${hash.slice(0, 7)}\` do site${commitEm ? ` (${commitEm})` : ''}${mensagem ? `: _${mensagem}_` : ''}.`,
    '<!-- ATUALIZACAO:FIM -->'
].join('\n');

const atual = await readFile(README, 'utf8');
const novo = atual.replace(/<!-- ATUALIZACAO:INICIO -->[\s\S]*?<!-- ATUALIZACAO:FIM -->/, bloco);
if (novo === atual && !atual.includes(bloco)) throw new Error('Marcadores ATUALIZACAO não encontrados no README.');
await writeFile(README, novo);
