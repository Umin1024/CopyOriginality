
export enum AppMode {
  COLOR_FILL = 'COLOR_FILL',
  CONVERT_VOCAB = 'CONVERT_VOCAB'
}

export interface GridCell {
  x: number;
  y: number;
  word: string;
  color: string;
}

export interface SaveData {
  rows: number;
  cols: number;
  cells: GridCell[];
}
