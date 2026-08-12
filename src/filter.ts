export type BlockRange = {
  from: number;
  to: number;
};

export type TopicValue = string | null;

export type LogFilter = {
  fromBlock: string;
  toBlock: string;
  address?: string;
  topics: TopicValue[];
};

const HEX_QUANTITY = /^0x[0-9a-f]+$/;
const DECIMAL = /^[0-9]+$/;
const ADDRESS = /^0x[0-9a-f]{40}$/;
const TOPIC_HEX = /^0x[0-9a-f]{1,64}$/;

export function parseBlockNumber(raw: string): number {
  const value = raw.trim().toLowerCase();
  if (HEX_QUANTITY.test(value)) {
    return Number.parseInt(value.slice(2), 16);
  }
  if (DECIMAL.test(value)) {
    return Number.parseInt(value, 10);
  }
  throw new Error(`invalid block number: ${raw}`);
}

export function toHexQuantity(value: number): string {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`invalid quantity: ${value}`);
  }
  return `0x${value.toString(16)}`;
}

export function parseBlockRange(spec: string): BlockRange {
  const parts = spec.trim().split('-');
  if (parts.length !== 2 || parts[0] === '' || parts[1] === '') {
    throw new Error(`invalid block range: ${spec}`);
  }
  const from = parseBlockNumber(parts[0]);
  const to = parseBlockNumber(parts[1]);
  if (from > to) {
    throw new Error(`range start exceeds end: ${spec}`);
  }
  return { from, to };
}

export function normalizeTopic(raw: string): string {
  const value = raw.trim().toLowerCase();
  if (!TOPIC_HEX.test(value)) {
    throw new Error(`invalid topic: ${raw}`);
  }
  const body = value.slice(2);
  if (body.length > 64) {
    throw new Error(`topic exceeds 32 bytes: ${raw}`);
  }
  return `0x${body.padStart(64, '0')}`;
}

export function normalizeAddress(raw: string): string {
  const value = raw.trim().toLowerCase();
  if (!ADDRESS.test(value)) {
    throw new Error(`invalid address: ${raw}`);
  }
  return value;
}

export type TopicSlot = {
  position: number;
  value: TopicValue;
};

export function parseTopicSpec(spec: string, fallbackPosition: number): TopicSlot {
  const trimmed = spec.trim();
  const match = /^([0-9]+):(.*)$/.exec(trimmed);
  let position = fallbackPosition;
  let raw = trimmed;
  if (match) {
    position = Number.parseInt(match[1], 10);
    raw = match[2].trim();
  }
  if (raw === '*' || raw.toLowerCase() === 'null') {
    return { position, value: null };
  }
  return { position, value: normalizeTopic(raw) };
}

export function topicsFromSpecs(specs: string[]): TopicValue[] {
  const topics: TopicValue[] = [];
  specs.forEach((spec, index) => {
    const slot = parseTopicSpec(spec, index);
    if (!Number.isSafeInteger(slot.position) || slot.position < 0 || slot.position > 3) {
      throw new Error(`topic position out of range: ${slot.position}`);
    }
    while (topics.length < slot.position) {
      topics.push(null);
    }
    if (topics[slot.position] !== undefined) {
      throw new Error(`topic position already set: ${slot.position}`);
    }
    topics[slot.position] = slot.value;
  });
  return topics;
}

export function buildFilter(range: BlockRange, topics: TopicValue[], address?: string): LogFilter {
  const filter: LogFilter = {
    fromBlock: toHexQuantity(range.from),
    toBlock: toHexQuantity(range.to),
    topics,
  };
  if (address !== undefined) {
    filter.address = normalizeAddress(address);
  }
  return filter;
}

export function chunkRange(range: BlockRange, size: number): BlockRange[] {
  if (!Number.isSafeInteger(size) || size <= 0) {
    throw new Error(`invalid chunk size: ${size}`);
  }
  const chunks: BlockRange[] = [];
  for (let from = range.from; from <= range.to; from += size) {
    chunks.push({ from, to: Math.min(from + size - 1, range.to) });
  }
  return chunks;
}
