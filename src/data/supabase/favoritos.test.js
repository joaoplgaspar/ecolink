import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listar, definir } from './repos/favoritos';
import { consultar, meuId, rpc, supabase } from './cliente';

vi.mock('./cliente', () => ({
  consultar: vi.fn(),
  meuId: vi.fn(),
  rpc: vi.fn(),
  supabase: vi.fn(),
}));

beforeEach(() => vi.resetAllMocks());

describe('repositório de favoritos no Supabase', () => {
  it('consulta os favoritos da conta autenticada e normaliza o id do ponto', async () => {
    const eq = vi.fn().mockReturnValue('consulta');
    const select = vi.fn().mockReturnValue({ eq });
    const from = vi.fn().mockReturnValue({ select });
    vi.mocked(meuId).mockResolvedValue('usuario-logado');
    vi.mocked(supabase).mockReturnValue({ from });
    vi.mocked(consultar).mockResolvedValue([{ ponto_id: '12' }]);

    expect(await listar()).toEqual([12]);
    expect(from).toHaveBeenCalledWith('pontos_favoritos');
    expect(select).toHaveBeenCalledWith('ponto_id');
    expect(eq).toHaveBeenCalledWith('usuario_id', 'usuario-logado');
  });

  it('escreve pelo RPC sem aceitar o id de uma conta na tela', async () => {
    vi.mocked(rpc).mockResolvedValue(true);
    await expect(definir('42', true)).resolves.toBe(true);
    expect(rpc).toHaveBeenCalledWith('definir_ponto_favorito', { p_ponto: 42, p_salvo: true });
  });

  it('recusa valores inválidos antes de chamar o servidor', async () => {
    await expect(definir(-1, true)).rejects.toMatchObject({ status: 422 });
    await expect(definir(12, 'sim')).rejects.toMatchObject({ status: 422 });
    expect(rpc).not.toHaveBeenCalled();
  });
});
