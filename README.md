# QuickMaths

Raycast-style instant math calculations right inside the Omarchy Super menu (`Super + Space`).

![QuickMaths preview](preview.png)

## Features

- **Instant answers as you type** in the Omarchy menu (`Super + Space`), without launching a separate calculator app.
- **Natural math syntax**:
  - Arithmetic: `10 x 42`, `10x42`, `10 × 42`, `20 - 10`, `174830 + 2540`, `174,830 + 2,540`, `144 / 12`, `144 ÷ 12`
  - Parentheses & implicit multiplication: `(2 + 3) * 4`, `2(3 + 4)`, `(10 + 5)(20 - 8)`
  - Exponents & modulo: `2 ^ 10`, `2 ** 16`, `-2^2`, `(-2)^2`, `10 % 3`
  - Percentages: `20% of 150`, `100 + 15%`, `200 - 25%`, `50%`
  - Clean decimal precision (`0.1 + 0.2` → `0.3`) and locale-aware number formatting
  - Optional leading or trailing `=` (`= 7 * 8` or `7 * 8 =`)
- **Zero interference with normal search**: plain numbers, app names (`1password`, `firefox`), hex literals (`0x10`), and CSS units (`10px`) are ignored so normal menu filtering works unchanged.
- **Dedicated hero card** following your active Omarchy theme, colors, fonts, and animation settings.
- **Fast keyboard workflow**:
  - `Enter` or `Ctrl + C` (or click): copy the plain numeric answer to your clipboard and show a transient notification.
  - `Tab`: insert the answer back into the search box so you can chain calculations (e.g. `10 x 42` → `Tab` → `+ 80`).
- **Safe by design**: pure recursive-descent JavaScript parser with zero `eval()`, zero `Function()`, zero shell interpolation (`Util.execArgv`), `Text.PlainText` throughout, and strict length/nesting bounds.

## Installation

Install and enable directly from GitHub using the Omarchy CLI:

```bash
omarchy plugin add https://github.com/hezz-ie/QuickMaths --enable
```

If the shell cached the previous menu component, reload it once:

```bash
omarchy restart shell
```

QuickMaths declares `"clonedFrom": "omarchy.menu"`, so enabling it automatically routes `Super + Space` and the bar menu icon to QuickMaths while preserving all built-in Omarchy menu items and user extensions (`~/.config/omarchy/extensions/omarchy-menu.jsonc`).

## Updating

```bash
omarchy plugin update io.github.hezz-ie.quickmaths
```

## Removal

Removing QuickMaths automatically restores the built-in `omarchy.menu`:

```bash
omarchy plugin remove io.github.hezz-ie.quickmaths
```

Or disable it temporarily without uninstalling:

```bash
omarchy plugin disable io.github.hezz-ie.quickmaths
```

## Dependencies

- `wl-copy` (from `wl-clipboard`, included with Omarchy) for copying results to the Wayland clipboard.
- `omarchy-notification-send` (included with Omarchy) for the transient copy confirmation toast.

## Development & Testing

```bash
# Run math evaluator unit & security regression tests
node test_math_eval.js

# Validate plugin manifest and structure
omarchy plugin validate .
```

## License

[MIT](LICENSE)
