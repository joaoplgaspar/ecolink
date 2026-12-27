import { describe, expect, it, vi } from 'vitest';
import { supabase } from './cliente';
import { avaliacoesVerificadas } from './repos/avaliacoes';
import { projetarPonto } from './repos/pontos';
import { doPonto } from './repos/reputacao';

vi.mock('./cliente', async (importOriginal) => ({
  ...(await importOriginal()),
  supabase: vi.fn(),
}));

vi.mock('./repos/avaliacoes', async (importOriginal) => ({
  ...(await importOriginal()),
  avaliacoesVerificadas: vi.fn(),
}));

const avaliacoes = [5, 5, 4].map((nota) => ({ nota, verificada: true }));

function simularConsulta(ponto) {
  const maybeSingle = vi.fn().mockResolvedValue({ data: ponto, error: null });
  const eq = vi.fn().mockReturnValue({ maybeSingle });
  const select = vi.fn().mockReturnValue({ eq });
  const from = vi.fn().mockReturnValue({ select });

  vi.mocked(supabase).mockReturnValue({ from });
  vi.mocked(avaliacoesVerificadas).mockResolvedValue(avaliacoes);

  return { from, select, eq };
}

describe('reputação dos pontos no Supabase', () => {
  it.each([
    ['aprovada', 10],
    ['em_analise', 0],
    [null, 0],
  ])('mantém a verificação consistente na lista e nos detalhes (%s)', async (status, pontosEsperados) => {
    const organizacao = status ? { nome: 'EcoCentro', status } : null;
    const consulta = simularConsulta({ organizacao });
    const lista = projetarPonto({ id: 1, status: 'ativo', organizacao, avaliacoes });
    const detalhe = await doPonto('1');

    expect(consulta.from).toHaveBeenCalledWith('pontos');
    expect(consulta.select).toHaveBeenCalledWith('organizacao:organizacoes(status)');
    expect(consulta.eq).toHaveBeenCalledWith('id', 1);
    expect(avaliacoesVerificadas).toHaveBeenCalledWith('1');
    expect(detalhe.componentes.find((c) => c.chave === 'verificacao').pontos).toBe(pontosEsperados);
    expect(lista.reputacao.score).toBe(detalhe.score);
    expect(lista.reputacao.selos).toEqual(detalhe.selos);
    expect(lista.reputacao.selos.includes('Parceiro verificado')).toBe(status === 'aprovada');
  });

  it('não atribui reputação a um ponto inexistente ou inacessível', async () => {
    simularConsulta(null);
    await expect(doPonto(999)).rejects.toMatchObject({ status: 404 });
  });
});
