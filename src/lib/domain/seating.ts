export const TABLE_SHAPES = ["round", "rect"] as const;

export type TableShape = (typeof TABLE_SHAPES)[number];

const SHAPE_LABELS: Record<TableShape, string> = {
  round: "Ronde",
  rect: "Rectangulaire",
};

export function isTableShape(value: string): value is TableShape {
  return (TABLE_SHAPES as readonly string[]).includes(value);
}

export function shapeLabel(shape: TableShape): string {
  return SHAPE_LABELS[shape];
}

export function tableIsFull(seated: number, capacity: number): boolean {
  return capacity > 0 && seated >= capacity;
}

/** A guest already at the table can stay. A new guest cannot join a full table. */
export function canPlaceGuest(input: { seated: number; capacity: number; alreadyThere: boolean }): boolean {
  if (input.alreadyThere) return true;
  return !tableIsFull(input.seated, input.capacity);
}

export function unseated<T extends { tableId: string | null }>(guests: readonly T[]): T[] {
  return guests.filter((guest) => guest.tableId === null);
}

export function seatedAt<T extends { tableId: string | null }>(guests: readonly T[], tableId: string): T[] {
  return guests.filter((guest) => guest.tableId === tableId);
}
