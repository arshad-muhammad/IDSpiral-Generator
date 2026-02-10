
export type FieldType = 'text' | 'image' | 'qr';

export interface FontConfig {
  family: string;
  color: string;
  weight: 'normal' | 'bold';
  style: 'normal' | 'italic';
  align: 'left' | 'center' | 'right';
  autoSize: boolean;
  manualSize?: number;
}

export interface Field {
  id: string;
  name: string;
  type: FieldType;
  x: number; // Percentage 0-100
  y: number; // Percentage 0-100
  width: number; // Percentage 0-100
  height: number; // Percentage 0-100
  fontConfig?: FontConfig;
}

export interface TemplateConfig {
  frontImage: string | null;
  backImage: string | null;
  fields: Field[];
}

export interface CSVData {
  headers: string[];
  rows: Record<string, string>[];
}

export enum Step {
  UPLOAD_TEMPLATES = 1,
  MARK_FIELDS = 2,
  UPLOAD_CSV = 3,
  GENERATE = 4
}
