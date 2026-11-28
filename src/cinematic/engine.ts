import './color-setup';
import { NoToneMapping, PCFShadowMap, Vector2, WebGLRenderer, type Texture } from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import type { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { camAt, type ChartCamera } from './map/camera-path';
import { MapScene } from './map/map-scene';
import { clamp } from './math';
import { createGradePass } from './post/grade-pass';
import { createToneMapPass } from './post/tone-map-pass';
import { SEA_FOV, SeaScene, type PostSettings, type SunScreen } from './sea/sea-scene';
import { disposeTree, fitFov, makeGlowTexture } from './three-utils';
import { seg, T_END, T_HERO, T_MAP0, T_MAP1 } from './timeline';

/** Thông tin mỗi khung hình cho lớp phủ HTML (lens flare, phụ đề, chiều sâu trường ảnh). */
export interface FrameInfo {
  t: number;
  inMap: boolean;
  sun?: SunScreen;
  cam?: ChartCamera;
  /** Thời gian vẽ khung hình (giây) để đo hiệu năng. */
  dt: number;
}

export interface RenderSettings {
  /** Trần mật độ điểm ảnh. */
  pixelRatioCap: number;
  /** Bề rộng vẽ tối đa (điểm ảnh thật); khung rộng hơn được phóng lên. */
  maxRenderWidth: number;
  shadows: boolean;
  /** Bloom tốn hai lượt vẽ mờ nhiều cấp; máy yếu tắt đi. */
  bloom: boolean;
}

export const DEFAULT_RENDER_SETTINGS: RenderSettings = {
  pixelRatioCap: 1.5,
  maxRenderWidth: 1600,
  shadows: true,
  bloom: true,
};

export interface EngineOptions {
  canvas: HTMLCanvasElement;
  /** Nhãn 5 đảo trên hải đồ theo ngôn ngữ trang. */
  labels: string[];
  settings?: RenderSettings;
  onFrame?: (info: FrameInfo) => void;
}

/** Tốc độ phát chuẩn: một giây phim mỗi giây thực, để chuyển cảnh chạy như xem phim. */
const PLAY_SPEED = 1;
/** Đích ở xa (cuộn nhanh qua nhiều chặng): tua nhanh để tới nơi trong khoảng chừng này giây thực. */
const MAX_CATCH_UP = 2.5;
/** Chênh lệch nhỏ hơn mức này coi như đã tới đích. */
const SETTLE_EPSILON = 0.001;
/** Giới hạn dt để tab bị treo lâu không làm cảnh nhảy cóc. */
const MAX_DT = 0.1;
const INITIAL_BLOOM_SIZE = new Vector2(640, 360);
const MS = 1000;
/** Hải đồ sà gần quá mức này thì mép trên dưới mờ dần như ống kính khẩu lớn. */
const DOF_ZOOM_FROM = 0.35;
const DOF_ZOOM_TO = 0.45;

/** Engine điện ảnh: nhận t từ bên ngoài, tự giữ đồng hồ now chạy tự do cho sóng, cờ, chim. */
export class CinematicEngine {
  private readonly renderer: WebGLRenderer;
  private readonly composer: EffectComposer;
  private readonly renderPass: RenderPass;
  private readonly toneMap: ShaderPass;
  private readonly grade: ShaderPass;
  private readonly bloom: UnrealBloomPass;
  private readonly glow: Texture;
  private readonly sea: SeaScene;
  private readonly map: MapScene;
  private readonly onFrame?: (info: FrameInfo) => void;
  private settings: RenderSettings;
  private width = 1;
  private height = 1;
  private t = 0;
  private target = T_HERO;
  private frameId = 0;
  private lastTs = 0;

  constructor(options: EngineOptions) {
    this.settings = options.settings ?? DEFAULT_RENDER_SETTINGS;
    this.onFrame = options.onFrame;
    this.renderer = new WebGLRenderer({ canvas: options.canvas, antialias: true, powerPreference: 'high-performance' });
    // tone map tự làm trong hậu kỳ, xem tone-map-pass
    this.renderer.toneMapping = NoToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.glow = makeGlowTexture();
    this.sea = new SeaScene(this.glow);
    this.map = new MapScene(this.glow, options.labels, this.renderer.capabilities.getMaxAnisotropy());
    this.map.setShadows(this.settings.shadows);
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.sea.scene, this.sea.camera);
    this.toneMap = createToneMapPass();
    this.bloom = new UnrealBloomPass(INITIAL_BLOOM_SIZE, 0.6, 0.75, 0.8);
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.toneMap);
    this.composer.addPass(this.bloom);
    this.grade = createGradePass();
    this.composer.addPass(this.grade);
    this.bloom.enabled = this.settings.bloom;
  }

  /** Đặt t đích; phim phát (xuôi hoặc ngược) tới đó. immediate = nhảy thẳng (trang thử, poster). */
  setTime(t: number, immediate = false): void {
    this.target = clamp(t, 0, T_END);
    if (immediate) this.t = this.target;
  }

  /** Phát đoạn mở đầu từ t = 0 tới t đích hiện tại. */
  playIntro(): void {
    this.t = 0;
  }

  get time(): number {
    return this.t;
  }

  setLabels(labels: string[]): void {
    this.map.setLabels(labels);
  }

  setSettings(settings: RenderSettings): void {
    this.settings = settings;
    this.map.setShadows(settings.shadows);
    this.bloom.enabled = settings.bloom;
    this.resize(this.width, this.height);
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    const s = this.settings;
    const ratio = Math.min(window.devicePixelRatio || 1, s.pixelRatioCap, s.maxRenderWidth / this.width);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(this.width, this.height, false);
    this.composer.setPixelRatio(ratio);
    this.composer.setSize(this.width, this.height);
    const aspect = this.width / this.height;
    this.sea.camera.aspect = this.map.camera.aspect = aspect;
    this.sea.camera.fov = fitFov(SEA_FOV, aspect);
    this.sea.camera.updateProjectionMatrix();
    this.map.aspect = aspect;
    this.grade.uniforms.aspect!.value = aspect;
  }

  start(): void {
    if (this.frameId) return;
    this.lastTs = performance.now();
    const loop = (ts: number): void => {
      this.frameId = requestAnimationFrame(loop);
      this.renderFrame(ts);
    };
    this.frameId = requestAnimationFrame(loop);
  }

  stop(): void {
    cancelAnimationFrame(this.frameId);
    this.frameId = 0;
  }

  /** Vẽ một khung hình; dùng trực tiếp ở trang thử để chụp poster. */
  renderFrame(ts = performance.now()): void {
    const dt = clamp((ts - this.lastTs) / MS, 0, MAX_DT);
    this.lastTs = ts;
    this.advance(dt);
    const now = ts / MS;
    const t = this.t;
    const inMap = t >= T_MAP0 && t < T_MAP1;
    let post: PostSettings;
    let info: FrameInfo;
    let dof = 0;
    if (inMap) {
      const cam = camAt(t);
      this.map.update(t, now, dt, cam);
      this.renderPass.scene = this.map.scene;
      this.renderPass.camera = this.map.camera;
      post = this.map.post;
      info = { t, inMap, cam, dt };
      dof = seg(cam.k, DOF_ZOOM_FROM, DOF_ZOOM_TO);
    } else {
      const sun = this.sea.update(t, now);
      this.renderPass.scene = this.sea.scene;
      this.renderPass.camera = this.sea.camera;
      post = this.sea.post;
      info = { t, inMap, sun, dt };
    }
    this.toneMap.uniforms.exposure!.value = post.exposure;
    this.grade.uniforms.dof!.value = dof;
    this.bloom.strength = post.bloomStrength;
    this.bloom.threshold = post.bloomThreshold;
    this.bloom.radius = post.bloomRadius;
    this.composer.render(dt);
    this.onFrame?.(info);
  }

  private advance(dt: number): void {
    const gap = this.target - this.t;
    const distance = Math.abs(gap);
    if (distance < SETTLE_EPSILON) {
      this.t = this.target;
      return;
    }
    // Không bao giờ chậm hơn tốc độ phim, nên chuyển cảnh luôn trọn vẹn thay vì chạy chậm theo tay cuộn.
    const speed = Math.max(PLAY_SPEED, distance / MAX_CATCH_UP);
    this.t += Math.sign(gap) * Math.min(distance, speed * dt);
  }

  dispose(): void {
    this.stop();
    disposeTree(this.sea.scene);
    disposeTree(this.map.scene);
    this.map.dispose();
    this.glow.dispose();
    this.composer.passes.forEach((pass) => pass.dispose());
    this.composer.dispose();
    this.renderer.dispose();
    // trả lại ngữ cảnh WebGL ngay, không chờ trình duyệt thu gom
    this.renderer.forceContextLoss();
  }
}
