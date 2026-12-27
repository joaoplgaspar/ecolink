import { Heart } from 'lucide-react';

export default function BotaoFavorito({ ponto, favoritos, compacto = false, bloqueado = false }) {
  const salvo = favoritos.ids.has(ponto.id);
  const rotulo = salvo ? 'Remover dos favoritos' : 'Adicionar aos favoritos';

  return (
    <button
      type="button"
      className={`btn btn-sm ${compacto ? 'icon-btn' : ''} ${salvo ? 'btn-favorito-ativo' : ''}`}
      title={`${rotulo}: ${ponto.nome}`}
      aria-label={`${rotulo}: ${ponto.nome}`}
      aria-pressed={salvo}
      disabled={!favoritos.pronto || favoritos.ocupado || (bloqueado && !salvo)}
      onClick={() => favoritos.alternar(ponto.id)}
    >
      <Heart fill={salvo ? 'currentColor' : 'none'} aria-hidden="true" />
      {!compacto && (salvo ? 'Favoritado' : 'Favoritar')}
    </button>
  );
}
