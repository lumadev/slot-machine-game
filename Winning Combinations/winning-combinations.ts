
type WinningCombinationsResult = [number, number[]][];

type SequenceResult = {
  positions: number[];
  nextIndex: number;
  hasRealPayingSymbol: boolean;
};

const WILD_SYMBOL = 0;
const MINIMUM_MATCH_COUNT = 3;
const MIN_PAYING_SYMBOL = 1;
const MAX_PAYING_SYMBOL = 9;

/**
 * Returns all indices of the given array
 * Example: [5, 8, 2] -> [0, 1, 2]
 */
function getAllIndexes(length: number): number[] {
  return Array.from({ length }, (_, index) => index);
}

function isWild(symbol: number) {
  return symbol === WILD_SYMBOL;
}

function canBelongToPayingSymbol(symbol: number, payingSymbol: number) {
  return symbol === payingSymbol || isWild(symbol);
}

function readContiguousSequence(symbols: number[], startIndex: number, payingSymbol: number): SequenceResult {
  const positions: number[] = [];
  
  let index = startIndex;
  let hasRealPayingSymbol = false;

  while (index < symbols.length && canBelongToPayingSymbol(symbols[index], payingSymbol)) {
    positions.push(index);
    if (symbols[index] === payingSymbol) {
      hasRealPayingSymbol = true;
    }
    index++;
  }

  return {
    positions,
    nextIndex: index,
    hasRealPayingSymbol,
  };
}

function isWinningSequence(sequence: SequenceResult) {
  return (
    sequence.positions.length >= MINIMUM_MATCH_COUNT &&
    sequence.hasRealPayingSymbol
  );
}

/**
 * Finds winning combinations in a sequence of symbols.
 * For each paying symbol, the scan advances by contiguous segments, so each index
 * is visited at most once per paying symbol.
 *
 * Time Complexity: O(n) in this implementation (paying-symbol range is fixed: 1..9).
 * Generic form: O(m * n), where m is the number of paying symbols.
 * Space Complexity: O(total returned positions) for the output.
 *
 * @param symbols Array of slot machine symbols
 * @returns List of winning combinations as [symbol, positions[]]
 */
function call(symbols: number[]): WinningCombinationsResult {
  const result: WinningCombinationsResult = [];

  if (symbols.length === 0) {
    return result;
  }

  // Special case: all wild symbols pay as symbol 0.
  if (symbols.every((symbol) => isWild(symbol))) {
    return [[WILD_SYMBOL, getAllIndexes(symbols.length)]];
  }
 
  for (let payingSymbol= MIN_PAYING_SYMBOL; payingSymbol <= MAX_PAYING_SYMBOL; payingSymbol++) {
    let index = 0;

    while (index < symbols.length) {
      if (!canBelongToPayingSymbol(symbols[index], payingSymbol)) {
        index++;
        continue;
      }

      const sequence = readContiguousSequence(symbols, index, payingSymbol);
      index = sequence.nextIndex;

      if (isWinningSequence(sequence)) {
        result.push([payingSymbol, sequence.positions]);
      }
    }
  }

  return result;
}
export const WinningCombinations = { call };
