import { describe, expect, it } from 'vitest';
import { aheadOnPath, easeInOutCubic, gestureOrigin, mergeStops, pickTarget } from '../../src/cinematic/intent-snap';

const POINTS = [0, 1000, 2500, 4000];
const THRESHOLD = 40;

describe('pickTarget', () => {
  it('cuộn xuống đi tới điểm đọc kế tiếp', () => {
    expect(pickTarget(POINTS, 1000, 1120, THRESHOLD)).toBe(2500);
    expect(pickTarget(POINTS, 1700, 1820, THRESHOLD)).toBe(2500);
  });

  it('cuộn lên về điểm đọc trước đó', () => {
    expect(pickTarget(POINTS, 2500, 2380, THRESHOLD)).toBe(1000);
    expect(pickTarget(POINTS, 1700, 1580, THRESHOLD)).toBe(1000);
  });

  it('cuộn dưới ngưỡng thì về điểm đọc gần nhất', () => {
    expect(pickTarget(POINTS, 1000, 1020, THRESHOLD)).toBe(1000);
    expect(pickTarget(POINTS, 2400, 2420, THRESHOLD)).toBe(2500);
  });

  it('cuộn lớn vượt 2 điểm vẫn chỉ đi 1 chặng', () => {
    expect(pickTarget(POINTS, 0, 3000, THRESHOLD)).toBe(1000);
    expect(pickTarget(POINTS, 4000, 500, THRESHOLD)).toBe(2500);
  });

  it('ở hoặc qua điểm đọc cuối mà cuộn xuống thì cuộn tự do', () => {
    expect(pickTarget(POINTS, 4000, 4120, THRESHOLD)).toBeNull();
    expect(pickTarget(POINTS, 4600, 4610, THRESHOLD)).toBeNull();
    // cuộn lên từ vùng tự do thì về lại điểm đọc cuối
    expect(pickTarget(POINTS, 4600, 4480, THRESHOLD)).toBe(4000);
  });

  it('ở trên điểm đầu: cuộn xuống tới điểm đầu, cuộn lên không trượt', () => {
    const points = [300, 1000];
    expect(pickTarget(points, 0, 120, THRESHOLD)).toBe(300);
    expect(pickTarget(points, 100, -20, THRESHOLD)).toBeNull();
  });

  it('không có điểm đọc hoặc không cuộn thì trả null', () => {
    expect(pickTarget([], 0, 120, THRESHOLD)).toBeNull();
    expect(pickTarget(POINTS, 1000, 1000, THRESHOLD)).toBeNull();
  });
});

describe('easeInOutCubic', () => {
  it('đi từ 0 tới 1, đối xứng quanh giữa', () => {
    expect(easeInOutCubic(0)).toBe(0);
    expect(easeInOutCubic(0.5)).toBe(0.5);
    expect(easeInOutCubic(1)).toBe(1);
    expect(easeInOutCubic(0.25) + easeInOutCubic(0.75)).toBeCloseTo(1);
  });
});

describe('aheadOnPath', () => {
  it('trượt xuống: cuộn gốc đi trước đường trượt thì giữ, không kéo lùi', () => {
    expect(aheadOnPath(1200, 1350, 2500, 1)).toBe(1350);
    expect(aheadOnPath(1200, 1100, 2500, 1)).toBe(1200);
  });

  it('trượt lên: giữ chỗ cao hơn theo hướng trượt', () => {
    expect(aheadOnPath(1800, 1650, 1000, -1)).toBe(1650);
    expect(aheadOnPath(1800, 1900, 1000, -1)).toBe(1800);
  });

  it('không vượt đích dù cuộn gốc đã đi quá', () => {
    expect(aheadOnPath(2400, 2600, 2500, 1)).toBe(2500);
    expect(aheadOnPath(1100, 900, 1000, -1)).toBe(1000);
  });
});

describe('gestureOrigin', () => {
  it('cuộn gốc đã chạy trước listener: lấy vị trí đứng yên trước nấc', () => {
    expect(gestureOrigin(1120, 1000, 120)).toBe(1000);
    expect(gestureOrigin(880, 1000, -120)).toBe(1000);
  });

  it('cuộn gốc chưa chạy (cuộn mượt): vị trí hiện tại trùng vị trí đứng yên', () => {
    expect(gestureOrigin(1000, 1000, 120)).toBe(1000);
  });

  it('chưa biết vị trí đứng yên hoặc đã lệch xa hơn một nấc thì lấy vị trí hiện tại', () => {
    expect(gestureOrigin(1120, null, 120)).toBe(1120);
    expect(gestureOrigin(1500, 1000, 120)).toBe(1500);
  });
});

describe('mergeStops', () => {
  it('sắp tăng dần và bỏ điểm trùng trong phạm vi làm tròn', () => {
    expect(mergeStops([2500, 0, 1000, 1001, 4000, 2500])).toEqual([0, 1000, 2500, 4000]);
  });
});
