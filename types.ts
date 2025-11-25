export enum UpscaleResolution {
  RES_1K = '1K',
  RES_2K = '2K',
  RES_4K = '4K'
}

export interface ImageAsset {
  data: string; // Base64 string
  mimeType: string;
  width?: number;
  height?: number;
}

export interface ProcessingState {
  isProcessing: boolean;
  error: string | null;
  progressMessage: string;
}
