"use strict"

const assert = require("assert")
const MathEval = require("./MathEval.js")

let passed = 0
function test(name, fn) {
  fn()
  passed += 1
}

// User's exact examples
test("10 x 42", () => {
  const r = MathEval.evaluate("10 x 42")
  assert.strictEqual(r.raw, "420")
  assert.strictEqual(r.formatted, "420")
  assert.strictEqual(r.expression, "10 × 42")
})

test("20 - 10", () => {
  const r = MathEval.evaluate("20 - 10")
  assert.strictEqual(r.raw, "10")
  assert.strictEqual(r.expression, "20 − 10")
})

test("174830 + 2540", () => {
  const r = MathEval.evaluate("174830 + 2540")
  assert.strictEqual(r.raw, "177370")
  assert.strictEqual(r.formatted, "177,370")
})

// Multiplication & division variants
test("multiplication variants", () => {
  assert.strictEqual(MathEval.evaluate("10 * 42").raw, "420")
  assert.strictEqual(MathEval.evaluate("10x42").raw, "420")
  assert.strictEqual(MathEval.evaluate("10 X 42").raw, "420")
  assert.strictEqual(MathEval.evaluate("10 × 42").raw, "420")
  assert.strictEqual(MathEval.evaluate("2(3 + 4)").raw, "14")
  assert.strictEqual(MathEval.evaluate("(2 + 3)(4 + 5)").raw, "45")
})

test("division and modulo", () => {
  assert.strictEqual(MathEval.evaluate("100 / 4").raw, "25")
  assert.strictEqual(MathEval.evaluate("100 ÷ 4").raw, "25")
  assert.strictEqual(MathEval.evaluate("10 % 3").raw, "1")
  assert.strictEqual(MathEval.evaluate("1 / 0"), null)
  assert.strictEqual(MathEval.evaluate("10 % 0"), null)
})

// Precedence, parentheses, exponents, unary
test("precedence and exponents", () => {
  assert.strictEqual(MathEval.evaluate("2 + 3 * 4").raw, "14")
  assert.strictEqual(MathEval.evaluate("(2 + 3) * 4").raw, "20")
  assert.strictEqual(MathEval.evaluate("2 ^ 10").raw, "1024")
  assert.strictEqual(MathEval.evaluate("2 ** 3 ** 2").raw, "512")
  assert.strictEqual(MathEval.evaluate("-5 + 12").raw, "7")
  assert.strictEqual(MathEval.evaluate("10 * -3").raw, "-30")
  assert.strictEqual(MathEval.evaluate("-2^2").raw, "-4")
  assert.strictEqual(MathEval.evaluate("(-2)^2").raw, "4")
  assert.strictEqual(MathEval.evaluate("2^-3").raw, "0.125")
})

// Decimals & IEEE-754 cleanup
test("decimals and floating-point precision", () => {
  assert.strictEqual(MathEval.evaluate("0.1 + 0.2").raw, "0.3")
  assert.strictEqual(MathEval.evaluate("0.1 + 0.2").decimals, 1)
  assert.strictEqual(MathEval.evaluate("19.99 * 3").raw, "59.97")
  assert.strictEqual(MathEval.evaluate(".5 + .25").raw, "0.75")
})

// Thousands commas
test("thousands commas", () => {
  const r = MathEval.evaluate("174,830 + 2,540")
  assert.strictEqual(r.raw, "177370")
  assert.strictEqual(r.formatted, "177,370")
  assert.strictEqual(MathEval.evaluate("1,2 + 3"), null)
})

// Percentages
test("percentages", () => {
  assert.strictEqual(MathEval.evaluate("20% of 150").raw, "30")
  assert.strictEqual(MathEval.evaluate("100 + 15%").raw, "115")
  assert.strictEqual(MathEval.evaluate("200 - 10%").raw, "180")
  assert.strictEqual(MathEval.evaluate("50%").raw, "0.5")
})

// Leading / trailing equals
test("equals prefix and suffix", () => {
  assert.strictEqual(MathEval.evaluate("= 10 x 42").raw, "420")
  assert.strictEqual(MathEval.evaluate("10 x 42 =").raw, "420")
})

// Non-math queries must return null
test("non-math queries return null", () => {
  const nonMath = [
    "",
    "   ",
    "42",
    "174830",
    "firefox",
    "1password",
    "x",
    "10px",
    "0x10",
    "v2",
    "h264",
    "20% off",
    "10 +",
    "(1 + 2",
    "1 + 2)"
  ]
  for (const q of nonMath) {
    assert.strictEqual(MathEval.evaluate(q), null, `Expected null for ${JSON.stringify(q)}`)
  }
})

// Plugin UI Safety: markup-shaped, shell injection, overflow, length & nesting limits
test("safety and DoS guards", () => {
  assert.strictEqual(MathEval.evaluate('<img src="https://example.invalid/tracker">'), null)
  assert.strictEqual(MathEval.evaluate("1 + <script>alert(1)</script>"), null)
  assert.strictEqual(MathEval.evaluate("$(id) + 1"), null)
  assert.strictEqual(MathEval.evaluate("`whoami` + 1"), null)
  assert.strictEqual(MathEval.evaluate("1 + ".repeat(60) + "1"), null)
  assert.strictEqual(MathEval.evaluate("(".repeat(40) + "1+1" + ")".repeat(40)), null)
  assert.strictEqual(MathEval.evaluate("9^9^9"), null)
  assert.strictEqual(
    MathEval.sanitizePlainText('<img src="https://example.invalid/tracker"> 42\n'),
    'img src="https://example.invalid/tracker" 42'
  )
})

console.log(`All ${passed} math evaluator tests passed.`)
