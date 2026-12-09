import { addTodo, deleteTodo, filterTodos, toggleTodo } from './todos.js';

const STORAGE_KEY = 'daymark.todos.v1';
const form = document.querySelector('#todo-form');
const input = document.querySelector('#todo-input');
const list = document.querySelector('#todo-list');
const emptyState = document.querySelector('#empty-state');
const emptyTitle = document.querySelector('#empty-title');
const emptyCopy = document.querySelector('#empty-copy');
const totalCount = document.querySelector('#total-count');
const remainingCount = document.querySelector('#remaining-count');
const statusMessage = document.querySelector('#status-message');
const filterButtons = [...document.querySelectorAll('[data-filter]')];

let currentFilter = 'all';
let todos = readTodos();

function readTodos() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]');
    if (!Array.isArray(stored)) return [];
    return stored.filter((todo) => todo && typeof todo.id === 'string' && typeof todo.text === 'string' && typeof todo.completed === 'boolean');
  } catch {
    return [];
  }
}

function saveTodos() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    return true;
  } catch {
    return false;
  }
}

function announce(message) {
  statusMessage.textContent = message;
}

function makeTodoElement(todo) {
  const item = document.createElement('li');
  item.className = `todo-item${todo.completed ? ' is-complete' : ''}`;

  const toggle = document.createElement('button');
  toggle.className = 'todo-toggle';
  toggle.type = 'button';
  toggle.dataset.action = 'toggle';
  toggle.dataset.id = todo.id;
  toggle.setAttribute('aria-pressed', String(todo.completed));
  toggle.setAttribute('aria-label', `Mark “${todo.text}” as ${todo.completed ? 'not completed' : 'completed'}`);

  const text = document.createElement('span');
  text.className = 'todo-text';
  text.textContent = todo.text;

  const remove = document.createElement('button');
  remove.className = 'delete-button';
  remove.type = 'button';
  remove.dataset.action = 'delete';
  remove.dataset.id = todo.id;
  remove.setAttribute('aria-label', `Delete “${todo.text}”`);
  remove.textContent = '×';

  item.append(toggle, text, remove);
  return item;
}

function render({ focusId, focusAction } = {}) {
  const visibleTodos = filterTodos(todos, currentFilter);
  list.replaceChildren(...visibleTodos.map(makeTodoElement));
  totalCount.textContent = String(todos.length);

  const remaining = todos.filter((todo) => !todo.completed).length;
  remainingCount.textContent = remaining === 0 ? 'Nothing pending' : `${remaining} ${remaining === 1 ? 'task' : 'tasks'} to go`;

  const isEmpty = visibleTodos.length === 0;
  emptyState.hidden = !isEmpty;
  if (isEmpty && todos.length > 0) {
    emptyTitle.textContent = currentFilter === 'active' ? 'All caught up.' : 'Nothing here just yet.';
    emptyCopy.textContent = currentFilter === 'active' ? 'Every task is complete. Take a moment to enjoy it.' : 'No completed tasks yet. Your finished ones will show up here.';
  } else {
    emptyTitle.textContent = 'A clear start.';
    emptyCopy.textContent = 'Add a task above and take the first small step.';
  }

  for (const button of filterButtons) {
    const selected = button.dataset.filter === currentFilter;
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  }

  if (focusId && focusAction) {
    const focusTarget = [...list.querySelectorAll('button')].find((button) => button.dataset.id === focusId && button.dataset.action === focusAction);
    (focusTarget ?? input).focus();
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) {
    input.focus();
    return;
  }

  const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  todos = addTodo(todos, text, id);
  currentFilter = 'all';
  input.value = '';
  const saved = saveTodos();
  render();
  input.focus();
  announce(saved ? `Added task: ${text}` : `Added task: ${text}. It could not be saved on this device.`);
});

list.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const todo = todos.find((item) => item.id === button.dataset.id);
  if (!todo) return;

  if (button.dataset.action === 'toggle') {
    todos = toggleTodo(todos, todo.id);
    const saved = saveTodos();
    render({ focusId: todo.id, focusAction: 'toggle' });
    const action = todo.completed ? `Marked ${todo.text} open` : `Marked ${todo.text} complete`;
    announce(saved ? action : `${action}. It could not be saved on this device.`);
  } else if (button.dataset.action === 'delete') {
    const visibleIndex = filterTodos(todos, currentFilter).findIndex((item) => item.id === todo.id);
    todos = deleteTodo(todos, todo.id);
    const saved = saveTodos();
    render();
    const nextItem = filterTodos(todos, currentFilter)[Math.min(visibleIndex, filterTodos(todos, currentFilter).length - 1)];
    if (nextItem) {
      [...list.querySelectorAll('button[data-action="toggle"]')].find((item) => item.dataset.id === nextItem.id)?.focus();
    }
    else input.focus();
    announce(saved ? `Deleted ${todo.text}` : `Deleted ${todo.text}. The change could not be saved on this device.`);
  }
});

for (const button of filterButtons) {
  button.addEventListener('click', () => {
    currentFilter = button.dataset.filter;
    render();
  });
}

render();
