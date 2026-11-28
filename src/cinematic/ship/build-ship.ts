import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  SphereGeometry,
  Vector3,
  type ColorRepresentation,
  type Texture,
} from 'three';
import { lerp } from '../math';
import {
  heightAt,
  HULL_HALF_LENGTH as HL,
  hullMeshData,
  MAST_BASE as BASE,
  sideZ,
  uAt,
  widthAt,
  xAt,
} from './hull-shape';
import { createShipTextures, type ShipTextures } from './ship-textures';

/*
 * Tàu carrack trung cổ: thân bầu ghép ván, lầu mũi và lầu lái có lỗ châu mai, hàng khiên dọc mạn,
 * buồm vuông in huy hiệu, buồm tam giác ở cột lái, đài quan sát, thang dây và cờ đuôi nheo.
 */

/** Góc xoay trục buồm (radian): chọn riêng cho từng cảnh để mặt buồm và huy hiệu hướng về phía máy quay. */
export const BRACE_SEA = -0.3;
export const BRACE_MAP = 0.68;
/** Độ rực của buồm lớn hơn ngưỡng này nghĩa là cảnh ngược nắng. */
const BACKLIT_GLOW = 0.3;

export interface ShipOptions {
  shadows: boolean;
  /** Độ rực của buồm khi ngược sáng. */
  glow: number;
  /** Góc xoay trục buồm. */
  brace: number;
}

export interface Ship {
  root: Group;
  /** Nhóm con để chòng chành theo sóng mà không đổi vị trí gốc. */
  tilt: Group;
  /** Độ mở buồm 0..1. */
  setUnfurl(open: number): void;
  /** Cờ đuôi nheo bay theo đồng hồ tự do. */
  wave(now: number): void;
}

type Instance = [number, number, number, number, number, number];
type Vec3 = [number, number, number];

interface ShipMaterials {
  hull: MeshStandardMaterial;
  spar: MeshStandardMaterial;
  plain: MeshStandardMaterial;
  crest: MeshStandardMaterial;
  flag: MeshBasicMaterial;
  glow: MeshBasicMaterial;
}

function createMaterials(tx: ShipTextures, glow: number): ShipMaterials {
  const backlit = glow > BACKLIT_GLOW;
  const cloth = (map: Texture): MeshStandardMaterial =>
    new MeshStandardMaterial({
      map,
      color: backlit ? 0xa89270 : 0xffffff,
      roughness: 0.95,
      side: DoubleSide,
      emissive: backlit ? 0xd0701f : 0x9a7a4a,
      emissiveMap: map,
      emissiveIntensity: backlit ? glow : 0.12,
    });
  return {
    hull: new MeshStandardMaterial({
      map: tx.hull,
      color: backlit ? 0x8f8072 : 0xffffff,
      roughness: 0.85,
      side: DoubleSide,
    }),
    spar: new MeshStandardMaterial({ color: 0x3d2716, roughness: 0.9 }),
    plain: cloth(tx.sail),
    crest: cloth(tx.crest),
    flag: new MeshBasicMaterial({ color: backlit ? 0x5e1a10 : 0x9a2c1c, side: DoubleSide }),
    // màu > 1 để cửa sổ và đèn bão đủ sáng cho bloom bắt
    glow: new MeshBasicMaterial({ color: new Color(3.4, 1.8, 0.6) }),
  };
}

/** Bộ dụng cụ dựng chi tiết, gom các thao tác lặp lại khi gắn mesh vào tàu. */
class ShipKit {
  readonly tilt = new Group();
  readonly lines: number[] = [];
  readonly unitBox = new BoxGeometry(1, 1, 1);
  private readonly dummy = new Object3D();

  constructor(
    readonly shadows: boolean,
    readonly mats: ShipMaterials,
  ) {}

  add<T extends Mesh>(mesh: T, parent: Object3D = this.tilt): T {
    if (this.shadows) mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }

  instanced(geo: BufferGeometry, mat: Material, list: Instance[], colors?: ColorRepresentation[]): InstancedMesh {
    const mesh = new InstancedMesh(geo, mat, list.length);
    list.forEach((q, i) => {
      this.dummy.position.set(q[0], q[1], q[2]);
      this.dummy.scale.set(q[3], q[4], q[5]);
      this.dummy.updateMatrix();
      mesh.setMatrixAt(i, this.dummy.matrix);
      if (colors) mesh.setColorAt(i, new Color(colors[i % colors.length]));
    });
    return this.add(mesh);
  }

  /** Thanh gỗ tròn nối hai điểm (cột, trục buồm). */
  spar(a: Vec3, b: Vec3, r1: number, r2 = r1): Mesh {
    const va = new Vector3(...a);
    const vb = new Vector3(...b);
    const mesh = new Mesh(new CylinderGeometry(r2, r1, va.distanceTo(vb), 8), this.mats.spar);
    mesh.position.copy(va).add(vb).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), vb.sub(va).normalize());
    return mesh;
  }
}

function addHull(kit: ShipKit): void {
  const { positions, uvs, indices } = hullMeshData();
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  kit.add(new Mesh(geo, kit.mats.hull));
}

/** Lỗ châu mai trên lầu mũi, lầu lái và lan can ngang ở mép lầu. */
function addMerlons(kit: ShipKit): void {
  const merlons: Instance[] = [];
  const decks: [number, number][] = [
    [0.006, 0.125],
    [0.158, 0.296],
    [0.815, 0.98],
  ];
  for (const [a, b] of decks) {
    for (let u = a; u <= b; u += 0.024) {
      for (const sgn of [-1, 1]) merlons.push([xAt(u), heightAt(u) + 0.38, sgn * widthAt(u) * 0.97, 0.52, 0.76, 0.24]);
    }
  }
  const rails: [number, number][] = [
    [0.004, 0.004],
    [0.13, 0.12],
    [0.3, 0.29],
    [0.81, 0.82],
  ];
  for (const [uRail, uTop] of rails) {
    const y = heightAt(uTop) + 0.38;
    const w = widthAt(uRail) * 0.92;
    for (let k = -3; k <= 3; k++) merlons.push([xAt(uRail), y, (k * w) / 3.5, 0.24, 0.76, 0.5]);
  }
  kit.instanced(kit.unitBox, kit.mats.spar, merlons);
}

const SHIELD_COLORS = [0x8e2a1c, 0x8e2a1c, 0xb4852c, 0xb4852c, 0x2f4a55, 0x2f4a55];

function addShields(kit: ShipKit): void {
  const geo = new CylinderGeometry(0.62, 0.62, 0.14, 14);
  geo.rotateX(Math.PI / 2);
  const shields: Instance[] = [];
  for (let k = 0; k < 9; k++) {
    for (const sgn of [-1, 1]) {
      const u = 0.37 + k * 0.045;
      const y = heightAt(u) - 0.8;
      shields.push([xAt(u), y, sgn * (sideZ(u, y) + 0.09), 1, 1, 1]);
    }
  }
  kit.instanced(geo, new MeshStandardMaterial({ roughness: 0.6, metalness: 0.2 }), shields, SHIELD_COLORS);
}

/** Cửa sổ lầu lái sáng đèn, đèn bão ở đuôi và bánh lái. */
function addStern(kit: ShipKit): void {
  const windows: Instance[] = [];
  for (const z of [-1.7, 0, 1.7]) windows.push([-HL - 0.03, 8.4, z, 0.08, 1, 0.8]);
  for (const z of [-0.95, 0.95]) windows.push([-HL - 0.03, 11, z, 0.08, 0.85, 0.7]);
  const sidePorts: [number, number][] = [
    [0.05, 4.8],
    [0.1, 4.8],
    [0.2, 2],
    [0.26, 2],
  ];
  for (const sgn of [-1, 1]) {
    for (const [u, drop] of sidePorts) {
      const y = heightAt(u) - drop;
      windows.push([xAt(u), y, sgn * (sideZ(u, y) + 0.03), 0.8, 0.9, 0.08]);
    }
  }
  kit.instanced(kit.unitBox, kit.mats.glow, windows).castShadow = false;
  kit.tilt.add(kit.spar([-HL + 0.3, 12.6, 0], [-HL - 0.8, 14.6, 0], 0.12));
  const lantern = new Mesh(new SphereGeometry(0.45, 10, 10), kit.mats.glow);
  lantern.position.set(-HL - 0.8, 15, 0);
  kit.tilt.add(lantern);
  const rudder = new Mesh(kit.unitBox, kit.mats.spar);
  rudder.scale.set(1.5, 5.2, 0.24);
  rudder.position.set(-HL - 0.7, 0.2, 0);
  kit.add(rudder);
}

const SAIL_COLS = 12;
const SAIL_ROWS = 10;

/** Buồm vuông căng gió, treo dưới trục buồm ở độ cao yTop. */
function addSquareSail(
  kit: ShipKit,
  rig: Group,
  top: { y: number; w: number },
  bot: { y: number; w: number },
  mat: Material,
): Mesh {
  const hh = top.y - bot.y;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let v = 0; v <= SAIL_ROWS; v++) {
    for (let q = 0; q <= SAIL_COLS; q++) {
      const fu = q / SAIL_COLS;
      const fv = v / SAIL_ROWS;
      const half = lerp(top.w, bot.w, fv);
      const belly = Math.sin(Math.PI * fu) * (0.3 + 0.7 * Math.sin(Math.PI * Math.min(1, fv * 1.05)));
      pos.push(hh * 0.3 * belly, -fv * hh * (1 - 0.05 * Math.sin(Math.PI * fu)), lerp(-half, half, fu));
      uv.push(fu, 1 - fv);
    }
  }
  for (let v = 0; v < SAIL_ROWS; v++) {
    for (let q = 0; q < SAIL_COLS; q++) {
      const a = v * (SAIL_COLS + 1) + q;
      const c = a + SAIL_COLS + 1;
      idx.push(a, c, a + 1, a + 1, c, c + 1);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const sail = kit.add(new Mesh(geo, mat), rig);
  sail.position.y = top.y;
  kit.add(kit.spar([0, top.y, -top.w - 0.8], [0, top.y, top.w + 0.8], 0.26), rig);
  return sail;
}

/** Thang dây hai bên cột: dây chằng từ đỉnh xuống mép mạn và các bậc ngang. */
function addShrouds(kit: ShipKit, mx: number, topY: number, count: number, spread: number): void {
  const L = kit.lines;
  for (const sgn of [-1, 1]) {
    const feet: Vec3[] = [];
    for (let q = 0; q < count; q++) {
      const fx = mx - spread / 2 - 1.2 + (q * spread) / (count - 1);
      const u = uAt(fx);
      feet.push([fx, heightAt(u) + 0.2, sgn * widthAt(u)]);
      L.push(mx, topY, sgn * 0.5, ...feet[q]!);
    }
    for (let k = 1; k < 8; k++) {
      for (let q = 0; q < count - 1; q++) {
        const f = k / 8;
        const a = feet[q]!;
        const b = feet[q + 1]!;
        L.push(lerp(a[0], mx, f), lerp(a[1], topY, f), lerp(a[2], sgn * 0.5, f));
        L.push(lerp(b[0], mx, f), lerp(b[1], topY, f), lerp(b[2], sgn * 0.5, f));
      }
    }
  }
}

interface MastDef {
  x: number;
  height: number;
  /** Hệ số cỡ buồm và đài quan sát. */
  size: number;
  crest: boolean;
  shrouds: number;
}

/** Cột mũi và cột chính, mỗi cột có đài quan sát và hai buồm vuông. */
const MASTS: MastDef[] = [
  { x: 12.5, height: 31, size: 0.78, crest: false, shrouds: 4 },
  { x: 1, height: 40, size: 1, crest: true, shrouds: 5 },
];

function addMasts(kit: ShipKit, brace: number, sails: Mesh[]): void {
  for (const m of MASTS) {
    const nestY = BASE + m.height * 0.66;
    kit.add(kit.spar([m.x, BASE - 2, 0], [m.x, BASE + m.height, 0], 0.5, 0.26));
    const nest = new Mesh(new CylinderGeometry(1.5 * m.size + 0.4, m.size + 0.3, 1.4, 12), kit.mats.spar);
    nest.position.set(m.x, nestY, 0);
    kit.add(nest);
    const rig = new Group();
    rig.position.set(m.x, 0, 0);
    rig.rotation.y = brace;
    kit.tilt.add(rig);
    const course = m.crest ? kit.mats.crest : kit.mats.plain;
    sails.push(
      addSquareSail(
        kit,
        rig,
        { y: nestY - 1.8, w: 10.5 * m.size + 0.5 },
        { y: BASE + m.height * 0.12, w: 11.5 * m.size + 0.5 },
        course,
      ),
      addSquareSail(
        kit,
        rig,
        { y: BASE + m.height * 0.96, w: 5.6 * m.size + 0.4 },
        { y: nestY + 1.8, w: 8 * m.size + 0.4 },
        kit.mats.plain,
      ),
    );
    addShrouds(kit, m.x, nestY, m.shrouds, 1.4 + m.shrouds * 0.9);
  }
}

const LATEEN_N = 8;
/** Ba góc buồm tam giác: chân trục, đỉnh trục và góc lèo. */
const LATEEN_A: Vec3 = [-6.5, 13.2, 0.4];
const LATEEN_B: Vec3 = [-20.6, 28.6, 0.4];
const LATEEN_CLEW: Vec3 = [-20.2, 14.6, 0.4];
/** Buồm tam giác không bao giờ cuộn hẳn để vẫn thấy hình dáng tàu. */
const LATEEN_MIN_OPEN = 0.08;

/** Cột lái với buồm tam giác (lateen); trả về hàm đặt độ mở buồm. */
function addLateen(kit: ShipKit): (open: number) => void {
  kit.add(kit.spar([-12.5, 1, 0], [-12.5, BASE + 24, 0], 0.42, 0.22));
  addShrouds(kit, -12.5, BASE + 19, 3, 3);
  kit.add(
    kit.spar(
      [LATEEN_A[0] + 1, LATEEN_A[1] - 1.1, LATEEN_A[2]],
      [LATEEN_B[0] - 0.8, LATEEN_B[1] + 0.9, LATEEN_B[2]],
      0.2,
    ),
  );
  const n = LATEEN_N + 1;
  const pos = new Float32Array(n * n * 3);
  const uv: number[] = [];
  const idx: number[] = [];
  for (let v = 0; v <= LATEEN_N; v++) for (let q = 0; q <= LATEEN_N; q++) uv.push(q / LATEEN_N, 1 - v / LATEEN_N);
  for (let v = 0; v < LATEEN_N; v++) {
    for (let q = 0; q < LATEEN_N; q++) {
      const a = v * n + q;
      idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  kit.add(new Mesh(geo, kit.mats.plain)).frustumCulled = false;
  return (open) => {
    const o = Math.max(LATEEN_MIN_OPEN, open);
    let i = 0;
    for (let v = 0; v <= LATEEN_N; v++) {
      for (let q = 0; q <= LATEEN_N; q++) {
        const s = q / LATEEN_N;
        const tt = (v / LATEEN_N) * o;
        const belly = 1.9 * o * Math.sin(Math.PI * s) * Math.sin(Math.PI * Math.min(1, tt * 1.1));
        for (let k = 0; k < 3; k++)
          pos[i++] = lerp(lerp(LATEEN_A[k]!, LATEEN_B[k]!, s), LATEEN_CLEW[k]!, tt) + (k === 2 ? belly : 0);
      }
    }
    geo.attributes.position!.needsUpdate = true;
    geo.computeVertexNormals();
  };
}

/** Cột mũi và các dây chằng giữa các cột. */
function addStays(kit: ShipKit): void {
  kit.add(kit.spar([17, 8.4, 0], [30, 13, 0], 0.36, 0.2));
  kit.lines.push(
    ...[1, 43, 0, 12.5, 34, 0],
    ...[12.5, 34, 0, 30, 13, 0],
    ...[12.5, BASE + 31 * 0.66, 0, 26, 11.6, 0],
    ...[-12.5, 27, 0, 1, BASE + 40 * 0.66, 0],
    ...[1, 43, 0, -12.5, 27, 0],
    ...[-12.5, 27, 0, -20, 12.8, 0],
  );
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(kit.lines, 3));
  kit.tilt.add(new LineSegments(geo, new LineBasicMaterial({ color: 0x1c120a })));
}

const PENNANT_SEGMENTS = 10;

interface Pennant {
  geo: BufferGeometry;
  pos: Float32Array;
  x: number;
  y: number;
  len: number;
  width: number;
}

/** Cờ đuôi nheo trên đỉnh ba cột; trả về hàm cho cờ bay theo gió. */
function addPennants(kit: ShipKit): (now: number) => void {
  const defs: [number, number, number, number][] = [
    [1, 43.4, 11, 1.5],
    [12.5, 34.4, 8, 1.2],
    [-12.5, 27.4, 6.5, 1],
  ];
  const pennants: Pennant[] = defs.map(([x, y, len, width]) => {
    const geo = new BufferGeometry();
    const pos = new Float32Array((PENNANT_SEGMENTS + 1) * 6);
    const idx: number[] = [];
    for (let i = 0; i < PENNANT_SEGMENTS; i++) {
      const a = i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    geo.setAttribute('position', new BufferAttribute(pos, 3));
    geo.setIndex(idx);
    const mesh = new Mesh(geo, kit.mats.flag);
    mesh.frustumCulled = false;
    kit.tilt.add(mesh);
    return { geo, pos, x, y, len, width };
  });
  return (now) => {
    for (const p of pennants) {
      for (let i = 0; i <= PENNANT_SEGMENTS; i++) {
        const f = i / PENNANT_SEGMENTS;
        const px = p.x + f * p.len;
        const cy = p.y - f * f * 1.6 + Math.sin(now * 3.1 - f * 5.2) * 0.35 * f;
        const pz = Math.sin(now * 5.3 - f * 7) * 0.9 * f;
        const half = (p.width * (1 - f * 0.85)) / 2;
        p.pos.set([px, cy + half, pz, px, cy - half, pz], i * 6);
      }
      p.geo.attributes.position!.needsUpdate = true;
    }
  };
}

/** Dựng tàu với bộ texture riêng. */
export function buildShip(options: ShipOptions): Ship {
  const kit = new ShipKit(options.shadows, createMaterials(createShipTextures(), options.glow));
  const root = new Group();
  root.add(kit.tilt);
  addHull(kit);
  addMerlons(kit);
  addShields(kit);
  addStern(kit);
  const sails: Mesh[] = [];
  addMasts(kit, options.brace, sails);
  const setLateen = addLateen(kit);
  addStays(kit);
  const wave = addPennants(kit);
  let lastOpen = -1;
  const setUnfurl = (open: number): void => {
    if (open === lastOpen) return;
    lastOpen = open;
    sails.forEach((s) => s.scale.set(0.25 + 0.75 * open, 0.1 + 0.9 * open, 1));
    setLateen(open);
  };
  setUnfurl(1);
  wave(0);
  return { root, tilt: kit.tilt, setUnfurl, wave };
}
