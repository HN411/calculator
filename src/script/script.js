const exprEl = document.getElementById('expression');
const resEl = document.getElementById('result');
const container = document.querySelector('.calculator');

let expression = "";

// ---------------- Display ----------------
function updateDisplay() {
  exprEl.textContent = expression || "0";
  exprEl.scrollLeft = exprEl.scrollWidth; // auto-scroll to the end
  updateResult();
}

// ---------------- Helpers ----------------
function replaceOps(s) {
  return s.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
}
function isAllowed(s) {
  return /^[0-9+\-*/().%\s]*$/.test(s);
}
function balanced(s) {
  let d = 0;
  for (const c of s) {
    if (c === "(") d++;
    if (c === ")") {
      d--;
      if (d < 0) return false;
    }
  }
  return d === 0;
}
function sanitize(s) {
  if (!s) return null;
  s = replaceOps(s);
  if (!isAllowed(s)) return null;
  return s;
}
function formatResult(num) {
  if (!isFinite(num)) return "Error";
  if (Number.isInteger(num)) return String(num);
  return parseFloat(num.toFixed(12)).toString();
}
function safeEval(s) {
  return Function('"use strict";return(' + s + ")")();
}

// ---------------- Result ----------------
function updateResult() {
  const safe = sanitize(expression);
  if (!safe || !balanced(safe) || /[+\-*/.]$/.test(safe)) {
    resEl.textContent = "=";
    return;
  }
  try {
    resEl.textContent = "= " + formatResult(safeEval(safe));
  } catch {
    resEl.textContent = "= Error";
  }
}

// ---------------- Insert logic ----------------
function currentNum() {
  const lastSep = Math.max(
    expression.lastIndexOf("+"),
    expression.lastIndexOf("-"),
    expression.lastIndexOf("*"),
    expression.lastIndexOf("/"),
    expression.lastIndexOf("(")
  );
  return expression.slice(lastSep + 1);
}

function insert(val) {
  // Numbers
  if (/^\d$/.test(val)) {
    expression += val;
    return updateDisplay();
  }

  // Decimal
  if (val === ".") {
    let part = currentNum();
    if (part.includes(".")) return;
    if (part === "") expression += "0";
    expression += ".";
    return updateDisplay();
  }

  // Parentheses
  if (val === "(") {
    let last = expression.slice(-1);
    if (/\d|\)/.test(last)) expression += "*(";
    else expression += "(";
    return updateDisplay();
  }
  if (val === ")") {
    let open = (expression.match(/\(/g) || []).length;
    let close = (expression.match(/\)/g) || []).length;
    if (open <= close) return;
    if (/[+\-*/.(]$/.test(expression)) return;
    expression += ")";
    return updateDisplay();
  }

  // Operators
  if (["+", "-", "*", "/"].includes(val)) {
    if (expression === "" && val === "-") {
      expression = "-";
      return updateDisplay();
    }
    if (/[+\-*/]$/.test(expression)) {
      if (val === "-" && !/[-]$/.test(expression)) {
        expression += "-";
      } else {
        expression = expression.replace(/[+\-*/]+$/, "") + val;
      }
      return updateDisplay();
    }
    expression += val;
    return updateDisplay();
  }

  // Percent
  if (val === "%") {
    let part = currentNum();
    if (part === "") return;
    expression = expression.replace(/(\d+(\.\d+)?)$/, "($1/100)");
    return updateDisplay();
  }
}

// ---------------- Actions ----------------
function clearAll() {
  expression = "";
  updateDisplay();
  resEl.textContent = "= 0";
}
function del() {
  expression = expression.slice(0, -1);
  updateDisplay();
}
function evalNow() {
  let safe = sanitize(expression);
  if (!safe || !balanced(safe)) return;
  try {
    expression = formatResult(safeEval(safe));
    updateDisplay();
  } catch {
    resEl.textContent = "= Error";
    // Flash error
    exprEl.style.color = "tomato";
    setTimeout(() => (exprEl.style.color = ""), 500);
  }
}

// ---------------- Events ----------------
// Mouse clicks
container.addEventListener("click", (ev) => {
  let btn = ev.target.closest("button");
  if (!btn) return;
  let act = btn.dataset.action,
    val = btn.dataset.value;

  if (act === "clear") return clearAll();
  if (act === "del") return del();
  if (act === "equals") return evalNow();

  insert(val);
});

// Button press animation
container.addEventListener("mousedown", (ev) => {
  let btn = ev.target.closest("button");
  if (!btn) return;
  btn.classList.add("active");
});
container.addEventListener("mouseup", (ev) => {
  let btn = ev.target.closest("button");
  if (!btn) return;
  setTimeout(() => btn.classList.remove("active"), 150);
});

// Keyboard input
window.addEventListener("keydown", (ev) => {
  let k = ev.key;
  if (/^[0-9]$/.test(k) || [".", "(", ")"].includes(k)) {
    insert(k);
    ev.preventDefault();
  }
  if (["+", "-", "*", "/"].includes(k)) {
    insert(k);
    ev.preventDefault();
  }
  if (k === "Enter") {
    evalNow();
    ev.preventDefault();
  }
  if (k === "Backspace") {
    del();
    ev.preventDefault();
  }
  if (k === "Escape") {
    clearAll();
    ev.preventDefault();
  }
  if (k === "%") {
    insert("%");
    ev.preventDefault();
  }

  // Highlight button if exists
  let btn = container.querySelector(`[data-value="${k}"]`);
  if (btn) {
    btn.classList.add("active");
    setTimeout(() => btn.classList.remove("active"), 150);
  }
});

// Init
updateDisplay();
resEl.textContent = "= 0";
