import { useEffect, useState, type ComponentType } from 'react';
import type { SystemDefinition } from './types';

// Lazy registry of fully built systems. Each entry loads the system's definition and demo
// as a separate code chunk, so visitors only download the system they open.

export interface DemoProps { presenter?: boolean; slide?: string; initialRole?: string }
export interface FullSystem { def: SystemDefinition; Demo: ComponentType<DemoProps> }

const loaders: Record<string, () => Promise<FullSystem>> = {
  '00': async () => { const [d, m] = await Promise.all([import('./s00-marketplace/definition'), import('./s00-marketplace/Demo')]); return { def: d.marketplace, Demo: m.default }; },
  '01': async () => { const [d, m] = await Promise.all([import('./s01-hospital/definition'), import('./s01-hospital/Demo')]); return { def: d.hospital, Demo: m.default }; },
  '02': async () => { const [d, m] = await Promise.all([import('./s02-agriculture/definition'), import('./s02-agriculture/Demo')]); return { def: d.agriculture, Demo: m.default }; },
  '03': async () => { const [d, m] = await Promise.all([import('./s03-logistics/definition'), import('./s03-logistics/Demo')]); return { def: d.logistics, Demo: m.default }; },
  '04': async () => { const [d, m] = await Promise.all([import('./s04-elearning/definition'), import('./s04-elearning/Demo')]); return { def: d.elearning, Demo: m.default }; },
  '05': async () => { const [d, m] = await Promise.all([import('./s05-microfinance/definition'), import('./s05-microfinance/Demo')]); return { def: d.microfinance, Demo: m.default }; },
  '06': async () => { const [d, m] = await Promise.all([import('./s06-restaurant/definition'), import('./s06-restaurant/Demo')]); return { def: d.restaurant, Demo: m.default }; },
  '07': async () => { const [d, m] = await Promise.all([import('./s07-recruitment/definition'), import('./s07-recruitment/Demo')]); return { def: d.recruitment, Demo: m.default }; },
  '08': async () => { const [d, m] = await Promise.all([import('./s08-real-estate/definition'), import('./s08-real-estate/Demo')]); return { def: d.realEstate, Demo: m.default }; },
  '09': async () => { const [d, m] = await Promise.all([import('./s09-manufacturing/definition'), import('./s09-manufacturing/Demo')]); return { def: d.manufacturing, Demo: m.default }; },
  '10': async () => { const [d, m] = await Promise.all([import('./s10-hotel/definition'), import('./s10-hotel/Demo')]); return { def: d.hotel, Demo: m.default }; },
  '11': async () => { const [d, m] = await Promise.all([import('./s11-energy/definition'), import('./s11-energy/Demo')]); return { def: d.energy, Demo: m.default }; },
  '12': async () => { const [d, m] = await Promise.all([import('./s12-legal/definition'), import('./s12-legal/Demo')]); return { def: d.legal, Demo: m.default }; },
  '13': async () => { const [d, m] = await Promise.all([import('./s13-waste/definition'), import('./s13-waste/Demo')]); return { def: d.waste, Demo: m.default }; },
  '14': async () => { const [d, m] = await Promise.all([import('./s14-insurance/definition'), import('./s14-insurance/Demo')]); return { def: d.insurance, Demo: m.default }; },
  '15': async () => { const [d, m] = await Promise.all([import('./s15-events/definition'), import('./s15-events/Demo')]); return { def: d.events, Demo: m.default }; },
  '16': async () => { const [d, m] = await Promise.all([import('./s16-pharmacy/definition'), import('./s16-pharmacy/Demo')]); return { def: d.pharmacy, Demo: m.default }; },
  '17': async () => { const [d, m] = await Promise.all([import('./s17-fitness/definition'), import('./s17-fitness/Demo')]); return { def: d.fitness, Demo: m.default }; },
  '18': async () => { const [d, m] = await Promise.all([import('./s18-construction/definition'), import('./s18-construction/Demo')]); return { def: d.construction, Demo: m.default }; },
  '19': async () => { const [d, m] = await Promise.all([import('./s19-salon/definition'), import('./s19-salon/Demo')]); return { def: d.salon, Demo: m.default }; },
  '20': async () => { const [d, m] = await Promise.all([import('./s20-agribusiness/definition'), import('./s20-agribusiness/Demo')]); return { def: d.agribusiness, Demo: m.default }; },
  '21': async () => { const [d, m] = await Promise.all([import('./s21-online-learning/definition'), import('./s21-online-learning/Demo')]); return { def: d.onlineLearning, Demo: m.default }; },
};

export const isBuilt = (num: string) => num in loaders;

const cache: Record<string, FullSystem> = {};

export const useFullSystem = (num: string) => {
  const [state, setState] = useState<{ status: 'loading' | 'ready' | 'missing' | 'error'; data?: FullSystem }>(() =>
    cache[num] ? { status: 'ready', data: cache[num] } : { status: isBuilt(num) ? 'loading' : 'missing' });
  useEffect(() => {
    if (!isBuilt(num)) { setState({ status: 'missing' }); return; }
    if (cache[num]) { setState({ status: 'ready', data: cache[num] }); return; }
    let live = true;
    setState({ status: 'loading' });
    loaders[num]().then((d) => { cache[num] = d; if (live) setState({ status: 'ready', data: d }); })
      .catch(() => live && setState({ status: 'error' }));
    return () => { live = false; };
  }, [num]);
  return state;
};
