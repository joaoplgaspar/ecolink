import { useMemo } from 'react';
import { favoritos } from '@/data/repos';
import { useQuery } from './useQuery';
import { useMutation } from './useMutation';

export function useFavoritos() {
  const consulta = useQuery(() => favoritos.listar(), []);
  const acao = useMutation((id, salvo) => favoritos.definir(id, salvo));
  const ids = useMemo(() => new Set(consulta.data || []), [consulta.data]);

  return {
    ids,
    pronto: Boolean(consulta.data),
    ocupado: consulta.fetching || acao.pending,
    erro: consulta.error || acao.error,
    erroCarga: consulta.error,
    recarregar: consulta.refetch,
    alternar: (id) => acao.mutate(id, !ids.has(id)),
  };
}
