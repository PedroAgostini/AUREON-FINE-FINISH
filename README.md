<p align="center">
  <img src="assets/brand/logo-gold.webp" alt="Aureon Fine Finish Co." width="150">
</p>

<h1 align="center">Aureon Fine Finish Co.</h1>

<p align="center">
  Site one-page da Aureon, empresa de pintura residencial e comercial em Massachusetts.<br>
  Feito para converter tráfego orgânico em pedidos de orçamento.
</p>

<p align="center">
  <a href="https://aureon.escolats.com.br"><strong>aureon.escolats.com.br</strong></a>
  &nbsp;·&nbsp;
  <a href="https://aureon.escolats.com.br/redirect">Cartão de visitas</a>
</p>

<p align="center">
  <img alt="HTML" src="https://img.shields.io/badge/HTML-E34F26?style=flat-square&logo=html5&logoColor=white">
  <img alt="CSS" src="https://img.shields.io/badge/CSS-1572B6?style=flat-square&logo=css3&logoColor=white">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=111">
  <img alt="Sem build" src="https://img.shields.io/badge/build-nenhum-E2B23C?style=flat-square">
  <img alt="Apache" src="https://img.shields.io/badge/servidor-Apache-060B16?style=flat-square&logo=apache">
</p>

<p align="center">
  <img src="assets/brand/og-image.jpg" alt="Prévia do site da Aureon Fine Finish Co." width="820">
</p>

---

## Visão geral

HTML, CSS e JavaScript puros. Sem framework, sem dependências de npm, sem etapa de build. Basta subir a pasta num servidor Apache.

| | |
|---|---|
| **Cliente** | Aureon Fine Finish Co. · pintura e acabamentos desde 2001 |
| **Região** | Grande Boston e North Shore, Massachusetts |
| **Idioma do site** | Inglês (en-US) |
| **Domínio** | `aureon.escolats.com.br` |
| **Direção visual** | Navy quase preto, dourado da marca, Satoshi + Bodoni Moda itálico |

## Destaques

- **Intro com a marca** animada na entrada, com pulo automático para quem prefere menos movimento.
- **Hero em vídeo** montado com fotos reais do cliente, em 1080p e 720p, com poster em WebP.
- **Reviews reais do Google**, sem texto inventado, com link para o perfil.
- **Galeria** só com fotos de obras do cliente, convertidas para WebP.
- **Mapa do Google** incorporado ao lado do formulário, sem chave de API.
- **Animações** com GSAP, ScrollTrigger e Lenis, e a marca em 3D com three.js, todos servidos do próprio domínio.
- **Formulário em 3 etapas** enviado pelo Web3Forms, com camada própria de antispam.
- **Cartão de visitas digital** em `/redirect`, com vCard para salvar o contato.
- **Páginas legais** (Privacy Policy e Terms of Use) e uma 404 no mesmo visual.

## SEO e performance

- Schema `HousePainter` + `LocalBusiness` com geolocalização, horário e área atendida.
- Open Graph e Twitter Card com imagem 1200×630.
- `sitemap.xml` com imagens e vídeo, `robots.txt`, `llms.txt` e `humans.txt`.
- URLs limpas sem `.html`, com redirecionamento 301 das versões antigas.
- Fontes e bibliotecas servidas do próprio domínio.
- Cache de 1 ano para CSS, JS e mídia, versionado por `?v=`. HTML sempre revalidado.
- Compressão Brotli e Deflate.

## Acessibilidade

- Link para pular ao conteúdo, foco visível e navegação completa por teclado.
- Áreas de toque com no mínimo 44px em telas touch.
- Respeita `prefers-reduced-motion`, `prefers-contrast` e o modo economia de dados.
- Textos alternativos descritivos em todas as fotos.

## Segurança e antispam

O `.htaccess` força HTTPS, remove o `www`, bloqueia robôs de varredura e sondagens comuns de WordPress e PHP, e envia cabeçalhos de segurança (HSTS, CSP, Referrer-Policy, Permissions-Policy).

O formulário passa por `js/antispam.js` antes de enviar:

1. Campo isca invisível
2. Tempo mínimo de preenchimento
3. Exigência de interação real com a página
4. Limite de links e filtro de termos de spam
5. Limite de 3 envios por hora por navegador

## Estrutura

```
.
├── index.html            Página principal
├── redirect.html         Cartão de visitas  → /redirect
├── privacy.html          Privacy Policy     → /privacy
├── terms.html            Terms of Use       → /terms
├── 404.html              Página não encontrada
├── clean-cache.html      Limpa o cache do visitante → /clean-cache
├── aureon.vcf            Contato para salvar no celular
├── css/
│   ├── home.css          Estilos da página principal
│   ├── styles.css        Base das páginas internas
│   └── pages.css         Estilos das páginas internas
├── js/
│   ├── main.js           Intro, rolagem, animações e formulário
│   ├── logo3d.js · service3d.js · morph-gallery.js   Marca 3D, cards e galeria
│   ├── vendor/           GSAP, ScrollTrigger, Lenis e three.js
│   ├── antispam.js       Filtros do formulário
│   └── page.js           Ano, compartilhar e limpeza de cache
├── assets/
│   ├── brand/            Logos, marca d'água, ícones e imagem social
│   ├── img/              Fotos de obras em WebP
│   ├── video/            Vídeo do hero e poster
│   └── fonts/            Satoshi, Source Serif 4 e Bodoni Moda
├── .htaccess             Rotas, segurança, cache e compressão
├── robots.txt · sitemap.xml · site.webmanifest
└── llms.txt · humans.txt · favicon.ico
```

## Rodando localmente

```bash
python -m http.server 4321
```

Abra `http://localhost:4321`. As URLs limpas dependem do Apache, então no teste local use os endereços com `.html` (por exemplo `/privacy.html`).

## Publicação

1. Envie todos os arquivos para a raiz do domínio num servidor **Apache** com `mod_rewrite` e `mod_headers` ativos.
2. Troque `YOUR_WEB3FORMS_ACCESS_KEY` em `index.html` pela chave do Web3Forms.
3. A cada alteração de CSS ou JS, aumente o `?v=` nas páginas para os visitantes receberem a versão nova.

## Pendências

- [ ] Chave do Web3Forms
- [ ] URL real da página do Facebook no cartão de visitas
- [ ] Liberar o domínio no CSP do `.htaccess` se for adicionar analytics

---

<p align="center">
  Desenvolvido por <a href="https://eusouts.com.br"><strong>Eu Sou TS</strong></a>
</p>
