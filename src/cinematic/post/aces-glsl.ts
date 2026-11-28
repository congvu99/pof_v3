/**
 * Hàm tone map ACES giống three r128 (cả exposure / 0.6), dùng chung cho pass tone map
 * và phản chiếu mặt nước. Khai báo hàm `acesToneMap(vec3 color, float exposure)`.
 */
export const ACES_GLSL = /* glsl */ `
vec3 rrtAndOdtFit(vec3 v) {
  vec3 a = v * (v + 0.0245786) - 0.000090537;
  vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
  return a / b;
}
vec3 acesToneMap(vec3 color, float exposure) {
  const mat3 inputMat = mat3(
    vec3(0.59719, 0.07600, 0.02840),
    vec3(0.35458, 0.90834, 0.13383),
    vec3(0.04823, 0.01566, 0.83777));
  const mat3 outputMat = mat3(
    vec3(1.60475, -0.10208, -0.00327),
    vec3(-0.53108, 1.10813, -0.07276),
    vec3(-0.07367, -0.00605, 1.07602));
  vec3 col = outputMat * rrtAndOdtFit(inputMat * (color * exposure / 0.6));
  return clamp(col, 0.0, 1.0);
}`;
