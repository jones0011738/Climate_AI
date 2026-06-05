function seededValue(seed: number) {
  const value = Math.sin(seed) * 10000;
  return value - Math.floor(value);
}

function tileSvg(z: number, x: number, y: number) {
  const seed = z * 1000000 + x * 1000 + y;
  const water = seededValue(seed) > 0.72;
  const roadA = Math.round(40 + seededValue(seed + 11) * 170);
  const roadB = Math.round(35 + seededValue(seed + 23) * 180);
  const roadC = Math.round(20 + seededValue(seed + 37) * 210);
  const coast = Math.round(80 + seededValue(seed + 7) * 120);
  const nodeA = [40 + Math.round(seededValue(seed + 41) * 170), 35 + Math.round(seededValue(seed + 43) * 180)];
  const nodeB = [30 + Math.round(seededValue(seed + 47) * 190), 30 + Math.round(seededValue(seed + 53) * 190)];
  const nodeC = [35 + Math.round(seededValue(seed + 59) * 185), 42 + Math.round(seededValue(seed + 61) * 170)];
  const district = `Z${z} / ${x},${y}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
  <defs>
    <linearGradient id="land" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#0f2d45"/>
      <stop offset=".52" stop-color="#09233a"/>
      <stop offset="1" stop-color="#061928"/>
    </linearGradient>
    <linearGradient id="water" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#062844"/>
      <stop offset="1" stop-color="#04121f"/>
    </linearGradient>
    <filter id="glow"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <rect width="256" height="256" fill="${water ? "url(#water)" : "url(#land)"}"/>
  <path d="M0 ${coast} C 48 ${coast - 36}, 88 ${coast + 52}, 138 ${coast + 14} S 220 ${coast - 18}, 256 ${coast + 26} L256 256 L0 256Z" fill="#072b42" opacity="${water ? ".65" : ".28"}"/>
  <g stroke="#24435c" stroke-width="1" opacity=".42">
    <path d="M32 0V256M80 0V256M128 0V256M176 0V256M224 0V256M0 32H256M0 80H256M0 128H256M0 176H256M0 224H256"/>
  </g>
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="M0 ${roadA} C 72 ${roadA - 42}, 146 ${roadA + 54}, 256 ${roadA - 12}" stroke="#12344c" stroke-width="30" opacity=".75"/>
    <path d="M0 ${roadA} C 72 ${roadA - 42}, 146 ${roadA + 54}, 256 ${roadA - 12}" stroke="#6f86a6" stroke-width="4" opacity=".55"/>
    <path d="M${roadB} 0 C ${roadB - 34} 80, ${roadB + 46} 150, ${roadB + 8} 256" stroke="#103047" stroke-width="22" opacity=".62"/>
    <path d="M${roadB} 0 C ${roadB - 34} 80, ${roadB + 46} 150, ${roadB + 8} 256" stroke="#526c8d" stroke-width="3" opacity=".5"/>
    <path d="M0 ${roadC} L256 ${Math.max(14, 246 - roadC)}" stroke="#adc6ff" stroke-width="2" opacity=".38"/>
    <path d="M${Math.max(8, 250 - roadC)} 0 L${roadC} 256" stroke="#adc6ff" stroke-width="2" opacity=".28"/>
  </g>
  <g fill="none" stroke="#4edea3" opacity=".22">
    <rect x="22" y="24" width="44" height="30" rx="3"/>
    <rect x="154" y="42" width="58" height="36" rx="3"/>
    <rect x="90" y="154" width="70" height="48" rx="4"/>
    <rect x="176" y="170" width="44" height="44" rx="4"/>
  </g>
  <g filter="url(#glow)">
    <circle cx="${nodeA[0]}" cy="${nodeA[1]}" r="18" fill="#4edea3" opacity=".18"/>
    <circle cx="${nodeA[0]}" cy="${nodeA[1]}" r="4" fill="#4edea3"/>
    <circle cx="${nodeB[0]}" cy="${nodeB[1]}" r="14" fill="#ffb3ad" opacity=".18"/>
    <circle cx="${nodeB[0]}" cy="${nodeB[1]}" r="4" fill="#ffb3ad"/>
    <circle cx="${nodeC[0]}" cy="${nodeC[1]}" r="16" fill="#adc6ff" opacity=".16"/>
    <circle cx="${nodeC[0]}" cy="${nodeC[1]}" r="4" fill="#adc6ff"/>
  </g>
  <text x="12" y="24" fill="#d3e4fe" font-family="Arial, sans-serif" font-size="10" font-weight="700" opacity=".5">CLIMATE RISK GRID</text>
  <text x="12" y="238" fill="#adc6ff" font-family="Arial, sans-serif" font-size="11" opacity=".5">${district}</text>
</svg>`;
}

export async function GET(request: Request) {
  const parts = new URL(request.url).pathname.split("/").filter(Boolean);
  const [z, x, y] = parts.slice(-3).map((part) => Number.parseInt(part, 10));
  const svg = tileSvg(
    Number.isFinite(z) ? z : 0,
    Number.isFinite(x) ? x : 0,
    Number.isFinite(y) ? y : 0,
  );

  return new Response(svg, {
    headers: {
      "Cache-Control": "public, max-age=86400",
      "Content-Type": "image/svg+xml; charset=utf-8",
    },
  });
}
