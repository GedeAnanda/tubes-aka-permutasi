// Warna kandang klub secara umum, ditulis tangan karena dataset tidak memuatnya.
// Isi: [baju, pola, warna kedua, celana, nomor]. Klub lain memakai putih netral.
const M = '#d5152a', P = '#ffffff', H = '#15191d', N = '#16264f', B = '#1650b4', K = '#fbdc1e'

const KLUB = {
  'Paris Saint-Germain': ['#122a5c', 'tengah', '#d3132c', '#122a5c', P], 'Manchester City': ['#7cc0ea', '', '', P, N], Liverpool: ['#c8102e', '', '', '#c8102e', P],
  'FC Bayern München': [M, '', '', M, P], 'Real Madrid CF': [P, '', '', P, N], 'Manchester United': [M, '', '', P, P], 'Atlético de Madrid': [M, 'garis', P, '#22366f', '#22366f'],
  'FC Barcelona': ['#154a96', 'garis', '#a31545', '#14305f', '#f8d14c'], Chelsea: [B, '', '', B, P], Juventus: [P, 'garis', H, P, H], Inter: ['#1761c0', 'garis', H, H, P],
  'Tottenham Hotspur': [P, '', '', N, N], 'Sevilla FC': [P, '', '', P, M], 'Borussia Dortmund': [K, '', '', H, H], 'Leicester City': [B, '', '', P, P], Napoli: ['#199fd9', '', '', P, P],
  'AC Milan': [M, 'garis', H, P, P], 'RB Leipzig': [P, '', '', M, M], Atalanta: ['#1e66bd', 'garis', H, H, P], 'Real Sociedad': [B, 'garis', P, P, N], Lazio: ['#8fcdee', '', '', P, N],
  'Villarreal CF': [K, '', '', K, '#14427d'], Arsenal: [M, 'lengan', P, P, P], Everton: ['#1c4fa8', '', '', P, P], 'Athletic Club de Bilbao': [M, 'garis', P, H, H],
  'Borussia Mönchengladbach': [P, '', '', P, H], 'SL Benfica': [M, '', '', P, P], Roma: ['#8e1f2f', '', '', '#8e1f2f', '#f2ac40'], 'West Ham United': ['#7a263a', 'lengan', '#8cc8ea', P, P],
  'Real Betis Balompié': ['#0c8a48', 'garis', P, P, H], Ajax: [P, 'tengah', M, P, P], 'Sporting CP': ['#0b7a48', 'datar', P, H, H], 'VfL Wolfsburg': ['#6bbf35', '', '', '#6bbf35', P],
  'FC Porto': [B, 'garis', P, B, N], 'Olympique Lyonnais': [P, '', '', P, '#1c3f94'], 'Wolverhampton Wanderers': ['#fdb913', '', '', H, H], 'Bayer 04 Leverkusen': ['#e32219', '', '', H, P],
  'Valencia CF': [P, '', '', H, H], 'Aston Villa': ['#7b1b3d', 'lengan', '#95c5ea', P, P], 'LOSC Lille': [M, '', '', N, P], 'AS Monaco': [M, 'miring', P, P, H],
  'Olympique de Marseille': [P, '', '', P, '#2faee0'], 'Eintracht Frankfurt': [H, '', '', H, P], 'Levante Unión Deportiva': ['#1e4c9c', 'garis', '#a3123f', '#1e4c9c', K], 'Granada CF': [M, 'datar', P, '#1d3f8f', '#1d3f8f'],
  'Leeds United': [P, '', '', P, '#1d4489'], Burnley: ['#6c1d45', 'lengan', '#99d6ea', P, P], 'Getafe CF': [B, '', '', B, P], 'Olympiacos CFP': [M, 'garis', P, M, H], PSV: [M, 'garis', P, H, H],
  'RCD Espanyol de Barcelona': ['#1670c4', 'garis', P, '#1670c4', N], 'TSG Hoffenheim': ['#1c63b7', '', '', '#1c63b7', P], Fiorentina: ['#592c8c', '', '', '#592c8c', P], 'OGC Nice': [M, 'garis', H, H, P],
  'RC Celta de Vigo': ['#8ac7ea', '', '', P, N], 'Stade Rennais FC': [M, '', '', H, P], 'Club Brugge KV': ['#1b66b8', 'garis', H, H, P], 'River Plate': [P, 'miring-pita', M, H, H],
  'Brighton & Hove Albion': ['#1560b8', 'garis', P, '#1560b8', N], 'CA Osasuna': ['#c5122a', '', '', N, P], 'Crystal Palace': ['#1b458f', 'garis', '#c4122e', '#1b458f', P], 'Torino F.C.': ['#8a2432', '', '', P, P],
  'Boca Juniors': ['#123a86', 'pita', '#f7c928', '#123a86', H], 'Newcastle United': [H, 'garis', P, H, M], Southampton: [M, 'garis', P, H, H], 'Tigres U.A.N.L.': ['#f6b221', '', '', '#1c4a9b', '#1c4a9b'],
  'Beşiktaş JK': [H, 'garis', P, H, M], Cagliari: ['#b3152f', 'belah', '#16305f', '#16305f', P], 'SK Slavia Praha': [M, 'belah', P, P, H], 'U.S. Sassuolo Calcio': ['#00a651', 'garis', H, H, P],
  'SC Braga': [M, 'lengan', P, P, P], 'Shakhtar Donetsk': ['#f58220', '', '', H, H], 'U.C. Sampdoria': ['#1d5fb4', 'pita', P, P, H], 'CF Monterrey': ['#1c2f5e', 'garis', P, '#1c2f5e', M],
  Bologna: ['#b3152f', 'garis', '#16305f', P, P], 'Hertha BSC': [B, 'garis', P, B, N], Watford: [K, 'garis', H, H, M], 'Fenerbahçe SK': [K, 'garis', '#16305f', P, P], 'Deportivo Alavés': [B, 'garis', P, B, N],
  Feyenoord: [M, 'belah', P, H, H], Palmeiras: ['#0f6b43', '', '', P, P], 'Al Hilal': [B, '', '', B, P], 'FC Girondins de Bordeaux': ['#18264f', '', '', '#18264f', P], Genoa: ['#b3152f', 'belah', '#16305f', '#16305f', P],
  'Hellas Verona': ['#1c3f94', '', '', '#1c3f94', '#f7d21e'], 'Norwich City': [K, '', '', '#0f7a43', '#0b5a31'], 'Rangers FC': ['#1b4db1', '', '', P, P], 'Sport-Club Freiburg': [M, '', '', H, P],
  Trabzonspor: ['#7b1f3a', 'garis', '#5aa8dc', '#7b1f3a', P], 'Dynamo Kyiv': [P, '', '', P, '#1b4db1'], 'Udinese Calcio': [H, 'garis', P, H, M], 'VfB Stuttgart': [P, 'pita', M, P, P], 'Club América': ['#f7e27c', '', '', '#16305f', '#16305f'],
  'Racing Club de Lens': ['#f6c21c', 'garis', M, H, H], '1. FC Union Berlin': [M, '', '', P, P], 'Galatasaray SK': ['#f9b41c', 'belah', '#b5162b', '#b5162b', P], 'Rayo Vallecano': [P, 'miring-pita', M, P, H],
  'Grêmio': ['#4aa3dc', 'garis', H, H, P], 'FC Metz': ['#7d1c33', '', '', P, P], '1. FC Köln': [P, '', '', P, M], 'FC Nantes': [K, '', '', '#0f7a43', '#0b5a31'], 'Sheffield United': [M, 'garis', P, H, H], '1. FSV Mainz 05': [M, '', '', P, P],
  Fulham: [P, '', '', H, H], 'AS Saint-Étienne': ['#0f9150', '', '', P, P], Brentford: [M, 'garis', P, H, H], 'Dinamo Zagreb': [B, '', '', B, P], 'Stade Brestois 29': [M, '', '', P, P], Celtic: ['#0c8a48', 'datar', P, P, H],
  Fluminense: ['#7d1c33', 'garis', '#0f6b43', P, P], 'SV Werder Bremen': ['#109553', '', '', P, P], 'RSC Anderlecht': ['#5f2c84', '', '', '#5f2c84', P], 'FC Red Bull Salzburg': [P, '', '', M, M], 'AZ Alkmaar': [M, '', '', P, P],
  'FC Schalke 04': [B, '', '', P, P], 'West Bromwich Albion': ['#17264f', 'garis', P, P, M], 'Girona FC': [M, 'garis', P, M, H], 'Club Deportivo Guadalajara': [M, 'garis', P, N, N], 'Real Valladolid CF': ['#5f2c84', 'garis', P, P, H],
  Empoli: ['#1c63b7', '', '', '#1c63b7', P], 'Nottingham Forest': [M, '', '', P, P], Middlesbrough: [M, '', '', M, P], 'Kawasaki Frontale': ['#5ab0e0', '', '', H, H], 'Vissel Kobe': ['#8e1f3a', '', '', '#8e1f3a', P],
  'Stoke City': [M, 'garis', P, P, H], 'Queens Park Rangers': [B, 'datar', P, P, N], 'Cardiff City': [B, '', '', B, P], 'Swansea City': [P, '', '', P, H], 'Real Zaragoza': [P, '', '', '#1d4489', '#1d4489'], 'Hamburger SV': [P, '', '', M, B],
}

export const adaWarna = (klub) => klub in KLUB
const terang = (w) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(w.slice(i, i + 2), 16)); return 0.3 * r + 0.59 * g + 0.11 * b }

export function warnaKlub(klub) {
  const [baju, pola, kedua, celana, nomor] = KLUB[klub] ?? ['#f4f7f3', '', '', '#0c2f33', '#0c2f33']
  // kiper kuning, kecuali bajunya sudah kuning atau oranye
  const kuning = [K, '#fdb913', '#f58220', '#f6b221', '#f6c21c', '#f7e27c', '#f9b41c'].includes(baju)
  return { baju, pola, kedua: kedua || baju, celana, nomor, tepi: pola && pola !== 'lengan' ? (terang(nomor) > 130 ? '#10171c' : '#ffffff') : null, kiper: kuning ? ['#22282e', '#ffffff'] : ['#ffcf3f', '#0c2f33'] }
}
