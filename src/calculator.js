const OPERATORS = new Set(["+", "-", "*", "/"]);
const MAX_INPUT_LENGTH = 15;

function calculate(left, right, operator) {
  switch (operator) {
    case "+":
      return left + right;
    case "-":
      return left - right;
    case "*":
      return left * right;
    case "/":
      return right === 0 ? Number.NaN : left / right;
    default:
      return right;
  }
}

function formatResult(value) {
  if (!Number.isFinite(value)) return null;
  return String(Number(value.toPrecision(12)));
}

export class Calculator {
  constructor() {
    this.clear();
  }

  clear() {
    this.display = "0";
    this.storedValue = null;
    this.operator = null;
    this.waitingForOperand = false;
    this.hasError = false;
    return this.display;
  }

  inputDigit(digit) {
    if (!/^[0-9]$/.test(digit)) return this.display;
    if (this.hasError || this.waitingForOperand) {
      this.display = digit;
      this.waitingForOperand = false;
      this.hasError = false;
    } else if (this.display.length < MAX_INPUT_LENGTH) {
      this.display = this.display === "0" ? digit : `${this.display}${digit}`;
    }
    return this.display;
  }

  inputDecimal() {
    if (this.hasError || this.waitingForOperand) {
      this.display = "0.";
      this.waitingForOperand = false;
      this.hasError = false;
    } else if (!this.display.includes(".")) {
      this.display = `${this.display}.`;
    }
    return this.display;
  }

  chooseOperator(operator) {
    if (!OPERATORS.has(operator) || this.hasError) return this.display;

    const currentValue = Number(this.display);
    if (this.operator && !this.waitingForOperand) {
      const result = formatResult(calculate(this.storedValue, currentValue, this.operator));
      if (result === null) return this.showError();
      this.display = result;
    }

    this.storedValue = Number(this.display);
    this.operator = operator;
    this.waitingForOperand = true;
    return this.display;
  }

  equals() {
    if (!this.operator || this.waitingForOperand || this.hasError) return this.display;

    const result = formatResult(calculate(this.storedValue, Number(this.display), this.operator));
    if (result === null) return this.showError();

    this.display = result;
    this.storedValue = null;
    this.operator = null;
    this.waitingForOperand = true;
    return this.display;
  }

  backspace() {
    if (this.hasError || this.waitingForOperand) {
      this.display = "0";
      this.storedValue = null;
      this.operator = null;
      this.waitingForOperand = false;
      this.hasError = false;
    } else {
      this.display = this.display.length > 1 ? this.display.slice(0, -1) : "0";
      if (this.display === "-" || this.display === "-0") this.display = "0";
    }
    return this.display;
  }

  press(key) {
    if (/^[0-9]$/.test(key)) return this.inputDigit(key);
    if (key === ".") return this.inputDecimal();
    if (OPERATORS.has(key)) return this.chooseOperator(key);
    if (key === "=" || key === "Enter") return this.equals();
    if (key === "Backspace") return this.backspace();
    if (key === "Escape" || key === "c" || key === "C") return this.clear();
    return this.display;
  }

  showError() {
    this.display = "Error";
    this.storedValue = null;
    this.operator = null;
    this.waitingForOperand = true;
    this.hasError = true;
    return this.display;
  }
}
