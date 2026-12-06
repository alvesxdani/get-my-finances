import { escapeHtml, safeFileName } from '../utils/escapeHtml';

describe('escapeHtml', () => {
  it('escapa tags e aspas', () => {
    expect(escapeHtml('<img src="https://x/y" onerror=\'a\'>&')).toBe(
      '&lt;img src=&quot;https://x/y&quot; onerror=&#39;a&#39;&gt;&amp;',
    );
  });

  it('trata null/undefined e números', () => {
    expect(escapeHtml(undefined)).toBe('');
    expect(escapeHtml(null)).toBe('');
    expect(escapeHtml(12)).toBe('12');
  });
});

describe('safeFileName', () => {
  it('remove separadores de caminho e caracteres especiais', () => {
    expect(safeFileName('../../etc/passwd')).toBe('etc-passwd');
    expect(safeFileName('Filtrado · José/Ana')).toBe('Filtrado-Jose-Ana');
  });
});
