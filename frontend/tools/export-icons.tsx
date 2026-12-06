// Writes each system icon as a standalone SVG to public/icons/ (Lucide icons, ISC licence) and the
// Group 30 logo to public/logos/. Run: npx tsx tools/export-icons.tsx
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { writeFileSync, copyFileSync } from 'node:fs';
import { ICON_NAMES, SystemIcon } from '../src/components/icons';

for (const name of ICON_NAMES()) {
  const svg = renderToStaticMarkup(React.createElement(SystemIcon, { name, size: 48 }))
    .replace(/ aria-hidden="true"/, '');
  writeFileSync(`public/icons/${name}.svg`, `<!-- Lucide icon (ISC licence), https://lucide.dev -->\n${svg}\n`);
}
copyFileSync('public/favicon.svg', 'public/logos/group30-logo.svg');
console.log(`Wrote ${ICON_NAMES().length} icons and the logo`);
