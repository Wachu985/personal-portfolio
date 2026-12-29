export interface Entry {
  readonly id: string;
  readonly filePath?: string | undefined;
}

export const fileOf = ({ filePath, id }: Entry): string => filePath ?? id;
