import {
  CanvasTexture,
  Material,
  Mesh,
  Object3D,
  ShaderMaterial,
  SRGBColorSpace,
  Texture,
  type BufferGeometry,
} from 'three';
import { createCanvas, type Ctx } from './map/chart-ink';
import { TAU } from './math';

/** Vẽ canvas rồi bọc thành texture sRGB. */
export function paintTexture(
  width: number,
  height: number,
  paint: (g: Ctx, w: number, h: number) => void,
): CanvasTexture {
  const [canvas, g] = createCanvas(width, height);
  paint(g, width, height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

const GLOW_SIZE = 128;

/** Đốm sáng tròn mờ dần ra mép, dùng chung cho quầng nến, ánh lấp lánh, bụi. */
export function makeGlowTexture(): CanvasTexture {
  return paintTexture(GLOW_SIZE, GLOW_SIZE, (g, w) => {
    const r = w / 2;
    const gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.3, 'rgba(255,255,255,.4)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.arc(r, r, r, 0, TAU);
    g.fill();
  });
}

/** Các cảnh được dàn dựng cho khung 16:9. */
export const REFERENCE_ASPECT = 16 / 9;

/**
 * Ống kính dọc (độ) cho tỉ lệ khung hình aspect: khung rộng hơn 16:9 giữ nguyên ống kính dọc,
 * khung hẹp hơn giữ nguyên góc ngang của 16:9 để không cắt mất chủ thể hai bên.
 */
export function fitFov(baseFov: number, aspect: number): number {
  if (aspect >= REFERENCE_ASPECT) return baseFov;
  const half = (baseFov * Math.PI) / 360;
  return (Math.atan((Math.tan(half) * REFERENCE_ASPECT) / aspect) * 360) / Math.PI;
}

/** Cấu hình đèn điểm/đèn chiếu theo cách tính của three r128 (chế độ đèn cũ). */
export interface LegacyPunctualLight {
  intensity: number;
  /** Khoảng cách tắt hẳn. */
  distance: number;
  decay: number;
  /** Khoảng cách tới vùng chính cần giữ độ sáng như cũ. */
  referenceDistance: number;
  /** Số mũ suy giảm dùng ở bản mới, chọn để đường cong gần với bản cũ trong vùng cảnh. */
  newDecay: number;
}

/*
 * Bản mới tính đèn theo đơn vị vật lý: nhân π so với chế độ đèn cũ và suy giảm theo 1/d^decay
 * nhân cửa sổ (1 - (d/distance)^4)^2, thay cho (1 - d/distance)^decay của bản cũ.
 * Hàm trả về cường độ mới cho độ sáng bằng bản cũ tại khoảng cách tham chiếu.
 */
export function convertLegacyIntensity(light: LegacyPunctualLight): number {
  const d = light.referenceDistance;
  const oldFalloff = Math.pow(Math.max(0, 1 - d / light.distance), light.decay);
  const window = Math.pow(Math.max(0, 1 - Math.pow(d / light.distance, 4)), 2);
  const newFalloff = window / Math.pow(d, light.newDecay);
  return (Math.PI * light.intensity * oldFalloff) / newFalloff;
}

/** Cường độ đèn hướng, đèn môi trường theo chế độ đèn cũ đổi sang bản mới. */
export const legacyIntensity = (intensity: number): number => intensity * Math.PI;

function disposeMaterial(material: Material): void {
  for (const value of Object.values(material)) if (value instanceof Texture) value.dispose();
  if (material instanceof ShaderMaterial) {
    for (const uniform of Object.values(material.uniforms))
      if (uniform.value instanceof Texture) uniform.value.dispose();
  }
  material.dispose();
}

/** Giải phóng toàn bộ geometry, material, texture bên dưới một nút cảnh. */
export function disposeTree(root: Object3D): void {
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  root.traverse((node) => {
    const mesh = node as Mesh;
    if (mesh.geometry) geometries.add(mesh.geometry);
    if (mesh.customDepthMaterial) materials.add(mesh.customDepthMaterial);
    if (!mesh.material) return;
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) materials.add(m);
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach(disposeMaterial);
}
