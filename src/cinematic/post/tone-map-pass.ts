import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { ACES_GLSL } from './aces-glsl';
import { FULLSCREEN_VERTEX } from './fullscreen-vertex';

/*
 * Bản mới của three chỉ tone map khi vẽ thẳng ra màn hình, không tone map khi vẽ vào render target của hậu kỳ.
 * Pass này làm lại bước ACES + exposure như three r128 trước bloom, để ngưỡng bloom giữ nguyên nghĩa.
 * Chưa đổi gamma; pass chỉnh màu ở cuối làm việc đó.
 */
const FRAGMENT = /* glsl */ `
uniform sampler2D tDiffuse;
uniform float exposure;
varying vec2 vUv;
${ACES_GLSL}
void main() {
  gl_FragColor = vec4(acesToneMap(texture2D(tDiffuse, vUv).rgb, exposure), 1.0);
}`;

export function createToneMapPass(): ShaderPass {
  return new ShaderPass({
    uniforms: { tDiffuse: { value: null }, exposure: { value: 1 } },
    vertexShader: FULLSCREEN_VERTEX,
    fragmentShader: FRAGMENT,
  });
}
