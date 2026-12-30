import { bindDocumentTitle } from '../infrastructure/documentTitle';

describe('SPA document title ownership', () => {
  it('updates titles across navigation and restores the original host title on disposal', () => {
    const doc = document.implementation.createHTMLDocument('Host page'), binding = bindDocumentTitle(doc);
    binding.setTitle('Home | Microsoft Employee Hub');
    expect(doc.title).toBe('Home | Microsoft Employee Hub');
    binding.setTitle('Benefits | HRWeb | Microsoft Employee Hub');
    expect(doc.title).toBe('Benefits | HRWeb | Microsoft Employee Hub');
    binding.dispose();
    expect(doc.title).toBe('Host page');
    binding.setTitle('Late navigation');
    expect(doc.title).toBe('Host page');
  });
  it('does not overwrite a title subsequently owned by another host surface', () => {
    const doc = document.implementation.createHTMLDocument('Host page'), binding = bindDocumentTitle(doc);
    binding.setTitle('Home | Microsoft Employee Hub');
    doc.title = 'Another application';
    binding.dispose();
    expect(doc.title).toBe('Another application');
  });
  it('preserves a later host title when the SPA becomes active again', () => {
    const doc = document.implementation.createHTMLDocument('Host page'), binding = bindDocumentTitle(doc);
    binding.setTitle('Home | Microsoft Employee Hub');
    doc.title = 'Updated host title';
    binding.setTitle('TechWeb | Microsoft Employee Hub');
    binding.dispose();
    expect(doc.title).toBe('Updated host title');
  });
});
