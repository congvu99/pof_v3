/** Class trên thẻ html khi màn chờ đã rút: chữ bắt đầu được phép hiện theo thanh cuộn. */
export const PAGE_READY_CLASS = 'page-ready';

/** Sự kiện phát trên window đúng một lần khi màn chờ rút. */
export const PAGE_READY_EVENT = 'page:ready';

/** Gọi `callback` khi trang đã sẵn sàng; gọi ngay nếu màn chờ đã rút từ trước. */
export function onPageReady(callback: () => void): void {
  if (document.documentElement.classList.contains(PAGE_READY_CLASS)) {
    callback();
    return;
  }
  window.addEventListener(PAGE_READY_EVENT, callback, { once: true });
}

/** Đánh dấu trang đã sẵn sàng. Gọi lại nhiều lần vẫn chỉ phát sự kiện một lần. */
export function markPageReady(): void {
  const root = document.documentElement;
  if (root.classList.contains(PAGE_READY_CLASS)) return;
  root.classList.add(PAGE_READY_CLASS);
  window.dispatchEvent(new Event(PAGE_READY_EVENT));
}
