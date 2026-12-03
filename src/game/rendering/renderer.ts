import {
  GAME_CONFIG, type Tile, type TileType, type Direction, type Building, BUILDINGS, TILE_PALETTE, type NPC,
} from '@/game/types';

export interface SpriteFrame { x: number; y: number; width: number; height: number; }
export interface SpriteSheet {
  image: HTMLImageElement | HTMLCanvasElement | null;
  frames: Record<string, SpriteFrame[]>;
  frameWidth: number;
  frameHeight: number;
  loaded: boolean;
}

const spriteCache = new Map<string, SpriteSheet>();
const COLORS: Record<string, string[]> = {
  player: ['#29232b','#4a3b3d','#e8b18e','#bd806b','#a94d43','#d87961','#713842','#303d55','#53617a','#ead7ad','#b77a43'],
  npc_yukino: ['#302a37','#66546b','#f1c3a5','#c88d79','#7963a5','#aa8fc9','#51436f','#4a4966','#77718f','#eadbc8','#d8b5e0'],
  npc_adol: ['#935a35','#c28a52','#efbd93','#c8896e','#557d85','#83adb0','#34515d','#4a4c5b','#777987','#493c39','#d9b16b'],
  npc_ronzel: ['#302b29','#62514a','#dca47d','#a96e5a','#55764c','#8eae67','#36523d','#424f43','#6d8061','#4a382c','#dfbd7a'],
  npc_mirano: ['#ddd5c6','#fff1d6','#e7b99a','#b98270','#526c86','#91b5c3','#35465f','#394455','#65758a','#3e3839','#b5c5d5'],
  npc_george: ['#c2b9a9','#e9e2d3','#e0b18c','#b77d69','#89664e','#b28d68','#5e483e','#4d4946','#77716a','#403735','#d4b77b'],
  npc_toto: ['#704a35','#a8784c','#dba57f','#a86d59','#8a594b','#c18468','#5d3b3d','#4e3d39','#786052','#39302d','#e0bd79'],
  npc_warlord: ['#25222a','#55424a','#d7a17f','#986454','#793f43','#b15d54','#482e3d','#34333e','#5a5361','#26252b','#c6a05e'],
  npc_sana: ['#24283e','#515b79','#e8b89c','#b97e70','#3f526f','#6984a7','#29394f','#333848','#5b6477','#272a35','#9cb8c6'],
};

const TILE_TYPES: TileType[] = [
  'grass','dirt','cobblestone','water','bridge','flower_red','flower_yellow','flower_blue','bush',
  'tree_oak','tree_palm','fence_h','fence_v','rock','bench','lamp','sign','building_wall',
  'building_roof','building_door','building_window','plaza',
];

function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
}
function poly(ctx: CanvasRenderingContext2D, pts: Array<[number, number]>, color: string) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fill();
}
function noise(x: number, y: number, salt = 0) {
  const n = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
  return n - Math.floor(n);
}
function shade(hex: string, offset: number): string {
  const value = Number.parseInt(hex.replace('#',''), 16);
  if (!Number.isFinite(value)) return hex;
  const channels = [value >> 16 & 255, value >> 8 & 255, value & 255]
    .map(v => Math.max(0, Math.min(255, v + offset)));
  return '#' + channels.map(v => v.toString(16).padStart(2,'0')).join('');
}

export function createProceduralSpritesheet(key: string): SpriteSheet {
  const cached = spriteCache.get(key); if (cached) return cached;
  const fw = 32, fh = 48, canvas = document.createElement('canvas');
  canvas.width = fw * 3; canvas.height = fh * 4;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.imageSmoothingEnabled = false;
  const frames: Record<string, SpriteFrame[]> = {
    down:[],up:[],left:[],right:[],down_idle:[],up_idle:[],left_idle:[],right_idle:[],
  };
  (['down','up','left','right'] as Direction[]).forEach((dir, row) => {
    for (let f = 0; f < 3; f++) {
      drawCharacter(ctx, f * fw, row * fh, key, dir, f);
      frames[dir].push({x:f*fw,y:row*fh,width:fw,height:fh});
    }
    frames[dir + '_idle'].push({x:0,y:row*fh,width:fw,height:fh});
  });
  const sheet: SpriteSheet = {image:canvas,frames,frameWidth:fw,frameHeight:fh,loaded:true};
  spriteCache.set(key,sheet); return sheet;
}

function drawCharacter(ctx: CanvasRenderingContext2D, ox: number, oy: number, key: string, dir: Direction, frame: number) {
  const c = COLORS[key] || COLORS.player;
  const [hair,hairLight,skin,skinShadow,shirt,shirtLight,shirtDark,pants,pantsLight,shoes,accent] = c;
  const bob = frame === 1 ? -1 : frame === 2 ? 1 : 0;
  const leg = frame === 1 ? -2 : frame === 2 ? 2 : 0;
  const p = (x:number,y:number,w:number,h:number,color:string) => rect(ctx,ox+x*2,oy+y*2+bob,w*2,h*2,color);
  // Pixel shadow, split legs and shoes.
  rect(ctx,ox+7,oy+42,18,4,'#26332c');
  p(5+leg,34,5,6,pants); p(6+leg,35,2,3,pantsLight);
  p(10-leg,34,5,6,pants); p(11-leg,35,2,3,pantsLight);
  p(5+leg,40,5,2,shoes); p(10-leg,40,5,2,shoes);
  // Jacket and arms; stepped edges create an actual character silhouette.
  p(4,21,8,12,shirtDark); p(5,20,7,13,shirt);
  p(6,21,4,2,shirtLight); p(7,24,2,6,shirtDark); p(9,24,1,6,shirtLight);
  if (dir === 'down' || dir === 'up') {
    p(2,22-(frame===1?1:0),3,8,shirtDark); p(3,24,2,5,shirtLight);
    p(12,22+(frame===1?1:0),3,8,shirtDark); p(12,29,2,2,skin);
  } else if (dir === 'left') {
    p(2,22,3,9,shirtDark); p(3,26,2,4,skin); p(10,23,2,7,shirtDark);
  } else {
    p(11,22,3,9,shirtDark); p(11,26,2,4,skin); p(4,23,2,7,shirtDark);
  }
  // Neck and head with shaded cheeks.
  p(7,17,4,4,skinShadow); p(6,8,7,10,skinShadow); p(7,8,6,9,skin);
  p(8,9,3,2,'#f3c7a8');
  if (dir === 'down') {
    p(6,6,8,4,hair); p(5,8,2,4,hair); p(7,5,5,2,hairLight);
    p(6,11,2,2,hair); p(12,11,1,2,hair); p(8,12,1,1,'#352d31'); p(11,12,1,1,'#352d31');
  } else if (dir === 'up') {
    p(5,6,9,7,hair); p(6,12,7,3,hair); p(7,5,5,2,hairLight);
  } else if (dir === 'left') {
    p(5,6,8,4,hair); p(5,8,3,7,hair); p(7,5,5,2,hairLight); p(6,12,2,2,hair);
  } else {
    p(5,6,8,4,hair); p(10,8,3,7,hair); p(7,5,5,2,hairLight); p(11,12,2,2,hair);
  }
  if (key === 'player') {
    p(dir==='left'?11:3,21,2,10,'#6d4831');
    p(dir==='left'?11:3,22,1,6,'#bd8752');
    p(4,29,1,2,accent);
  } else if (key === 'npc_yukino') {
    p(5,14,2,2,hairLight); p(11,14,2,2,hairLight);
  } else if (key === 'npc_adol') {
    p(6,7,2,1,accent);
  } else if (key === 'npc_ronzel') {
    p(6,18,6,2,'#d6c5a1');
  } else if (key === 'npc_mirano' || key === 'npc_george') {
    p(7,12,5,1,'#f4e8d3');
  } else if (key === 'npc_warlord') {
    p(5,19,8,2,accent);
  } else if (key === 'npc_sana') {
    p(5,7,8,2,hairLight);
  }
}

export function createTileSpritesheet(): SpriteSheet {
  const cached = spriteCache.get('tiles'); if (cached) return cached;
  const fw = 32, fh = 32, canvas = document.createElement('canvas');
  canvas.width = fw * TILE_TYPES.length; canvas.height = fh;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.imageSmoothingEnabled = false;
  const frames: Record<string, SpriteFrame[]> = {};
  TILE_TYPES.forEach((type,i) => {
    const x=i*fw; drawTile(ctx,x,0,type); frames[type]=[{x,y:0,width:fw,height:fh}];
  });
  const sheet: SpriteSheet={image:canvas,frames,frameWidth:fw,frameHeight:fh,loaded:true};
  spriteCache.set('tiles',sheet); return sheet;
}

function drawTile(ctx: CanvasRenderingContext2D,x:number,y:number,type:TileType) {
  if (type.startsWith('flower_')) {
    const petal=type==='flower_red'?'#e77c67':type==='flower_yellow'?'#f3d36e':'#8bb9dd';
    for (const [fx,fy] of [[8,7],[22,12],[14,23]]) {
      rect(ctx,x+fx,y+fy+3,2,7,'#477b42'); rect(ctx,x+fx-2,y+fy,5,3,petal);
      rect(ctx,x+fx,y+fy-2,3,7,petal); rect(ctx,x+fx,y+fy,2,2,'#f4e4ad');
    }
    return;
  }
  rect(ctx,x,y,32,32,TILE_PALETTE[type]||'#5f8b3b');
  if (type==='grass') {
    for(let gy=0;gy<32;gy+=4) for(let gx=gy%8;gx<32;gx+=7) {
      const n=noise(gx,gy,3);
      if(n>0.66) rect(ctx,x+gx,y+gy,2+(n>0.88?2:0),2,'#5e9844');
      else if(n<0.08) rect(ctx,x+gx,y+gy,2,2,'#376d38');
    }
    rect(ctx,x+4,y+9,2,4,'#77a84a'); rect(ctx,x+24,y+21,2,5,'#376b38'); return;
  }
  if(type==='dirt') {
    for(let i=0;i<26;i++) {
      const sx=Math.floor(noise(i,2,7)*29)+1, sy=Math.floor(noise(i,5,11)*29)+1;
      rect(ctx,x+sx,y+sy,2+(i%4===0?2:0),1+(i%3),i%3===0?'#b68a56':'#785336');
    }
    rect(ctx,x+2,y+28,28,2,'#795538'); return;
  }
  if(type==='cobblestone'||type==='plaza') {
    const colors=type==='plaza'?['#d9c9a8','#bcae92','#eee0bf']:['#9e9e83','#777e70','#c1bd9c'];
    for(let row=0;row<4;row++) for(let col=0;col<4;col++) {
      const xx=x+col*8+(row%2?3:0), yy=y+row*8;
      const color=colors[Math.floor(noise(col,row,19)*colors.length)];
      rect(ctx,xx,yy,6,6,color); rect(ctx,xx,yy,6,1,type==='plaza'?'#e7d8b7':'#c8c4a0');
      rect(ctx,xx,yy+5,6,1,type==='plaza'?'#ab9c83':'#687366');
    } return;
  }
  if(type==='water') {
    rect(ctx,x,y,32,32,'#347f9b'); rect(ctx,x,y+2,32,3,'#286d87');
    for(let row=0;row<4;row++) {
      const sx=Math.floor(noise(row,9,13)*18)+3;
      rect(ctx,x+sx,y+5+row*7,8+(row%2)*5,2,'#84c3c0');
      rect(ctx,x+sx+3,y+7+row*7,4,1,'#b0d6c5');
    }
    rect(ctx,x,y+30,32,2,'#245d78'); return;
  }
  if(type==='bridge') {
    rect(ctx,x,y,32,32,'#694b36'); rect(ctx,x+1,y+1,30,29,'#a8774d');
    for(let row=0;row<7;row++) {
      const yy=y+row*4+1; rect(ctx,x+2,yy,28,1,'#d5a16a'); rect(ctx,x+2,yy+3,28,1,'#805638');
      for(let col=0;col<4;col++) rect(ctx,x+5+col*7,yy+1,1,2,'#684832');
    } return;
  }
  if(type==='tree_oak'||type==='tree_palm'||type==='bush'||type==='rock'||type==='bench'||type==='lamp'||type==='sign'||type==='fence_h'||type==='fence_v') {
    drawObject(ctx,x,y,type);
  }
}
function drawObject(ctx:CanvasRenderingContext2D,x:number,y:number,type:TileType) {
  if(type==='tree_oak') {
    rect(ctx,x+13,y+17,7,14,'#68452f'); rect(ctx,x+14,y+19,3,10,'#a06b42');
    rect(ctx,x+3,y+7,26,19,'#285d3b'); rect(ctx,x+7,y+3,19,22,'#397649');
    rect(ctx,x+10,y+5,12,12,'#5b9452'); rect(ctx,x+5,y+10,7,8,'#4a874c'); rect(ctx,x+20,y+12,7,8,'#2e6a41');
  } else if(type==='tree_palm') {
    rect(ctx,x+14,y+12,5,20,'#80583b');
    for(let i=0;i<5;i++) rect(ctx,x+14,y+14+i*3,5,1,'#c0915b');
    poly(ctx,[[x+16,y+12],[x-4,y+5],[x+7,y+14]],'#2f7948');
    poly(ctx,[[x+17,y+12],[x+36,y+5],[x+25,y+15]],'#317d4b');
    poly(ctx,[[x+16,y+11],[x+7,y-3],[x+16,y+5]],'#408a50');
    poly(ctx,[[x+17,y+11],[x+27,y-3],[x+19,y+6]],'#276b43');
  } else if(type==='bush') {
    rect(ctx,x+2,y+18,28,11,'#24583a'); rect(ctx,x+4,y+12,10,12,'#34764a');
    rect(ctx,x+12,y+8,12,15,'#43854e'); rect(ctx,x+21,y+13,9,11,'#2f6a43');
    rect(ctx,x+8,y+11,5,4,'#74a35a'); rect(ctx,x+17,y+10,5,4,'#699c52');
  } else if(type==='rock') {
    rect(ctx,x+5,y+17,23,11,'#586a66'); rect(ctx,x+9,y+10,16,11,'#87918a');
    rect(ctx,x+13,y+7,8,8,'#aab0a1'); rect(ctx,x+8,y+22,17,3,'#465853'); rect(ctx,x+12,y+12,5,2,'#d2d0b6');
  } else if(type==='bench') {
    rect(ctx,x+3,y+12,27,5,'#6d4932'); rect(ctx,x+4,y+10,25,4,'#b37a4b');
    rect(ctx,x+5,y+18,3,12,'#50392d'); rect(ctx,x+25,y+18,3,12,'#50392d');
    rect(ctx,x+4,y+8,25,3,'#94633e'); rect(ctx,x+7,y+9,18,1,'#d2a06a');
  } else if(type==='lamp') {
    rect(ctx,x+14,y+10,4,21,'#574238'); rect(ctx,x+11,y+6,10,7,'#654b39');
    rect(ctx,x+12,y+7,8,5,'#f1d28a'); rect(ctx,x+13,y+8,6,3,'#fff0bc');
    rect(ctx,x+10,y+5,12,2,'#3c3734'); rect(ctx,x+13,y+30,6,2,'#493a34');
  } else if(type==='sign') {
    rect(ctx,x+14,y+16,4,15,'#644631'); rect(ctx,x+3,y+4,26,15,'#6c4c35');
    rect(ctx,x+5,y+6,22,10,'#dfc28b'); rect(ctx,x+8,y+9,16,2,'#8f6442');
    rect(ctx,x+10,y+12,11,1,'#a27d52');
  } else if(type==='fence_h') {
    rect(ctx,x,y+8,32,4,'#77533a'); rect(ctx,x,y+20,32,4,'#684832');
    for(let i=0;i<4;i++){rect(ctx,x+2+i*9,y+4,4,24,'#9b7048');rect(ctx,x+2+i*9,y+4,4,2,'#d3a36b');}
  } else if(type==='fence_v') {
    rect(ctx,x+8,y,4,32,'#77533a'); rect(ctx,x+20,y,4,32,'#684832');
    for(let i=0;i<4;i++) rect(ctx,x+3,y+2+i*9,26,4,'#9b7048');
  }
}

export function createBuildingSpritesheet(building:Building):SpriteSheet {
  const key='building_'+building.id, cached=spriteCache.get(key); if(cached) return cached;
  const tile=GAME_CONFIG.tileSize, width=building.width*tile, height=building.height*tile;
  const canvas=document.createElement('canvas'); canvas.width=width; canvas.height=height;
  const ctx=canvas.getContext('2d'); if(!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.imageSmoothingEnabled=false;
  const roof=building.roofColor, wall=building.wallColor, trim=building.accentColor;
  const darkRoof=shade(roof,-38), lightRoof=shade(roof,22), darkWall=shade(wall,-34), lightWall=shade(wall,22);

  // Ground shadow, raised foundation and shaded side face.
  rect(ctx,22,height-28,width-34,22,'#253b2d'); rect(ctx,30,height-35,width-54,18,'#43543b');
  rect(ctx,22,height*.47,width-42,height*.48,darkWall);
  rect(ctx,width-92,height*.45,66,height*.49,shade(wall,-48));
  rect(ctx,30,height*.46,width-112,height*.46,wall);
  rect(ctx,30,height*.46,width-112,9,lightWall);
  rect(ctx,30,height-44,width-112,12,trim); rect(ctx,30,height-32,width-48,7,darkWall);

  // Irregular brick/siding highlights.
  for(let row=0;row<5;row++) {
    const yy=Math.round(height*.51+row*21);
    for(let col=0;col<Math.floor((width-120)/54);col++) {
      const xx=42+col*54+(row%2)*20;
      rect(ctx,xx,yy,28+(col%2)*7,2,shade(wall,row%2?-17:11));
      rect(ctx,xx+4,yy+4,3,2,lightWall);
    }
  }

  // Pitched roof: two light planes, heavy eaves, staggered tile rows.
  poly(ctx,[[9,height*.48],[width*.5,13],[width-9,height*.48],[width-25,height*.58],[width*.5,height*.35],[25,height*.58]],darkRoof);
  poly(ctx,[[width*.5,13],[width-9,height*.48],[width-25,height*.58],[width*.5,height*.35]],roof);
  poly(ctx,[[9,height*.48],[width*.5,13],[width*.5,height*.35],[25,height*.58]],shade(roof,-14));
  for(let row=0;row<8;row++) {
    const yy=38+row*17, inset=Math.max(10,Math.round(row*12));
    for(let col=0;col<Math.floor((width-inset*2)/29);col++) {
      const xx=inset+col*29+(row%2)*14, side=xx<width*.5?darkRoof:lightRoof;
      rect(ctx,xx,yy,23,3,side); rect(ctx,xx+2,yy+3,18,2,shade(side,-12));
    }
  }
  rect(ctx,width*.5-5,10,10,height*.36,lightRoof);
  rect(ctx,12,height*.48,width-24,9,darkRoof); rect(ctx,18,height*.48+2,width-36,3,lightRoof);

  // Chimney.
  rect(ctx,width*.77,26,28,76,'#714c3a'); rect(ctx,width*.77-5,22,38,10,'#c28f68');
  rect(ctx,width*.77+5,42,4,42,'#a66f54'); rect(ctx,width*.77+14,42,3,42,'#583f38');

  // Front gable and timber.
  poly(ctx,[[width*.27,height*.48],[width*.5,height*.31],[width*.73,height*.48]],shade(wall,7));
  rect(ctx,width*.5-3,height*.36,6,height*.11,trim); rect(ctx,width*.31,height*.47,width*.38,5,trim);

  // Deep window recesses with warm inner panes.
  const windowY=Math.round(height*.59), windowXs=[Math.round(width*.16),Math.round(width*.68)];
  for(const wx of windowXs) {
    rect(ctx,wx-4,windowY-4,58,64,'#4c3932'); rect(ctx,wx,windowY,50,56,'#d2ae73');
    rect(ctx,wx+4,windowY+4,42,42,'#6a9eaa');
    rect(ctx,wx+6,windowY+6,16,15,'#b6d5c8'); rect(ctx,wx+25,windowY+6,16,15,'#87b8c0');
    rect(ctx,wx+6,windowY+25,16,14,'#82abb2'); rect(ctx,wx+25,windowY+25,16,14,'#c2d9c2');
    rect(ctx,wx+23,windowY+4,4,42,'#6f573d'); rect(ctx,wx+4,windowY+22,42,4,'#6f573d');
    rect(ctx,wx-5,windowY+49,60,7,trim); rect(ctx,wx-2,windowY+56,54,3,darkWall);
  }

  // Recessed plank door, brass handle, porch and steps.
  const doorX=Math.round(width*.45), doorY=height-116;
  rect(ctx,doorX-8,doorY-7,80,104,'#4f3931'); rect(ctx,doorX-3,doorY-3,70,99,'#c19a6b');
  rect(ctx,doorX,doorY,64,94,'#674535'); rect(ctx,doorX+7,doorY+7,50,81,'#80583e');
  rect(ctx,doorX+13,doorY+14,38,27,'#98704b'); rect(ctx,doorX+13,doorY+51,38,27,'#6c4937');
  rect(ctx,doorX+48,doorY+46,5,7,'#f2d27c'); rect(ctx,doorX-13,doorY-12,90,8,trim);
  rect(ctx,doorX-8,doorY+95,80,7,'#674c3b'); rect(ctx,doorX-15,doorY+103,94,7,'#987352');
  rect(ctx,doorX-21,doorY+111,106,5,'#6b5846');

  // Hanging sign and little plants near the entrance.
  rect(ctx,width*.29,height*.55,4,33,'#684831'); rect(ctx,width*.24,height*.54,58,25,'#634633');
  rect(ctx,width*.24+4,height*.54+4,50,16,trim); rect(ctx,width*.24+10,height*.54+10,34,3,shade(trim,-28));
  drawPlant(ctx,28,height-77); drawPlant(ctx,width-76,height-77);

  const sheet:SpriteSheet={image:canvas,frames:{default:[{x:0,y:0,width,height}]},frameWidth:width,frameHeight:height,loaded:true};
  spriteCache.set(key,sheet); return sheet;
}
function drawPlant(ctx:CanvasRenderingContext2D,x:number,y:number) {
  rect(ctx,x+5,y+17,24,14,'#9d583c'); rect(ctx,x+3,y+15,28,5,'#d08b5e');
  rect(ctx,x+9,y+7,7,10,'#34734a'); rect(ctx,x+14,y+1,8,13,'#4e9655');
  rect(ctx,x+20,y+8,8,8,'#2f6b45'); rect(ctx,x+14,y+5,3,3,'#9bbd65');
}

export function getTileSprite(type:TileType):SpriteFrame {
  const sheet=createTileSpritesheet(); return (sheet.frames[type]||sheet.frames.grass)[0];
}
export function getBuildingSprite(building:Building):SpriteFrame { return createBuildingSpritesheet(building).frames.default[0]; }
export function getPlayerSprite(direction:Direction,isMoving:boolean,frame:number):SpriteFrame {
  const sheet=createProceduralSpritesheet('player'), frames=sheet.frames[isMoving?direction:direction+'_idle']||sheet.frames.down_idle;
  return frames[frame%frames.length];
}
export function getNPCSprite(key:string,direction:Direction,isMoving:boolean,frame:number):SpriteFrame {
  const sheet=createProceduralSpritesheet(key), frames=sheet.frames[isMoving?direction:direction+'_idle']||sheet.frames.down_idle;
  return frames[frame%frames.length];
}

export function renderMap(ctx:CanvasRenderingContext2D,map:Tile[][],cameraX:number,cameraY:number,canvasWidth:number,canvasHeight:number,tileSize:number) {
  const sx=Math.max(0,Math.floor(cameraX/tileSize)-2), sy=Math.max(0,Math.floor(cameraY/tileSize)-3);
  const ex=Math.min(map[0].length,Math.ceil((cameraX+canvasWidth)/tileSize)+2);
  const ey=Math.min(map.length,Math.ceil((cameraY+canvasHeight)/tileSize)+3);
  const sheet=createTileSpritesheet();
  ctx.fillStyle='#4f8244'; ctx.fillRect(0,0,canvasWidth,canvasHeight);
  const layers:Tile['layer'][]=['ground','ground_decoration','collision','above'];
  for(const layer of layers) for(let y=sy;y<ey;y++) for(let x=sx;x<ex;x++) {
    const tile=map[y]?.[x]; if(!tile||tile.layer!==layer) continue;
    const px=x*tileSize-cameraX, py=y*tileSize-cameraY;
    if(layer==='collision') {
      if(tile.type==='building_wall'||tile.type==='building_door') continue;
      if(tile.type==='tree_oak'||tile.type==='tree_palm') drawTallTree(ctx,px,py,tile.type);
      else drawObject(ctx,px,py,tile.type);
      continue;
    }
    const frame=sheet.frames[tile.type]?.[0]||sheet.frames.grass[0];
    ctx.drawImage(sheet.image as HTMLCanvasElement,frame.x,frame.y,frame.width,frame.height,Math.round(px),Math.round(py),tileSize,tileSize);
  }
}

function drawTallTree(ctx:CanvasRenderingContext2D,x:number,y:number,type:TileType) {
  if(type==='tree_oak') {
    rect(ctx,x+2,y+20,29,12,'rgba(30,48,35,.32)');
    rect(ctx,x+13,y+9,8,28,'#6b4932'); rect(ctx,x+15,y+10,3,25,'#a27045');
    rect(ctx,x+6,y-22,22,36,'#275c3b'); rect(ctx,x-2,y-12,24,32,'#347649');
    rect(ctx,x+13,y-31,23,35,'#2e6942'); rect(ctx,x+4,y-35,24,31,'#3c7d49');
    rect(ctx,x+9,y-28,15,17,'#599451'); rect(ctx,x-1,y-10,14,13,'#4c8a4e');
    rect(ctx,x+25,y-9,12,15,'#245d3a'); rect(ctx,x+5,y-3,22,9,'#2a623c');
    rect(ctx,x+8,y-30,6,5,'#79a85b'); rect(ctx,x+22,y-22,7,5,'#6b9f55');
  } else {
    rect(ctx,x+14,y-1,6,34,'#78563b'); rect(ctx,x+15,y+5,4,3,'#b88b56');
    rect(ctx,x+14,y+13,6,2,'#b88b56'); rect(ctx,x+14,y+21,6,2,'#b88b56');
    poly(ctx,[[x+17,y-3],[x-17,y-30],[x+4,y-7]],'#2d7045');
    poly(ctx,[[x+17,y-3],[x+49,y-31],[x+30,y-6]],'#357e4c');
    poly(ctx,[[x+17,y-4],[x+5,y-49],[x+22,y-13]],'#438c50');
    poly(ctx,[[x+17,y-4],[x+34,y-47],[x+23,y-9]],'#2b7044');
    poly(ctx,[[x+17,y-3],[x-4,y-45],[x+11,y-13]],'#397f4a');
    rect(ctx,x+12,y-7,12,5,'#a77a4d'); rect(ctx,x+14,y-9,8,4,'#d0a365');
  }
}

export function renderBuildings(ctx:CanvasRenderingContext2D,buildings:Building[],cameraX:number,cameraY:number,tileSize:number) {
  buildings.forEach(building=>{
    const sheet=createBuildingSpritesheet(building), frame=sheet.frames.default[0];
    ctx.drawImage(sheet.image as HTMLCanvasElement,frame.x,frame.y,frame.width,frame.height,
      Math.round(building.x*tileSize-cameraX),Math.round(building.y*tileSize-cameraY),frame.width,frame.height);
  });
}

function drawCharacterAt(ctx:CanvasRenderingContext2D,x:number,y:number,key:string,direction:Direction,moving:boolean,frame:number) {
  const sprite=getNPCSprite(key,direction,moving,frame), sheet=createProceduralSpritesheet(key);
  ctx.drawImage(sheet.image as HTMLCanvasElement,sprite.x,sprite.y,sprite.width,sprite.height,Math.round(x-16),Math.round(y-46),32,48);
}
export function renderPlayer(ctx:CanvasRenderingContext2D,x:number,y:number,direction:Direction,isMoving:boolean,animationFrame:number,cameraX:number,cameraY:number,tileSize:number) {
  drawCharacterAt(ctx,x*tileSize-cameraX,y*tileSize-cameraY,'player',direction,isMoving,animationFrame);
}
export function renderNPCs(ctx:CanvasRenderingContext2D,npcs:NPC[],cameraX:number,cameraY:number,tileSize:number) {
  const byName=new Map(BUILDINGS.map(b=>[b.name,b]));
  npcs.forEach((npc,index)=>{
    if(npc.location==='Undisclosed') return;
    const building=byName.get(npc.location); if(!building) return;
    const nx=(building.entrance.x+((index%3)-1)*.35)*tileSize-cameraX;
    const ny=(building.entrance.y-2)*tileSize-cameraY;
    const direction:Direction=index%2===0?'down':'left';
    drawCharacterAt(ctx,nx,ny,npc.spriteKey,direction,false,0);
    ctx.font='bold 10px monospace';
    const width=Math.ceil(ctx.measureText(npc.name).width)+12;
    rect(ctx,nx-width/2+16-2,ny-17,width,14,'#2c2928');
    rect(ctx,nx-width/2+16-2,ny-18,width,2,'#d8b77d');
    ctx.fillStyle='#f8e6bd'; ctx.textAlign='center'; ctx.fillText(npc.name,nx,ny-7); ctx.textAlign='start';
  });
}

export function renderInteractionPrompt(ctx:CanvasRenderingContext2D,prompt:{buildingId:string|null;visible:boolean;x:number;y:number},cameraX:number,cameraY:number,tileSize:number) {
  if(!prompt.visible||!prompt.buildingId) return;
  const building=BUILDINGS.find(b=>b.id===prompt.buildingId); if(!building) return;
  const screenX=prompt.x*tileSize-cameraX, screenY=prompt.y*tileSize-cameraY-40;
  const label='E  ENTER '+building.name.toUpperCase();
  ctx.font='bold 11px monospace';
  const width=ctx.measureText(label).width+22, height=24, bx=Math.round(screenX-width/2), by=Math.round(screenY-height/2);
  rect(ctx,bx+3,by+4,width,height,'rgba(18,27,23,.35)');
  rect(ctx,bx,by,width,height,'#2b2a28'); rect(ctx,bx+2,by+2,width-4,height-4,'#4c4436');
  rect(ctx,bx+4,by+4,width-8,height-8,'#272c27'); rect(ctx,bx+3,by+2,width-6,2,'#e8ca8d');
  ctx.fillStyle='#fff0c9'; ctx.textAlign='center'; ctx.fillText(label,screenX,by+16); ctx.textAlign='start';
}
