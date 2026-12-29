// 브라우저 저장 값 하나를 useSyncExternalStore로 읽게 해 주는 작은 저장소.
export function createBrowserStore(key: string, onSubscribe?: () => void) {
  const listeners = new Set<() => void>();
  // 저장소에 쓰지 못했을 때 이번 방문 동안 대신 보여줄 값
  let unsaved: string | undefined;

  function read(): string | null {
    if (unsaved !== undefined) return unsaved;
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  // 저장소에 실제로 남았으면 true
  function write(value: string): boolean {
    try {
      localStorage.setItem(key, value);
      unsaved = undefined;
    } catch {
      unsaved = value;
    }
    listeners.forEach((fn) => fn());
    return unsaved === undefined;
  }

  function subscribe(fn: () => void) {
    // 다른 탭에서 바꾼 값도 반영한다. key가 null이면 저장소 전체가 비워진 것이다.
    const onStorage = (e: StorageEvent) => {
      if (e.key !== key && e.key !== null) return;
      unsaved = undefined;
      fn();
    };
    listeners.add(fn);
    window.addEventListener('storage', onStorage);
    onSubscribe?.();
    return () => {
      listeners.delete(fn);
      window.removeEventListener('storage', onStorage);
    };
  }

  return { read, write, subscribe };
}
