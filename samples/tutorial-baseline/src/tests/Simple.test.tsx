jest.mock('SimpleSinglePageApplicationStrings', () => ({
  SiteContextLabel: '<script>not executable</script>'
}), { virtual: true });
jest.mock('../components/Simple.module.scss', () => ({}));

import * as React from 'react';
import { flushSync } from 'react-dom';
import { createRoot, type Root as ReactRoot } from 'react-dom/client';
import SimpleComponent from '../components/Simple';

describe('Simple', () => {
  it('renders localized content as text', () => {
    const container: HTMLDivElement = document.createElement('div');
    const reactRoot: ReactRoot = createRoot(container);
    try {
      flushSync(() => reactRoot.render(React.createElement(SimpleComponent, {
        userDisplayName: 'Alex',
        siteTitle: 'Tutorial demo',
        siteUrl: 'https://contoso.sharepoint.com/sites/tutorial',
        environmentMessage: 'Running from localhost'
      })));
      expect(container.querySelector('h2')?.textContent).toBe('Well done, Alex!');
      expect(container.textContent).toContain('Tutorial demo');
      expect(container.textContent).toContain('Running from localhost');
      expect(container.querySelector('a')?.getAttribute('href'))
        .toBe('https://contoso.sharepoint.com/sites/tutorial');
      expect(container.textContent).toContain('<script>not executable</script>');
      expect(container.querySelector('script')).toBeNull();
    } finally {
      reactRoot.unmount();
    }
  });
});
