// ===== map.js - Map Data & Rendering =====

// 80x60 map data - each row is exactly 80 characters
// Legend: . grass, T forest, ~ water, ^ mountain, # wall, + door, = bridge, D dark wall
// N=NPC position (renders as grass), K=king, S=shop, P=princess, B=boss
const MAP_DATA = [
'^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^DDDDDDDDDDDDDDDD^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',// 0
'^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^D  B         P D^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',// 1
'^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^D              D^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',// 2
'^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^DDDDDDD+DDDDDDDD^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',// 3
'^^^^^^^^^^^^^^^^^^^^^^^.......^^^...........^^^^^^.............^^^^^^^^^^^^^^^^^',// 4
'^^^^^^^^^^^^^^^^..........##########.##########..........^^^^^^^^^^^^^^^^^^^^^^^',// 5
'^^^^^^^^^^^^^^^^..........#   *    +.+   N    #..........^^^^^^^^^^^^^^^^^^^^^^^',// 6
'^^^^^^^^^^^^^^^^..........##########.##########..........^^^^^^^^^^^^^^^^^^^^^^^',// 7
'^^^^^^^^^^^^^^^^..............N^^^.........^^^N..............^^^^^^^^^^^^^^^^^^^',// 8
'..............TTTTTTTTT.........^^^^^.....^^^^^.........TTTTTTTTT...............',// 9
'............TTTTTTTTTTTTTT......^^^.......^^^......TTTTTTTTTTTTTT...............',//10
'~~~~~~~~~~TTTTTTTTTTTTTTTTT.....^^^.......^^^.....TTTTTTTTTTTTTTTTT~~~~~~~~~~...',//11
'~~~~~~~~~~~TTTTTTTTTTT..........^^^.......^^^..........TTTTTTTTTTT~~~~~~~~~~~~~~',//12
'~~~~~~~~~~~~TTTTTTTT........~~~~~~=======~~~~~~........TTTTTTTT~~~~~~~~~~~~~~~~~',//13
'~~~~~~~~~~~~~~T...............N.................N...............T~~~~~~~~~~~~~~~',//14
'................................................................................',//15
'...................TTTT.................N...................TTTT................',//16
'..............###########..................###########..........................',//17
'..............#  S N  N #..................# N  N  N #..........................',//18
'..............#         +..................+         #..........................',//19
'..............###########..................###########..........................',//20
'................................................................................',//21
'................................................................................',//22
'...........................#############........................................',//23
'...........................# K    N  N #........................................',//24
'...........................#           #........................................',//25
'...........................######+######........................................',//26
'...........................N......N.............................................',//27
'...........N....................................................................',//28
'................................................................................',//29
].join('\n');

// Parse map into 2D array
let mapGrid = [];

function parseMap() {
  const rows = MAP_DATA.split('\n');
  mapGrid = [];
  for (let y = 0; y < SCREEN_H; y++) {
    const row = rows[y] || '';
    mapGrid[y] = [];
    for (let x = 0; x < SCREEN_W; x++) {
      mapGrid[y][x] = row[x] || '.';
    }
  }
}

// Get tile at position
function getTile(x, y) {
  if (x < 0 || x >= SCREEN_W || y < 0 || y >= SCREEN_H) return '^';
  return mapGrid[y][x];
}

// Get tile info (handles special tiles that display differently)
function getTileInfo(ch) {
  const info = TILES[ch];
  if (!info) return TILES['.'];
  return info;
}

// Check if position is walkable
function isWalkable(x, y) {
  const ch = getTile(x, y);
  const info = getTileInfo(ch);
  return info.walkable;
}

// Get zone at position
function getZone(y) {
  for (const z of ZONES) {
    if (y >= z.rowStart && y <= z.rowEnd) return z;
  }
  return ZONES[ZONES.length - 1];
}

// Get display char for tile (NPCs show as their tile's display or '.')
function getDisplayChar(ch) {
  const info = TILES[ch];
  if (info && info.display !== undefined) return info.display;
  return ch;
}

// Render map to screen buffer
function renderMap(buf, px, py) {
  for (let y = 0; y < SCREEN_H; y++) {
    for (let x = 0; x < SCREEN_W; x++) {
      const ch = mapGrid[y][x];
      const info = getTileInfo(ch);
      const displayCh = getDisplayChar(ch);

      if (x === px && y === py) {
        buf[y][x] = { ch: '@', color: '#fff', bg: info.bg, animate: 'player' };
      } else {
        buf[y][x] = { ch: displayCh, color: info.color, bg: info.bg };
      }
    }
  }
}

// Find all NPC positions on map
function findNPCs() {
  const npcs = [];
  for (let y = 0; y < SCREEN_H; y++) {
    for (let x = 0; x < SCREEN_W; x++) {
      const ch = mapGrid[y][x];
      if (ch === 'N' || ch === 'K' || ch === 'S' || ch === 'P' || ch === 'B') {
        npcs.push({ x, y, type: ch });
      }
    }
  }
  return npcs;
}
