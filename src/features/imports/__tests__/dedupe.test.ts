/// <reference types="node" />
import { createHash } from 'crypto';
import { sha256Hex } from '@/shared/utils/sha256';
import {
  extractInstallmentFromDescription,
  fingerprint,
  fingerprintExpenseId,
  fingerprintRows,
  importedExpenseId,
  normalizeDescription,
  ofxExpenseId,
  openFinanceExpenseId,
  safeIdPart,
  type FingerprintInput,
} from '../utils/dedupe';

describe('sha256Hex', () => {
  it('bate com os vetores do FIPS 180-4', () => {
    expect(sha256Hex('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(sha256Hex('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq')).toBe(
      '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1',
    );
  });

  it('bate com o crypto do Node em UTF-8 e em vários tamanhos de bloco', () => {
    const samples = ['ç', 'Pão de Açúcar 🍞', 'x'.repeat(55), 'y'.repeat(56), 'z'.repeat(64), 'ã'.repeat(300)];
    for (const s of samples) {
      expect(sha256Hex(s)).toBe(createHash('sha256').update(s, 'utf8').digest('hex'));
    }
  });
});

describe('descrição', () => {
  it('normaliza acentos, caixa, pontuação e o marcador de parcela', () => {
    expect(normalizeDescription('  Pão  de Açúcar*Loja - PARC 02/10 ')).toBe('PAO DE ACUCAR LOJA');
    expect(normalizeDescription('pao de acucar loja parcela 3 de 10')).toBe('PAO DE ACUCAR LOJA');
    expect(normalizeDescription('PAO DE ACUCAR LOJA 04/10')).toBe('PAO DE ACUCAR LOJA');
  });

  it('extrai a parcela da descrição', () => {
    expect(extractInstallmentFromDescription('MAGALU PARC 02/10')).toEqual({ current: 2, count: 10 });
    expect(extractInstallmentFromDescription('Magalu Parcela 3 de 12')).toEqual({ current: 3, count: 12 });
    expect(extractInstallmentFromDescription('NETSHOES 1/3')).toEqual({ current: 1, count: 3 });
    expect(extractInstallmentFromDescription('UBER TRIP')).toBeUndefined();
    expect(extractInstallmentFromDescription('EVENTO 31/12')).toBeUndefined(); // n > m: é data
    expect(extractInstallmentFromDescription('LOJA 1/1')).toBeUndefined(); // à vista
  });
});

describe('fingerprint', () => {
  const base: FingerprintInput = {
    cardId: 'azul', invoiceKey: '2026-07', date: '2026-06-22',
    amount: 12.3, description: 'Café da Esquina',
  };

  it('é determinístico e hex de 64 caracteres', () => {
    expect(fingerprint(base)).toBe(fingerprint({ ...base }));
    expect(fingerprint(base)).toMatch(/^[0-9a-f]{64}$/);
  });

  it('ignora diferenças de formatação na descrição e ruído de ponto flutuante', () => {
    expect(fingerprint({ ...base, description: 'CAFE  DA ESQUINA' })).toBe(fingerprint(base));
    expect(fingerprint({ ...base, amount: 0.1 + 12.2 })).toBe(fingerprint(base));
  });

  it('muda quando muda algum campo relevante', () => {
    const fp = fingerprint(base);
    expect(fingerprint({ ...base, cardId: 'roxo' })).not.toBe(fp);
    expect(fingerprint({ ...base, invoiceKey: '2026-08' })).not.toBe(fp);
    expect(fingerprint({ ...base, date: '2026-06-23' })).not.toBe(fp);
    expect(fingerprint({ ...base, amount: 12.31 })).not.toBe(fp);
    expect(fingerprint({ ...base, amount: -12.3 })).not.toBe(fp);
    expect(fingerprint({ ...base, description: 'Café da Praça' })).not.toBe(fp);
    expect(fingerprint({ ...base, installments: { count: 3, current: 1 } })).not.toBe(fp);
    expect(fingerprint(base, 1)).not.toBe(fp);
  });

  it('fingerprintRows separa linhas idênticas pela ocorrência e é estável na reimportação', () => {
    const rows = [base, { ...base, description: 'Outro' }, { ...base }];
    const fps = fingerprintRows(rows);
    expect(new Set(fps).size).toBe(3);
    expect(fps[0]).toBe(fingerprint(base, 0));
    expect(fps[2]).toBe(fingerprint(base, 1));
    expect(fingerprintRows(rows)).toEqual(fps);
  });
});

describe('IDs determinísticos', () => {
  it('usa os prefixos of_, ofx_ e fp_', () => {
    expect(openFinanceExpenseId('a1b2-c3')).toBe('of_a1b2-c3');
    expect(ofxExpenseId('azul', '20260622001')).toBe('ofx_azul_20260622001');
    expect(fingerprintExpenseId('abc')).toBe('fp_abc');
  });

  it('gera IDs válidos no Firestore (sem "/") e sem colisão entre partes', () => {
    const id = ofxExpenseId('azul', '2026/06/22.1');
    expect(id).not.toContain('/');
    expect(id.startsWith('ofx_azul_')).toBe(true);
    // "a_b" + "c" ≠ "a" + "b_c"
    expect(ofxExpenseId('a_b', 'c')).not.toBe(ofxExpenseId('a', 'b_c'));
    expect(safeIdPart('a/b')).not.toBe(safeIdPart('a_b'));
    expect(safeIdPart('x'.repeat(2000)).length).toBeLessThan(100);
  });

  it('importedExpenseId escolhe o ID pela origem', () => {
    const fp = 'f'.repeat(64);
    expect(importedExpenseId({ source: 'openfinance', cardId: 'azul', fingerprint: fp, externalId: 'tx1' })).toBe('of_tx1');
    expect(importedExpenseId({ source: 'ofx', cardId: 'azul', fingerprint: fp, externalId: 'F1' })).toBe('ofx_azul_F1');
    expect(importedExpenseId({ source: 'ofx', cardId: 'azul', fingerprint: fp, externalId: '  ' })).toBe(`fp_${fp}`);
    expect(importedExpenseId({ source: 'csv', cardId: 'azul', fingerprint: fp, externalId: 'ignorado' })).toBe(`fp_${fp}`);
    expect(importedExpenseId({ source: 'pdf', cardId: 'azul', fingerprint: fp })).toBe(`fp_${fp}`);
  });
});
