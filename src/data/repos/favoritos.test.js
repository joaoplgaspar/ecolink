import { beforeEach, afterEach, describe, it, expect } from 'vitest';
import { favoritos, bloqueios, privacidade } from './index';
import { ler, transacao } from '../storage';
import { SENHA_DEMO } from '../contasDemo';
import { prepararBanco, restaurarRelogio, entrarComo, erroDe, IDS } from '@/test/ambiente';

beforeEach(() => prepararBanco());
afterEach(restaurarRelogio);

describe('favoritos por conta', () => {
  it('salva e remove sem duplicar, inclusive com pedidos repetidos', async () => {
    await entrarComo(IDS.ana);
    expect(await favoritos.listar()).toEqual([]);
    await favoritos.definir(1, true);
    await favoritos.definir(1, true);
    expect(await favoritos.listar()).toEqual([1]);
    await favoritos.definir(1, false);
    await favoritos.definir(1, false);
    expect(await favoritos.listar()).toEqual([]);
  });

  it('isola contas e mantém favoritos ao entrar novamente', async () => {
    await entrarComo(IDS.ana);
    await favoritos.definir(1, true);
    await entrarComo(IDS.bruno);
    expect(await favoritos.listar()).toEqual([]);
    await favoritos.definir(2, true);
    await favoritos.definir(1, false);
    expect(await favoritos.listar()).toEqual([2]);
    await entrarComo(IDS.ana);
    expect(await favoritos.listar()).toEqual([1]);
  });

  it('exige login e perfil de cidadão', async () => {
    expect(await erroDe(favoritos.listar())).toMatchObject({ status: 401 });
    await entrarComo(IDS.admin);
    expect(await erroDe(favoritos.definir(1, true))).toMatchObject({ status: 403 });
  });

  it('recusa pontos inexistentes, não publicados e bloqueados', async () => {
    await entrarComo(IDS.ana);
    expect(await erroDe(favoritos.definir(99999, true))).toMatchObject({ status: 404 });
    const oculto = ler().pontos.find((p) => p.status === 'em_analise');
    expect(await erroDe(favoritos.definir(oculto.id, true))).toMatchObject({ status: 404 });
    await bloqueios.bloquear({ alvo_tipo: 'ponto', alvo_id: 1 });
    expect(await erroDe(favoritos.definir(1, true))).toMatchObject({ status: 404 });
  });

  it('permite retirar um favorito que deixou de estar visível', async () => {
    await entrarComo(IDS.ana);
    await favoritos.definir(1, true);
    transacao((s) => {
      s.pontos.find((p) => p.id === 1).status = 'suspenso';
    });
    await favoritos.definir(1, false);
    expect(await favoritos.listar()).toEqual([]);
  });

  it('inclui favoritos na exportação de dados e os remove na exclusão da conta', async () => {
    await entrarComo(IDS.bruno);
    await favoritos.definir(1, true);
    expect((await privacidade.exportar()).pontos_favoritos).toEqual([ler().pontos.find((p) => p.id === 1).nome]);
    await privacidade.excluirConta({ senha: SENHA_DEMO, confirmacao: 'excluir' });
    expect(ler().favoritos.filter((f) => f.usuario_id === IDS.bruno)).toEqual([]);
  });
});
