const PRECEDENCE = { "+": 1, "-": 1, "*": 2, "/": 2, "u+": 3, "u-": 3 };

function tokenize(expression) {
  const tokens = [];
  let index = 0;
  while (index < expression.length) {
    const char = expression[index];
    if (/\s/.test(char)) { index++; continue; }
    if (/[0-9.]/.test(char)) {
      let value = "", dots = 0;
      while (index < expression.length && /[0-9.]/.test(expression[index])) {
        if (expression[index] === "." && ++dots > 1) throw new Error("Invalid number");
        value += expression[index++];
      }
      if (value === ".") throw new Error("Invalid number");
      tokens.push({ type: "number", value: Number(value) });
      continue;
    }
    if ("+-*/%".includes(char)) {
      tokens.push({ type: char === "%" ? "percent" : "operator", value: char });
      index++;
      continue;
    }
    throw new Error("Invalid character");
  }
  return tokens;
}

export function calculateExpression(expression) {
  if (typeof expression !== "string" || !expression.trim()) throw new Error("Enter an expression");
  const output = [], operators = [];
  let expectsValue = true;

  for (const token of tokenize(expression)) {
    if (token.type === "number") {
      if (!expectsValue) throw new Error("Missing operator");
      output.push(token.value);
      expectsValue = false;
      continue;
    }
    if (token.type === "percent") {
      if (expectsValue) throw new Error("Percent needs a number");
      output.push("%");
      continue;
    }

    let operator = token.value;
    if (expectsValue) {
      if (operator !== "+" && operator !== "-") throw new Error("Incomplete expression");
      operator = operator === "+" ? "u+" : "u-";
    } else {
      expectsValue = true;
    }
    while (operators.length && (operator === "u+" || operator === "u-"
      ? PRECEDENCE[operators.at(-1)] > PRECEDENCE[operator]
      : PRECEDENCE[operators.at(-1)] >= PRECEDENCE[operator])) {
      output.push(operators.pop());
    }
    operators.push(operator);
  }

  if (expectsValue) throw new Error("Complete the expression");
  while (operators.length) output.push(operators.pop());

  const stack = [];
  for (const token of output) {
    if (typeof token === "number") { stack.push(token); continue; }
    if (token === "%") {
      if (!stack.length) throw new Error("Invalid percent");
      stack.push(stack.pop() / 100);
      continue;
    }
    if (token === "u+" || token === "u-") {
      if (!stack.length) throw new Error("Invalid sign");
      const value = stack.pop();
      stack.push(token === "u-" ? -value : value);
      continue;
    }
    if (stack.length < 2) throw new Error("Invalid expression");
    const right = stack.pop(), left = stack.pop();
    if (token === "/" && right === 0) throw new Error("Cannot divide by zero");
    stack.push(token === "+" ? left + right : token === "-" ? left - right
      : token === "*" ? left * right : left / right);
  }
  if (stack.length !== 1 || !Number.isFinite(stack[0])) throw new Error("Invalid result");
  return Number(stack[0].toPrecision(12));
}
