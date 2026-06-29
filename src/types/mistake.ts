export interface Mistake {
  id: number;
  date: string;
  topic: string;
  /** @nullable */
  reason?: string | null;
  /** @nullable */
  approach?: string | null;
}

export interface MistakeInput {
  date: string;
  topic: string;
  reason?: string;
  approach?: string;
}