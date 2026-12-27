-- Favoritos privados do cidadão: uma relação por conta e ponto de coleta.
create table public.pontos_favoritos (
  usuario_id uuid not null references public.perfis (id) on delete cascade,
  ponto_id bigint not null references public.pontos (id) on delete cascade,
  primary key (usuario_id, ponto_id)
);
create index pontos_favoritos_ponto_idx on public.pontos_favoritos (ponto_id);

alter table public.pontos_favoritos enable row level security;
revoke all on public.pontos_favoritos from public, anon, authenticated;
grant select on public.pontos_favoritos to authenticated;

create policy pontos_favoritos_ler on public.pontos_favoritos for select to authenticated
  using (usuario_id = (select auth.uid()) and (select privado.tem_papel('cidadao')));

-- A escrita mantém a regra do EcoLink: nenhuma inserção/exclusão direta pela API.
-- O helper privilegiado fica no schema privado e só atua sobre auth.uid().
create function privado.definir_ponto_favorito(p_ponto bigint, p_salvo boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_usuario uuid := auth.uid();
begin
  if v_usuario is null or not privado.tem_papel('cidadao') then
    raise sqlstate 'PT403' using message = 'Entre como cidadão para salvar favoritos.';
  end if;
  if p_ponto is null or p_ponto <= 0 or p_salvo is null then
    raise sqlstate 'PT422' using message = 'Favorito inválido.';
  end if;
  if p_salvo then
    if not exists (select 1 from public.pontos where id = p_ponto and status in ('ativo', 'pausado')) then
      raise sqlstate 'PT404' using message = 'Ponto de coleta não encontrado.';
    end if;
    insert into public.pontos_favoritos (usuario_id, ponto_id) values (v_usuario, p_ponto)
      on conflict (usuario_id, ponto_id) do nothing;
  else
    delete from public.pontos_favoritos where usuario_id = v_usuario and ponto_id = p_ponto;
  end if;
  return p_salvo;
end $$;

revoke execute on function privado.definir_ponto_favorito(bigint, boolean) from public, anon, authenticated;
grant execute on function privado.definir_ponto_favorito(bigint, boolean) to authenticated;

create function public.definir_ponto_favorito(p_ponto bigint, p_salvo boolean) returns boolean
language sql security invoker set search_path = '' as $$
  select privado.definir_ponto_favorito(p_ponto, p_salvo);
$$;
revoke execute on function public.definir_ponto_favorito(bigint, boolean) from public, anon, authenticated;
grant execute on function public.definir_ponto_favorito(bigint, boolean) to authenticated;
