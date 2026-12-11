export interface MediaStorage {
  uploadImage(buffer: Buffer, extension: string, mimeType: string): Promise<string>;
}
