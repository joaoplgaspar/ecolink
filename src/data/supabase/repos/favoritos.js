import { invalido } from '../../erros';
import { supabase, consultar, meuId, rpc } from '../cliente';

export async function listar() {
  const usuarioId = await meuId();
  const lista = await consultar(supabase().from('pontos_favoritos').select('ponto_id').eq('usuario_id', usuarioId));
  return lista.map((f) => Number(f.ponto_id));
}

export async function definir(pontoId, salvo) {
  const id = Number(pontoId);
  if (!Number.isSafeInteger(id) || id <= 0 || typeof salvo !== 'boolean') throw invalido('Favorito inválido.');
  return rpc('definir_ponto_favorito', { p_ponto: id, p_salvo: salvo });
}
