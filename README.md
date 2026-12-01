# Site da Noisy Design Studio

Site estático publicado no Cloudflare Pages a partir da pasta `dist/`.

- `prototipo/`: páginas do canvas (formato .dc.html), fonte do conteúdo.
- `src/`: runtime que transforma as páginas em HTML (React no servidor e no navegador), camada de movimento e símbolo 3D.
- `build.mjs`: gera o `dist/` (páginas, sitemap, redirecionamentos, cabeçalhos).
- `public/`: favicon e imagem de compartilhamento.

Para gerar de novo: `npm install` e `node build.mjs`. As imagens ficam em `dist/img/`.

Cloudflare Pages: sem comando de build, pasta de saída `dist`.
