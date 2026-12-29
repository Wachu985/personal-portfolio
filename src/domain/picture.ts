export interface ImageFile {
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly format: 'png' | 'apng' | 'jpg' | 'jpeg' | 'tiff' | 'webp' | 'gif' | 'svg' | 'avif';
}

export const isLandscape = ({ width, height }: ImageFile): boolean => width > height;

export interface Picture {
  readonly file: ImageFile;
  readonly alt: string;
}

export interface Cover extends Picture {
  readonly provisional: boolean;
}

export interface CaptionedPicture extends Picture {
  readonly caption: string;
}
