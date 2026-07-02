declare module "@ffmpeg/ffmpeg" {
  export class FFmpeg {
    on(event: string, callback: (data: any) => void): void;
    load(config?: any): Promise<void>;
    writeFile(name: string, data: any): Promise<void>;
    exec(args: string[]): Promise<void>;
    readFile(name: string): Promise<Uint8Array>;
    deleteFile(name: string): Promise<void>;
  }
}

declare module "@ffmpeg/util" {
  export function fetchFile(file: File | string): Promise<Uint8Array>;
}

declare module "babel__traverse" {
  const traverse: any;
  export default traverse;
}

declare module "estree" {
  export interface Node {
    type: string;
    [key: string]: any;
  }
}

declare module "json-schema" {
  export interface JsonSchema {
    [key: string]: any;
  }
}

declare module "prop-types" {
  const PropTypes: any;
  export default PropTypes;
}

declare namespace JSX {
  interface IntrinsicElements {
    [elemName: string]: any;
  }
}
