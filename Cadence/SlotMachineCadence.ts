type AnticipatorConfig = {
  columnSize: number;
  minToAnticipate: number;
  maxToAnticipate: number;
  anticipateCadence: number;
  defaultCadence: number;
};

type SlotCoordinate = {
  column: number;
  row: number;
};

type SpecialSymbol = { specialSymbols: Array<SlotCoordinate> };

type RoundsSymbols = {
  roundOne: SpecialSymbol;
  roundTwo: SpecialSymbol;
  roundThree: SpecialSymbol;
  roundFour: SpecialSymbol;
};

type SlotCadence = Array<number>;

type RoundsCadences = {
  roundOne: SlotCadence;
  roundTwo: SlotCadence;
  roundThree: SlotCadence;
  roundFour: SlotCadence;
};

/**
 * Anticipator configuration. Has all information needed to check anticipator.
 * @param columnSize It's the number of columns the slot machine has.
 * @param minToAnticipate It's the minimum number of symbols to start anticipation.
 * @param maxToAnticipate It's the maximum number of symbols to end anticipation.
 * @param anticipateCadence It's the cadence value when has anticipation.
 * @param defaultCadence It's the cadence value when don't has anticipation.
 */
const anticipatorConfig: AnticipatorConfig = {
  columnSize: 5,
  minToAnticipate: 2,
  maxToAnticipate: 3,
  anticipateCadence: 2,
  defaultCadence: 0.25,
};

/**
 * Game rounds with special symbols position that must be used to generate the SlotCadences.
 */
const gameRounds: RoundsSymbols = {
  roundOne: {
    specialSymbols: [
      { column: 0, row: 2 },
      { column: 1, row: 3 },
      { column: 3, row: 4 },
    ],
  },
  roundTwo: {
    specialSymbols: [
      { column: 0, row: 2 },
      { column: 0, row: 3 },
    ],
  },
  roundThree: {
    specialSymbols: [
      { column: 4, row: 2 },
      { column: 4, row: 3 },
    ],
  },
  roundFour: {
    specialSymbols: [
      { column: 1, row: 1 },
      { column: 2, row: 2 },
      { column: 4, row: 5 },
    ],
  }
};

const SLOT_ROW_SIZE = 6;

/**
 * This must be used to get all game rounds cadences.
 */
const slotMachineCadences: RoundsCadences = {
  roundOne: [],
  roundTwo: [],
  roundThree: [],
  roundFour: []
};

/**
 * Validates anticipator configuration to avoid inconsistent cadence behavior.
 */
function validateAnticipatorConfig(config: AnticipatorConfig): void {
  const { columnSize, minToAnticipate, maxToAnticipate, anticipateCadence, defaultCadence } = config;

  if (!Number.isInteger(columnSize) || columnSize <= 0) {
    throw new Error('Invalid configuration: columnSize must be a positive integer.');
  }

  if (
    !Number.isInteger(minToAnticipate) || 
    !Number.isInteger(maxToAnticipate) || 
    minToAnticipate < 0 ||
    maxToAnticipate < 0 || 
    minToAnticipate > maxToAnticipate
  ) {
    throw new Error('Invalid configuration: minToAnticipate and maxToAnticipate must be non-negative integers and minToAnticipate <= maxToAnticipate.');
  }

  if (!Number.isFinite(defaultCadence) || defaultCadence < 0) {
    throw new Error('Invalid configuration: defaultCadence must be a non-negative number.');
  }

  if (!Number.isFinite(anticipateCadence) || anticipateCadence < 0) {
    throw new Error('Invalid configuration: anticipateCadence must be a non-negative number.');
  }
}

/**
 * Checks if a column index is valid for the current slot configuration.
 */
function isValidColumn(column: number, columnSize: number): boolean {
  return Number.isInteger(column) && column >= 0 && column < columnSize;
}

/**
 * Checks if a row index is valid for the current slot matrix.
 */
function isValidRow(row: number): boolean {
  return Number.isInteger(row) && row >= 0 && row < SLOT_ROW_SIZE;
}

/**
 * Validates the symbols coordinates to ensure they are within the slot machine's configuration and there are no duplicates.
 * @param symbols Array of SlotCoordinate representing the positions of the special symbols.
 * @param columnSize Number of columns in the slot machine.
 */
function validateRowsAndCols(symbols: Array<SlotCoordinate>, columnSize: number): void {
  const seenCoordinates = new Set<string>();

  for (const { column, row } of symbols) {
    if (!isValidColumn(column, columnSize)) {
      throw new Error(`Invalid symbol column: ${column}. Expected an integer between 0 and ${columnSize - 1}.`);
    }

    if (!isValidRow(row)) {
      throw new Error(`Invalid symbol row: ${row}. Expected an integer between 0 and ${SLOT_ROW_SIZE - 1}.`);
    }

    const coordinateKey = `${column}:${row}`;
    if (seenCoordinates.has(coordinateKey)) {
      throw new Error(`Duplicate symbol coordinate: (${column}, ${row}).`);
    }

    seenCoordinates.add(coordinateKey);
  }
}

/**
 * This function receives an array of coordinates relative to positions in the slot machine's matrix.
 * This array is the positions of the special symbols.
 * And it has to return a slot machine stop cadence.
 * @param symbols Array<SlotCoordinate> positions of the special symbols. Example: [{ column: 0, row: 2 }, { column: 2, row: 3 }]
 * @returns SlotCadence Array of numbers representing the slot machine stop cadence.
 */
function slotCadence(symbols: Array<SlotCoordinate>): SlotCadence {
  validateAnticipatorConfig(anticipatorConfig);

  const { columnSize, minToAnticipate, maxToAnticipate, defaultCadence, anticipateCadence } = anticipatorConfig;
  validateRowsAndCols(symbols, columnSize);

  const symbolCountByColumn = new Array<number>(columnSize).fill(0);

  for (const { column } of symbols) {
    symbolCountByColumn[column] += 1;
  }
  // The first column always init with 0 cadence, because the machine starts to stop from the first column.
  const cadence: SlotCadence = new Array<number>(columnSize).fill(0);
  cadence[0] = 0;

  let totalSpecialsSeen = 0;

  // Start from the second column, because the first column always has 0 cadence.
  for (let col = 1; col < columnSize; col++) {
    totalSpecialsSeen += symbolCountByColumn[col - 1];

    const isAnticipating = totalSpecialsSeen >= minToAnticipate && totalSpecialsSeen < maxToAnticipate;
    const step = isAnticipating ? anticipateCadence : defaultCadence;

    cadence[col] = cadence[col - 1] + step;
  }
  return cadence;
}

/**
 * Get all game rounds and return the final cadences of each.
 * @param rounds RoundsSymbols with contains all rounds special symbols positions.
 * @return RoundsCadences has all cadences for each game round.
 */
function handleCadences(rounds: RoundsSymbols): RoundsCadences {
  slotMachineCadences.roundOne = slotCadence(rounds.roundOne.specialSymbols);
  slotMachineCadences.roundTwo = slotCadence(rounds.roundTwo.specialSymbols);
  slotMachineCadences.roundThree = slotCadence(rounds.roundThree.specialSymbols);
  slotMachineCadences.roundFour = slotCadence(rounds.roundFour.specialSymbols);

  return slotMachineCadences;
}

console.log('CADENCES: ', handleCadences(gameRounds));
