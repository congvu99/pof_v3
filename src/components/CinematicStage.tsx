import { useEffect, useRef } from 'react';
import type { CinematicEngine, FrameInfo } from '../cinematic/engine';
import { CINEMATIC_UNAVAILABLE_EVENT, FRAME_EVENT } from '../cinematic/frame-event';
import { T_HERO } from '../cinematic/timeline';

interface Props {
  /** Nhãn các đảo trên hải đồ theo ngôn ngữ trang. */
  labels: string[];
}

/** Class trên thẻ html khi cảnh 3D đã vẽ khung đầu: ẩn poster tĩnh, giữ lớp phủ tối cho chữ. */
const ACTIVE_CLASS = 'cinematic-on';
/** Coi như đang ở đầu trang nếu cuộn chưa quá mức này (px): khi đó chạy đoạn mở đầu. */
const TOP_TOLERANCE = 8;

function supportsWebGL2(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    // Trả ngữ cảnh thử ngay: trình duyệt giới hạn số ngữ cảnh WebGL sống cùng lúc.
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

/** Báo màn chờ rút ngay, không đợi khung hình đầu của cảnh 3D sẽ không bao giờ tới. */
function reportUnavailable(): void {
  window.dispatchEvent(new Event(CINEMATIC_UNAVAILABLE_EVENT));
}

/** Chờ trang tải xong để mã three.js không tranh băng thông với nội dung chính. */
function afterLoad(): Promise<void> {
  if (document.readyState === 'complete') return Promise.resolve();
  return new Promise((resolve) => window.addEventListener('load', () => resolve(), { once: true }));
}

/** Đăng ký sự kiện, trả về hàm gỡ. */
function listen(
  target: EventTarget,
  type: string,
  handler: EventListener,
  options?: AddEventListenerOptions,
): () => void {
  target.addEventListener(type, handler, options);
  return () => target.removeEventListener(type, handler, options);
}

/** Gắn engine vào canvas, đồng bộ theo thanh cuộn; trả về hàm dọn dẹp. */
async function mountEngine(
  canvas: HTMLCanvasElement,
  labels: string[],
  isCancelled: () => boolean,
): Promise<() => void> {
  const [{ CinematicEngine }, { ScrollTimeline }, { QualityProbe, initialTier }] = await Promise.all([
    import('../cinematic/engine'),
    import('../cinematic/scroll-sync'),
    import('../cinematic/quality'),
  ]);
  if (isCancelled()) return () => undefined;
  const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-scene-section]'));
  const timeline = new ScrollTimeline(sections);
  let engine: CinematicEngine | null = null;
  const probe = new QualityProbe(initialTier(), (settings) => engine?.setSettings(settings));
  let firstFrame = true;
  const onFrame = (info: FrameInfo): void => {
    probe.sample(info.dt);
    if (firstFrame) {
      firstFrame = false;
      document.documentElement.classList.add(ACTIVE_CLASS);
    }
    window.dispatchEvent(new CustomEvent<FrameInfo>(FRAME_EVENT, { detail: info }));
  };
  engine = new CinematicEngine({ canvas, labels, settings: probe.settings, onFrame });
  // Cuộn chỉ chọn cảnh; engine tự phát tới mốc của cảnh đó theo thời gian thực.
  const holdNow = (): number => timeline.holdAt(window.scrollY) ?? T_HERO;
  const sync = (): void => engine?.setTime(holdNow());
  let resizeFrame = 0;
  const applyResize = (): void => {
    resizeFrame = 0;
    engine?.resize(window.innerWidth, window.innerHeight);
    timeline.measure();
    sync();
  };
  // Kéo cửa sổ bắn hàng loạt sự kiện resize; gom về tối đa một lần đo lại mỗi khung hình.
  const resize = (): void => {
    if (!resizeFrame) resizeFrame = requestAnimationFrame(applyResize);
  };
  let contextLost = false;
  const onVisibility = (): void => (document.hidden || contextLost ? engine?.stop() : engine?.start());
  // GPU thu hồi ngữ cảnh (driver khởi động lại, máy hai card đổi card): dừng vẽ và trả lại poster tĩnh.
  const onContextLost = (): void => {
    contextLost = true;
    engine?.stop();
    document.documentElement.classList.remove(ACTIVE_CLASS);
  };
  applyResize();
  if (window.scrollY <= TOP_TOLERANCE) engine.playIntro();
  else engine.setTime(holdNow(), true);
  const unlisten = [
    listen(window, 'scroll', sync, { passive: true }),
    listen(window, 'resize', resize),
    listen(document, 'visibilitychange', onVisibility),
    listen(canvas, 'webglcontextlost', onContextLost),
  ];
  if (!document.hidden) engine.start();
  return () => {
    unlisten.forEach((remove) => remove());
    cancelAnimationFrame(resizeFrame);
    document.documentElement.classList.remove(ACTIVE_CLASS);
    engine?.dispose();
    engine = null;
  };
}

/** Sân khấu 3D phía sau nội dung trang. Không chạy khi máy không có WebGL2. */
export default function CinematicStage({ labels }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    // Cố ý không xét prefers-reduced-motion: Windows Server, máy remote hay máy công ty thường tắt
    // "Show animations" mặc định, khiến nhà tuyển dụng chỉ thấy ảnh tĩnh. Chủ site đã chọn luôn chạy phim.
    if (!canvas || !supportsWebGL2()) {
      reportUnavailable();
      return undefined;
    }
    let cancelled = false;
    let cleanup: (() => void) | null = null;
    afterLoad()
      .then(() => mountEngine(canvas, labels, () => cancelled))
      .then((dispose) => {
        if (cancelled) dispose();
        else cleanup = dispose;
      })
      .catch((error: unknown) => {
        // lỗi engine không được làm hỏng trang: giữ poster tĩnh
        console.error('Không khởi tạo được cảnh 3D', error);
        reportUnavailable();
      });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [labels]);

  return <canvas ref={canvasRef} className="cinematic-canvas" aria-hidden="true" />;
}
