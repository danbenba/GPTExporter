import { beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { mountChatMenuItem } from '@/content/inject/chat-menu';
import { watchMenuOrigin } from '@/content/inject/menu-origin';
import { chatgptProvider } from '@/core/providers/chatgpt/provider';

const FIRST = '11111111-1111-4111-8111-111111111111';
const SECOND = '22222222-2222-4222-8222-222222222222';
const row = (id: string) =>
  `<div data-sidebar-archive-chatgpt-id="${id}"><a href="/c/${id}">x</a><button id="b${id[0]}">…</button></div>`;

const press = (selector: string) =>
  document.querySelector(selector)!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
const settle = () => new Promise((resolve) => setTimeout(resolve));

function openMenu(): HTMLElement {
  const menu = document.createElement('div');
  menu.setAttribute('role', 'menu');
  menu.innerHTML = '<div role="menuitem">Renommer</div><div role="menuitem" class="danger">Supprimer</div>';
  document.body.append(menu);
  return menu;
}

function exported(menu: Element): string | undefined {
  const onSelect = vi.fn();
  mountChatMenuItem(chatgptProvider, onSelect);
  menu.querySelector<HTMLElement>('.gptx-menu-item-gptx')?.click();
  return onSelect.mock.calls[0]?.[0];
}

beforeAll(watchMenuOrigin);
beforeEach(() => (document.body.innerHTML = row(FIRST) + row(SECOND)));

it('keeps the conversation that opened the menu when something else is pressed right after', async () => {
  press('#b1');
  const menu = openMenu();
  await settle();
  press('#b2');
  expect(exported(menu)).toBe(FIRST);
});

it('follows a menu the site reuses for another conversation', async () => {
  press('#b1');
  const menu = openMenu();
  await settle();
  mountChatMenuItem(chatgptProvider, () => {});
  menu.setAttribute('data-state', 'closed');
  await settle();
  press('#b2');
  menu.setAttribute('data-state', 'open');
  await settle();
  expect(exported(menu)).toBe(SECOND);
  expect(menu.querySelectorAll('.gptx-menu-item-gptx')).toHaveLength(1);
});
