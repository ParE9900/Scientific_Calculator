document.addEventListener("DOMContentLoaded", () => {
  const display = document.getElementById("display");
  const displayContainer = document.querySelector(".display-container");
  const historyDiv = document.getElementById("history");
  const buttons = document.querySelector(".buttons");
  const themeSwitcher = document.getElementById("theme-switcher");
  const historyToggle = document.getElementById("history-toggle");
  const historyPanel = document.getElementById("history-panel");
  const historyList = document.getElementById("history-list");
  const clearHistoryBtn = document.getElementById("clear-history");
  const body = document.body;

  let inputStack = [];
  let memoryValue = 0;
  let calculationHistory =
    JSON.parse(localStorage.getItem("calcHistory")) || [];

  updateHistoryUI();

  themeSwitcher.addEventListener("click", () => {
    body.classList.toggle("dark-mode");
    const isDarkMode = body.classList.contains("dark-mode");
    themeSwitcher.innerHTML = isDarkMode
      ? '<i class="bi bi-brightness-high-fill"></i>'
      : '<i class="bi bi-moon-stars-fill"></i>';
  });

  historyToggle.addEventListener("click", () =>
    historyPanel.classList.toggle("show")
  );
  clearHistoryBtn.addEventListener("click", () => {
    calculationHistory = [];
    localStorage.removeItem("calcHistory");
    updateHistoryUI();
  });

  function updateHistoryUI() {
    historyList.innerHTML = "";
    if (calculationHistory.length === 0) {
      historyList.innerHTML =
        '<li><span class="expression">No history yet.</span></li>';
      return;
    }
    calculationHistory
      .slice()
      .reverse()
      .forEach((item) => {
        const li = document.createElement("li");
        li.innerHTML = `<span class="expression">${item.expression} =</span><span class="result">${item.result}</span>`;
        li.addEventListener("click", () => {
          clearAll();
          const isComplex = item.result.toString().includes("i");
          inputStack.push({
            display: item.result.toString(),
            calc: isComplex ? item.result.toString() : item.result.toString(),
            type: isComplex ? "string" : "number",
          });
          updateDisplay();
          historyPanel.classList.remove("show");
        });
        historyList.appendChild(li);
      });
  }

  buttons.addEventListener("click", (e) => {
    if (!e.target.matches("button")) return;
    const key = e.target.textContent;
    const type = e.target.classList;

    if (type.contains("equals")) calculate();
    else if (type.contains("all-clear")) clearAll();
    else if (key === "⌫") backspace();
    else if (type.contains("memory-btn")) handleMemory(key);
    else handleInput(key);
  });

  function handleInput(key) {
    const operations = {
      sin: { display: "sin(", calc: "sin(", type: "func" },
      cos: { display: "cos(", calc: "cos(", type: "func" },
      tan: { display: "tan(", calc: "tan(", type: "func" },
      "sin⁻¹": { display: "asin(", calc: "asin(", type: "func" },
      "cos⁻¹": { display: "acos(", calc: "acos(", type: "func" },
      "tan⁻¹": { display: "atan(", calc: "atan(", type: "func" },
      log: { display: "log(", calc: "log10(", type: "func" },
      ln: { display: "ln(", calc: "log(", type: "func" },
      "√": { display: "sqrt(", calc: "sqrt(", type: "func" },
      "x²": { display: "²", calc: "^2", type: "operator" },
      xʸ: { display: "^", calc: "^", type: "operator" },
      "x!": { display: "!", calc: "!", type: "operator" },
      π: { display: "π", calc: "PI", type: "constant" },
      e: { display: "e", calc: "E", type: "constant" },
      "×": { display: "×", calc: "*", type: "operator" },
      "÷": { display: "÷", calc: "/", type: "operator" },
      "%": { display: "%", calc: "%", type: "operator" },
      "+": { display: "+", calc: "+", type: "operator" },
      "-": { display: "-", calc: "-", type: "operator" },
      "(": { display: "(", calc: "(", type: "parenOpen" },
      ")": { display: ")", calc: ")", type: "parenClose" },
    };

    const lastToken =
      inputStack.length > 0 ? inputStack[inputStack.length - 1] : null;

    if (!isNaN(key)) {
      if (lastToken && lastToken.type === "number") {
        lastToken.display += key;
        lastToken.calc += key;
      } else {
        if (
          lastToken &&
          (lastToken.type === "parenClose" || lastToken.type === "constant")
        ) {
          inputStack.push(operations["×"]);
        }
        inputStack.push({ display: key, calc: key, type: "number" });
      }
    } else if (key === ".") {
      if (
        lastToken &&
        lastToken.type === "number" &&
        !lastToken.calc.includes(".")
      ) {
        lastToken.display += ".";
        lastToken.calc += ".";
      } else if (
        !lastToken ||
        (lastToken.type !== "number" && lastToken.type !== "dot")
      ) {
        if (
          lastToken &&
          (lastToken.type === "parenClose" || lastToken.type === "constant")
        ) {
          inputStack.push(operations["×"]);
        }
        inputStack.push({ display: "0.", calc: "0.", type: "number" });
      }
    } else {
      const tokenData = operations[key];
      if (lastToken && lastToken.type === "string") {
        clearAll();
      }
      if (lastToken) {
        const lastTypeCanPrecedeMultiply =
          lastToken.type === "number" ||
          lastToken.type === "constant" ||
          lastToken.type === "parenClose";
        const newTypeCanFollowMultiply =
          tokenData.type === "constant" ||
          tokenData.type === "func" ||
          tokenData.type === "parenOpen";
        if (lastTypeCanPrecedeMultiply && newTypeCanFollowMultiply) {
          inputStack.push(operations["×"]);
        }
      }
      inputStack.push(tokenData);
    }
    updateDisplay();
  }

  function handleMemory(key) {
    let displayValue = display.value;
    if (
      displayValue.includes("i") ||
      displayValue === "Error" ||
      displayValue === "∞" ||
      displayValue === "-∞"
    )
      return;
    let currentValue = parseFloat(displayValue) || 0;

    switch (key) {
      case "MC":
        memoryValue = 0;
        break;
      case "MR":
        clearAll();
        inputStack.push({
          display: memoryValue.toString(),
          calc: memoryValue.toString(),
          type: "number",
        });
        break;
      case "M+":
        memoryValue += currentValue;
        break;
      case "M-":
        memoryValue -= currentValue;
        break;
    }
    updateDisplay();
  }

  function updateDisplay() {
    const displayExpression = inputStack.map((token) => token.display).join("");
    display.value = displayExpression || "0";

    if (displayExpression.length > 22) {
      display.classList.add("font-small");
      display.classList.remove("font-medium");
    } else if (displayExpression.length > 14) {
      display.classList.add("font-medium");
      display.classList.remove("font-small");
    } else {
      display.classList.remove("font-medium", "font-small");
    }
  }

  function backspace() {
    if (inputStack.length > 0) {
      const lastToken = inputStack[inputStack.length - 1];
      if (lastToken.type === "number" && lastToken.calc.length > 1) {
        lastToken.display = lastToken.display.slice(0, -1);
        lastToken.calc = lastToken.calc.slice(0, -1);
      } else {
        inputStack.pop();
      }
    }
    updateDisplay();
  }

  function clearAll() {
    inputStack = [];
    historyDiv.textContent = "";
    updateDisplay();
  }

  function flashError() {
    displayContainer.classList.add("error-flash");
    setTimeout(() => displayContainer.classList.remove("error-flash"), 500);
  }

  function calculate() {
    if (
      inputStack.length === 0 ||
      (inputStack.length > 0 && inputStack[0].type === "string")
    )
      return;

    let openParenCount = inputStack
      .map((t) => t.calc.split("(").length - 1)
      .reduce((a, b) => a + b, 0);
    let closeParenCount = inputStack.filter(
      (t) => t.type === "parenClose"
    ).length;

    let diff = openParenCount - closeParenCount;
    if (diff > 0) {
      for (let i = 0; i < diff; i++) {
        inputStack.push({ display: ")", calc: ")", type: "parenClose" });
      }
    }

    const displayExpression = inputStack.map((token) => token.display).join("");
    const calculationString = inputStack.map((token) => token.calc).join("");
    historyDiv.textContent = displayExpression + " =";

    try {
      const rpn = shuntingYard(calculationString);
      const result = evaluateRPN(rpn);
      const displayResult = formatResult(result);

      calculationHistory.push({
        expression: displayExpression,
        result: displayResult,
      });
      if (calculationHistory.length > 50) calculationHistory.shift();
      localStorage.setItem("calcHistory", JSON.stringify(calculationHistory));
      updateHistoryUI();

      clearAll();
      const isComplex =
        typeof result === "string" && result.startsWith("COMPLEX:");
      inputStack.push({
        display: displayResult,
        calc: isComplex ? displayResult : result.toString(),
        type: isComplex ? "string" : "number",
      });
      updateDisplay();
    } catch (error) {
      display.value = "Error";
      flashError();
      inputStack = [];
    }
  }

  function formatResult(result) {
    if (typeof result === "string" && result.startsWith("COMPLEX:")) {
      const imagPart = parseFloat(result.split(":")[1]);
      return parseFloat(imagPart.toPrecision(12)).toString() + "i";
    }

    if (Object.is(result, -0)) return "0";
    if (Math.abs(result) > 1e15) return result > 0 ? "∞" : "-∞";
    if (Math.abs(result) < 1e-12 && result !== 0) return "0";
    if (!isFinite(result)) return result > 0 ? "∞" : "-∞";

    if (Math.abs(result) > 1e15 || (Math.abs(result) < 1e-10 && result !== 0)) {
      return result.toExponential(9);
    }
    return parseFloat(result.toPrecision(12)).toString();
  }

  function shuntingYard(expression) {
    const precedence = { "+": 1, "-": 1, "*": 2, "/": 2, "^": 3 };
    const functions = [
      "sin",
      "cos",
      "tan",
      "asin",
      "acos",
      "atan",
      "log10",
      "log",
      "sqrt",
      "!",
      "%",
    ];

    const regex =
      /(\d+\.?\d*|PI|E|\+|-|\*|\/|%|\^|\(|\)|sin|cos|tan|asin|acos|atan|log10|log|sqrt|!)/g;
    let tokens = expression.match(regex) || [];

    let processedTokens = [];
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];
      if (token === "-") {
        const prevToken = i > 0 ? tokens[i - 1] : null;
        if (
          i === 0 ||
          prevToken === "(" ||
          (prevToken && prevToken in precedence)
        ) {
          processedTokens.push(-1);
          processedTokens.push("*");
        } else {
          processedTokens.push(token);
        }
      } else {
        processedTokens.push(token);
      }
    }

    let outputQueue = [];
    let operatorStack = [];

    processedTokens.forEach((token) => {
      if (!isNaN(parseFloat(token))) {
        outputQueue.push(parseFloat(token));
      } else if (token === "PI") {
        outputQueue.push(Math.PI);
      } else if (token === "E") {
        outputQueue.push(Math.E);
      } else if (functions.includes(token)) {
        operatorStack.push(token);
      } else if (token in precedence) {
        while (
          operatorStack.length > 0 &&
          precedence[operatorStack[operatorStack.length - 1]] >=
            precedence[token]
        ) {
          outputQueue.push(operatorStack.pop());
        }
        operatorStack.push(token);
      } else if (token === "(") {
        operatorStack.push(token);
      } else if (token === ")") {
        while (
          operatorStack.length > 0 &&
          operatorStack[operatorStack.length - 1] !== "("
        ) {
          outputQueue.push(operatorStack.pop());
        }
        if (operatorStack[operatorStack.length - 1] === "(")
          operatorStack.pop();
        if (functions.includes(operatorStack[operatorStack.length - 1])) {
          outputQueue.push(operatorStack.pop());
        }
      }
    });

    while (operatorStack.length > 0) {
      outputQueue.push(operatorStack.pop());
    }
    return outputQueue;
  }

  function evaluateRPN(rpnQueue) {
    let stack = [];
    const functions = {
      sin: Math.sin,
      cos: Math.cos,
      tan: Math.tan,
      asin: Math.asin,
      acos: Math.acos,
      atan: Math.atan,
      log10: Math.log10,
      log: Math.log,
      sqrt: (n) => {
        if (n < 0) return `COMPLEX:${Math.sqrt(Math.abs(n))}`;
        return Math.sqrt(n);
      },
      "!": (n) => {
        if (n < 0 || n % 1 !== 0) throw new Error("Factorial error");
        if (n > 170) return Infinity;
        if (n === 0) return 1;
        let r = 1;
        for (let i = 2; i <= n; i++) r *= i;
        return r;
      },
      "%": (n) => n / 100,
    };

    rpnQueue.forEach((token) => {
      if (typeof token === "number") {
        stack.push(token);
      } else if (token in functions) {
        const operand = stack.pop();
        if (operand === undefined) throw new Error("Syntax Error");
        stack.push(functions[token](operand));
      } else {
        const b = stack.pop();
        const a = stack.pop();
        if (a === undefined || b === undefined) throw new Error("Syntax Error");
        switch (token) {
          case "+":
            stack.push(a + b);
            break;
          case "-":
            stack.push(a - b);
            break;
          case "*":
            stack.push(a * b);
            break;
          case "/":
            stack.push(a / b);
            break;
          case "^":
            stack.push(Math.pow(a, b));
            break;
        }
      }
    });

    if (stack.length !== 1) throw new Error("Syntax Error");
    return stack[0];
  }
});
