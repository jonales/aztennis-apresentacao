<p align="center">
  <img src="prints/01-desktop-inicio.png" alt="Página inicial do site AZ Tennis" width="100%">
</p>

# AZ Tennis: loja online

Vitrine da **AZ Tennis**, loja de tênis, chinelos, meias e mochilas originais em Águas Lindas de Goiás (GO).
O cliente escolhe os produtos no site e fecha o pedido pelo WhatsApp, com a lista de itens, as variações e o total já escritos na mensagem.

**Site:** [aztennis.com.br](https://aztennis.com.br)

<!-- ATUALIZACAO:INICIO -->
Prints gerados em **27 de novembro de 2026 às 23:24**, a partir do commit `7e4c95f` do site (27 de novembro de 2026 às 23:23): _Atualiza o repositório de apresentação a cada commit na main_.
<!-- ATUALIZACAO:FIM -->

## Como o cliente compra

1. Navega pelas categorias ou busca por nome, marca ou cor.
2. Abre o produto e escolhe cor e tamanho. Só aparecem as combinações que existem em estoque.
3. Adiciona ao carrinho, ajusta as quantidades e toca em **Finalizar pelo WhatsApp**.
4. A conversa abre com o pedido pronto. Frete e pagamento (PIX, cartão ou dinheiro) são combinados ali.

## Telas

### Computador

| Catálogo | Filtros |
|---|---|
| ![Catálogo de produtos](prints/02-desktop-catalogo.png) | ![Filtro por categoria e promoção](prints/03-desktop-filtros.png) |
| **Produto com cor e tamanho** | **Carrinho** |
| ![Detalhe do produto](prints/04-desktop-produto.png) | ![Carrinho lateral](prints/05-desktop-carrinho.png) |

<details>
<summary>Página inteira</summary>

![Página completa no computador](prints/06-desktop-pagina-completa.png)

</details>

### Celular

| Início | Menu | Catálogo | Produto | Carrinho |
|---|---|---|---|---|
| ![Início no celular](prints/07-mobile-inicio.png) | ![Menu no celular](prints/08-mobile-menu.png) | ![Catálogo no celular](prints/09-mobile-catalogo.png) | ![Produto no celular](prints/10-mobile-produto.png) | ![Carrinho no celular](prints/11-mobile-carrinho.png) |

## O que o site faz

- **Catálogo ligado ao estoque.** Os produtos, preços e variações vêm direto do sistema da loja. Nada é cadastrado à mão no site.
- **Busca e filtros.** Categoria, marca, promoção e ordenação por preço ou nome. A busca ignora acentos.
- **Promoções destacadas.** O selo mostra o percentual de desconto e o preço antigo aparece riscado.
- **Aviso de estoque baixo.** Quando restam até 3 unidades, o produto avisa.
- **Carrinho salvo no aparelho.** O cliente pode fechar o site e voltar depois sem perder os itens.
- **Feito para o celular.** Grade de 2 colunas, menu compacto e detalhe do produto abrindo de baixo para cima.
- **Identidade visual da marca.** Cores e tipografia seguem o manual de identidade da AZ Tennis.

## Tecnologia

HTML, CSS e JavaScript puros, sem framework e sem etapa de build. Os dados vêm de dois webhooks do sistema da loja (produtos e categorias), que só respondem ao domínio do site.

---

## Manutenção deste repositório

Os prints e o bloco "Prints gerados em..." no topo são atualizados sozinhos sempre que há um commit na branch `main` do repositório do site (`aztennis.com.br`).

**Como funciona:** um hook de git no repositório do site chama `scripts/atualizar.sh` em segundo plano. O script:

1. abre o site publicado para ler os dados atuais da API;
2. sobe o código local do site, já com o commit novo, e entrega esses dados a ele;
3. tira os prints com Playwright (computador 1440×900 e celular 390×844);
4. atualiza este README, faz commit e push.

**Ativar o hook** (uma vez por máquina, dentro da pasta do site):

```bash
git config core.hooksPath .githooks
```

O repositório de apresentação precisa estar ao lado do site (`../aztennis-apresentacao`). Se estiver em outro lugar:

```bash
git config apresentacao.caminho /caminho/para/aztennis-apresentacao
```

**Rodar à mão:** `bash scripts/atualizar.sh ../aztennis.com.br`
**Pular uma vez:** `AZ_SEM_APRESENTACAO=1 git commit ...`
**Log da última execução:** `.logs/ultima-execucao.log`
