# Site — Tropa dos Manda Chuva

Site estático, sem dependências externas, sem CDN, sem build e sem rastreamento, para centralizar os canais oficiais da Tropa dos Manda Chuva (Instagram `@famosinhoescalado9` e TikTok `@famosinhoescalado`), publicar artigos e oferecer ferramentas simples. Tema escuro com dourado `#f5c451` e verde-água `#35d0ba`, tipografia Arial Black nos títulos — e tema claro alternativo, alternável pelo botão no cabeçalho.

O site é uma marca de **conteúdo/entretenimento**. Não há página, promessa, calculadora ou mecânica de investimento, rifa, sorteio, participação em lucro, rendimento, cotas ou plataforma financeira.

## Estrutura

```
social-ops/site/
├── index.html          início: hero, pilares, últimos artigos, vídeos, canais e transparência
├── conteudo.html       listagem de artigos com filtro por categoria e busca
├── videos.html         galeria de reels 9:16 em player nativo (preload none)
├── ferramentas.html    calculadora de meta de poupança pessoal + checklist de entrevista
├── gerador.html        gerador local de roteiro para Reels/TikTok
├── marca.html          identidade visual: logos, paleta, regras e downloads
├── brand/              logos SVG originais (mark, mono, horizontal, animado)
├── artigos/
│   ├── 5-sinais-de-que-a-sua-tropa-e-das-boas.html
│   ├── primeiro-emprego-7-habitos-que-fazem-diferenca.html
│   └── como-pedir-aumento-sem-travar.html
├── media/              reels MP4 e capas JPG servidos pelo próprio site
├── styles.css          visual responsivo e acessível (temas escuro e claro)
├── config.js           links e textos editáveis (único arquivo de configuração)
├── app.js              tema, ano automático, links do config, menu mobile e service worker
├── conteudo.js         filtro por categoria e busca client-side da listagem
├── ferramentas.js      calculadora de poupança e checklist interativo
├── gerador.js          lógica client-side do gerador de roteiro
├── manifest.webmanifest / icon.svg / sw.js   PWA (cache versionado em sw.js)
├── sitemap.xml / robots.txt / feed.xml       SEO e RSS dos artigos
└── README.md
```

## Editar links (config.js)

Abra `config.js` e altere apenas os valores. As chaves são:

- `instagram` / `instagramHandle`: URL e @ do Instagram
- `tiktok` / `tiktokHandle`: URL e @ do TikTok
- `affiliate`: URL do link de afiliado. Se ficar `""` (ou não for uma URL `http(s)` válida), o cartão de parceiro **não aparece**. Se for uma URL válida, o cartão aparece automaticamente com `rel="noopener sponsored"`
- `affiliateTag`, `affiliateLabel`, `affiliateDesc`: textos exibidos no cartão de parceiro

## Tema claro/escuro

- O botão no cabeçalho alterna entre os temas e salva a escolha em `localStorage` (chave `tmc-theme`).
- No primeiro acesso, o tema segue `prefers-color-scheme` do sistema.
- Um script mínimo no `<head>` de cada página aplica o tema antes do CSS, para não haver flash de tema errado.

## PWA

- `manifest.webmanifest` + `icon.svg` permitem instalar o site como app.
- `sw.js` faz cache simples (ver `CACHE_NAME = "tmc-v2"` no arquivo; ao publicar uma versão nova, suba para `tmc-v3` etc.).
- O registro do service worker está em `app.js`, com degradação segura: se o navegador não suportar ou o registro falhar, o site funciona normalmente.
- Service worker só funciona servido por `http://` (localhost) ou `https://` — abrir os arquivos com `file://` não cacheia, mas o site continua navegável.

## Artigos e páginas novas

- Para publicar um artigo novo: crie o arquivo em `artigos/`, copie o cabeçalho padrão de um artigo existente (SEO, JSON-LD, tema), e adicione o cartão em `conteudo.html` (com `data-category` e `data-search`), na seção "Últimos artigos" do `index.html`, no `feed.xml` e no `sitemap.xml`. Adicione também a URL em `PRECACHE_URLS` no `sw.js` e suba a versão do cache.
- Categorias usadas no filtro: `carreira`, `comportamento` e `humor`. Para uma categoria nova, basta usar o novo valor em `data-category` no cartão e criar o botão com `data-filter-btn` correspondente em `conteudo.html`.

## Ferramentas

- **Calculadora de meta de poupança** (`ferramentas.html`): recebe valor alvo, valor já guardado e número de meses, e mostra quanto guardar por mês (`(alvo − já guardado) ÷ meses`). É apenas planejamento pessoal: não inclui rendimentos nem é recomendação de investimento — o aviso está na própria página.
- **Checklist de entrevista**: itens marcáveis, com barra de progresso; o estado fica só no navegador do visitante (`localStorage`, chave `tmc-interview-checklist`).

## Vídeos e gerador de roteiro

- **`videos.html`**: reúne os reels do projeto (9:16, H.264, 200–500 KB) com player nativo, `poster`, `preload="none"` e link para baixar o MP4. Os arquivos ficam em `media/`.
- **`gerador.html` + `gerador.js`**: ferramenta local que combina tema, formato (POV, lista, tese, antes/depois), objetivo e tom para montar gancho, cena 2, CTA, legenda e hashtags. Roda 100% no navegador, sem backend; a saída usa `textContent` (nunca `innerHTML`) e permite copiar ou baixar `.txt`.
- **`video-engine/reelgen.py`** (fora da pasta do site): pipeline local que gera novos reels a partir de um JSON de cenas (HTML/CSS + Chrome headless + ffmpeg), sem API paga de imagem/vídeo. Veja `../video-engine/README.md`.

## Marca e logos

- `brand/logo-mark.svg`: símbolo principal (M dourado, joia verde-água e base firme).
- `brand/logo-mark-mono.svg`: uma cor para impressão.
- `brand/logo-horizontal-light.svg` / `logo-horizontal-dark.svg`: assinatura horizontal para fundo claro/escuro.
- `brand/logo-animated.svg`: versão animada com `prefers-reduced-motion`.
- `icon.svg` usa o símbolo principal como favicon e ícone PWA.
- `marca.html` documenta paleta, tipografia, regras de uso e links de download.
- Os logos são originais do projeto; não há uso de logo de terceiro como parceria/endosso.

## Landing de Bet (BBB5) — index.html

A home do site agora e a landing de CTA da plataforma BBB5 (link de afiliado no config.js):
- `index.html` + `bet.css` + `bet.js` + `slot3d.js` (Three.js vendorizado em `vendor/`): hero com slot 3D em WebGL (3 carreteis procedurais, moedas e notas caindo), botao "Girar demo", CTA em todos os pontos.
- `assets/games/`: miniaturas oficiais das provedoras (Pragmatic Play, Play'n GO) + logos (Pragmatic Play, PG Soft).
- `assets/bbb/`: marca visual da BBB5 usada como arte de afiliado (icone e banner promocional).
- Grid de 21 jogos com filtro (View Transitions com escopo), bento de vantagens, passos, FAQ com popover de bonus, CTA fixo mobile, barra de progresso de scroll, animacoes scroll-driven, `@property`, `sibling-index()`, `corner-shape`, `text-box`, `::details-content`, anchor positioning, speculation rules e `@view-transition`.
- A home antiga de conteudo foi preservada em `tropa.html`.

## SEO

- Cada página tem `title`, `description`, Open Graph/Twitter próprios, canonical relativo (`./...`), JSON-LD apropriado (WebSite, ItemList, WebPage, Article) e link para o `feed.xml`.
- `sitemap.xml` lista as páginas; `robots.txt` permite tudo (adicione a linha `Sitemap:` com a URL absoluta quando houver domínio final).

## Testar localmente

```bash
cd ~/social-ops/site
python3 -m http.server 8099
# abra http://127.0.0.1:8099/
```

Confira manualmente: alternância de tema (recarregue e veja se persiste), menu mobile (largura < 860px), filtro/busca em `conteudo.html`, cálculo e mensagens de erro em `ferramentas.html`, e o cartão de afiliado oculto enquanto `affiliate` estiver vazio.

Validação rápida por terminal:

```bash
node --check app.js && node --check conteudo.js && node --check ferramentas.js
python3 -c "import xml.dom.minidom; xml.dom.minidom.parse('sitemap.xml'); xml.dom.minidom.parse('feed.xml'); print('XML OK')"
```

## Publicar

- **here.now**: sirva esta pasta com `index.html` na raiz (é a estrutura atual) e publique a pasta `site/`.
- **Cloudflare Pages**: criar projeto, apontar para a pasta do site, deploy.
- **Netlify Drop**: arrastar a pasta `site/` para o painel.
- **GitHub Pages**: subir os arquivos em um repositório e ativar Pages na branch principal.

Não inclua servidor, banco de dados nem dependências: qualquer hospedagem estática serve.

## Regras editoriais embutidas

- Sem promessa de ganho, rentabilidade ou resultado financeiro.
- A seção de transparência (presente em todas as páginas) avisa que links de parceiro/afiliado podem gerar comissão sem custo extra para quem clica.
- O texto não afirma que o projeto é instituição financeira nem faz recomendação de investimento — investimentos envolvem risco, incluindo perda do capital.
- Nenhum nome, foto ou conteúdo de terceiros é usado; artigos são textos originais da marca.
- Para promoções com prêmio (rifa/sorteio), publique um regulamento à parte e somente depois da autorização exigida (no Brasil, SPA/MF conforme o caso).

## Atualizacao v3 — hero em video + gateway

- A demo WebGL foi substituida por um video de fundo em loop perfeito gerado por codigo (Three.js -> frames -> ffmpeg): `assets/video/hero-loop.mp4` (1280x720, 8 s, 24 fps, H.264) com poster `hero-poster.jpg`. Rodas, moedas e notas com loop sem corte.
- Painel glass "Gateway da Tropa" no hero: explica que o clique leva direto para a BBB5 e que o projeto recebe comissao de indicacao.
- Logo do cabecalho agora e link afiliado (`data-cta`), assim como todos os CTAs.
- Faixa de confianca (link rastreado, publicidade identificada, 18+, nunca pedimos dados, jogo responsavel) e secao "A gente e o caminho" (hub).
- Novos jogos oficiais Play'n GO (Rich Wilde Tome of Dead, Myth of Dead, Book of Dead Go Collect, Fate of Dead Blitzways) e logo real da PG Soft.
- O script `slot3d.js` foi removido (nao e mais carregado). `_render.html` (laboratorio de render) ficou fora do deploy.
