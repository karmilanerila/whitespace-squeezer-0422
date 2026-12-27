# Whitespace Squeezer

MIT licensed. See LICENSE.

[![make.fun](https://make.fun/badge/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36/karmilanerila/whitespace-squeezer-0422/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36/karmilanerila/whitespace-squeezer-0422/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36)

Run `node main.ts <input-file>`. It writes the whitespace-normalized text to
standard output: every run of spaces/tabs collapses to a single space, each
line is trimmed, and the newline structure is preserved exactly.

Implementation: a single in-place byte pass over the read buffer (output is
never longer than input, so no second allocation and no UTF-8 decode/encode
round trip). A speculative space is written on the first space/tab after
content and rolled back at a newline or EOF, trimming line ends without a
pending-state branch on the hot path. For inputs where special bytes are
sparse (detected from an 8 KiB sample), whole chunks are copied natively via
`indexOf` + typed-array `set` instead.
