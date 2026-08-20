import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import {
  buildFilter,
  chunkRange,
  parseBlockRange,
  topicsFromSpecs,
} from './filter.ts';

const HELP = `Usage: evfilter <from-to> [options]

Build eth_getLogs filter JSON from a block window and topic list.

Options:
  -t, --topic <spec>     topic hash, index:hash, or index:* (repeatable)
  -a, --address <hex>    contract address filter
  -c, --chunk <n>        split the range into n-block filters
      --pretty           pretty-print JSON
  -h, --help             show this help

Examples:
  evfilter 18000000-18001000 --topic 0xdd
  evfilter 0x10-0x20 --topic 0:0xabc --topic 1:* --chunk 4
`;

type CliIO = {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
};

function parseChunk(raw: string | undefined): number | undefined {
  if (raw === undefined) return undefined;
  const value = Number.parseInt(raw, 10);
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`invalid chunk size: ${raw}`);
  }
  return value;
}

export function run(argv: string[], io: CliIO): number {
  let values: Record<string, unknown>;
  let positionals: string[];
  try {
    const parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        topic: { type: 'string', multiple: true, short: 't' },
        address: { type: 'string', short: 'a' },
        chunk: { type: 'string', short: 'c' },
        pretty: { type: 'boolean' },
        help: { type: 'boolean', short: 'h' },
      },
    });
    values = parsed.values;
    positionals = parsed.positionals;
  } catch (error) {
    io.stderr(`error: ${(error as Error).message}\n`);
    return 2;
  }

  if (values.help === true) {
    io.stdout(HELP);
    return 0;
  }
  if (positionals.length !== 1) {
    io.stderr('error: expected exactly one block range\n');
    return 2;
  }

  try {
    const range = parseBlockRange(positionals[0]);
    const topicSpecs = Array.isArray(values.topic) ? values.topic as string[] : [];
    const topics = topicsFromSpecs(topicSpecs);
    const address = typeof values.address === 'string' ? values.address : undefined;
    const chunk = parseChunk(typeof values.chunk === 'string' ? values.chunk : undefined);
    const filters = chunk === undefined
      ? [buildFilter(range, topics, address)]
      : chunkRange(range, chunk).map((part) => buildFilter(part, topics, address));
    const payload = filters.length === 1 ? filters[0] : filters;
    io.stdout(`${JSON.stringify(payload, null, values.pretty === true ? 2 : 0)}\n`);
    return 0;
  } catch (error) {
    io.stderr(`error: ${(error as Error).message}\n`);
    return 2;
  }
}

const isMain = process.argv[1] !== undefined
  && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  process.exitCode = run(process.argv.slice(2), {
    stdout: (text) => process.stdout.write(text),
    stderr: (text) => process.stderr.write(text),
  });
}
