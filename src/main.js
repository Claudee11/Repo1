import { Calculator } from "./calculator.js";

const calculator = new Calculator();
const display = document.querySelector("#display");
const keypad = document.querySelector(".keypad");

function updateDisplay() {
  display.textContent = calculator.display;
  display.classList.toggle("display--error", calculator.hasError);
}

keypad.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-key]");
  if (!button) return;
  calculator.press(button.dataset.key);
  updateDisplay();
});

document.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (!/^[0-9.]$/.test(event.key) && !["+", "-", "*", "/", "Enter", "=", "Backspace", "Escape"].includes(event.key)) return;
  event.preventDefault();
  calculator.press(event.key);
  updateDisplay();
});
