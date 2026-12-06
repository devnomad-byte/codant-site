/**
 * ant — Zed Blue-Black Illuminated Bio-Mech Pixel Sprite Engine
 * Precision low-slung mechanical ant silhouettes tuned for deep midnight slate (#080C14)
 * with machined steel highlights, signal crimson cores, and luminous amber/cyan optics.
 */
(function (global) {
  'use strict';

  const PALETTE = {
    '.': null,
    K: '#04070D', // Deep midnight outline
    I: '#1D283A', // Dark slate gunmetal frame (clearly legible on #080C14)
    G: '#475B78', // Anodized cool blue-steel carapace
    S: '#95AFCF', // Specular machined rim highlight
    W: '#F1F5FF', // Crisp white </> payload & ceramic canister
    B: '#A6B7D4', // Cool blue-grey tile bevel shadow
    D: '#9E2129', // Deep crimson shadow
    R: '#E5484D', // Signal crimson industrial body
    H: '#FF7075', // Rim specular crimson
    O: '#FF922B', // Luminous pheromone amber (antennae & gaster stripes)
    Y: '#FFD466', // Hot radiant gold specular
    T: '#38BDF8', // Zed electric sky-cyan optic / radar
    L: '#93E2FF', // Bright luminous cyan core
    A: '#FF3B5C', // Critical alert red
  };

  // Thermal / Pheromone X-Ray Palette (Deep electric blue + luminous amber conduits)
  const XRAY_PALETTE = {
    '.': null,
    K: '#030812',
    I: '#112240',
    G: '#1E3A5F',
    S: '#60A5FA',
    W: '#E0F2FE',
    B: '#38BDF8',
    D: '#163459',
    R: '#2563EB',
    H: '#60A5FA',
    O: '#FF922B',
    Y: '#FFE082',
    T: '#34D399',
    L: '#A7F3D0',
    A: '#FB7185',
  };

  function compileSprite(rows, pal, flipX) {
    const h = rows.length;
    const w = rows.reduce((m, r) => Math.max(m, r.length), 0);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    for (let y = 0; y < h; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const color = pal[row[x]];
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(flipX ? w - 1 - x : x, y, 1, 1);
      }
    }
    return canvas;
  }

  // 1. WORKER-IO (28x20) — Sleek Mechanical Carrier with Crisp </> Module
  const WORKER_A = [
    '.......................YO...',
    '......................G..G..',
    '...........GGGGGGGGGGG.G....',
    '..........GWWWWWWWWWWWG.YO..',
    '..........GWWKWWWKWWKWWG.G..',
    '..........GWKWWWKWWWWKWGG...',
    '..........GWWKWWKWWWKWWGGG..',
    '..GGGGG...GBBBBBBBBBBBGRRRG.',
    '.GRROORG...GGGGGGGGGGGRRLLG.',
    'GRROORROG..GGGRRRRGGGGRRTTG.',
    'GRROORROGGGRRHRRRHRGGRRRRGG.',
    'GDRROORRDGGGRRRRRRGGGGGGG...',
    '.GGDDDDGG..GSSGGSSG....GG...',
    '...GGGG...S..S..S..S........',
    '.........G..G....G..G.......',
    '........G..G......G..G......',
    '.......GG..G.......G..GG....',
    '..........GG.......GG.......',
    '............................',
    '............................',
  ];

  const WORKER_B = [
    '........................YO..',
    '.......................G..G.',
    '...........GGGGGGGGGGG.G....',
    '..........GWWWWWWWWWWWG..YO.',
    '..........GWWKWWWKWWKWWG..G.',
    '..........GWKWWWKWWWWKWGG...',
    '..........GWWKWWKWWWKWWGGG..',
    '..GGGGG...GBBBBBBBBBBBGRRRG.',
    '.GRROORG...GGGGGGGGGGGRRLLG.',
    'GRROORROG..GGGRRRRGGGGRRTTG.',
    'GRROORROGGGRRHRRRHRGGRRRRGG.',
    'GDRROORRDGGGRRRRRRGGGGGGG...',
    '.GGDDDDGG..GSSGGSSG....GG...',
    '...GGGG....S.S..S.S.........',
    '..........G..G..G..G........',
    '.........G...G..G...G.......',
    '........GG...GG.GG...GG.....',
    '............................',
    '............................',
    '............................',
  ];

  const WORKER_ROAM_A = [
    '.......................YO...',
    '......................G..G..',
    '.....................G......',
    '....................G...YO..',
    '...................G.....G..',
    '..................GGGGGGG...',
    '.................GRRHHRRRG..',
    '..GGGGG.........GRRRRRLLIG..',
    '.GRROORG..GGGGGGGRRRRRTTIG..',
    'GRROORROGGRRHRRRGRRRRRRGG...',
    'GRROORROGGRRRRRRGRRGGGG.....',
    'GDRROORRDGGGRRRRGG....GG....',
    '.GGDDDDGG..GSSGGSSG.........',
    '...GGGG...S..S..S..S........',
    '.........G..G....G..G.......',
    '........G..G......G..G......',
    '.......GG..G.......G..GG....',
    '..........GG.......GG.......',
    '............................',
    '............................',
  ];

  const WORKER_ROAM_B = [
    '........................YO..',
    '.......................G..G.',
    '......................G.....',
    '.....................G..YO..',
    '....................G....G..',
    '..................GGGGGGG...',
    '.................GRRHHRRRG..',
    '..GGGGG.........GRRRRRLLIG..',
    '.GRROORG..GGGGGGGRRRRRTTIG..',
    'GRROORROGGRRHRRRGRRRRRRGG...',
    'GRROORROGGRRRRRRGRRGGGG.....',
    'GDRROORRDGGGRRRRGG....GG....',
    '.GGDDDDGG..GSSGGSSG.........',
    '...GGGG....S.S..S.S.........',
    '..........G..G..G..G........',
    '.........G...G..G...G.......',
    '........GG...GG.GG...GG.....',
    '............................',
    '............................',
    '............................',
  ];

  // 2. SCOUT-RX (28x20) — Cool Steel Radar Recon Probe
  const SCOUT_A = [
    '...................LT...LT..',
    '...................S....S...',
    '..................G....G....',
    '.................G....G.....',
    '................GG...GG.....',
    '................GSSSSSSG....',
    '...............GSIISSSGGK...',
    '..GGGGG.......GSIIRTTLLTK...',
    '.GIIOIIG.GGGGGGSIIRTTTTTK...',
    'GIITTOIIGIGSSGGSIIGGGGGK....',
    'GIIOOIIIGGSSSSGGIIIGGGG.....',
    '.GGIIIIGG..GSG..GSG...GG....',
    '...GGGG...S..S..S..S........',
    '........GG...G..G...GG......',
    '.......G....G....G....G.....',
    '......GG...GG....GG...GG....',
    '............................',
    '............................',
    '............................',
    '............................',
  ];

  const SCOUT_B = [
    '..................LL...LL...',
    '...................S....S...',
    '..................G....G....',
    '.................G....G.....',
    '................GG...GG.....',
    '................GSSSSSSG....',
    '...............GSIISSSGGK...',
    '..GGGGG.......GSIIRTTLLTK...',
    '.GIIOIIG.GGGGGGSIIRTTTTTK...',
    'GIITTOIIGIGSSGGSIIGGGGGK....',
    'GIIOOIIIGGSSSSGGIIIGGGG.....',
    '.GGIIIIGG..GSG..GSG...GG....',
    '...GGGG....S.S..S.S.........',
    '.........GG..G..G..GG.......',
    '........G....G..G....G......',
    '.......GG...GG..GG...GG.....',
    '............................',
    '............................',
    '............................',
    '............................',
  ];

  // 3. SOLDIER-SEC (30x22) — Heavy Steel Sandbox Defender
  const SOLDIER_A = [
    '.......................YO.....',
    '......................S..S....',
    '................GGGGGGGGGG....',
    '...............GSSWWWWWWSSG...',
    '..............GSIIRRRRRRIISG..',
    '..............GSIRGLLLLGRISG..',
    '.GGGGGG......GSIIRGAAAAGRISGG.',
    'GRROORRG.GGGGGSSSSSSSSSSSSGYYG',
    'GRROORROGSSSSGSSIIIIIIIIISGGYG',
    'GRROORROGSGRRGSSIRRRRRRRISGYYG',
    'GDRROORRDGSSSGSSIIIIIIIIISGGYG',
    '.GGDDDDGG.GGGGGGGGGGGGGGGGGYYG',
    '...GGGG...GSSG...GSSG....GGGG.',
    '.........S...S...S...S........',
    '........G...G.....G...G.......',
    '.......GG..G.......G..GG......',
    '..........GG.......GG.........',
    '..............................',
    '..............................',
    '..............................',
    '..............................',
    '..............................',
  ];

  const SOLDIER_B = [
    '........................YO....',
    '.......................S..S...',
    '................GGGGGGGGGG....',
    '...............GSSWWWWWWSSG...',
    '..............GSIIRRRRRRIISG..',
    '..............GSIRGLLLLGRISG..',
    '.GGGGGG......GSIIRGAAAAGRISGG.',
    'GRROORRG.GGGGGSSSSSSSSSSSSGGYG',
    'GRROORROGSSSSGSSIIIIIIIIISGYYG',
    'GRROORROGSGRRGSSIRRRRRRRISGGYG',
    'GDRROORRDGSSSGSSIIIIIIIIISGYYG',
    '.GGDDDDGG.GGGGGGGGGGGGGGGGGGYG',
    '...GGGG....GSSG.GSSG.....GGGG.',
    '..........S..S...S..S.........',
    '.........G...G...G...G........',
    '........GG..GG...GG..GG.......',
    '..............................',
    '..............................',
    '..............................',
    '..............................',
    '..............................',
    '..............................',
  ];

  // 4. NURSE-GC (28x20) — Cleanroom Cryo-Compaction Unit
  const NURSE_A = [
    '.......................LT...',
    '......................S..S..',
    '......GGGGGGGGGG.....G......',
    '.....GWWWWWWWWWWG...G..LT...',
    '....GWWTLLTTLLTWWG.G....G...',
    '....GWWTTTTTTTTWWGGGGGGG....',
    '....GWWTLLTTLLTWWGRRRRRRG...',
    '..GGGBBBBBBBBBBBBGRRRTTLG...',
    '.GROOGGGGGGGGGGGGGRRRIIIG...',
    'GROORROG..GRRRRRGGRRRRGG....',
    'GDOOORODGGRRRRRRGGGGGG......',
    '.GGDDDDGG..GSG..GSG.........',
    '...GGGG...S..S..S..S........',
    '.........G..G....G..G.......',
    '........G..G......G..G......',
    '.......GG..G.......G..GG....',
    '..........GG.......GG.......',
    '............................',
    '............................',
    '............................',
  ];

  const NURSE_B = [
    '........................LL..',
    '.......................S..S.',
    '......GGGGGGGGGG......G.....',
    '.....GWWWWWWWWWWG....G.LL...',
    '....GWWTWWTTWWTWWG..G...G...',
    '....GWWTTTTTTTTWWGGGGGGG....',
    '....GWWTLTTTTLTWWGRRRRRRG...',
    '..GGGBBBBBBBBBBBBGRRRTTLG...',
    '.GROOGGGGGGGGGGGGGRRRIIIG...',
    'GROORROG..GRRRRRGGRRRRGG....',
    'GDOOORODGGRRRRRRGGGGGG......',
    '.GGDDDDGG..GSG..GSG.........',
    '...GGGG....S.S..S.S.........',
    '..........G..G..G..G........',
    '.........G...G..G...G.......',
    '........GG...GG.GG...GG.....',
    '............................',
    '............................',
    '............................',
    '............................',
  ];

  // 5. ARMY-SWARM (30x20) — Overclocked Encirclement Interceptor
  const ARMY_A = [
    '......................YO..YO..',
    '.....................S....S...',
    '.........S..S.......G....G....',
    '........GO..OG.....GGGGGGGG...',
    '..GGGGG.GG..GG....GIIOOOOIIG..',
    '.GIIOIIG.GGGGGGGGGIIROYYORIG..',
    'GIROORIOGIIOOOOIIGIIRRRRRIIGG.',
    'GIOYYOIIGIIRRRRIIGGIIIIIIIIGAG',
    'GIROORIOGGIIIIIIGG..GGGGGGGAG.',
    '.GGIIIIGG..GSG..GSG......GG...',
    '...GGGG...S..S..S..S..........',
    '........GG...G..G...GG........',
    '.......G....G....G....G.......',
    '......GG...GG....GG...GG......',
    '..............................',
    '..............................',
    '..............................',
    '..............................',
    '..............................',
    '..............................',
  ];

  const ARMY_B = [
    '.....................YY..YY...',
    '.....................S....S...',
    '..........S..S......G....G....',
    '.........GY..YG....GGGGGGGG...',
    '..GGGGG..GG..GG...GIIOOOOIIG..',
    '.GIIOIIG.GGGGGGGGGIIROYYORIG..',
    'GIROORIOGIIOOOOIIGIIRRRRRIIGG.',
    'GIOYYOIIGIIRRRRIIGGIIIIIIIIGG.',
    'GIROORIOGGIIIIIIGG..GGGGGGGAG.',
    '.GGIIIIGG..GSG..GSG.......GG..',
    '...GGGG....S.S..S.S...........',
    '.........GG..G..G..GG.........',
    '........G....G..G....G........',
    '.......GG...GG..GG...GG.......',
    '..............................',
    '..............................',
    '..............................',
    '..............................',
    '..............................',
    '..............................',
  ];

  // 6. QUEEN-00 (40x26) — Illuminated Protocol Brood Core
  const QUEEN_A = [
    '.........................SS.............',
    '........................GYYG............',
    '.........................SS.............',
    '.......................GGYYGG...........',
    '......................GSSSSSSG..........',
    '.....................GSIISSSGGK.........',
    '....................GSIIRRRRRGGK........',
    '.....GGGGGGGGGGG....GSIRGLLLLGIK........',
    '...GGRROOYYOORRRGG..GSIIRRRRRIIK........',
    '..GRROOYYYYYYOORRRGGGSSSSSSSSSSG........',
    '.GRROOYOYYYYOYOORRRGSSIIIIIIIISG........',
    '.GRROOYYOOOOYYOORRRGSSIRRRRRRISG........',
    '.GRROOYOYYYYOYOORRRGSSIIIIIIIISG........',
    '.GDRROOYYYYYYOORRRDG.GSSSSSSSSG.........',
    '..GGDRROOYYOORRRDGG...GSSGGSSG..........',
    '...GGGGGGGGGGGGGGG...GSSG..GSSG.........',
    '..GSSWWWWWWWWWWWWSSSSSSG....GSSG........',
    '.GSIIIIIIIIIIIIIIIIIIIISG..GSSSSG.......',
    'GSIIIGGGTTGGGIIIGGGTTGGGIGGGSSSSG.......',
    'GSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSG.......',
    '.GIIIIIIIIIIIIIIIIIIIIIIIIIIIIIG........',
    '..GGGGGGGGGGGGGGGGGGGGGGGGGGGGG.........',
    '........................................',
    '........................................',
    '........................................',
    '........................................',
  ];

  const QUEEN_B = [
    '.........................YY.............',
    '........................GOOOG...........',
    '.........................SS.............',
    '.......................GGOOOG...........',
    '......................GSSSSSSG..........',
    '.....................GSIISSSGGK.........',
    '....................GSIIRRRRRGGK........',
    '.....GGGGGGGGGGG....GSIRGTTTTGIK........',
    '...GGRROOOOOORRRGG..GSIIRRRRRIIK........',
    '..GRROOYYOOYYOORRRGGGSSSSSSSSSSG........',
    '.GRROOYOLLLLOYOORRRGSSIIIIIIIISG........',
    '.GRROOYYLTTLYYOORRRGSSIRRRRRRISG........',
    '.GRROOYOLLLLOYOORRRGSSIIIIIIIISG........',
    '.GDRROOYYOOYYOORRRDG.GSSSSSSSSG.........',
    '..GGDRROOOOOORRRDGG...GSSGGSSG..........',
    '...GGGGGGGGGGGGGGG...GSSG..GSSG.........',
    '..GSSWWWWWWWWWWWWSSSSSSG....GSSG........',
    '.GSIIIIIIIIIIIIIIIIIIIISG..GSSSSG.......',
    'GSIIIGGGLLGGGIIIGGGLLGGGIGGGSSSSG.......',
    'GSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSG.......',
    '.GIIIIIIIIIIIIIIIIIIIIIIIIIIIIIG........',
    '..GGGGGGGGGGGGGGGGGGGGGGGGGGGGG.........',
    '........................................',
    '........................................',
    '........................................',
    '........................................',
  ];

  const CODE_TILE = [
    'GGGGGGGGGGGGG',
    'GWWWWWWWWWWWG',
    'GWWKWWWKWKWWG',
    'GWKWWWKWWWKWG',
    'GWWKWKWWWKWWG',
    'GWWWWWWWWWWWG',
    'GBBBBBBBBBBBG',
    'GGGGGGGGGGGGG',
  ];

  const BUG_ORE = [
    '..GGGGGGGG..',
    '.GIIIIIIIIK.',
    'GIIAAAAAAIIG',
    'GIAKYYYYKAIG',
    'GIAAKAAKAAIG',
    'GIAKAAAAKAIG',
    '.GIIIIIIIIK.',
    '..GGGGGGGG..',
  ];

  const SHIELD_PYLON = [
    '...GGGG...',
    '..GLTTLG..',
    '..GTTTTG..',
    '.GIISSSIG.',
    '.GIGYYGIG.',
    '.GIIGGGIG.',
    'GIISSSSSIG',
    'GGGGGGGGGG',
  ];

  const EGG_CAPSULE = [
    '..GGGG..',
    '.GOYYOG.',
    'GOYWWYOG',
    'GOYYYYOG',
    '.GOOOOG.',
    '..GGGG..',
  ];

  function buildSet(frames) {
    return {
      normal: {
        right: frames.map((f) => compileSprite(f, PALETTE, false)),
        left: frames.map((f) => compileSprite(f, PALETTE, true)),
      },
      xray: {
        right: frames.map((f) => compileSprite(f, XRAY_PALETTE, false)),
        left: frames.map((f) => compileSprite(f, XRAY_PALETTE, true)),
      },
    };
  }

  const Sprites = {
    PALETTE,
    worker: buildSet([WORKER_A, WORKER_B]),
    workerIdle: buildSet([WORKER_A, WORKER_A, WORKER_B, WORKER_A]),
    workerRoam: buildSet([WORKER_ROAM_A, WORKER_ROAM_B]),
    scout: buildSet([SCOUT_A, SCOUT_B]),
    soldier: buildSet([SOLDIER_A, SOLDIER_B]),
    nurse: buildSet([NURSE_A, NURSE_B]),
    army: buildSet([ARMY_A, ARMY_B]),
    queen: buildSet([QUEEN_A, QUEEN_B]),
    props: {
      codeTile: compileSprite(CODE_TILE, PALETTE, false),
      codeTileXray: compileSprite(CODE_TILE, XRAY_PALETTE, false),
      bugOre: compileSprite(BUG_ORE, PALETTE, false),
      bugOreXray: compileSprite(BUG_ORE, XRAY_PALETTE, false),
      shieldPylon: compileSprite(SHIELD_PYLON, PALETTE, false),
      eggCapsule: compileSprite(EGG_CAPSULE, PALETTE, false),
    },
  };

  function drawSet(ctx, set, frameIndex, x, y, scale, facingLeft, xray, verticalScale = scale) {
    const mode = xray ? set.xray : set.normal;
    const list = facingLeft ? mode.left : mode.right;
    const img = list[Math.abs(frameIndex) % list.length];
    const dw = Math.round(img.width * scale);
    const dh = Math.round(img.height * verticalScale);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, Math.round(x - dw / 2), Math.round(y - dh / 2), dw, dh);
  }

  Sprites.draw = function (ctx, key, frameIndex, x, y, scale, facingLeft, xray) {
    drawSet(ctx, Sprites[key] || Sprites.worker, frameIndex, x, y, scale, facingLeft, xray);
  };

  const tileWidth = 28;
  const tileHeight = 22;
  const specimenRows = { queen: 0, scout: 1, worker: 2, soldier: 3, nurse: 4, army: 5 };
  const atlasImage = new Image();
  let specimens;
  atlasImage.addEventListener('load', () => {
    if (atlasImage.naturalWidth !== tileWidth * 2 || atlasImage.naturalHeight !== tileHeight * 6) return;
    const normal = document.createElement('canvas');
    normal.width = atlasImage.naturalWidth;
    normal.height = atlasImage.naturalHeight;
    normal.getContext('2d').drawImage(atlasImage, 0, 0);

    const blueprint = document.createElement('canvas');
    blueprint.width = normal.width;
    blueprint.height = normal.height;
    const ctx = blueprint.getContext('2d');
    ctx.drawImage(normal, 0, 0);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(81, 177, 241, 0.58)';
    ctx.fillRect(0, 0, blueprint.width, blueprint.height);
    specimens = { normal, blueprint };
  });
  atlasImage.src = new URL('../assets/codant-ant-sprites.svg?v=2', document.currentScript.src).href;

  Sprites.specimenWidth = tileWidth;
  Sprites.specimenHeight = tileHeight;
  Sprites.drawSpecimen = function (ctx, key, frameIndex, x, y, scale, facingLeft, xray, verticalScale = scale) {
    const row = specimenRows[key] ?? specimenRows.worker;
    const frame = key === 'workerIdle' ? 0 : Math.abs(frameIndex) % 2;
    if (!specimens) {
      drawSet(ctx, Sprites[key] || Sprites.worker, frame, x, y, scale, facingLeft, xray, verticalScale);
      return;
    }
    const width = Math.round(tileWidth * scale);
    const height = Math.round(tileHeight * verticalScale);
    const left = Math.round(x - width / 2);
    const top = Math.round(y - height / 2);
    const atlas = xray ? specimens.blueprint : specimens.normal;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (facingLeft) ctx.scale(-1, 1);
    ctx.drawImage(atlas, frame * tileWidth, row * tileHeight, tileWidth, tileHeight,
      facingLeft ? -left - width : left, top, width, height);
    ctx.restore();
  };

  Sprites.drawProp = function (ctx, propName, x, y, scale, xray) {
    const img = (xray && Sprites.props[propName + 'Xray']) || Sprites.props[propName];
    if (!img) return;
    const dw = Math.round(img.width * scale);
    const dh = Math.round(img.height * scale);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, Math.round(x - dw / 2), Math.round(y - dh / 2), dw, dh);
  };

  global.AntSprites = Sprites;
})(window);
