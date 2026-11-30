/*
 * Chuỗi hiệu ứng gửi thư: nhấc lá thư → gấp ba → vào phong bì → đóng nắp → đóng dấu sáp → bay đi.
 * Form thật không bị gấp: dựng một bản sao tĩnh (giá trị gán qua textContent) rồi gấp bản sao,
 * để khi gửi lỗi chỉ cần chạy ngược và hiện lại form còn nguyên nội dung.
 *
 * prefers-reduced-motion: cố ý luôn chạy đủ chuỗi, giống quyết định cho cảnh 3D (README): Windows Server
 * và máy remote thường tắt hiệu ứng mặc định, người xem sẽ không bao giờ thấy phần chính của trang.
 */

/*
 * Nhịp chuỗi (ms). Nhánh thành công tổng khoảng 3.7 giây: các bước đầu nhanh để chờ request,
 * bước đóng dấu có độ nảy để người xem cảm được lực ép, bước bay đi dài nhất để mắt kịp theo.
 */
const LIFT_MS = 300;
const FOLD_MS = 420;
const ENVELOPE_IN_MS = 300;
const INSERT_MS = 550;
const FLAP_CLOSE_MS = 400;
const SEAL_PRESS_MS = 450;
const SEAL_SHAKE_MS = 120;
const FLY_MS = 750;
const BREATHE_MS = 1400;
/** Chạy ngược khi lỗi nhanh gấp đôi để người xem không phải chờ. */
const REVERSE_RATE = -2;

/** Lá thư khi nhấc lên không cao quá phần này của khung nhìn, để nếp gấp không quá lớn. */
const LIFT_MAX_HEIGHT_RATIO = 0.7;
/** Phần ngang phong bì mà lá thư đã gấp chiếm khi nằm trong túi. */
const INSERT_WIDTH_RATIO = 0.86;
/** Phần cao phong bì tối đa cho lá thư đã gấp, để mép dưới không lòi ra ngoài phong bì. */
const INSERT_HEIGHT_RATIO = 0.8;
/** Đích bay: phía trên bên phải khung nhìn, nhỏ dần như đi xa. */
const FLY_X_VW = 45;
const FLY_Y_VH = -55;
const FLY_ROTATE_DEG = -14;
const FLY_SCALE = 0.25;

const EASE_OUT = 'cubic-bezier(0.2, 0.75, 0.2, 1)';
const EASE_IN_OUT = 'cubic-bezier(0.65, 0, 0.35, 1)';
const EASE_IN = 'cubic-bezier(0.5, 0, 0.75, 0)';
const FOLD_PANELS = 3;

export interface EnvelopeParts {
  back: HTMLElement;
  front: HTMLElement;
  flapOpen: HTMLElement;
  flapClosed: HTMLElement;
  seal: HTMLElement;
  trail: HTMLElement;
}

/** Giá trị form hiện trong bản sao lấy thêm style hiển thị, vì span không khớp selector input/textarea. */
const VALUE_STYLE_PROPS = [
  'height',
  'padding',
  'border-bottom',
  'font-size',
  'line-height',
  'background-image',
  'color',
] as const;

function replaceFieldsWithText(source: HTMLElement, clone: HTMLElement): void {
  const sourceFields = source.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea');
  const cloneFields = clone.querySelectorAll<HTMLElement>('input, textarea');
  sourceFields.forEach((field, i) => {
    const target = cloneFields[i];
    if (!target) return;
    if (field.type === 'checkbox') {
      target.remove();
      return;
    }
    const value = document.createElement('span');
    value.className = 'fold-value';
    // textContent: nội dung người dùng không bao giờ được hiểu là HTML.
    value.textContent = field.value || field.placeholder;
    const computed = getComputedStyle(field);
    VALUE_STYLE_PROPS.forEach((prop) => value.style.setProperty(prop, computed.getPropertyValue(prop)));
    value.style.height = `${field.offsetHeight}px`;
    target.replaceWith(value);
  });
}

function cloneLetter(letter: HTMLElement): HTMLElement {
  const clone = letter.cloneNode(true) as HTMLElement;
  replaceFieldsWithText(letter, clone);
  // Bỏ id, name để không trùng với form thật; bản sao chỉ để nhìn.
  clone.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
  clone.removeAttribute('aria-labelledby');
  clone.querySelectorAll('[data-send-error], .letter-error-text').forEach((el) => el.remove());
  return clone;
}

/** Dựng bản sao tĩnh của lá thư, chia ba tấm gấp, đặt đè đúng chỗ lá thư thật. */
/**
 * `container` phải cùng stacking context với phong bì, để z-index xếp bản sao giữa lớp sau và lớp trước.
 */
export function buildFoldProxy(letter: HTMLElement, container: HTMLElement): HTMLElement {
  const rect = letter.getBoundingClientRect();
  const panelHeight = rect.height / FOLD_PANELS;
  const proxy = document.createElement('div');
  proxy.className = 'fold-proxy';
  proxy.setAttribute('aria-hidden', 'true');
  proxy.inert = true;
  Object.assign(proxy.style, {
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
  });

  for (let i = 0; i < FOLD_PANELS; i += 1) {
    const panel = document.createElement('div');
    panel.className = 'fold-panel';
    panel.style.top = `${i * panelHeight}px`;
    panel.style.height = `${panelHeight}px`;
    const face = document.createElement('div');
    face.className = 'fold-face';
    const letterCopy = cloneLetter(letter);
    letterCopy.style.top = `${-i * panelHeight}px`;
    letterCopy.style.height = `${rect.height}px`;
    face.append(letterCopy);
    const back = document.createElement('div');
    back.className = 'fold-back';
    panel.append(face, back);
    proxy.append(panel);
  }
  container.append(proxy);
  return proxy;
}

/** Điều khiển một lần gửi: giữ mọi animation đã chạy để có thể chạy ngược khi lỗi. */
export class SealAnimation {
  private readonly played: Animation[] = [];
  private readonly proxy: HTMLElement;
  private readonly panels: HTMLElement[];
  /** Vị trí bản sao trước mọi transform; mọi phép dời đều tính từ đây. */
  private readonly baseRect: DOMRect;
  private breathing: Animation[] = [];

  constructor(
    private readonly letterWrap: HTMLElement,
    letter: HTMLElement,
    private readonly envelope: EnvelopeParts,
  ) {
    this.proxy = buildFoldProxy(letter, envelope.back.parentElement ?? document.body);
    this.baseRect = this.proxy.getBoundingClientRect();
    this.panels = Array.from(this.proxy.querySelectorAll<HTMLElement>('.fold-panel'));
    letterWrap.classList.add('is-sealing');
    envelope.back.classList.add('is-active');
    envelope.front.classList.add('is-active');
  }

  private animate(el: HTMLElement, keyframes: Keyframe[], duration: number, easing = EASE_OUT): Animation {
    const animation = el.animate(keyframes, { duration, easing, fill: 'both' });
    // Giữ lại animation đã bị animation sau đè, nếu không trình duyệt tự gỡ và bước chạy ngược sẽ hỏng.
    animation.persist();
    this.played.push(animation);
    return animation;
  }

  private animateEnvelope(keyframes: Keyframe[], duration: number, easing = EASE_OUT): Animation[] {
    return [
      this.animate(this.envelope.back, keyframes, duration, easing),
      this.animate(this.envelope.front, keyframes, duration, easing),
    ];
  }

  private async all(animations: Animation[]): Promise<void> {
    await Promise.all(animations.map((animation) => animation.finished));
  }

  /** Dời và co bản sao: `centerY` là toạ độ khung nhìn mà tâm bản sao sẽ tới. */
  private proxyTransform(scale: number, centerY: number): string {
    const rect = this.baseRect;
    const dx = window.innerWidth / 2 - (rect.left + rect.width / 2);
    const dy = centerY - (rect.top + rect.height / 2);
    return `translate(${dx}px, ${dy}px) scale(${scale})`;
  }

  /** Gấp, cho vào phong bì, đóng nắp và đóng dấu. */
  async seal(): Promise<void> {
    const { height, width } = this.baseRect;
    const viewportCenterY = window.innerHeight / 2;
    const liftScale = Math.min(1, (window.innerHeight * LIFT_MAX_HEIGHT_RATIO) / height);
    const liftTransform = this.proxyTransform(liftScale, viewportCenterY);

    // Nhấc lá thư về giữa màn hình.
    this.proxy.style.willChange = 'transform, opacity';
    await this.animate(this.proxy, [{ transform: 'none' }, { transform: liftTransform }], LIFT_MS).finished;

    // Gấp ba: tấm dưới lật lên quanh mép trên, rồi tấm trên lật xuống quanh mép dưới, nằm đè lên.
    const [top, , bottom] = this.panels;
    bottom.style.transformOrigin = '50% 0';
    top.style.transformOrigin = '50% 100%';
    await this.animate(
      bottom,
      [{ transform: 'translateZ(1px) rotateX(0deg)' }, { transform: 'translateZ(1px) rotateX(180deg)' }],
      FOLD_MS,
      EASE_IN_OUT,
    ).finished;
    await this.animate(
      top,
      [{ transform: 'translateZ(2px) rotateX(0deg)' }, { transform: 'translateZ(2px) rotateX(-180deg)' }],
      FOLD_MS,
      EASE_IN_OUT,
    ).finished;

    // Gấp xong mới hiện phong bì, để túi không cắt ngang lá thư còn đang mở.
    await this.all(
      this.animateEnvelope(
        [
          { opacity: 0, transform: 'translateY(2rem)' },
          { opacity: 1, transform: 'none' },
        ],
        ENVELOPE_IN_MS,
      ),
    );

    // Thu lá thư đã gấp vừa túi phong bì rồi trượt xuống từ phía trên.
    const envelopeRect = this.envelope.back.getBoundingClientRect();
    const insertScale = Math.min(
      (envelopeRect.width * INSERT_WIDTH_RATIO) / width,
      (envelopeRect.height * INSERT_HEIGHT_RATIO) / (height / FOLD_PANELS),
    );
    const restY = viewportCenterY + envelopeRect.height * 0.08;
    await this.animate(
      this.proxy,
      [
        { transform: liftTransform },
        { transform: this.proxyTransform(insertScale, viewportCenterY - envelopeRect.height * 0.7), offset: 0.45 },
        { transform: this.proxyTransform(insertScale, restY) },
      ],
      INSERT_MS,
      EASE_IN_OUT,
    ).finished;

    // Đóng nắp: đổi nắp mở ở lớp sau sang nắp đóng ở lớp trước, rồi lật nắp xuống đè lên lá thư.
    this.animate(this.envelope.flapOpen, [{ opacity: 1 }, { opacity: 0 }], 1);
    await this.all([
      this.animate(
        this.envelope.flapClosed,
        [
          { opacity: 1, transform: 'rotateX(180deg)' },
          { opacity: 1, transform: 'rotateX(0deg)' },
        ],
        FLAP_CLOSE_MS,
        EASE_IN_OUT,
      ),
      // Nắp đã che gần hết thì giấu bản sao, để góc lá thư không lộ ra ngoài phong bì.
      this.animate(this.proxy, [{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], FLAP_CLOSE_MS),
    ]);

    // Ép dấu sáp: rơi từ trên xuống, nảy nhẹ, phong bì rung theo lực ép.
    await this.animate(
      this.envelope.seal,
      [
        {
          opacity: 0,
          transform: 'translateY(-1.5rem) scale(1.8)',
          filter: 'drop-shadow(0 12px 10px rgb(0 0 0 / 0.4))',
        },
        {
          opacity: 1,
          transform: 'translateY(0) scale(0.92)',
          filter: 'drop-shadow(0 1px 2px rgb(0 0 0 / 0.5))',
          offset: 0.75,
        },
        { opacity: 1, transform: 'scale(1)', filter: 'drop-shadow(0 2px 3px rgb(0 0 0 / 0.45))' },
      ],
      SEAL_PRESS_MS,
      EASE_IN,
    ).finished;
    await this.all(
      this.animateEnvelope(
        [
          { transform: 'none' },
          { transform: 'translate(2px, 1px)' },
          { transform: 'translate(-2px, -1px)' },
          { transform: 'none' },
        ],
        SEAL_SHAKE_MS,
        'linear',
      ),
    );
  }

  /** Request chưa xong thì phong bì "thở" nhẹ cho tới khi có kết quả. */
  async waitFor<T>(pending: Promise<T>): Promise<T> {
    const marker = Symbol('pending');
    const early = await Promise.race([pending, Promise.resolve(marker)]);
    if (early !== marker) return early as T;
    const keyframes = [{ transform: 'scale(1)' }, { transform: 'scale(1.025)' }];
    const options: KeyframeAnimationOptions = {
      duration: BREATHE_MS,
      direction: 'alternate',
      iterations: Infinity,
      easing: 'ease-in-out',
      composite: 'add',
    };
    this.breathing = [this.envelope.back.animate(keyframes, options), this.envelope.front.animate(keyframes, options)];
    try {
      return await pending;
    } finally {
      this.breathing.forEach((animation) => animation.cancel());
      this.breathing = [];
    }
  }

  /** Phong bì bay lên góc trên bên phải, để lại vệt vàng mảnh. */
  async flyAway(): Promise<void> {
    const dx = (window.innerWidth * FLY_X_VW) / 100;
    const dy = (window.innerHeight * FLY_Y_VH) / 100;
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    const target = `translate(${dx}px, ${dy}px) rotate(${FLY_ROTATE_DEG}deg) scale(${FLY_SCALE})`;
    await this.all([
      ...this.animateEnvelope(
        [
          { opacity: 1, transform: 'none' },
          { opacity: 1, offset: 0.6 },
          { opacity: 0, transform: target },
        ],
        FLY_MS,
        EASE_IN,
      ),
      this.animate(
        this.envelope.trail,
        [
          { opacity: 0, transform: `rotate(${angle}deg) scaleX(0)` },
          { opacity: 0.9, transform: `rotate(${angle}deg) scaleX(0.6)`, offset: 0.5 },
          { opacity: 0, transform: `rotate(${angle}deg) scaleX(1)` },
        ],
        FLY_MS,
        EASE_IN,
      ),
    ]);
  }

  /** Chạy ngược mọi bước đã chạy (nhanh gấp đôi), rồi trả lá thư thật về. */
  async reverse(): Promise<void> {
    for (const animation of [...this.played].reverse()) {
      animation.playbackRate = REVERSE_RATE;
      animation.play();
      await animation.finished;
    }
    this.dispose();
  }

  /** Dọn bản sao và phong bì. Lá thư thật hiện lại trừ khi nơi gọi giấu nó (thẻ cảm ơn). */
  dispose(): void {
    this.breathing.forEach((animation) => animation.cancel());
    this.played.forEach((animation) => animation.cancel());
    this.played.length = 0;
    this.proxy.remove();
    this.envelope.back.classList.remove('is-active');
    this.envelope.front.classList.remove('is-active');
    this.letterWrap.classList.remove('is-sealing');
  }
}
