const keypad = document.querySelector("#keypad");
const result = document.querySelector("#result");
const expression = document.querySelector("#expression");

let displayValue = "0";
let firstOperand = null;
let pendingOperator = null;
let waitingForOperand = false;

const symbols = { "+": "+", "-": "−", "*": "×", "/": "÷" };

function render() {
  result.textContent = displayValue;
}

function formatNumber(value) {
  if (!Number.isFinite(value)) return "Error";
  return String(Number(value.toPrecision(12)));
}

function inputDigit(digit) {
  if (displayValue === "Error" || waitingForOperand) {
    displayValue = digit;
    waitingForOperand = false;
  } else if (displayValue === "0") {
    displayValue = digit;
  } else if (displayValue.replace("-", "").length < 12) {
    displayValue += digit;
  }
  render();
}

function inputDecimal() {
  if (displayValue === "Error" || waitingForOperand) {
    displayValue = "0.";
    waitingForOperand = false;
  } else if (!displayValue.includes(".")) {
    displayValue += ".";
  }
  render();
}

function calculate(left, right, operator) {
  switch (operator) {
    case "+": return left + right;
    case "-": return left - right;
    case "*": return left * right;
    case "/": return right === 0 ? NaN : left / right;
    default: return right;
  }
}

function chooseOperator(operator) {
  if (displayValue === "Error") clear();
  const inputValue = Number(displayValue);
  if (pendingOperator && !waitingForOperand) {
    const computed = calculate(firstOperand, inputValue, pendingOperator);
    displayValue = formatNumber(computed);
    firstOperand = computed;
    render();
  } else {
    firstOperand = inputValue;
  }
  pendingOperator = operator;
  waitingForOperand = true;
  expression.textContent = `${displayValue} ${symbols[operator]}`;
}

function equals() {
  if (!pendingOperator || firstOperand === null || displayValue === "Error") return;
  const left = firstOperand;
  const right = Number(displayValue);
  const operator = pendingOperator;
  displayValue = formatNumber(calculate(left, right, operator));
  expression.textContent = `${formatNumber(left)} ${symbols[operator]} ${formatNumber(right)} =`;
  firstOperand = null;
  pendingOperator = null;
  waitingForOperand = true;
  render();
}

function clear() {
  displayValue = "0";
  firstOperand = null;
  pendingOperator = null;
  waitingForOperand = false;
  expression.textContent = "Ready when you are";
  render();
}

function perform(action, value) {
  if (action === "digit") inputDigit(value);
  if (action === "decimal") inputDecimal();
  if (action === "operator") chooseOperator(value);
  if (action === "equals") equals();
  if (action === "clear") clear();
  if (action === "sign" && displayValue !== "0" && displayValue !== "Error") {
    displayValue = displayValue.startsWith("-") ? displayValue.slice(1) : `-${displayValue}`;
    render();
  }
  if (action === "percent" && displayValue !== "Error") {
    displayValue = formatNumber(Number(displayValue) / 100);
    render();
  }
  if (action === "backspace" && !waitingForOperand && displayValue !== "Error") {
    displayValue = displayValue.length > 1 ? displayValue.slice(0, -1) : "0";
    if (displayValue === "-") displayValue = "0";
    render();
  }
}

keypad.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (button) perform(button.dataset.action, button.dataset.value);
});

document.addEventListener("keydown", (event) => {
  if (/^\d$/.test(event.key)) perform("digit", event.key);
  else if (event.key === ".") perform("decimal");
  else if (["+", "-", "*", "/"].includes(event.key)) perform("operator", event.key);
  else if (event.key === "Enter" || event.key === "=") perform("equals");
  else if (event.key === "Escape") perform("clear");
  else if (event.key === "Backspace") perform("backspace");
  else if (event.key === "%") perform("percent");
  else return;
  event.preventDefault();
});
