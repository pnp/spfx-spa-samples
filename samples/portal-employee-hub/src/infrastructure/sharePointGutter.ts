export interface GutterTheme {
  setBackground: (color: string) => void;
  dispose: () => void;
}

export function bindEmptySharePointGutter(host: HTMLElement): GutterTheme | undefined {
  const chrome = host.closest('#spPageChromeAppDiv');
  const gutter = chrome?.parentElement?.querySelector<HTMLElement>(':scope > #sp-appBar');
  const view = host.ownerDocument.defaultView;
  if (!gutter || !view) return undefined;
  let background: string | undefined, applied: string | undefined, disposed = false;
  let previous = { value: '', priority: '' };
  const restore = (): void => {
    if (applied !== undefined && gutter.style.getPropertyValue('background-color') === applied && !gutter.style.getPropertyPriority('background-color')) {
      if (previous.value) gutter.style.setProperty('background-color', previous.value, previous.priority);
      else gutter.style.removeProperty('background-color');
    }
    applied = undefined;
  };
  const synchronize = (): void => {
    if (disposed || background === undefined) return;
    // A populated app bar keeps its own theme and navigation contrast.
    if (gutter.childElementCount) { restore(); return; }
    const current = gutter.style.getPropertyValue('background-color');
    if (applied === undefined || current !== applied || gutter.style.getPropertyPriority('background-color')) {
      previous = { value: current, priority: gutter.style.getPropertyPriority('background-color') };
    }
    gutter.style.setProperty('background-color', background);
    applied = gutter.style.getPropertyValue('background-color');
  };
  const observer = new view.MutationObserver(synchronize);
  observer.observe(gutter, { childList: true });
  return {
    setBackground: color => { background = color; synchronize(); },
    dispose: () => { disposed = true; observer.disconnect(); restore(); }
  };
}
