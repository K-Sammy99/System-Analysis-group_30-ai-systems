// Build script: bundles src/ with esbuild into dist/ and copies public/.
// Usage: node build.mjs            -> production build
//        node build.mjs --serve    -> dev server with live rebuild on http://localhost:5173
import * as esbuild from 'esbuild';
import { cpSync, mkdirSync, rmSync } from 'node:fs';

const serve = process.argv.includes('--serve');
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist/assets', { recursive: true });
cpSync('public', 'dist', { recursive: true });
// pdf.js worker for in-browser PDF text extraction (CV and contract uploads)
cpSync('node_modules/pdfjs-dist/build/pdf.worker.min.mjs', 'dist/assets/pdf.worker.min.mjs');

const options = {
  entryPoints: { app: 'src/main.tsx' },
  outdir: 'dist/assets',
  bundle: true,
  format: 'esm',
  splitting: true,
  minify: !serve && !process.env.NOMIN,
  sourcemap: serve ? 'inline' : false,
  target: ['es2020', 'chrome100', 'firefox100', 'safari15'],
  jsx: 'automatic',
  loader: { '.svg': 'file', '.png': 'file', '.webp': 'file' },
  define: { 'process.env.NODE_ENV': serve ? '"development"' : '"production"' },
  nodePaths: process.env.NODE_PATH ? process.env.NODE_PATH.split(':') : [],
  logLevel: 'info',
};

if (serve) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
  const { port } = await ctx.serve({ servedir: 'dist', port: 5173 });
  console.log(`Dev server: http://localhost:${port}`);
} else {
  await esbuild.build(options);
}
