import { test, expect } from '@playwright/test';
import { restaurar, entrar, novaAba } from './ajuda.js';

test('favoritar, filtrar, manter ao recarregar e remover em outra tela', async ({ page, context }) => {
  await restaurar(page);
  await entrar(page, 'ana@email.com', '/pontos');
  await page.getByRole('button', { name: 'Lista', exact: true }).click();
  await page.getByRole('button', { name: 'Meus favoritos (0)' }).click();
  await expect(page.getByText('Nenhum favorito ainda')).toBeVisible();
  await page.getByRole('button', { name: 'Ver todos os pontos' }).click();

  const cartao = page.locator('.card.card-hover').first();
  const nome = await cartao.getByRole('heading').innerText();
  const salvar = page.getByRole('button', { name: `Adicionar aos favoritos: ${nome}` });
  await salvar.click();
  await expect(page.getByRole('button', { name: `Remover dos favoritos: ${nome}` })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('button', { name: 'Meus favoritos (1)' }).click();
  await expect(page.locator('.card.card-hover')).toHaveCount(1);
  await page.getByRole('button', { name: 'Mapa', exact: true }).click();
  await expect(page.locator('.leaflet-marker-icon')).toHaveCount(1);
  await page.reload();
  await page.getByRole('button', { name: 'Lista', exact: true }).click();
  await expect(page.getByRole('button', { name: `Remover dos favoritos: ${nome}` })).toBeVisible();

  const bruno = await novaAba(context);
  await entrar(bruno, 'bruno@email.com', '/pontos');
  await expect(bruno.getByRole('button', { name: 'Meus favoritos (0)' })).toBeVisible();

  await page.getByRole('button', { name: 'Meus favoritos (1)' }).click();
  await page.getByRole('link', { name: 'Detalhes' }).click();
  await page.getByRole('button', { name: `Remover dos favoritos: ${nome}` }).click();
  await expect(page.getByRole('button', { name: `Adicionar aos favoritos: ${nome}` })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await page.goto('/pontos');
  await expect(page.getByRole('button', { name: 'Meus favoritos (0)' })).toBeVisible();
});
