/*
 * Nền biển gợn sóng cho trang liên hệ: vẽ poster bằng WebGL thuần, làm lệch phần dưới đường chân trời
 * theo tổng ba sóng sin. Không tải three.js. Mọi lỗi (không có WebGL, shader lỗi, mất context) đều im lặng
 * trả về false để poster tĩnh bên dưới tiếp tục làm nền.
 */

/** Vị trí đường chân trời trong poster `contact`, tính từ mép trên (0..1), đo trên ảnh gốc 1600×900. */
const POSTER_HORIZON = 0.559;
/** DPR tối đa: nền mờ phía sau lá thư, vẽ nét hơn chỉ tốn GPU. */
const MAX_DPR = 1.5;
/** Hệ số sóng: (tần số theo khoảng cách, tần số theo chiều ngang, tốc độ, biên độ tương đối). */
const WAVES = [
  [1.3, 3.0, 1.1, 0.6],
  [2.4, 7.0, -0.8, 0.3],
  [4.2, 13.0, 1.7, 0.1],
] as const;
/** Độ lệch lấy mẫu tối đa (theo tỉ lệ ảnh) ở sát mép dưới màn hình. */
const DISPLACE_X = 0.0025;
const DISPLACE_Y = 0.006;
/** Độ sáng thêm cho ánh nắng lấp lánh trên ngọn sóng. */
const SPARKLE = 0.12;

const VERTEX_SHADER = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const waveTerm = ([zFreq, xFreq, speed, amp]: readonly number[]): string =>
  `sin(z * ${zFreq.toFixed(2)} + img.x * ${xFreq.toFixed(2)} - u_time * ${speed.toFixed(2)}) * ${amp.toFixed(2)}`;

const FRAGMENT_SHADER = `
precision mediump float;
uniform sampler2D u_tex;
uniform float u_time;
uniform vec2 u_res;
uniform float u_imgAspect;
varying vec2 v_uv;
const float HORIZON = ${POSTER_HORIZON.toFixed(3)};

void main() {
  // object-fit: cover, căn giữa — trùng với <img> poster bên dưới để lúc canvas hiện lên không bị lệch.
  float screenAspect = u_res.x / u_res.y;
  vec2 img = v_uv;
  if (screenAspect > u_imgAspect) img.y = (v_uv.y - 0.5) * (u_imgAspect / screenAspect) + 0.5;
  else img.x = (v_uv.x - 0.5) * (screenAspect / u_imgAspect) + 0.5;

  float d = max(img.y - HORIZON, 0.0) / (1.0 - HORIZON);
  vec4 color;
  if (d <= 0.0) {
    color = texture2D(u_tex, img);
  } else {
    // z = 1/d: càng gần chân trời sóng càng dày và nhỏ, như nhìn mặt biển phối cảnh.
    float z = 1.0 / (d + 0.04);
    float w = ${WAVES.map(waveTerm).join(' + ')};
    vec2 shifted = img + vec2(w * ${DISPLACE_X}, w * ${DISPLACE_Y}) * d;
    shifted.y = max(shifted.y, HORIZON + 0.001);
    color = texture2D(u_tex, clamp(shifted, 0.0, 1.0));
    float luma = dot(color.rgb, vec3(0.299, 0.587, 0.114));
    color.rgb += pow(max(w, 0.0), 8.0) * ${SPARKLE} * d * luma;
  }
  gl_FragColor = color;
}`;

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
}

function createProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

function uploadTexture(gl: WebGLRenderingContext, image: HTMLImageElement): void {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  // Ảnh không phải lũy thừa của 2: WebGL1 bắt buộc CLAMP và không mipmap.
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('poster load failed'));
    image.src = url;
  });
}

/**
 * Chạy nền biển gợn sóng trên `canvas`. Trả về hàm dừng, hoặc `null` khi không chạy được
 * (nơi gọi giữ poster tĩnh). Gắn class `is-live` lên canvas khi đã vẽ khung đầu.
 */
export async function startSeaRipple(canvas: HTMLCanvasElement, posterUrl: string): Promise<(() => void) | null> {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false });
  if (!gl) return null;
  const program = createProgram(gl);
  if (!program) return null;

  let image: HTMLImageElement;
  try {
    image = await loadImage(posterUrl);
  } catch {
    return null;
  }

  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'a_pos');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  uploadTexture(gl, image);
  gl.uniform1f(gl.getUniformLocation(program, 'u_imgAspect'), image.naturalWidth / image.naturalHeight);
  const timeLocation = gl.getUniformLocation(program, 'u_time');
  const resolutionLocation = gl.getUniformLocation(program, 'u_res');

  let frame = 0;
  let stopped = false;

  const resize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    const width = Math.round(canvas.clientWidth * dpr);
    const height = Math.round(canvas.clientHeight * dpr);
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(resolutionLocation, width, height);
  };

  const draw = (now: number): void => {
    if (stopped) return;
    resize();
    gl.uniform1f(timeLocation, now / 1000);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    canvas.classList.add('is-live');
    frame = requestAnimationFrame(draw);
  };

  // Tab ẩn thì dừng vòng vẽ cho đỡ tốn pin; hiện lại thì vẽ tiếp.
  const onVisibility = (): void => {
    cancelAnimationFrame(frame);
    if (!document.hidden && !stopped) frame = requestAnimationFrame(draw);
  };

  const stop = (): void => {
    stopped = true;
    cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange', onVisibility);
    canvas.classList.remove('is-live');
  };

  canvas.addEventListener('webglcontextlost', stop, { once: true });
  document.addEventListener('visibilitychange', onVisibility);
  frame = requestAnimationFrame(draw);
  return stop;
}
