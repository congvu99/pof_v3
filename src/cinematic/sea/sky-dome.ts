import { BackSide, Mesh, ShaderMaterial, SphereGeometry, type Vector3 } from 'three';

export const SKY_RADIUS = 9000;

/*
 * Vòm trời tự dựng: chàm đậm ở đỉnh, hồng tro ở giữa, cam vàng sát chân trời, tối dần khi xa mặt trời.
 * Không tone map ở đây; pass tone map của hậu kỳ xử lý chung cho cả khung hình.
 */
const FRAGMENT = /* glsl */ `
uniform vec3 sunDir;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float h = max(d.y, 0.0);
  float sd = max(dot(d, sunDir), 0.0);
  vec3 col = mix(vec3(1.1, 0.42, 0.12), vec3(0.4, 0.15, 0.2), smoothstep(0.0, 0.085, h));
  col = mix(col, vec3(0.022, 0.05, 0.13), smoothstep(0.04, 0.3, h));
  col *= mix(0.3, 1.0, pow(sd, 4.0));
  col += vec3(1.5, 0.6, 0.16) * pow(sd, 26.0) * 0.4;
  col += vec3(2.2, 1.3, 0.55) * pow(sd, 420.0);
  col += vec3(14.0, 11.0, 7.0) * smoothstep(0.99975, 0.99992, sd);
  gl_FragColor = vec4(col, 1.0);
}`;

const VERTEX = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

/** Vòm trời theo hướng mặt trời sunDir (vector dùng chung, cập nhật mỗi khung hình). */
export function createSkyDome(sunDir: Vector3): Mesh {
  return new Mesh(
    new SphereGeometry(SKY_RADIUS, 48, 24),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { sunDir: { value: sunDir } },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
    }),
  );
}
