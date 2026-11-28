import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { FULLSCREEN_VERTEX } from './fullscreen-vertex';

/*
 * Chỉnh màu kiểu phim ở cuối chuỗi hậu kỳ: viền lệch màu nhẹ, đổi sang gamma màn hình,
 * tăng tương phản, vùng tối ngả lam, vùng sáng ngả cam.
 * Kèm làm mờ mép trên và dưới (tilt-shift) cho cảnh hải đồ cận cảnh, giống ống kính khẩu lớn.
 * Làm trong shader thay cho backdrop-filter của CSS vì CSS làm tụt fps mạnh trên card đồ họa tích hợp.
 */
const FRAGMENT = /* glsl */ `
uniform sampler2D tDiffuse;
uniform float dof;
uniform float aspect;
varying vec2 vUv;
const int DOF_TAPS = 12;
const float GOLDEN_ANGLE = 2.39996;
vec3 tiltShift(vec3 sharp) {
  float topMask = 1.0 - smoothstep(0.068, 0.34, 1.0 - vUv.y);
  float bottomMask = 1.0 - smoothstep(0.1, 0.4, vUv.y);
  float radius = dof * (topMask * 0.0045 + bottomMask * 0.006) * 2.0;
  if (dof <= 0.0) return sharp;
  vec3 sum = sharp;
  for (int i = 0; i < DOF_TAPS; i++) {
    float a = float(i) * GOLDEN_ANGLE;
    float d = sqrt((float(i) + 0.5) / float(DOF_TAPS)) * radius;
    sum += texture2D(tDiffuse, vUv + vec2(cos(a), sin(a) * aspect) * d).rgb;
  }
  return sum / float(DOF_TAPS + 1);
}
void main() {
  vec2 c = vUv - 0.5;
  vec2 off = c * dot(c, c) * 0.014;
  vec3 col = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
  col = tiltShift(col);
  col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
  col = mix(col, col * col * (3.0 - 2.0 * col), 0.4);
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col += vec3(-0.018, 0.008, 0.03) * (1.0 - smoothstep(0.0, 0.45, l));
  col += vec3(0.03, 0.008, -0.03) * smoothstep(0.45, 1.0, l);
  gl_FragColor = vec4(col, 1.0);
}`;

/** Pass chỉnh màu cuối; uniform dof (0..1) bật làm mờ mép, aspect = rộng / cao của khung. */
export function createGradePass(): ShaderPass {
  return new ShaderPass({
    uniforms: { tDiffuse: { value: null }, dof: { value: 0 }, aspect: { value: 16 / 9 } },
    vertexShader: FULLSCREEN_VERTEX,
    fragmentShader: FRAGMENT,
  });
}
