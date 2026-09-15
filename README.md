# evfilter-cli

`evfilter-cli` turns a block window and topic list into `eth_getLogs` filter JSON. It does not call an RPC endpoint; it only builds the request object.

## Quick start

```sh
node --experimental-strip-types src/cli.ts 18000000-18001000 --topic 0xdd
```

```json
{"fromBlock":"0x112a880","toBlock":"0x112a9c8","topics":["0x00000000000000000000000000000000000000000000000000000000000000dd"]}
```

## Positional argument

| Form | Meaning |
| --- | --- |
| `18000000-18001000` | decimal block range |
| `0x10-0x20` | hex block range |

The start block must be less than or equal to the end block.

## Flags

| Flag | Default | Notes |
| --- | --- | --- |
| `-t, --topic <spec>` | none | repeatable; `hash`, `index:hash`, or `index:*` |
| `-a, --address <hex>` | none | 20-byte contract address |
| `-c, --chunk <n>` | none | split the range into `n`-block filters |
| `--pretty` | off | indent JSON output |
| `-h, --help` | off | print usage |

Topics are positional slots 0 through 3. A bare `--topic` value fills the next slot. Short hex topics are left-padded to 32 bytes.

## Examples

One topic, one filter:

```sh
node --experimental-strip-types src/cli.ts 0x10-0x1f --topic 0xdd
```

Two slots with a wildcard:

```sh
node --experimental-strip-types src/cli.ts 100-115 --topic 0:0xabc --topic 1:*
```

Chunked output:

```sh
node --experimental-strip-types src/cli.ts 100-107 --chunk 4 --pretty
```

The chunked form prints an array of filters, one per block window.

## Exit codes

| Code | Meaning |
| --- | --- |
| `0` | filter JSON printed |
| `2` | invalid range, topic, address, or chunk size |

## Tests

```sh
npm test
```

The test suite uses `node:test` and covers range parsing, topic slots, filter output, and CLI errors.
