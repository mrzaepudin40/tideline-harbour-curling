// Six harbour venues, one sheet: the same ice dressed for dawn, lantern
// night, snowfall, golden dusk, the aurora fjord and festival night with
// fireworks. Each venue carries its own palette for water, ice, rings,
// lantern light, crowd scarves and banners, so a match under the aurora
// feels nothing like a morning on the frozen harbour.

export const VENUES = [
  {
    id: 'dawn',
    name: 'Dawn Harbour',
    tagline: 'First light on the frozen harbour',
    waterTop: '#10262f', waterMid: '#173845', waterBottom: '#0c2029',
    waterStreak: 'rgba(230,180,110,',
    iceTop: '#cfe6ee', iceMid: '#e9f4f7', iceBottom: '#c3dde8',
    ringOuter: '#b92c38', ringInner: '#0e7c86', ringWhite: '#f4f8f9',
    lanternGlow: 'rgba(255,190,90,', lanternCore: '#ffd98a',
    bannerA: '#b92c38', bannerB: '#0e7c86', bannerText: '#f6ead2',
    crowdScarves: ['#b92c38', '#0e7c86', '#ffc440', '#e8ddc8', '#5a7a3b'],
    crowdCoats: ['#2c3e4a', '#4a3428', '#33424e', '#51384a', '#2e4a3e'],
    mistAlpha: 0.13, snow: false, floodlights: false, stars: false,
    crestInk: 'rgba(14,90,100,0.20)', boardShade: 0,
  },
  {
    id: 'lantern',
    name: 'Lantern Night',
    tagline: 'The trophy final under harbour lanterns',
    waterTop: '#060f1c', waterMid: '#0a1a2e', waterBottom: '#040a14',
    waterStreak: 'rgba(255,196,110,',
    iceTop: '#93aec6', iceMid: '#b8cddd', iceBottom: '#84a2ba',
    ringOuter: '#c22e3a', ringInner: '#0f8a96', ringWhite: '#f7f2e2',
    lanternGlow: 'rgba(255,176,66,', lanternCore: '#ffe3a1',
    bannerA: '#7e1a24', bannerB: '#084e55', bannerText: '#ffd98a',
    crowdScarves: ['#ffc440', '#c22e3a', '#0f8a96', '#f6ead2', '#a85e7a'],
    crowdCoats: ['#1c2733', '#33241e', '#24303e', '#3a2836', '#1e362c'],
    mistAlpha: 0.09, snow: false, floodlights: true, stars: true,
    crestInk: 'rgba(10,70,84,0.24)', boardShade: -22,
  },
  {
    id: 'snowfall',
    name: 'Snowfall Quay',
    tagline: 'Snow settling on the boards, keen quiet ice',
    waterTop: '#22333e', waterMid: '#2c4250', waterBottom: '#1a2a34',
    waterStreak: 'rgba(240,246,248,',
    iceTop: '#e4f0f4', iceMid: '#f4f9fa', iceBottom: '#d8e8ee',
    ringOuter: '#a82632', ringInner: '#0c6e78', ringWhite: '#ffffff',
    lanternGlow: 'rgba(255,205,130,', lanternCore: '#fff0c4',
    bannerA: '#a82632', bannerB: '#0c6e78', bannerText: '#ffffff',
    crowdScarves: ['#c22e3a', '#ffc440', '#0e7c86', '#e8ddc8', '#7a5ea8'],
    crowdCoats: ['#3a4a56', '#5a4234', '#42525e', '#5e4456', '#3a5a4a'],
    mistAlpha: 0.16, snow: true, floodlights: false, stars: false,
    crestInk: 'rgba(14,90,100,0.16)', boardShade: 14,
  },
  {
    id: 'dusk',
    name: 'Golden Dusk',
    tagline: 'Last stone of the day, harbour turning gold',
    waterTop: '#2a2438', waterMid: '#3d2f42', waterBottom: '#1e1a2e',
    waterStreak: 'rgba(255,170,90,',
    iceTop: '#c4cdd8', iceMid: '#e6dcc8', iceBottom: '#b2bfcc',
    ringOuter: '#b92c38', ringInner: '#146a78', ringWhite: '#faf3e0',
    lanternGlow: 'rgba(255,170,80,', lanternCore: '#ffd98a',
    bannerA: '#8a3a2a', bannerB: '#146a78', bannerText: '#ffe9c4',
    crowdScarves: ['#e08a3c', '#b92c38', '#146a78', '#f6ead2', '#7a5ea8'],
    crowdCoats: ['#342c3e', '#4a3428', '#3a3648', '#51384a', '#2e4038'],
    mistAlpha: 0.11, snow: false, floodlights: true, stars: false,
    crestInk: 'rgba(90,50,60,0.20)', boardShade: -8,
  },
  {
    id: 'aurora',
    name: 'Aurora Fjord',
    tagline: 'Ribbons of green fire over the fjord ice',
    waterTop: '#04141f', waterMid: '#07222e', waterBottom: '#030d16',
    waterStreak: 'rgba(120,255,205,',
    iceTop: '#8fb4c4', iceMid: '#c2dde4', iceBottom: '#7ba4b6',
    ringOuter: '#c22e3a', ringInner: '#0a8a7a', ringWhite: '#eefaf4',
    lanternGlow: 'rgba(140,255,210,', lanternCore: '#d8ffe9',
    bannerA: '#0a5a4e', bannerB: '#123a5e', bannerText: '#c8ffe4',
    crowdScarves: ['#50ffb0', '#c22e3a', '#7fd4ff', '#f6ead2', '#c88aff'],
    crowdCoats: ['#16242e', '#24303e', '#1c2e2a', '#2e2438', '#1a2a34'],
    mistAlpha: 0.07, snow: false, floodlights: false, stars: true,
    aurora: true, fireworks: false,
    crestInk: 'rgba(8,80,70,0.26)', boardShade: -26,
  },
  {
    id: 'festival',
    name: 'Festival Ice',
    tagline: 'Fireworks over the harbour, the whole town on the boards',
    waterTop: '#0a1026', waterMid: '#141a38', waterBottom: '#060a1c',
    waterStreak: 'rgba(255,190,120,',
    iceTop: '#a8bcd4', iceMid: '#d4e2ee', iceBottom: '#96aec6',
    ringOuter: '#d42a3a', ringInner: '#0f7a9e', ringWhite: '#fff6e0',
    lanternGlow: 'rgba(255,180,80,', lanternCore: '#ffe9b0',
    bannerA: '#a81a4e', bannerB: '#0a5a7a', bannerText: '#ffe9c4',
    crowdScarves: ['#ffc440', '#ff5a7a', '#3bd4ff', '#a8ffb0', '#e8b0ff'],
    crowdCoats: ['#2a2438', '#38242e', '#243038', '#3a2e1e', '#24382e'],
    mistAlpha: 0.06, snow: false, floodlights: true, stars: true,
    aurora: false, fireworks: true,
    crestInk: 'rgba(90,30,70,0.24)', boardShade: -18,
  },
];

export function venueById(id) {
  return VENUES.find((venue) => venue.id === id) || VENUES[0];
}

export function nextVenueId(id) {
  const index = VENUES.findIndex((venue) => venue.id === id);
  return VENUES[(index + 1) % VENUES.length].id;
}

export function venueForRound(round) {
  // Tournament mornings start at dawn; the final is festival night,
  // fireworks over the harbour for the lantern trophy.
  return ['dawn', 'snowfall', 'festival', 'festival'][Math.min(round, 3)];
}

export function venueForCareerDivision(division) {
  return ['dawn', 'snowfall', 'aurora', 'festival'][Math.min(division, 3)];
}

export function describeVenue(id) {
  const venue = venueById(id);
  return `${venue.name} — ${venue.tagline}`;
}
