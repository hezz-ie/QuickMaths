// Safe, pure-JavaScript recursive-descent math evaluator for instant
// Raycast-style calculations in the Omarchy menu.
//
// Zero eval(), zero Function(), zero shell execution. Input length and
// parenthesis nesting depth are strictly bounded.

var MAX_INPUT_LENGTH = 200
var MAX_NESTING_DEPTH = 32

function isDigit(ch) {
  return ch >= "0" && ch <= "9"
}

function isSpace(ch) {
  return ch === " " || ch === "\t" || ch === "\n" || ch === "\r"
}

function tokenize(input) {
  var tokens = []
  var i = 0
  var len = input.length

  while (i < len) {
    var ch = input[i]
    if (isSpace(ch)) {
      i += 1
      continue
    }

    // Number literal: digits with optional thousands commas/underscores and decimal part
    if (isDigit(ch) || (ch === "." && i + 1 < len && isDigit(input[i + 1]))) {
      var start = i
      var hasDot = false
      var rawNum = ""

      if (ch === ".") {
        hasDot = true
        rawNum += "0."
        i += 1
        while (i < len && isDigit(input[i])) {
          rawNum += input[i]
          i += 1
        }
      } else {
        // Integer part: validate comma grouping if commas appear
        var intPart = ""
        while (i < len && (isDigit(input[i]) || input[i] === "," || input[i] === "_")) {
          intPart += input[i]
          i += 1
        }
        if (intPart.indexOf(",") >= 0) {
          if (!/^\d{1,3}(,\d{3})+$/.test(intPart)) return null
        }
        if (intPart.indexOf("_") >= 0) {
          if (!/^\d+(_\d+)+$/.test(intPart)) return null
        }
        rawNum = intPart.replace(/[,_]/g, "")

        if (i < len && input[i] === ".") {
          hasDot = true
          rawNum += "."
          i += 1
          var fracCount = 0
          while (i < len && isDigit(input[i])) {
            rawNum += input[i]
            i += 1
            fracCount += 1
          }
          if (fracCount === 0) return null
        }
      }

      // Reject trailing decimal point or letters attached to a number other than 'x'/'X'
      if (i < len && input[i] === ".") return null

      var num = Number(rawNum)
      if (!isFinite(num)) return null
      tokens.push({ type: "number", value: num, text: input.slice(start, i) })
      continue
    }

    if (ch === "+") {
      tokens.push({ type: "op", value: "+" })
      i += 1
      continue
    }

    if (ch === "-" || ch === "\u2212" || ch === "\u2013") {
      tokens.push({ type: "op", value: "-" })
      i += 1
      continue
    }

    if (ch === "*") {
      if (i + 1 < len && input[i + 1] === "*") {
        tokens.push({ type: "op", value: "^" })
        i += 2
      } else {
        tokens.push({ type: "op", value: "*" })
        i += 1
      }
      continue
    }

    if (ch === "\u00d7" || ch === "\u00b7") {
      tokens.push({ type: "op", value: "*" })
      i += 1
      continue
    }

    if (ch === "x" || ch === "X") {
      // Only treat x/X as multiplication when it follows a value (number, ')', or '%')
      // and is not part of a longer word or hex literal (e.g. "0x10", "xor", "10px").
      var prev = tokens.length > 0 ? tokens[tokens.length - 1] : null
      var nextCh = i + 1 < len ? input[i + 1] : ""
      if (!prev || (prev.type !== "number" && prev.type !== "rparen" && prev.type !== "percent")) {
        return null
      }
      if (prev.type === "number" && prev.text === "0" && i > 0 && !isSpace(input[i - 1])) {
        return null
      }
      if (nextCh && /[a-zA-Z_]/.test(nextCh)) return null
      tokens.push({ type: "op", value: "*" })
      i += 1
      continue
    }

    if (ch === "/" || ch === "\u00f7") {
      tokens.push({ type: "op", value: "/" })
      i += 1
      continue
    }

    if (ch === "^") {
      tokens.push({ type: "op", value: "^" })
      i += 1
      continue
    }

    if (ch === "%") {
      tokens.push({ type: "percent", value: "%" })
      i += 1
      continue
    }

    if (ch === "(") {
      tokens.push({ type: "lparen", value: "(" })
      i += 1
      continue
    }

    if (ch === ")") {
      tokens.push({ type: "rparen", value: ")" })
      i += 1
      continue
    }

    // Natural "of" keyword after "%" (e.g., "20% of 150")
    if ((ch === "o" || ch === "O") && i + 1 < len && (input[i + 1] === "f" || input[i + 1] === "F")) {
      var afterOf = i + 2 < len ? input[i + 2] : ""
      var prevTok = tokens.length > 0 ? tokens[tokens.length - 1] : null
      if (prevTok && prevTok.type === "percent" && (!afterOf || isSpace(afterOf) || afterOf === "(")) {
        tokens.push({ type: "of", value: "of" })
        i += 2
        continue
      }
      return null
    }

    // Any other character means this is not a pure math expression
    return null
  }

  return tokens
}

function cleanNumber(value) {
  if (typeof value !== "number" || !isFinite(value)) return NaN
  if (value === 0) return 0
  // Eliminate IEEE-754 representation artifacts like 0.1 + 0.2 = 0.30000000000000004
  var abs = Math.abs(value)
  if (abs >= 1e-9 && abs < 1e15) {
    var rounded = Number(value.toPrecision(12))
    return rounded === 0 ? 0 : rounded
  }
  return value
}

function formatRaw(value) {
  if (value === 0) return "0"
  var abs = Math.abs(value)
  if (abs >= 1e15 || abs < 1e-9) {
    return value.toExponential(6).replace(/\.?0+e/, "e")
  }
  // Avoid exponential output from String(value) for small decimals >= 1e-9
  if (abs < 1e-6) {
    return value.toFixed(12).replace(/\.?0+$/, "")
  }
  return String(value)
}

function formatGrouped(raw, decimalSep, thousandsSep) {
  if (raw.indexOf("e") >= 0 || raw.indexOf("E") >= 0) return raw
  var dSep = decimalSep || "."
  var tSep = thousandsSep !== undefined ? thousandsSep : (dSep === "," ? "\u202f" : ",")
  var neg = raw[0] === "-"
  var body = neg ? raw.slice(1) : raw
  var parts = body.split(".")
  var intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, tSep)
  var out = parts.length > 1 ? intPart + dSep + parts[1] : intPart
  return neg ? "-" + out : out
}

function formatExpression(tokens) {
  var parts = []
  for (var i = 0; i < tokens.length; i++) {
    var tok = tokens[i]
    if (tok.type === "number") {
      parts.push(tok.text)
    } else if (tok.type === "op") {
      var prev = i > 0 ? tokens[i - 1] : null
      var isUnary = !prev || prev.type === "op" || prev.type === "lparen" || prev.type === "of"
      var sym = tok.value === "*" ? "\u00d7"
        : tok.value === "/" ? "\u00f7"
        : tok.value === "-" ? "\u2212"
        : tok.value
      if (isUnary) parts.push(tok.value)
      else parts.push(" " + sym + " ")
    } else if (tok.type === "percent") {
      var next = i + 1 < tokens.length ? tokens[i + 1] : null
      if (next && (next.type === "number" || next.type === "lparen")) {
        parts.push(" % ")
      } else {
        parts.push("%")
      }
    } else if (tok.type === "of") {
      parts.push(" of ")
    } else if (tok.type === "lparen") {
      parts.push("(")
    } else if (tok.type === "rparen") {
      parts.push(")")
    }
  }
  return parts.join("").replace(/\s+/g, " ").trim()
}

// Neutralize markup-shaped characters before handing dynamic strings to any
// external sink (e.g. desktop notifications) whose text format is not under
// plugin control.
function sanitizePlainText(text) {
  return String(text === undefined || text === null ? "" : text)
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[<>]/g, "")
    .trim()
}

function evaluate(query) {
  if (typeof query !== "string") return null
  var trimmed = query.trim()
  if (!trimmed || trimmed.length > MAX_INPUT_LENGTH) return null

  // Optional leading or trailing "=" (e.g. "= 10 x 42" or "10 x 42 =")
  var hadEquals = false
  if (trimmed[0] === "=") {
    hadEquals = true
    trimmed = trimmed.slice(1).trim()
  }
  if (trimmed.length > 0 && trimmed[trimmed.length - 1] === "=") {
    hadEquals = true
    trimmed = trimmed.slice(0, -1).trim()
  }
  if (!trimmed) return null

  var tokens = tokenize(trimmed)
  if (!tokens || tokens.length === 0) return null

  var pos = 0
  var depth = 0
  var hasOperation = false

  function peek() {
    return pos < tokens.length ? tokens[pos] : null
  }

  function consume() {
    return tokens[pos++]
  }

  function parseExpression() {
    var left = parseTerm()
    if (left === null) return null

    while (true) {
      var tok = peek()
      if (!tok || tok.type !== "op" || (tok.value !== "+" && tok.value !== "-")) break
      consume()
      hasOperation = true

      // Look ahead for calculator-style "A + B%" or "A - B%"
      var savedPos = pos
      var rightTerm = parseTermWithPercentInfo()
      if (rightTerm === null) return null

      var rhs = rightTerm.value
      if (rightTerm.isStandalonePercent) {
        rhs = left * (rightTerm.rawPercentValue / 100)
      }
      left = tok.value === "+" ? left + rhs : left - rhs
      if (!isFinite(left)) return null
    }
    return left
  }

  function parseTermWithPercentInfo() {
    var startPos = pos
    var val = parseUnary()
    if (val === null) return null

    // Check if this term is simply "<unary>%" (not followed by *, /, ^, of, or implicit mul)
    var next = peek()
    if (next && next.type === "percent") {
      var afterPct = pos + 1 < tokens.length ? tokens[pos + 1] : null
      var isBinaryMod = afterPct && (afterPct.type === "number" || afterPct.type === "lparen")
      var isPercentOf = afterPct && afterPct.type === "of"
      var continuesMul = afterPct && ((afterPct.type === "op" && (afterPct.value === "*" || afterPct.value === "/")) || afterPct.type === "lparen")
      if (!isBinaryMod && !isPercentOf && !continuesMul) {
        consume()
        hasOperation = true
        return { value: val / 100, isStandalonePercent: true, rawPercentValue: val }
      }
    }

    // Rewind and parse as a normal term
    pos = startPos
    var normalVal = parseTerm()
    if (normalVal === null) return null
    return { value: normalVal, isStandalonePercent: false, rawPercentValue: 0 }
  }

  function parseTerm() {
    var left = parseUnary()
    if (left === null) return null

    while (true) {
      var tok = peek()
      if (!tok) break

      if (tok.type === "op" && (tok.value === "*" || tok.value === "/")) {
        consume()
        hasOperation = true
        var right = parseUnary()
        if (right === null) return null
        if (tok.value === "/") {
          if (right === 0) return null
          left = left / right
        } else {
          left = left * right
        }
        if (!isFinite(left)) return null
        continue
      }

      if (tok.type === "percent") {
        var after = pos + 1 < tokens.length ? tokens[pos + 1] : null
        if (after && after.type === "of") {
          consume() // %
          consume() // of
          hasOperation = true
          var target = parseUnary()
          if (target === null) return null
          left = (left / 100) * target
          if (!isFinite(left)) return null
          continue
        }
        if (after && (after.type === "number" || after.type === "lparen")) {
          consume() // binary modulo %
          hasOperation = true
          var divisor = parseUnary()
          if (divisor === null || divisor === 0) return null
          left = left % divisor
          if (!isFinite(left)) return null
          continue
        }
        // Postfix percent (e.g. "50%" or "50% * 2")
        consume()
        hasOperation = true
        left = left / 100
        if (!isFinite(left)) return null
        continue
      }

      // Implicit multiplication: "2(3+4)" or "(2+3)(4+5)"
      if (tok.type === "lparen") {
        hasOperation = true
        var factor = parseUnary()
        if (factor === null) return null
        left = left * factor
        if (!isFinite(left)) return null
        continue
      }

      break
    }

    return left
  }

  function parseUnary() {
    var tok = peek()
    if (tok && tok.type === "op" && (tok.value === "+" || tok.value === "-")) {
      consume()
      var inner = parseUnary()
      if (inner === null) return null
      return tok.value === "-" ? -inner : inner
    }
    return parsePower()
  }

  function parsePower() {
    var base = parsePrimary()
    if (base === null) return null

    var tok = peek()
    if (tok && tok.type === "op" && tok.value === "^") {
      consume()
      hasOperation = true
      var exp = parseUnary() // right-associative and allows negative exponents like 2^-3
      if (exp === null) return null
      var res = Math.pow(base, exp)
      if (!isFinite(res)) return null
      return res
    }
    return base
  }

  function parsePrimary() {
    var tok = peek()
    if (!tok) return null

    if (tok.type === "number") {
      consume()
      return tok.value
    }

    if (tok.type === "lparen") {
      depth += 1
      if (depth > MAX_NESTING_DEPTH) return null
      consume()
      var val = parseExpression()
      if (val === null) return null
      var close = peek()
      if (!close || close.type !== "rparen") return null
      consume()
      depth -= 1
      return val
    }

    return null
  }

  var rawValue = parseExpression()
  if (rawValue === null || pos !== tokens.length) return null
  if (!hasOperation && !hadEquals) return null

  var cleaned = cleanNumber(rawValue)
  if (!isFinite(cleaned)) return null

  var raw = formatRaw(cleaned)
  var decimals = -1
  if (raw.indexOf("e") < 0 && raw.indexOf("E") < 0) {
    var dotIdx = raw.indexOf(".")
    decimals = dotIdx >= 0 ? raw.length - dotIdx - 1 : 0
  }

  return {
    value: cleaned,
    raw: raw,
    decimals: decimals,
    formatted: formatGrouped(raw),
    expression: formatExpression(tokens)
  }
}

if (typeof module !== "undefined") {
  module.exports = {
    evaluate: evaluate,
    formatGrouped: formatGrouped,
    sanitizePlainText: sanitizePlainText
  }
}
