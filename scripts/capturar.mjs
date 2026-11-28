// Gera os prints de apresentação do site AZ Tennis.
//
// 1. Lê os dados reais da API abrindo o site publicado (a API só responde ao domínio do site).
// 2. Serve o código LOCAL do site e entrega esses dados às chamadas da API.
// 3. Tira os prints de desktop e celular em prints/.
//
// Uso: node scripts/capturar.mjs --site ../aztennis.com.br

import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (nome, padrao) => {
    const i = process.argv.indexOf(`--${nome}`);
    return i > -1 ? process.argv[i + 1] : padrao;
};

const SITE = path.resolve(arg('site', path.join(RAIZ, '..', 'aztennis.com.br')));
const SAIDA = path.join(RAIZ, 'prints');
const CACHE = path.join(RAIZ, '.cache', 'api');
const SITE_PUBLICADO = 'https://aztennis.com.br/';
const API = { produto: /\/webhook\/.+\/produto$/, categoria: /\/webhook\/.+\/categoria$/ };

const TIPOS = {
    '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
    '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.xml': 'application/xml'
};

const log = (...m) => console.log(new Date().toLocaleTimeString('pt-BR'), '·', ...m);

// ---------- 1. dados da API ----------

async function capturarDadosApi(browser) {
    await mkdir(CACHE, { recursive: true });
    const page = await browser.newPage();
    const recebidos = {};
    const gravacoes = [];
    page.on('response', (r) => {
        const caminho = new URL(r.url()).pathname;
        for (const [nome, re] of Object.entries(API)) {
            if (!re.test(caminho)) continue;
            gravacoes.push(r.text().then(async (corpo) => {
                // a API responde 200 com {"Resposta": "..."} quando recusa a origem
                if (!r.ok() || !corpo.trim().startsWith('[')) return log(`Aviso: resposta inesperada de ${nome}: ${r.status()} ${corpo.slice(0, 80)}`);
                await writeFile(path.join(CACHE, `${nome}.json`), corpo);
                recebidos[nome] = true;
            }).catch((e) => log(`Aviso: falha ao ler ${nome}: ${e.message}`)));
        }
    });
    page.goto(SITE_PUBLICADO, { waitUntil: 'commit', timeout: 60000 }).catch((e) => log('Aviso: o site publicado não abriu:', e.message.split('\n')[0]));
    // segue assim que as duas respostas chegarem (ou após 60s)
    for (let espera = 0; espera < 120 && Object.keys(recebidos).length < Object.keys(API).length; espera++) {
        await new Promise((ok) => setTimeout(ok, 500));
        await Promise.all(gravacoes);
    }
    await page.close();

    const faltando = Object.keys(API).filter((n) => !recebidos[n]);
    if (!faltando.length) return log('Dados da API atualizados a partir de', SITE_PUBLICADO);
    const semCache = faltando.filter((n) => !existsSync(path.join(CACHE, `${n}.json`)));
    if (semCache.length) throw new Error(`Não foi possível ler da API: ${semCache.join(', ')} (e não há cópia salva).`);
    log(`Aviso: usando a última cópia salva de ${faltando.join(', ')}`);
}

// ---------- 2. servidor local do site ----------

function servirSite() {
    const server = createServer(async (req, res) => {
        try {
            let arquivo = decodeURIComponent(new URL(req.url, 'http://x').pathname);
            if (arquivo.endsWith('/')) arquivo += 'index.html';
            const caminho = path.join(SITE, path.normalize(arquivo));
            if (!caminho.startsWith(SITE) || !(await stat(caminho)).isFile()) throw new Error('404');
            res.writeHead(200, { 'Content-Type': TIPOS[path.extname(caminho)] || 'application/octet-stream' });
            res.end(await readFile(caminho));
        } catch {
            res.writeHead(404).end();
        }
    });
    return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

// ---------- 3. prints ----------

async function novaPagina(browser, base, viewport, mobile = false) {
    const context = await browser.newContext({
        // celular em 2x para ficar nítido; desktop em 1x (1440px já basta e o arquivo fica leve)
        viewport, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, locale: 'pt-BR'
    });
    for (const [nome, re] of Object.entries(API)) {
        await context.route((url) => re.test(url.pathname), (r) =>
            r.fulfill({ contentType: 'application/json', path: path.join(CACHE, `${nome}.json`) }));
    }
    await context.route(/chat\.grupoazas|googletagmanager/, (r) => r.abort());
    const page = await context.newPage();
    // fontes (Google) e ícones (jsDelivr) vêm de CDN; se falharem, recarrega para o print não sair sem eles
    for (let tentativa = 1; ; tentativa++) {
        try {
            await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 60000 });
            await page.waitForSelector('.card[data-id]', { timeout: 60000 });
            if (await fontesProntas(page)) break;
            log(`Aviso: fontes/ícones não carregaram (tentativa ${tentativa})`);
        } catch (e) {
            log(`Aviso: a página não carregou (tentativa ${tentativa}): ${e.message.split('\n')[0]}`);
        }
        if (tentativa >= 4) throw new Error('A página não carregou corretamente após 4 tentativas.');
        await page.waitForTimeout(3000);
    }
    // os avisos "Adicionado ao carrinho" cobririam o conteúdo dos prints
    await page.addStyleTag({ content: '.toasts{display:none!important}' });
    return page;
}

async function fontesProntas(page) {
    return page.evaluate(async () => {
        const fontes = ['16px Poppins', '16px "Barlow Condensed"', '16px "bootstrap-icons"'];
        await Promise.all(fontes.map((f) => document.fonts.load(f).catch(() => null)));
        await document.fonts.ready;
        return fontes.every((f) => document.fonts.check(f));
    });
}

// carrega as imagens "lazy" antes do print
async function esperarImagens(page) {
    await page.evaluate(async () => {
        document.querySelectorAll('img[loading="lazy"]').forEach((i) => (i.loading = 'eager'));
        await Promise.all([...document.images].map((i) => (i.complete ? null : new Promise((ok) => {
            i.addEventListener('load', ok, { once: true });
            i.addEventListener('error', ok, { once: true });
            setTimeout(ok, 8000);
        }))));
    });
    await page.waitForTimeout(300);
}

async function print(page, nome, opcoes = {}) {
    await esperarImagens(page);
    await page.screenshot({ path: path.join(SAIDA, `${nome}.png`), ...opcoes });
    log('Print:', `${nome}.png`);
}

// prefere um produto com foto e várias opções; se as fotos externas falharem, usa qualquer um
async function abrirProdutoComFoto(page) {
    const comFoto = page.locator('.card:has(.card-media > img) [data-abrir].card-cta');
    const alvo = (await comFoto.count()) ? comFoto.first() : page.locator('.card [data-abrir].card-cta').first();
    await alvo.click();
    await page.waitForSelector('#produto-modal[open] .modal-media');
    // a foto do modal vem de servidor externo, que às vezes recusa após muitas imagens: tenta de novo
    for (let tentativa = 1; tentativa <= 3; tentativa++) {
        const ok = await page.waitForFunction(() => {
            const img = document.querySelector('#produto-modal .modal-media > img');
            return !img || (img.complete && img.naturalWidth > 0);
        }, null, { timeout: 10000 }).then(() => true, () => false);
        if (ok) break;
        log(`Aviso: foto do produto não carregou (tentativa ${tentativa}), recarregando a imagem`);
        await page.waitForTimeout(2000 * tentativa);
        await page.evaluate((n) => {
            const img = document.querySelector('#produto-modal .modal-media > img');
            if (img) img.src = img.src.replace(/[?#].*$/, '') + `?r=${n}`;
        }, tentativa);
    }
    const tamanho = page.locator('#produto-modal [data-tamanho]:not([disabled])').first();
    if (await tamanho.count()) await tamanho.click();
}

async function adicionarItensAoCarrinho(page) {
    await abrirProdutoComFoto(page);
    await page.click('[data-add-modal]');
    await page.locator('.card [data-add]').first().click();
    await page.waitForTimeout(600); // espera o aviso sumir do caminho
    await page.click('.cart-btn');
    await page.waitForSelector('#carrinho.aberto');
    await page.waitForTimeout(400);
}

async function irPara(page, seletor) {
    await page.locator(seletor).evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await page.waitForTimeout(400);
}

async function main() {
    if (!existsSync(path.join(SITE, 'index.html'))) throw new Error(`Site não encontrado em ${SITE}`);
    await mkdir(SAIDA, { recursive: true });

    const browser = await chromium.launch();
    const server = await servirSite();
    const base = `http://127.0.0.1:${server.address().port}/`;

    try {
        await capturarDadosApi(browser);

        // Desktop
        const D = { width: 1440, height: 900 };
        let p = await novaPagina(browser, base, D);
        await print(p, '01-desktop-inicio');
        await irPara(p, '#produtos');
        await print(p, '02-desktop-catalogo');
        await p.click('.chip[data-categoria="tenis-esportivo"]');
        await p.check('#filtro-promo');
        await irPara(p, '#produtos');
        await print(p, '03-desktop-filtros');
        await p.context().close();

        p = await novaPagina(browser, base, D);
        await irPara(p, '#produtos');
        await abrirProdutoComFoto(p);
        await print(p, '04-desktop-produto');
        await p.keyboard.press('Escape');
        await adicionarItensAoCarrinho(p);
        await print(p, '05-desktop-carrinho');
        await p.context().close();

        p = await novaPagina(browser, base, D);
        await print(p, '06-desktop-pagina-completa', { fullPage: true });
        await p.context().close();

        // Celular
        const M = { width: 390, height: 844 };
        p = await novaPagina(browser, base, M, true);
        await print(p, '07-mobile-inicio');
        await p.click('.menu-toggle');
        await p.waitForTimeout(350);
        await print(p, '08-mobile-menu');
        await p.click('.menu-toggle');
        await irPara(p, '#produtos');
        await print(p, '09-mobile-catalogo');
        await abrirProdutoComFoto(p);
        await p.waitForTimeout(300);
        await print(p, '10-mobile-produto');
        await p.keyboard.press('Escape');
        await adicionarItensAoCarrinho(p);
        await print(p, '11-mobile-carrinho');
        await p.context().close();
    } finally {
        await browser.close();
        server.close();
    }
}

main().catch((e) => {
    console.error('Falha ao gerar os prints:', e.message);
    process.exit(1);
});
