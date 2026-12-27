'use strict';
// Turns src/*.tsx into app.js. Only needed after you edit src/:  npm install && npm run build
require('esbuild').build({
  entryPoints: ['src/main.tsx'],
  bundle: true,
  minify: true,
  format: 'iife',
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  outfile: 'app.js',
})
// dist/ is what goes online: only public files, with absolute paths so /a/code pages load them
.then(() => {
  const fs = require('fs');
  fs.rmSync('dist', { recursive: true, force: true });
  fs.mkdirSync('dist/vendor', { recursive: true });
  for (const f of ['extras.css', 'test.js', 'story.js', 'timemachine.js', 'style.css', 'app.js', 'local.js', 'config.js', 'vendor/three.min.js', 'vendor/THREE-LICENSE.txt']) fs.copyFileSync(f, 'dist/' + f);
  for (const f of ['index.html', 'admin.html'])
    fs.writeFileSync('dist/' + f, fs.readFileSync(f, 'utf8').replace(/(href|src)="(?!https?:)/g, '$1="/'));
  fs.writeFileSync('dist/_redirects', '/a/*  /index.html  200\n');
})
.catch(e => { console.error(e); process.exit(1); });
