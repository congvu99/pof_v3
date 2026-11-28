import { Color, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Scene, Texture, Vector3 } from 'three';
import { lerp, TAU } from '../math';
import { BRACE_MAP, buildShip, type Ship } from '../ship/build-ship';
import { RP, RTOT, isShipMoving, planAt, posAt, shipD, VIEW_H, VIEW_W, ISLANDS } from './route';
import type { PostSettings } from '../sea/sea-scene';
import { fitFov, REFERENCE_ASPECT } from '../three-utils';
import { Brush, type BrushPath, type PlanePoint } from './brush';
import type { ChartCamera } from './camera-path';
import { Candle } from './candle';
import { ChartSurface } from './chart-surface';
import { Compass, Inkstone } from './desk-items';
import { POP_FIT } from './pop-up-art';
import { POP_VISIBLE, PopUpIslands } from './pop-up-islands';
import { candleFlicker, createTable, Dust, TableLights } from './table-props';

/** Kích thước tấm hải đồ trên mặt bàn (giữ tỉ lệ 16:9 của khung vẽ) và vị trí tâm theo trục sâu. */
const PW = 124;
const PH = (PW * VIEW_H) / VIEW_W;
const PZ = -10;
/** Nến và nghiên mực đặt trên mặt bàn phía trước tấm hải đồ: gần máy quay ở toàn cảnh, ngoài khung hình khi quay cận. */
const CANDLE: [number, number] = [-50, 31];
const INKSTONE: [number, number] = [30, 27];
const CANDLE_SIZE = 1.45;
const COMPASS_POS: [number, number] = [52, 10];
/** Tàu nhỏ trên hải đồ theo tỉ lệ zoom của camera hải đồ. */
const MINI_SHIP_SCALE = 0.19;
const MINI_SHIP_GLOW = 0.26;
/** Tỉ lệ bám hướng đi của tàu nhỏ trong một khung 60 fps, khi chạy và khi neo. */
const TURN_MOVING = 0.12;
const TURN_IDLE = 0.04;
const REFERENCE_FPS = 60;
/** t nhảy quá khoảng này (tải lại giữa trang, bấm mục lục) thì tàu quay ngay về hướng đúng. */
const HEADING_SNAP_GAP = 1;
/** Khoảng lề cho phép đảo giấy nhô ra ngoài tấm hải đồ trước khi ẩn đi. */
const POP_MARGIN_X = 14;
const POP_MARGIN_BACK = 6;
const POP_MARGIN_FRONT = 4;
/** Ống kính toàn cảnh và cận cảnh (độ) cho khung 16:9. */
export const MAP_FOV_WIDE = 43;
export const MAP_FOV_CLOSE = 30;

/** Cảnh bàn hải đồ: tấm hải đồ vẽ canvas, đảo giấy dựng, tàu nhỏ, nến, nghiên mực, bút lông, la bàn. */
export class MapScene {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(MAP_FOV_CLOSE, REFERENCE_ASPECT, 1, 800);
  readonly post: PostSettings = { exposure: 0.92, bloomStrength: 0.38, bloomThreshold: 0.84, bloomRadius: 0.6 };
  /** Tỉ lệ khung hình hiện tại, do engine đặt khi đổi kích thước. */
  aspect = REFERENCE_ASPECT;
  private readonly chart: ChartSurface;
  private readonly lights: TableLights;
  private readonly candle: Candle;
  private readonly compass: Compass;
  private readonly inkstone: Inkstone;
  private readonly brush: Brush;
  private readonly islands: PopUpIslands;
  private readonly dust: Dust;
  private readonly mini: Ship;
  private readonly look = new Vector3();
  private heading = -0.7;
  private headingT = Number.NaN;

  constructor(glow: Texture, labels: string[], maxAnisotropy: number) {
    this.scene.background = new Color(0x030405);
    this.chart = new ChartSurface(labels, maxAnisotropy);
    const sheetMaterial = new MeshStandardMaterial({ map: this.chart.texture, roughness: 0.93 });
    this.chart.bind(sheetMaterial);
    const sheet = new Mesh(new PlaneGeometry(PW, PH), sheetMaterial);
    sheet.rotation.x = -Math.PI / 2;
    sheet.position.set(0, 0, PZ);
    sheet.receiveShadow = true;
    this.scene.add(sheet, createTable());
    this.lights = new TableLights(this.scene, CANDLE);
    const brass = new MeshStandardMaterial({ color: 0xb8893a, roughness: 0.38, metalness: 0.55 });
    this.candle = new Candle(brass, glow);
    this.candle.group.position.set(CANDLE[0], 0, CANDLE[1]);
    this.candle.group.rotation.y = 2.2;
    this.candle.group.scale.setScalar(CANDLE_SIZE);
    this.compass = new Compass(brass);
    this.compass.group.position.set(COMPASS_POS[0], 0, COMPASS_POS[1]);
    this.inkstone = new Inkstone(brass);
    this.inkstone.group.position.set(INKSTONE[0], 0, INKSTONE[1]);
    this.brush = new Brush(brass, INKSTONE);
    this.islands = new PopUpIslands(glow);
    this.dust = new Dust(glow);
    this.mini = buildShip({ shadows: true, glow: MINI_SHIP_GLOW, brace: BRACE_MAP });
    this.scene.add(this.candle.group, this.compass.group, this.inkstone.group, this.brush.group);
    this.scene.add(this.islands.group, this.dust.points, this.mini.root);
  }

  setLabels(labels: string[]): void {
    this.chart.setLabels(labels);
  }

  /** Giải phóng hai texture hải đồ (một trong hai không gắn vào cảnh nên disposeTree không thấy). */
  dispose(): void {
    this.chart.dispose();
  }

  setShadows(enabled: boolean): void {
    this.lights.setShadows(enabled);
  }

  /** Điểm (wx, wy) trên hải đồ chiếu xuống mặt bàn theo khung camera hải đồ. */
  private toPlane(wx: number, wy: number, cam: ChartCamera): PlanePoint {
    return { x: (((wx - cam.x) * cam.z) / VIEW_W) * PW, z: (((wy - cam.y) * cam.z) / VIEW_H) * PH + PZ };
  }

  update(t: number, now: number, dt: number, cam: ChartCamera): void {
    this.chart.update(t, now, cam);
    this.frameCamera(now, cam.k);
    this.moveMiniShip(t, now, dt, cam);
    this.brush.update(t, now, this.brushPath(t, cam));
    this.inkstone.update(t);
    this.placeIslands(t, now, cam);
    const flick = candleFlicker(now);
    this.lights.update(flick);
    this.candle.update(now, flick);
    this.compass.update(now);
    this.dust.update(now, dt * 60);
  }

  private brushPath(t: number, cam: ChartCamera): BrushPath {
    const first = RP[0]!;
    const last = RP[RP.length - 1]!;
    const tip = posAt(planAt(t) * RTOT);
    return {
      routeStart: this.toPlane(first[0], first[1], cam),
      routeTip: this.toPlane(tip.x, tip.y, cam),
      routeEnd: this.toPlane(last[0], last[1], cam),
    };
  }

  /** Vẽ lại hải đồ khi t hoặc khung camera đổi; khi đứng yên chỉ vẽ theo nhịp IDLE_REDRAW. */
  /** Toàn cảnh: nhìn chéo qua mặt bàn để thấy nến, nghiên mực, la bàn và các đảo giấy dựng; cận cảnh: sà xuống sát hải đồ. */
  private frameCamera(now: number, k: number): void {
    const sw = Math.sin(now * 0.33);
    const sw2 = Math.cos(now * 0.27);
    this.camera.position.set(3 * sw, lerp(86 + sw2, 29 + sw2 * 0.6, k), lerp(88, 49, k));
    this.look.set(lerp(0, 1.2 * sw, k), 0, lerp(-3, -9, k));
    this.camera.fov = fitFov(lerp(MAP_FOV_WIDE, MAP_FOV_CLOSE, k), this.aspect);
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(this.look);
  }

  private moveMiniShip(t: number, now: number, dt: number, cam: ChartCamera): void {
    const sp = posAt(shipD(t));
    const p = this.toPlane(sp.x, sp.y, cam);
    let dh = -sp.a - this.heading;
    while (dh > Math.PI) dh -= TAU;
    while (dh < -Math.PI) dh += TAU;
    const jumped = !(Math.abs(t - this.headingT) < HEADING_SNAP_GAP);
    const rate = isShipMoving(t) ? TURN_MOVING : TURN_IDLE;
    this.heading += jumped ? dh : dh * (1 - Math.pow(1 - rate, dt * REFERENCE_FPS));
    this.headingT = t;
    const mini = this.mini;
    mini.root.position.set(p.x, 0.05 + Math.sin(now * 2.1) * 0.06, p.z);
    mini.root.rotation.y = this.heading;
    mini.root.scale.setScalar(MINI_SHIP_SCALE * cam.z);
    mini.wave(now);
    mini.tilt.position.y = 2.6;
    mini.tilt.rotation.x = Math.sin(now * 1.7) * 0.05;
    mini.tilt.rotation.z = Math.sin(now * 1.3) * 0.03;
  }

  /** Đảo giấy gấp bám theo vị trí đảo trên hải đồ. */
  private placeIslands(t: number, now: number, cam: ChartCamera): void {
    const scale = ((cam.z * PW) / VIEW_W) * POP_FIT;
    for (let i = 0; i < this.islands.count; i++) {
      const island = ISLANDS[i]!;
      const q = this.toPlane(island.x, island.y, cam);
      const inFrame =
        Math.abs(q.x) < PW / 2 + POP_MARGIN_X &&
        q.z > PZ - PH / 2 - POP_MARGIN_BACK &&
        q.z < PZ + PH / 2 + POP_MARGIN_FRONT;
      this.islands.place(i, inFrame && PopUpIslands.reveal(t, i) > POP_VISIBLE, q.x, q.z, scale);
      this.islands.animate(i, t, now);
    }
  }
}
