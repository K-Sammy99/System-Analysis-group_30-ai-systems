import React from 'react';
import type { SystemSummary } from '../data/systems';
import { SystemIcon } from './icons';
import { SCENE_ALT, SystemScene } from './SystemScene';
import { PHOTOS } from '../data/images';

// Picture for each system: a licensed photograph when one has been added (tools/add_photo.py),
// otherwise Group 30's original scene illustration for that system (SystemScene.tsx).

export const SystemArt = ({ system, height = 150, label = true }: { system: SystemSummary; height?: number; label?: boolean }) => {
  const photo = PHOTOS[system.slug];
  const alt = photo ? photo.alt : SCENE_ALT[system.slug] ?? `Illustration for ${system.short}`;
  return (
    <div className="system-art" style={{ height, ['--accent' as string]: system.accent }} role={label ? 'img' : undefined}
      aria-label={label ? alt : undefined} aria-hidden={label ? undefined : true} data-art={photo ? 'photo' : 'scene'}>
      {photo
        ? <picture>{photo.avif && <source srcSet={photo.avif} type="image/avif" />}<source srcSet={`${photo.small} 640w, ${photo.file} 1280w`} type="image/webp" /><img className="system-art__photo" src={photo.file} alt="" loading="lazy" decoding="async" /></picture>
        : <SystemScene slug={system.slug} accent={system.accent} id={`art-${system.num}-${height}`} />}
      {photo && <span className="system-art__credit">Photo: {photo.credit} · {photo.source}</span>}
      <div className="system-art__badge"><SystemIcon name={system.icon} size={20} /></div>
      <span className="system-art__num">{system.num === '00' ? 'Opt 1' : system.num}</span>
    </div>
  );
};
