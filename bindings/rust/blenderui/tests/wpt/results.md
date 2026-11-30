# WPT reftests

The CSS reftests of web-platform-tests 0936286d874b7d5ddcb68ecf47509995c953d750 (`tools/wpt_fetch.py`) rendered by the engine at 800 x 600 and compared with their references (`tests/wpt/main.rs`). Crashes and hangs count as failures; the pass rate is of the tests that ran.

| Directory | Pass | Fail | Crash | Skip | Pass rate |
|---|---:|---:|---:|---:|---:|
| css-align | 36 | 30 | 0 | 0 | 54.5% |
| css-anchor-position | 97 | 144 | 0 | 0 | 40.2% |
| css-backgrounds | 430 | 146 | 0 | 3 | 74.7% |
| css-box | 25 | 17 | 0 | 0 | 59.5% |
| css-cascade | 29 | 22 | 0 | 0 | 56.9% |
| css-color | 278 | 43 | 0 | 0 | 86.6% |
| css-display | 144 | 77 | 0 | 4 | 65.2% |
| css-flexbox | 798 | 223 | 0 | 8 | 78.2% |
| css-grid | 1265 | 508 | 0 | 6 | 71.3% |
| css-position | 136 | 114 | 0 | 5 | 54.4% |
| css-sizing | 351 | 234 | 0 | 27 | 60.0% |
| css-text | 1067 | 496 | 0 | 0 | 68.3% |
| css-values | 89 | 108 | 0 | 17 | 45.2% |
| selectors | 179 | 49 | 0 | 1 | 78.5% |
| **total** | 4924 | 2211 | 0 | 71 | 69.0% |

| Skipped because | Tests |
|---|---:|
| animation | 1 |
| missing reference | 12 |
| missing stylesheet | 8 |
| nested document | 50 |

| Crashed with | Tests |
|---|---:|
