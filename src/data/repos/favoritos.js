// Favoritos pessoais: a conta vem da sessão, nunca da tela.
import { ler, transacao } from '../storage';
import { ErroApi, invalido, naoEncontrado } from '../erros';
import { visivelAoPublico } from '../../domain/pontos';
import { chamarAutenticado } from './_rede';
import { cidadaoBloqueouPonto } from './bloqueios';

function exigirCidadao(ator) {
  if (!ator.papeis.includes('cidadao')) throw new ErroApi(403, 'Entre como cidadão para salvar favoritos.');
}

export function listar() {
  return chamarAutenticado((ator) => {
    exigirCidadao(ator);
    return ler()
      .favoritos.filter((f) => f.usuario_id === ator.id)
      .map((f) => f.ponto_id);
  });
}

/** A operação é explícita e idempotente, inclusive ao repetir uma requisição. */
export function definir(pontoId, salvo) {
  return chamarAutenticado((ator) => {
    exigirCidadao(ator);
    const id = Number(pontoId);
    if (!Number.isSafeInteger(id) || id <= 0 || typeof salvo !== 'boolean') throw invalido('Favorito inválido.');
    return transacao((s) => {
      const existe = s.favoritos.some((f) => f.usuario_id === ator.id && f.ponto_id === id);
      if (salvo) {
        const p = s.pontos.find((x) => x.id === id);
        if (!p || !visivelAoPublico(p) || cidadaoBloqueouPonto(s, ator.id, id)) throw naoEncontrado('Ponto de coleta');
        if (!existe) s.favoritos.push({ usuario_id: ator.id, ponto_id: id });
      } else if (existe) {
        s.favoritos = s.favoritos.filter((f) => !(f.usuario_id === ator.id && f.ponto_id === id));
      }
      return salvo;
    });
  });
}
