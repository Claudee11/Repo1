import test from "node:test";
import assert from "node:assert/strict";
import { Calculator } from "../src/calculator.js";

test("calculates addition and rounds floating-point artifacts", () => {
  const calculator = new Calculator();
  calculator.press("0");
  calculator.press(".");
  calculator.press("1");
  calculator.press("+");
  calculator.press("0");
  calculator.press(".");
  calculator.press("2");
  assert.equal(calculator.press("Enter"), "0.3");
});

test("supports chained operations in sequence", () => {
  const calculator = new Calculator();
  for (const key of ["8", "+", "2", "*", "3", "="]) calculator.press(key);
  assert.equal(calculator.display, "30");
});

test("supports subtraction, multiplication, and division", () => {
  const calculator = new Calculator();
  for (const key of ["9", "-", "4", "=", "*", "2", "=", "/", "5", "="]) {
    calculator.press(key);
  }
  assert.equal(calculator.display, "2");
});

test("shows an error for division by zero and recovers on digit input", () => {
  const calculator = new Calculator();
  for (const key of ["7", "/", "0", "="]) calculator.press(key);
  assert.equal(calculator.display, "Error");
  assert.equal(calculator.press("4"), "4");
});

test("clears, backspaces, and avoids duplicate decimal points", () => {
  const calculator = new Calculator();
  for (const key of ["1", "2", "Backspace", ".", ".", "5"]) calculator.press(key);
  assert.equal(calculator.display, "1.5");
  assert.equal(calculator.press("Escape"), "0");
});
