import {
  AdditiveBlending,
  Color,
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Vector3,
  type Texture,
} from 'three';
import { lerp } from '../math';
import { BRACE_SEA, buildShip, type Ship } from '../ship/build-ship';
import { ease, seg, T_END, T_MAP0, T_MAP1 } from '../timeline';
import { legacyIntensity } from '../three-utils';
import { Clouds } from './clouds';
import { Glints } from './glints';
import { Gulls } from './gulls';
import { createSkyDome } from './sky-dome';
import { createWater, setReflectionExposure } from './water';

const DEG = Math.PI / 180;
/** Ống kính 30° cho khung 16:9, mở rộng khi khung hẹp hơn để không cắt mất tàu. */
export const SEA_FOV = 30;
const SUN_LIGHT_DISTANCE = 600;
/** Khoảng cách chiếu điểm mặt trời ra màn hình để đặt lens flare. */
const SUN_PROJECT_DISTANCE = 5000;
/** Buồm căng dần trong đoạn mở đầu. */
const UNFURL_FROM = 0.9;
const UNFURL_TO = 4.6;
/** Độ rực buồm khi ngược nắng. */
const SAIL_GLOW = 0.6;

/** Vị trí mặt trời trên màn hình (0..1) cho lens flare; on = mặt trời nằm trước máy quay. */
export interface SunScreen {
  x: number;
  y: number;
  on: boolean;
}

/** Thông số hậu kỳ cho từng cảnh. */
export interface PostSettings {
  exposure: number;
  bloomStrength: number;
  bloomThreshold: number;
  bloomRadius: number;
}

/** Cảnh biển lúc bình minh: mở đầu (t < T_MAP0) và kết (t ≥ T_MAP1). */
export class SeaScene {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(SEA_FOV, 16 / 9, 1, 20000);
  readonly post: PostSettings = { exposure: 0.72, bloomStrength: 0.36, bloomThreshold: 0.86, bloomRadius: 0.65 };
  private readonly sunDir = new Vector3();
  private readonly water = createWater();
  private readonly sunLight = new DirectionalLight(0xffa860, legacyIntensity(3.2));
  private readonly clouds = new Clouds();
  private readonly ship: Ship;
  private readonly glints: Glints;
  private readonly gulls = new Gulls();
  private readonly look = new Vector3();
  private readonly projected = new Vector3();

  constructor(glow: Texture) {
    this.scene.fog = new FogExp2(new Color(0.4, 0.19, 0.1).getHex(), 0.0011);
    this.scene.add(createSkyDome(this.sunDir), this.water, this.sunLight, this.clouds.group, this.gulls.group);
    this.scene.add(new HemisphereLight(0x5a678c, 0x080d13, legacyIntensity(0.26)));
    this.ship = buildShip({ shadows: false, glow: SAIL_GLOW, brace: BRACE_SEA });
    this.scene.add(this.ship.root);
    // bọt trắng quanh thân tàu
    const foam = new Mesh(
      new PlaneGeometry(60, 15),
      new MeshBasicMaterial({
        map: glow,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        blending: AdditiveBlending,
        color: new Color(1, 0.78, 0.56),
      }),
    );
    foam.rotation.x = -Math.PI / 2;
    foam.position.y = 1;
    this.ship.root.add(foam);
    this.glints = new Glints(glow);
    this.scene.add(this.glints.points);
  }

  /** Dựng khung hình tại t; trả về vị trí mặt trời trên màn hình. */
  update(t: number, now: number): SunScreen {
    const ending = t >= T_MAP1;
    const u = ending ? seg(t, T_MAP1, T_END) : seg(t, 0, T_MAP0);
    this.placeSun(ending, u);
    const camX = (ending ? lerp(-2, 2, u) : lerp(-5, 4, u)) + Math.sin(now * 0.4) * 0.3;
    const bob = Math.sin(now * 0.63) * 0.14;
    if (ending) this.frameEnding(u, camX, bob);
    else this.frameOpening(t, u, camX, bob);
    this.animate(now);
    this.post.exposure = ending ? 0.74 : lerp(0.58, 0.72, u);
    setReflectionExposure(this.water, this.post.exposure);
    this.projected
      .copy(this.sunDir)
      .multiplyScalar(SUN_PROJECT_DISTANCE)
      .add(this.camera.position)
      .project(this.camera);
    return { x: this.projected.x * 0.5 + 0.5, y: -this.projected.y * 0.5 + 0.5, on: this.projected.z < 1 };
  }

  /** Mặt trời lên dần; cảnh kết đặt mặt trời lệch phương vị một chút để tàu đi vào vệt nắng. */
  private placeSun(ending: boolean, u: number): void {
    const el = (ending ? lerp(2.6, 4.2, u) : lerp(1.4, 3.2, u)) * DEG;
    const az = ending ? 0.245 : 0.27;
    this.sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    this.water.material.uniforms.sunDirection!.value.copy(this.sunDir);
    this.sunLight.position.copy(this.sunDir).multiplyScalar(SUN_LIGHT_DISTANCE);
  }

  /** Mở đầu: máy quay sát mặt nước, tàu căng buồm ngược nắng. */
  private frameOpening(t: number, u: number, camX: number, bob: number): void {
    this.ship.root.position.set(lerp(22, 42, ease(u)), 0, lerp(-150, -135, u));
    this.ship.root.rotation.y = -0.72;
    this.ship.setUnfurl(ease(seg(t, UNFURL_FROM, UNFURL_TO)));
    this.camera.position.set(camX, lerp(2.3, 3.7, u) + bob, lerp(48, 42, u));
    this.look.set(camX, 13.5, -130);
  }

  /** Kết: tàu đi xa dần về phía mặt trời, máy quay nâng lên. */
  private frameEnding(u: number, camX: number, bob: number): void {
    this.ship.root.position.set(lerp(28, 78, u), 0, lerp(-90, -330, u));
    this.ship.root.rotation.y = 1.37;
    this.ship.setUnfurl(1);
    this.camera.position.set(camX, lerp(4, 11, ease(u)) + bob, 42);
    this.look.set(camX, lerp(15, 17, u), -220);
  }

  private animate(now: number): void {
    this.water.material.uniforms.time!.value = now * 0.55;
    const ship = this.ship;
    ship.root.position.y = Math.sin(now * 0.85) * 0.45 - 0.2;
    ship.wave(now);
    ship.tilt.rotation.x = Math.sin(now * 0.62) * 0.035;
    ship.tilt.rotation.z = Math.sin(now * 0.8 + 1) * 0.022;
    this.glints.update(now, this.camera.position, this.sunDir);
    this.camera.lookAt(this.look);
    this.camera.rotation.z += Math.sin(now * 0.31) * 0.004;
    this.clouds.update(now);
    this.gulls.update(now, this.camera.position, ship.root.position);
  }
}
