/** Un archivo de imagen con sus medidas. Es una descripción: el dominio nunca lo abre. */
export interface ImageFile {
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly format: 'png' | 'apng' | 'jpg' | 'jpeg' | 'tiff' | 'webp' | 'gif' | 'svg' | 'avif';
}

export const isLandscape = ({ width, height }: ImageFile): boolean => width > height;

export interface Picture {
  readonly file: ImageFile;
  /** Lo que oye quien no ve la imagen. */
  readonly alt: string;
}

/** Portada de un proyecto. Es provisional mientras no sea una captura real. */
export interface Cover extends Picture {
  readonly provisional: boolean;
}

/** Imagen con un pie que se lee en pantalla. */
export interface CaptionedPicture extends Picture {
  readonly caption: string;
}
