import test from 'node:test';
import assert from 'node:assert/strict';
import { addTodo, deleteTodo, filterTodos, toggleTodo } from '../src/todos.js';

const sample = [
  { id: 'first', text: 'Write a plan', completed: false },
  { id: 'second', text: 'Take a break', completed: true },
];

test('adds a trimmed, open task without mutating the original list', () => {
  const result = addTodo(sample, '  Send the note  ', 'third', '2025-01-01T00:00:00.000Z');

  assert.equal(result.length, 3);
  assert.deepEqual(result[2], { id: 'third', text: 'Send the note', completed: false, createdAt: '2025-01-01T00:00:00.000Z' });
  assert.equal(sample.length, 2);
});

test('does not add a blank task', () => {
  assert.equal(addTodo(sample, '   ', 'third'), sample);
});

test('toggles only the selected task and leaves the input list untouched', () => {
  const result = toggleTodo(sample, 'first');

  assert.equal(result[0].completed, true);
  assert.equal(result[1].completed, true);
  assert.equal(sample[0].completed, false);
});

test('deletes only the selected task', () => {
  assert.deepEqual(deleteTodo(sample, 'second'), [sample[0]]);
});

test('filters open and completed tasks, and defaults to all', () => {
  assert.deepEqual(filterTodos(sample, 'active'), [sample[0]]);
  assert.deepEqual(filterTodos(sample, 'completed'), [sample[1]]);
  assert.equal(filterTodos(sample, 'all'), sample);
});
