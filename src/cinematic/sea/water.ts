import { CanvasTexture, PlaneGeometry, RepeatWrapping, Vector3 } from 'three';
import { Water } from 'three/examples/jsm/objects/Water.js';
import { createCanvas } from '../map/chart-ink';
import { rng, TAU } from '../math';
import { ACES_GLSL } from '../post/aces-glsl';

const NORMAL_SIZE = 512;
const WAVE_COUNT = 46;
/** Tần số sóng lớn nhất (số chu kỳ trên một ô texture) để normal map lặp liền mạch. */
const WAVE_FREQ = 28;
const NORMAL_STRENGTH = 0.085;
const WATER_SIZE = 20000;
/** Độ phân giải texture phản chiếu của mặt nước; có thể hạ ở bậc chất lượng thấp. */
export const DEFAULT_REFLECTION_SIZE = 512;

/** Normal map của mặt nước: tổng nhiều sóng sin có tần số nguyên nên lặp được. */
function makeWaterNormals(): CanvasTexture {
  const S = NORMAL_SIZE;
  const [canvas, g] = createCanvas(S, S);
  const image = g.createImageData(S, S);
  const d = image.data;
  const r = rng(31);
  const waves: [number, number, number, number][] = [];
  for (let i = 0; i < WAVE_COUNT; i++) {
    const kx = Math.round((r() - 0.5) * WAVE_FREQ);
    const ky = Math.round((r() - 0.5) * WAVE_FREQ);
    const km = Math.hypot(kx, ky) || 1;
    waves.push([kx, ky, r() * TAU, 1 / Math.pow(km, 1.15)]);
  }
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      let dx = 0;
      let dy = 0;
      const u = (x / S) * TAU;
      const v = (y / S) * TAU;
      for (const [kx, ky, ph, am] of waves) {
        const cs = Math.cos(kx * u + ky * v + ph) * am;
        dx += cs * kx;
        dy += cs * ky;
      }
      const nx = -dx * NORMAL_STRENGTH;
      const ny = -dy * NORMAL_STRENGTH;
      const il = 1 / Math.hypot(nx, ny, 1);
      const o = (y * S + x) * 4;
      d[o] = (nx * il * 0.5 + 0.5) * 255;
      d[o + 1] = (ny * il * 0.5 + 0.5) * 255;
      d[o + 2] = (il * 0.5 + 0.5) * 255;
      d[o + 3] = 255;
    }
  }
  g.putImageData(image, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}

/** Mặt biển phản chiếu bầu trời lúc bình minh. */
export function createWater(reflectionSize = DEFAULT_REFLECTION_SIZE): Water {
  const water = new Water(new PlaneGeometry(WATER_SIZE, WATER_SIZE), {
    textureWidth: reflectionSize,
    textureHeight: reflectionSize,
    waterNormals: makeWaterNormals(),
    sunDirection: new Vector3(),
    sunColor: 0xffc890,
    waterColor: 0x06202c,
    distortionScale: 3.2,
    fog: true,
  });
  water.rotation.x = -Math.PI / 2;
  toneMapReflection(water);
  return water;
}

/** Dòng lấy mẫu phản chiếu trong shader Water của three r187. */
const REFLECTION_SAMPLE =
  'vec3 reflectionSample = vec3( texture2D( mirrorSampler, mirrorCoord.xy / mirrorCoord.w + distortion ) );';

/*
 * Ở three r128, ảnh phản chiếu được vẽ vào render target đã tone map nên luôn ≤ 1; bản mới giữ nguyên HDR
 * làm vệt nắng trên mặt nước chói và loang rộng hơn bản xem thử. Tone map ảnh phản chiếu để giữ đúng nhìn cũ.
 */
function toneMapReflection(water: Water): void {
  const material = water.material;
  if (!material.fragmentShader.includes(REFLECTION_SAMPLE)) {
    console.warn('Shader Water đã đổi, bỏ qua tone map phản chiếu');
    return;
  }
  material.uniforms.reflectionExposure = { value: 1 };
  material.fragmentShader = material.fragmentShader
    .replace(
      'uniform sampler2D mirrorSampler;',
      `uniform sampler2D mirrorSampler;\nuniform float reflectionExposure;\n${ACES_GLSL}`,
    )
    .replace(
      REFLECTION_SAMPLE,
      `${REFLECTION_SAMPLE}\nreflectionSample = acesToneMap(reflectionSample, reflectionExposure);`,
    );
}

/** Đặt exposure cho ảnh phản chiếu, bằng exposure của cảnh. */
export function setReflectionExposure(water: Water, exposure: number): void {
  const uniform = water.material.uniforms.reflectionExposure;
  if (uniform) uniform.value = exposure;
}
