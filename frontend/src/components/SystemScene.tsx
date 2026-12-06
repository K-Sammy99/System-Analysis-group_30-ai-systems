import React from 'react';

// Original flat illustrations, one scene per system (Group 30's own work, no third-party art).
// Each scene shows the setting the brief lists for that system: e.g. the hospital has a doctor, nurse
// and patient at a consultation desk; agriculture has a field, an irrigation line and a crop drone.
// Drawn on a 320×180 canvas; important content stays within the centre so cards can crop the edges.

const SKIN = ['#7a4a2a', '#8d5524', '#5c3a21', '#a0673f'];
const INK = '#0b1026';

type PersonOpts = { s?: number; shirt?: string; skin?: number; coat?: boolean; hat?: string; trousers?: string; dress?: boolean; arm?: 'up' | 'out'; hair?: string };
const Person = ({ x, y, s = 1, shirt = '#4d8df7', skin = 0, coat, hat, trousers = '#1b2560', dress, arm, hair = '#1a1a1a' }: { x: number; y: number } & PersonOpts) => {
  const k = (v: number) => v * s;
  const sk = SKIN[skin % SKIN.length];
  return (
    <g>
      {!dress && <><rect x={x - k(5)} y={y - k(16)} width={k(4)} height={k(16)} rx={k(1.5)} fill={trousers} /><rect x={x + k(1)} y={y - k(16)} width={k(4)} height={k(16)} rx={k(1.5)} fill={trousers} /></>}
      {dress ? <path d={`M${x - k(8)} ${y - k(2)} L${x - k(5)} ${y - k(30)} H${x + k(5)} L${x + k(8)} ${y - k(2)} Z`} fill={shirt} />
        : <rect x={x - k(7)} y={y - k(32)} width={k(14)} height={k(18)} rx={k(4)} fill={coat ? '#f4f6ff' : shirt} />}
      {coat && <rect x={x - k(1)} y={y - k(31)} width={k(2)} height={k(16)} fill={shirt} />}
      {arm === 'up' && <rect x={x + k(5)} y={y - k(46)} width={k(3.5)} height={k(16)} rx={k(1.7)} fill={sk} transform={`rotate(20 ${x + k(6)} ${y - k(30)})`} />}
      {arm === 'out' && <rect x={x + k(5)} y={y - k(29)} width={k(14)} height={k(3.5)} rx={k(1.7)} fill={sk} />}
      <circle cx={x} cy={y - k(38)} r={k(6)} fill={sk} />
      <path d={`M${x - k(6)} ${y - k(39)} a${k(6)} ${k(6)} 0 0 1 ${k(12)} 0 q${-k(6)} ${-k(3)} ${-k(12)} 0z`} fill={hair} />
      {hat && <path d={`M${x - k(8)} ${y - k(40)} h${k(16)} a${k(7)} ${k(6)} 0 0 0 ${-k(16)} 0z`} fill={hat} />}
    </g>
  );
};
const Building = ({ x, y, w, h, fill = '#1f2a63', win = '#ffd66b', cols = 3, rows = 3, roof }: { x: number; y: number; w: number; h: number; fill?: string; win?: string; cols?: number; rows?: number; roof?: string }) => (
  <g>
    {roof && <path d={`M${x - 4} ${y} L${x + w / 2} ${y - 18} L${x + w + 4} ${y} Z`} fill={roof} />}
    <rect x={x} y={y} width={w} height={h} fill={fill} rx="2" />
    {Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => (
      <rect key={`${r}-${c}`} x={x + 6 + c * ((w - 12) / cols)} y={y + 6 + r * ((h - 14) / rows)} width={(w - 12) / cols - 4} height={(h - 14) / rows - 5} fill={win} opacity={(r + c) % 3 === 0 ? 0.35 : 0.85} rx="1" />
    )))}
  </g>
);
const Screen = ({ x, y, w, h, accent, kind = 'bars' }: { x: number; y: number; w: number; h: number; accent: string; kind?: 'bars' | 'line' | 'list' | 'donut' }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx="4" fill="#0f1533" stroke="#cfd5ff" strokeOpacity="0.5" />
    <rect x={x + w / 2 - 6} y={y + h} width="12" height="8" fill="#cfd5ff" opacity="0.5" />
    {kind === 'bars' && [0.4, 0.65, 0.5, 0.85, 0.7].map((v, i) => <rect key={i} x={x + 6 + i * ((w - 12) / 5)} y={y + h - 5 - v * (h - 14)} width={(w - 12) / 5 - 3} height={v * (h - 14)} fill={i === 3 ? accent : '#9aa5ff'} rx="1" />)}
    {kind === 'line' && <polyline points={[0.7, 0.55, 0.62, 0.35, 0.42, 0.2].map((v, i) => `${x + 6 + i * ((w - 12) / 5)},${y + 5 + v * (h - 10)}`).join(' ')} fill="none" stroke={accent} strokeWidth="2" />}
    {kind === 'list' && [0, 1, 2, 3].map((i) => <g key={i}><circle cx={x + 9} cy={y + 9 + i * ((h - 10) / 4)} r="2.2" fill={i === 1 ? accent : '#9aa5ff'} /><rect x={x + 14} y={y + 7 + i * ((h - 10) / 4)} width={w - 22 - (i % 2) * 10} height="3.5" fill="#cfd5ff" opacity="0.6" rx="1" /></g>)}
    {kind === 'donut' && <><circle cx={x + w / 2} cy={y + h / 2} r={h / 3} fill="none" stroke="#9aa5ff" strokeWidth="5" /><circle cx={x + w / 2} cy={y + h / 2} r={h / 3} fill="none" stroke={accent} strokeWidth="5" strokeDasharray={`${h * 0.9} 100`} transform={`rotate(-90 ${x + w / 2} ${y + h / 2})`} /></>}
  </g>
);
const Tree = ({ x, y, s = 1, c = '#3fbf7f' }: { x: number; y: number; s?: number; c?: string }) => <g><rect x={x - 1.5 * s} y={y - 10 * s} width={3 * s} height={10 * s} fill="#6b4226" /><circle cx={x} cy={y - 16 * s} r={9 * s} fill={c} /></g>;
const Truck = ({ x, y, s = 1, c = '#f2a03d', label }: { x: number; y: number; s?: number; c?: string; label?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="0" y="-26" width="44" height="22" rx="2" fill="#e8ebff" /><rect x="44" y="-20" width="16" height="16" rx="3" fill={c} /><rect x="49" y="-17" width="8" height="6" fill="#bfe8ff" />
    {label && <text x="22" y="-12" textAnchor="middle" fontSize="7" fontWeight="700" fill={INK}>{label}</text>}
    <circle cx="12" cy="-3" r="5" fill={INK} /><circle cx="50" cy="-3" r="5" fill={INK} /><circle cx="12" cy="-3" r="2" fill="#9aa5ff" /><circle cx="50" cy="-3" r="2" fill="#9aa5ff" />
  </g>
);
const Card = ({ x, y, w, h, fill = '#f4f6ff', lines = 3, accent }: { x: number; y: number; w: number; h: number; fill?: string; lines?: number; accent?: string }) => (
  <g><rect x={x} y={y} width={w} height={h} rx="3" fill={fill} />{Array.from({ length: lines }, (_, i) => <rect key={i} x={x + 5} y={y + 6 + i * 6} width={w - 10 - (i % 2) * 8} height="2.5" fill={i === 0 && accent ? accent : '#8a93c7'} rx="1" />)}</g>
);
const Ground = ({ c, y = 150 }: { c: string; y?: number }) => <rect x="0" y={y} width="320" height={180 - y} fill={c} />;
const Sparkle = ({ x, y, c }: { x: number; y: number; c: string }) => <path d={`M${x} ${y - 6} L${x + 1.6} ${y - 1.6} L${x + 6} ${y} L${x + 1.6} ${y + 1.6} L${x} ${y + 6} L${x - 1.6} ${y + 1.6} L${x - 6} ${y} L${x - 1.6} ${y - 1.6} Z`} fill={c} />;

// ---------------------------------------------------------------------------------------------- scenes
type Scene = (a: string) => React.ReactNode;
const SCENES: Record<string, Scene> = {
  marketplace: (a) => <>
    <Ground c="#1a2250" />
    <Building x={36} y={62} w={92} h={88} fill="#26306e" cols={3} rows={2} roof={a} />
    <rect x={62} y={112} width={40} height={38} fill="#0f1533" /><text x={82} y={56} textAnchor="middle" fontSize="9" fontWeight="800" fill="#fff">SHOP</text>
    <rect x={150} y={40} width={64} height={110} rx="10" fill="#0f1533" stroke="#cfd5ff" strokeOpacity="0.6" />
    {[0, 1].map((r) => [0, 1].map((c) => <rect key={`${r}${c}`} x={157 + c * 27} y={52 + r * 34} width="23" height="28" rx="3" fill={r === 0 && c === 0 ? a : '#2b367a'} />))}
    <rect x={157} y={122} width="50" height="9" rx="4" fill={a} /><text x={182} y={129} textAnchor="middle" fontSize="6" fill="#fff" fontWeight="700">Recommended</text>
    <path d="M232 104 h30 l-6 22 h-20 z" fill="#f2a03d" /><circle cx={240} cy={132} r="3.5" fill="#fff" /><circle cx={254} cy={132} r="3.5" fill="#fff" />
    <Person x={276} y={150} shirt="#1fd1c1" skin={1} />
    <rect x={226} y={44} width={70} height={26} rx="8" fill="#f4f6ff" /><text x={261} y={55} textAnchor="middle" fontSize="7" fill={INK}><tspan x={261}>Order out</tspan><tspan x={261} dy="9">for delivery</tspan></text>
  </>,
  hospital: (a) => <>
    <Ground c="#16204a" />
    <Building x={24} y={48} w={110} h={102} fill="#e9edff" win="#7fb4ff" cols={4} rows={3} />
    <rect x={64} y={30} width={30} height={22} rx="3" fill="#fff" /><rect x={76} y={33} width={6} height={16} fill={a} /><rect x={71} y={38} width={16} height={6} fill={a} />
    <rect x={150} y={112} width={70} height={8} rx="2" fill="#cfd5ff" /><rect x={156} y={120} width={4} height={30} fill="#9aa5ff" /><rect x={210} y={120} width={4} height={30} fill="#9aa5ff" />
    <Screen x={176} y={86} w={34} h={24} accent={a} kind="line" />
    <Person x={162} y={150} coat shirt={a} skin={0} />
    <Person x={244} y={150} shirt="#4d8df7" skin={2} dress />
    <Person x={278} y={150} coat shirt="#1fd1c1" skin={3} arm="out" />
    <circle cx={290} cy={50} r="14" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="2" /><path d="M282 50 h5 l3 -6 l4 12 l3 -6 h5" fill="none" stroke={a} strokeWidth="2" />
  </>,
  agriculture: (a) => <>
    <rect x="0" y="0" width="320" height="180" fill="#0d2a1f" opacity="0.35" />
    <path d="M0 110 Q160 92 320 110 V180 H0 Z" fill="#2f6b2f" />
    {Array.from({ length: 7 }, (_, r) => <path key={r} d={`M${-20 + r * 4} ${118 + r * 9} Q160 ${104 + r * 9} ${340 - r * 4} ${118 + r * 9}`} stroke="#5bbf5a" strokeWidth="3" fill="none" strokeDasharray="2 5" />)}
    <rect x={20} y={130} width={280} height={3} fill="#4d8df7" opacity="0.8" />{[60, 120, 180, 240].map((x) => <path key={x} d={`M${x} 133 q-6 8 -10 14 M${x} 133 q6 8 10 14`} stroke="#7fd3ff" strokeWidth="1.5" fill="none" />)}
    <g transform="translate(206 46)"><rect x="-14" y="-3" width="28" height="6" rx="3" fill="#e8ebff" />{[-18, 18].map((dx) => <g key={dx}><line x1={dx} y1={-3} x2={dx} y2={-8} stroke="#e8ebff" strokeWidth="2" /><ellipse cx={dx} cy={-9} rx="9" ry="2" fill="#cfd5ff" /></g>)}<path d="M-8 3 L-26 60 H26 L8 3 Z" fill={a} opacity="0.18" /></g>
    <Person x={92} y={128} shirt="#f2a03d" skin={1} hat="#c9a227" />
    <rect x={102} y={92} width={14} height={22} rx="2" fill="#0f1533" stroke="#cfd5ff" strokeOpacity="0.6" /><rect x={105} y={96} width={8} height={10} fill={a} />
    <circle cx={270} cy={40} r="14" fill="#ffd66b" opacity="0.85" />
  </>,
  logistics: (a) => <>
    <Ground c="#1a2250" y={140} />
    <rect x={0} y={150} width={320} height={4} fill="#ffffff" opacity="0.15" />
    <Building x={18} y={58} w={120} h={82} fill="#2b367a" win="#9aa5ff" cols={1} rows={1} />
    <path d="M14 58 L78 34 L142 58 Z" fill="#3a4799" />{[0, 1, 2].map((i) => <rect key={i} x={30 + i * 34} y={96} width={26} height={44} fill="#0f1533" />)}
    {[0, 1, 2].map((i) => <rect key={i} x={34 + i * 34} y={120} width={18} height={14} fill="#c98b4b" />)}
    <Truck x={160} y={140} s={1.15} c={a} label="G30" />
    <Truck x={244} y={150} s={0.8} c="#4d8df7" />
    <path d="M170 40 C 210 20, 250 70, 296 40" stroke={a} strokeWidth="2" fill="none" strokeDasharray="4 4" />
    {[170, 233, 296].map((x, i) => <circle key={x} cx={x} cy={i === 1 ? 50 : 40} r="5" fill={i === 2 ? a : '#fff'} />)}
  </>,
  elearning: (a) => <>
    <Ground c="#1a2250" />
    <rect x={40} y={34} width={120} height={78} rx="6" fill="#0f1533" stroke="#cfd5ff" strokeOpacity="0.5" />
    <rect x={50} y={44} width={60} height={6} rx="2" fill={a} />{[0, 1, 2].map((i) => <g key={i}><circle cx={56} cy={62 + i * 14} r="4" fill="none" stroke="#cfd5ff" /><rect x={64} y={60 + i * 14} width={70 - i * 10} height="4" fill="#cfd5ff" opacity="0.6" rx="1" /></g>)}
    <circle cx={56} cy={76} r="2.4" fill={a} />
    <path d="M30 120 h140 l-8 8 h-124 z" fill="#cfd5ff" opacity="0.7" />
    <Person x={210} y={150} shirt={a} skin={2} />
    <rect x={190} y={112} width={44} height={6} rx="2" fill="#9aa5ff" />
    <rect x={232} y={40} width={66} height={30} rx="10" fill="#f4f6ff" /><text x={265} y={53} textAnchor="middle" fontSize="7" fill={INK}>AI tutor:</text><text x={265} y={63} textAnchor="middle" fontSize="7" fill={INK}>try a hint</text>
    <path d="M244 112 L268 102 L292 112 L268 122 Z" fill="#fff" /><rect x={266} y={112} width="4" height="12" fill="#fff" />
  </>,
  microfinance: (a) => <>
    <Ground c="#1a2250" />
    <rect x={22} y={86} width={92} height={64} fill="#c98b4b" /><path d="M16 86 h104 l-10 -18 h-84 z" fill={a} />
    {[0, 1, 2].map((i) => <circle key={i} cx={42 + i * 26} cy={108} r="8" fill={['#ef4f6b', '#f2a03d', '#5bbf5a'][i]} />)}
    <Person x={68} y={150} shirt="#d47bea" skin={1} dress />
    <rect x={136} y={44} width={44} height={84} rx="8" fill="#0f1533" stroke="#cfd5ff" strokeOpacity="0.6" /><rect x={142} y={56} width={32} height={10} rx="2" fill={a} /><text x={158} y={64} textAnchor="middle" fontSize="6" fill="#fff">MoMo</text>
    {[0, 1, 2].map((i) => <rect key={i} x={142} y={72 + i * 12} width={32 - i * 6} height="5" rx="1" fill="#cfd5ff" opacity="0.6" />)}
    <Screen x={206} y={56} w={70} h={48} accent={a} kind="line" />
    <Person x={244} y={150} shirt="#4d8df7" skin={3} />
    {[0, 1, 2].map((i) => <circle key={i} cx={292} cy={140 - i * 6} rx="8" r="8" fill="#ffd66b" stroke="#c9a227" />)}
  </>,
  restaurant: (a) => <>
    <Ground c="#2a1d1a" />
    <rect x={20} y={104} width={180} height={12} fill="#cfd5ff" opacity="0.8" /><rect x={20} y={116} width={180} height={34} fill="#5b6077" />
    {[50, 100, 150].map((x) => <g key={x}><ellipse cx={x} cy={102} rx="14" ry="4" fill="#9aa5ff" /><rect x={x - 12} y={86} width="24" height="16" rx="3" fill="#8a93c7" />{[0, 1].map((k) => <path key={k} d={`M${x - 4 + k * 8} 82 q4 -6 0 -12`} stroke="#fff" strokeOpacity="0.5" fill="none" />)}</g>)}
    <Person x={96} y={104} shirt="#f4f6ff" skin={0} hat="#ffffff" />
    <rect x={222} y={34} width={76} height={92} rx="4" fill="#0f1533" stroke="#cfd5ff" strokeOpacity="0.5" />
    <text x={260} y={48} textAnchor="middle" fontSize="7" fontWeight="700" fill={a}>KITCHEN QUEUE</text>
    {[0, 1, 2].map((i) => <g key={i}><rect x={228} y={56 + i * 22} width={64} height={18} rx="3" fill={i === 0 ? a : '#2b367a'} /><rect x={233} y={61 + i * 22} width={36} height="3" fill="#fff" opacity="0.8" /><rect x={233} y={67 + i * 22} width={24} height="3" fill="#fff" opacity="0.5" /></g>)}
  </>,
  recruitment: (a) => <>
    <Ground c="#1a2250" />
    <rect x={88} y={112} width={144} height={8} rx="2" fill="#cfd5ff" /><rect x={96} y={120} width={4} height={30} fill="#9aa5ff" /><rect x={220} y={120} width={4} height={30} fill="#9aa5ff" />
    <Person x={76} y={150} shirt="#2b367a" skin={0} />
    <Person x={244} y={150} shirt={a} skin={2} dress />
    <Card x={130} y={84} w={26} h={26} accent={a} /><Card x={164} y={86} w={26} h={24} />
    {[0, 1, 2].map((i) => <g key={i} transform={`translate(${118 + i * 30} 30)`}><rect width="26" height="34" rx="3" fill="#f4f6ff" /><circle cx="13" cy="10" r="5" fill={SKIN[i]} /><rect x="5" y="19" width="16" height="3" fill="#8a93c7" /><rect x="5" y="25" width="12" height="3" fill="#8a93c7" /><text x="13" y="-4" textAnchor="middle" fontSize="8" fontWeight="800" fill={i === 0 ? a : '#cfd5ff'}>#{i + 1}</text></g>)}
  </>,
  'real-estate': (a) => <>
    <Ground c="#1c3a2a" />
    <Building x={18} y={70} w={70} h={80} fill="#e9edff" win="#7fb4ff" cols={2} rows={2} roof="#ef4f6b" />
    <Building x={100} y={40} w={62} h={110} fill="#2b367a" cols={3} rows={5} />
    <Building x={174} y={82} w={60} h={68} fill="#f2e3c6" win="#7fb4ff" cols={2} rows={2} roof="#8d5524" />
    <Tree x={252} y={150} s={1.1} /><Tree x={296} y={150} s={0.8} c="#5bbf5a" />
    <g transform="translate(206 40)"><path d="M0 0 C-10 -14 -16 -22 -16 -30 a16 16 0 0 1 32 0 c0 8 -6 16 -16 30z" fill={a} /><circle cx="0" cy="-30" r="6" fill="#fff" /></g>
    <rect x={236} y={22} width={74} height={22} rx="6" fill="#f4f6ff" /><text x={273} y={36} textAnchor="middle" fontSize="7.5" fontWeight="700" fill={INK}>GHS 1.2M est.</text>
  </>,
  manufacturing: (a) => <>
    <Ground c="#1a2250" />
    <rect x={10} y={60} width={110} height={90} fill="#2b367a" /><path d="M10 60 l22 -16 v16 l22 -16 v16 l22 -16 v16 l22 -16 v16 z" fill="#3a4799" /><rect x={92} y={22} width={12} height={40} fill="#3a4799" />
    <rect x={126} y={124} width={180} height={10} rx="5" fill="#5b6077" />{[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={134 + i * 33} cy={134} r="5" fill="#8a93c7" />)}
    {[0, 1, 2, 3].map((i) => <g key={i}><rect x={146 + i * 40} y={98} width="12" height="26" rx="3" fill={i === 2 ? '#ef4f6b' : '#7fd3ff'} opacity="0.9" /><rect x={148 + i * 40} y={92} width="8" height="7" fill="#cfd5ff" /></g>)}
    <path d="M226 40 L214 92 M238 40 L250 92" stroke="#9aa5ff" strokeWidth="1" opacity="0.6" /><rect x={220} y={28} width={24} height={14} rx="3" fill="#0f1533" stroke={a} /><circle cx={232} cy={35} r="4" fill={a} />
    <rect x={262} y={30} width={50} height={28} rx="6" fill="#f4f6ff" /><text x={287} y={42} textAnchor="middle" fontSize="7" fill={INK}>Defect</text><text x={287} y={52} textAnchor="middle" fontSize="7" fill="#ef4f6b" fontWeight="700">rejected</text>
    <Person x={60} y={150} shirt={a} skin={1} hat="#ffd66b" />
  </>,
  hotel: (a) => <>
    <Ground c="#1a2250" />
    <Building x={20} y={30} w={96} h={120} fill="#2b367a" cols={4} rows={6} />
    <rect x={44} y={20} width={48} height={12} rx="2" fill={a} /><text x={68} y={29} textAnchor="middle" fontSize="7" fontWeight="800" fill="#fff">HOTEL</text>
    <rect x={136} y={102} width={110} height={14} rx="3" fill="#c98b4b" /><rect x={136} y={116} width={110} height={34} fill="#8d5524" />
    <Person x={178} y={102} shirt={a} skin={0} />
    <Person x={276} y={150} shirt="#4d8df7" skin={3} />
    <rect x={292} y={128} width={16} height={22} rx="2" fill="#d47bea" />
    <g transform="translate(220 50)"><circle r="12" fill="#ffd66b" /><rect x="10" y="-2" width="22" height="4" fill="#ffd66b" /><rect x="26" y="2" width="4" height="6" fill="#ffd66b" /><circle r="4" fill={INK} /></g>
    <rect x={150} y={36} width={46} height={22} rx="6" fill="#f4f6ff" /><text x={173} y={50} textAnchor="middle" fontSize="7" fill={INK}>Room 204</text>
  </>,
  energy: (a) => <>
    <Ground c="#1c3a2a" />
    {[0, 1, 2].map((i) => <g key={i} transform={`translate(${20 + i * 44} 116) skewX(-18)`}><rect width="38" height="24" fill="#1b3a8a" stroke="#cfd5ff" strokeWidth="0.8" /><path d="M0 8 h38 M0 16 h38 M12.6 0 v24 M25.3 0 v24" stroke="#cfd5ff" strokeOpacity="0.5" strokeWidth="0.8" /></g>)}
    <g stroke="#cfd5ff" strokeWidth="2" fill="none"><path d="M196 150 L210 50 L224 150 M201 110 h18 M205 80 h10 M190 70 h40 M194 90 h32" /></g>
    <path d="M230 70 Q262 84 296 64 M230 90 Q262 104 296 84" stroke="#9aa5ff" fill="none" />
    <rect x={250} y={106} width={34} height={44} rx="4" fill="#e9edff" /><rect x={256} y={112} width={22} height={12} fill="#0f1533" /><text x={267} y={121} textAnchor="middle" fontSize="7" fill={a} fontWeight="700">kWh</text>
    <path d="M150 40 l-10 18 h10 l-6 16 l18 -22 h-10 l8 -12 z" fill={a} />
    <circle cx={60} cy={44} r="16" fill="#ffd66b" opacity="0.9" />
  </>,
  legal: (a) => <>
    <Ground c="#1a2250" />
    <path d="M30 70 L100 46 L170 70 Z" fill="#cfd5ff" />{[0, 1, 2, 3].map((i) => <rect key={i} x={42 + i * 34} y={72} width={10} height={64} fill="#e9edff" />)}<rect x={30} y={136} width={140} height={14} fill="#cfd5ff" />
    <g transform="translate(236 70)"><rect x="-1.5" y="-30" width="3" height="60" fill="#ffd66b" /><rect x="-30" y="-30" width="60" height="3" fill="#ffd66b" /><path d="M-26 -27 l-10 24 h20 z M26 -27 l-10 24 h20 z" fill="none" stroke="#ffd66b" strokeWidth="2" /><rect x="-12" y="28" width="24" height="5" fill="#ffd66b" /></g>
    <g transform="translate(206 112)"><rect width="56" height="38" rx="3" fill="#f4f6ff" />{[0, 1, 2, 3].map((i) => <rect key={i} x="6" y={6 + i * 7} width={44 - (i % 2) * 12} height="3" fill={i === 2 ? '#ef4f6b' : '#8a93c7'} rx="1" />)}<rect x="40" y="24" width="12" height="10" rx="2" fill={a} /></g>
    <Person x={290} y={150} shirt="#1b2560" skin={2} />
  </>,
  waste: (a) => <>
    <Ground c="#1c3a2a" />
    {['#4d8df7', '#f2a03d', '#5bbf5a'].map((c, i) => <g key={c} transform={`translate(${24 + i * 40} 96)`}><rect width="30" height="54" rx="3" fill={c} /><rect x="-3" y="-6" width="36" height="8" rx="2" fill={c} /><rect x="8" y="14" width="14" height={20 - i * 6} fill="#0f1533" opacity="0.4" /><path d="M10 40 l5 -6 l5 6" stroke="#fff" fill="none" strokeWidth="1.5" /></g>)}
    <Truck x={170} y={150} s={1.2} c={a} label="RECYCLE" />
    <circle cx={268} cy={52} r="20" fill="none" stroke={a} strokeWidth="3" /><path d="M260 46 l8 -10 l8 10 M262 60 h14" stroke="#fff" strokeWidth="2" fill="none" />
    <Tree x={300} y={150} s={0.9} />
    <rect x={60} y={50} width={44} height={20} rx="6" fill="#f4f6ff" /><text x={82} y={63} textAnchor="middle" fontSize="7" fill={INK}>87% full</text>
  </>,
  insurance: (a) => <>
    <Ground c="#1a2250" y={140} />
    <g transform="translate(30 140)"><path d="M0 -6 h96 v-14 l-14 -14 h-48 l-14 14 h-20 z" fill="#4d8df7" /><path d="M40 -34 l-10 14 h28 v-14 z" fill="#bfe8ff" /><circle cx="22" cy="-4" r="8" fill={INK} /><circle cx="76" cy="-4" r="8" fill={INK} /><path d="M86 -20 l6 4 -4 6" stroke="#ef4f6b" strokeWidth="2" fill="none" /></g>
    <Person x={160} y={150} shirt="#2b367a" skin={1} arm="out" />
    <rect x={172} y={110} width={14} height={20} rx="2" fill="#0f1533" stroke="#cfd5ff" strokeOpacity="0.6" />
    <g transform="translate(250 70)"><path d="M0 -36 l30 10 v20 c0 22 -14 34 -30 42 c-16 -8 -30 -20 -30 -42 v-20 z" fill={a} /><path d="M-12 0 l8 8 l16 -18" stroke="#fff" strokeWidth="4" fill="none" /></g>
  </>,
  events: (a) => <>
    <Ground c="#1a1440" y={120} />
    <rect x={40} y={40} width={150} height={74} rx="4" fill="#0f1533" stroke={a} strokeOpacity="0.8" />
    {[0, 1, 2].map((i) => <path key={i} d={`M${60 + i * 50} 40 L${50 + i * 50} 0 L${80 + i * 50} 0 Z`} fill="#ffd66b" opacity="0.12" />)}
    <Person x={115} y={110} shirt={a} skin={0} arm="up" s={0.9} />
    {[0, 1, 2, 3, 4, 5, 6].map((i) => <circle key={i} cx={30 + i * 26} cy={138} r="9" fill={SKIN[i % 4]} />)}
    <g transform="translate(232 54) rotate(-8)"><rect width="74" height="40" rx="5" fill="#f4f6ff" /><rect x="50" y="6" width="18" height="18" fill={INK} /><rect x="53" y="9" width="5" height="5" fill="#fff" /><rect x="60" y="16" width="5" height="5" fill="#fff" /><text x="8" y="16" fontSize="8" fontWeight="800" fill={a}>TICKET</text><rect x="8" y="22" width="34" height="3" fill="#8a93c7" /><rect x="8" y="29" width="24" height="3" fill="#8a93c7" /></g>
  </>,
  pharmacy: (a) => <>
    <Ground c="#1a2250" />
    <rect x={20} y={30} width={130} height={92} fill="#26306e" />{[0, 1, 2].map((r) => <rect key={r} x={20} y={56 + r * 26} width={130} height="3" fill="#cfd5ff" opacity="0.6" />)}
    {[0, 1, 2].map((r) => [0, 1, 2, 3, 4].map((c) => <rect key={`${r}${c}`} x={28 + c * 24} y={38 + r * 26} width="14" height="18" rx="3" fill={['#ef4f6b', '#f4f6ff', '#5bbf5a', '#f2a03d', '#4d8df7'][(r + c) % 5]} />))}
    <rect x={20} y={122} width={140} height={28} fill="#e9edff" />
    <Person x={90} y={122} coat shirt={a} skin={3} s={0.9} />
    <g transform="translate(206 44)"><rect width="56" height="72" rx="3" fill="#f4f6ff" /><text x="8" y="16" fontSize="13" fontWeight="800" fill={a}>℞</text>{[0, 1, 2, 3].map((i) => <rect key={i} x="8" y={26 + i * 9} width={40 - (i % 2) * 10} height="3" fill="#8a93c7" />)}</g>
    <g transform="translate(286 104) rotate(30)"><rect x="-14" y="-6" width="28" height="12" rx="6" fill="#fff" /><rect x="0" y="-6" width="14" height="12" rx="6" fill={a} /></g>
  </>,
  fitness: (a) => <>
    <Ground c="#1a2250" />
    <rect x={24} y={26} width={110} height={80} rx="3" fill="#7fb4ff" opacity="0.18" stroke="#cfd5ff" strokeOpacity="0.4" />
    <Person x={92} y={150} shirt={a} skin={2} arm="up" />
    <g transform="translate(150 140)"><rect x="0" y="-3" width="60" height="6" fill="#cfd5ff" /><rect x="-8" y="-12" width="8" height="24" rx="2" fill={INK} /><rect x="60" y="-12" width="8" height="24" rx="2" fill={INK} /></g>
    <Person x={262} y={150} shirt="#1b2560" skin={0} />
    {[[92, 122], [92, 135], [96, 143], [96, 149]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.6" fill={['#ff0000', '#00c853', '#2962ff', '#ffd600'][i]} stroke="#fff" strokeWidth="0.6" />)}
    <rect x={218} y={36} width={84} height={42} rx="6" fill="#0f1533" stroke="#cfd5ff" strokeOpacity="0.5" /><text x={226} y={50} fontSize="7" fill="#cfd5ff">Squat depth</text><rect x={226} y={56} width={60} height="6" rx="3" fill="#2b367a" /><rect x={226} y={56} width={46} height="6" rx="3" fill={a} /><text x={226} y={72} fontSize="7" fill="#3fbf7f">8 / 10 good reps</text>
  </>,
  construction: (a) => <>
    <Ground c="#3a2a1a" />
    <g stroke="#ffd66b" strokeWidth="3" fill="none"><path d="M200 150 V24 M200 30 H306 M200 30 L176 46 H200 M290 30 v34" /><path d="M200 50 l-8 0 M200 70 l-8 0 M200 90 l-8 0 M200 110 l-8 0" strokeWidth="2" /></g>
    <rect x={282} y={64} width={16} height={12} fill="#9aa5ff" />
    {[0, 1, 2, 3].map((r) => <rect key={r} x={30} y={60 + r * 22} width={130} height="4" fill="#9aa5ff" />)}{[0, 1, 2, 3].map((c) => <rect key={c} x={34 + c * 40} y={60} width="4" height="90" fill="#9aa5ff" />)}
    <Person x={110} y={150} shirt="#f2a03d" skin={1} hat="#ffd66b" />
    <Person x={238} y={150} shirt="#f2a03d" skin={2} hat="#ffd66b" />
    <rect x={226} y={92} width={24} height={18} rx="3" fill="#0f1533" stroke={a} /><text x={238} y={104} textAnchor="middle" fontSize="7" fill={a} fontWeight="800">PPE</text>
  </>,
  salon: (a) => <>
    <Ground c="#2a1a30" />
    <rect x={40} y={30} width={70} height={86} rx="34" fill="#cfd5ff" opacity="0.9" /><rect x={46} y={36} width={58} height={74} rx="29" fill="#7fb4ff" opacity="0.5" />
    <Person x={75} y={140} shirt={a} skin={1} s={0.9} hair="#3b2416" />
    <rect x={56} y={132} width={40} height={18} rx="4" fill="#5b2a6b" /><rect x={72} y={150} width={8} height="0" fill="#000" />
    <Person x={140} y={150} shirt="#1b2560" skin={0} arm="out" />
    <path d="M160 120 l14 -8 M160 120 l14 6" stroke="#cfd5ff" strokeWidth="2" /><circle cx={158} cy={120} r="3" fill="none" stroke="#cfd5ff" strokeWidth="1.5" />
    <rect x={212} y={40} width={88} height={84} rx="6" fill="#0f1533" stroke="#cfd5ff" strokeOpacity="0.5" /><text x={256} y={54} textAnchor="middle" fontSize="7" fill={a} fontWeight="700">TODAY</text>
    {[0, 1, 2, 3].map((i) => <rect key={i} x={220} y={60 + i * 15} width={72} height={11} rx="3" fill={i === 1 ? a : '#2b367a'} />)}
  </>,
  agribusiness: (a) => <>
    <Ground c="#2f4a1f" />
    {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <g key={`${r}${c}`} transform={`translate(${22 + c * 34} ${110 - r * 20})`}><rect width="30" height="18" fill="#c98b4b" /><path d="M0 6 h30 M0 12 h30" stroke="#8d5524" />{r === 2 && [4, 12, 20].map((x) => <circle key={x} cx={x + 3} cy="-2" r="4" fill="#ef4f6b" />)}</g>))}
    <Person x={140} y={150} shirt="#5bbf5a" skin={2} />
    <Truck x={170} y={150} s={1.1} c="#4d8df7" label="COLD" />
    <rect x={240} y={40} width={64} height={46} rx="6" fill="#f4f6ff" /><text x={272} y={54} textAnchor="middle" fontSize="7" fill={INK}>Grade A</text><text x={272} y={66} textAnchor="middle" fontSize="7" fill={INK}>GHS 420/crate</text><rect x={250} y={72} width={44} height="6" rx="3" fill={a} />
  </>,
  'online-learning': (a) => <>
    <Ground c="#1a2250" />
    <rect x={60} y={24} width={200} height={100} rx="6" fill="#0f1533" stroke="#cfd5ff" strokeOpacity="0.5" />
    <rect x={70} y={34} width={110} height={62} rx="3" fill="#2b367a" /><path d="M118 54 v22 l18 -11 z" fill="#fff" />
    <rect x={70} y={102} width={110} height={4} rx="2" fill="#cfd5ff" opacity="0.4" /><rect x={70} y={102} width={60} height={4} rx="2" fill={a} />
    {[0, 1, 2, 3].map((i) => <g key={i}><rect x={190} y={36 + i * 20} width={60} height={14} rx="3" fill={i === 2 ? a : '#2b367a'} /><rect x={195} y={41 + i * 20} width={34} height="3" fill="#fff" opacity="0.7" /></g>)}
    <rect x={150} y={124} width={20} height={10} fill="#cfd5ff" opacity="0.5" />
    <Person x={40} y={150} shirt="#4d8df7" skin={1} />
    <Person x={286} y={150} coat shirt={a} skin={3} />
  </>,
};

export const hasScene = (slug: string) => slug in SCENES;

/** Alternative text describing each scene (used where the picture carries meaning). */
export const SCENE_ALT: Record<string, string> = {
  marketplace: 'Illustration: an online shop front, a phone showing recommended products, a shopping cart and a customer with an order update.',
  hospital: 'Illustration: a hospital building, a doctor at a consultation desk with a monitor, a patient and a nurse.',
  agriculture: 'Illustration: a crop field with irrigation lines, a crop-monitoring drone and a farmer holding a phone.',
  logistics: 'Illustration: a warehouse with parcels, two delivery trucks and a route line with stops.',
  elearning: 'Illustration: a student at a laptop taking a quiz, with an AI tutor message and a graduation cap.',
  microfinance: 'Illustration: a market stall owner, a mobile-money phone, a lending analytics screen and coins.',
  restaurant: 'Illustration: a professional kitchen with a chef and pots, and a kitchen order queue screen.',
  recruitment: 'Illustration: an interview across a desk, with three ranked candidate CVs.',
  'real-estate': 'Illustration: houses and an apartment block with a map pin and a property valuation label.',
  manufacturing: 'Illustration: a factory, a production line with bottles, an inspection camera flagging a defect and a worker in a hard hat.',
  hotel: 'Illustration: a hotel building, a reception desk with a receptionist, a guest with luggage and a room key.',
  energy: 'Illustration: solar panels, a power pylon with lines, a smart meter reading kWh and a lightning symbol.',
  legal: 'Illustration: a courthouse, scales of justice, a contract with a highlighted clause and a legal professional.',
  waste: 'Illustration: recycling bins, a recycling truck, a recycling symbol and a bin fill-level label.',
  insurance: 'Illustration: a damaged car being photographed by an inspector, and an insurance shield with a tick.',
  events: 'Illustration: a concert stage with a performer and crowd, and a ticket with a QR code.',
  pharmacy: 'Illustration: pharmacy shelves of medicines, a pharmacist, a prescription and a capsule.',
  fitness: 'Illustration: a gym member lifting with coloured joint markers, a barbell, a trainer and a squat-depth readout.',
  construction: 'Illustration: a building frame, a tower crane, workers in hard hats and a PPE check camera.',
  salon: 'Illustration: a salon mirror with a client in the chair, a stylist with scissors and a booking schedule.',
  agribusiness: 'Illustration: stacked produce crates of tomatoes, a farmer, a cold-chain truck and a grade and price label.',
  'online-learning': 'Illustration: a course page with a lesson video and module list, a student and a lecturer.',
};

export const SystemScene = ({ slug, accent, id }: { slug: string; accent: string; id: string }) => {
  const draw = SCENES[slug];
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" className="system-art__svg" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={accent} stopOpacity="0.5" />
          <stop offset="0.7" stopColor="#141a3d" />
          <stop offset="1" stopColor="#0b1026" />
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill={`url(#${id}-sky)`} />
      <Sparkle x={300} y={18} c="#ffffff" />
      {draw ? draw(accent) : null}
    </svg>
  );
};
