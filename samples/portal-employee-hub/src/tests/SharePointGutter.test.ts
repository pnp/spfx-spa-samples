import { bindEmptySharePointGutter, type GutterTheme } from '../infrastructure/sharePointGutter';

function fixture(): { shell: HTMLDivElement; gutter: HTMLDivElement; host: HTMLDivElement; binding: GutterTheme } {
  const shell = document.createElement('div'), gutter = document.createElement('div');
  const chrome = document.createElement('div'), host = document.createElement('div');
  gutter.id = 'sp-appBar'; chrome.id = 'spPageChromeAppDiv';
  gutter.style.minWidth = '47px';
  chrome.appendChild(host); shell.append(gutter, chrome); document.body.appendChild(shell);
  const binding = bindEmptySharePointGutter(host);
  if (!binding) throw new Error('Fixture gutter was not bound.');
  return { shell, gutter, host, binding };
}
describe('SPA-owned empty SharePoint gutter theming', () => {
  it('switches the background without resizing chrome and restores the original inline priority', () => {
    const f = fixture();
    f.gutter.style.setProperty('background-color', 'white', 'important');
    try {
      f.binding.setBackground('rgb(23, 27, 40)');
      expect(f.gutter.style.backgroundColor).toBe('rgb(23, 27, 40)');
      f.binding.setBackground('rgb(251, 250, 247)');
      expect(f.gutter.style.backgroundColor).toBe('rgb(251, 250, 247)');
      expect(f.gutter.style.minWidth).toBe('47px');
      expect(f.gutter.style.display).toBe('');
      f.binding.dispose();
      expect(f.gutter.style.backgroundColor).toBe('white');
      expect(f.gutter.style.getPropertyPriority('background-color')).toBe('important');
    } finally { f.binding.dispose(); f.shell.remove(); }
  });
  it('does not style a populated app bar and restores native styling as navigation arrives', async () => {
    const f = fixture(), button = document.createElement('button');
    button.textContent = 'SharePoint navigation';
    try {
      f.binding.setBackground('rgb(23, 27, 40)');
      f.gutter.appendChild(button); await Promise.resolve();
      expect(f.gutter.style.backgroundColor).toBe('');
      f.binding.setBackground('rgb(251, 250, 247)');
      expect(f.gutter.style.backgroundColor).toBe('');
      expect(button.isConnected).toBe(true);
      button.remove(); await Promise.resolve();
      expect(f.gutter.style.backgroundColor).toBe('rgb(251, 250, 247)');
      f.binding.dispose();
      f.gutter.appendChild(button); button.remove(); await Promise.resolve();
      expect(f.gutter.style.backgroundColor).toBe('');
    } finally { f.binding.dispose(); f.shell.remove(); }
  });
  it('preserves a background subsequently set by another host owner', () => {
    const f = fixture();
    try {
      f.binding.setBackground('rgb(23, 27, 40)');
      f.gutter.style.backgroundColor = 'navy';
      f.binding.dispose();
      expect(f.gutter.style.backgroundColor).toBe('navy');
      f.binding.setBackground('white');
      expect(f.gutter.style.backgroundColor).toBe('navy');
    } finally { f.binding.dispose(); f.shell.remove(); }
  });
  it('captures a later host background as the restoration baseline on another theme change', () => {
    const f = fixture();
    try {
      f.binding.setBackground('rgb(23, 27, 40)');
      f.gutter.style.backgroundColor = 'navy';
      f.binding.setBackground('rgb(251, 250, 247)');
      f.binding.dispose();
      expect(f.gutter.style.backgroundColor).toBe('navy');
    } finally { f.binding.dispose(); f.shell.remove(); }
  });
  it('does not bind unrelated containers to another SharePoint shell', () => {
    const f = fixture(), other = document.createElement('div');
    document.body.appendChild(other);
    try {
      expect(bindEmptySharePointGutter(other)).toBeUndefined();
      expect(f.gutter.style.backgroundColor).toBe('');
    } finally { f.binding.dispose(); f.shell.remove(); other.remove(); }
  });
});
