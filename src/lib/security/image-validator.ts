const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export type ImageValidationResult =
  | {
      valid: true;
      mimeType: "image/jpeg" | "image/png" | "image/webp";
      extension: "jpg" | "png" | "webp";
    }
  | {
      valid: false;
      error: string;
    };

export function validateImageBuffer(buffer: Buffer): ImageValidationResult {
  if (buffer.length === 0) {
    return { valid: false, error: "El archivo está vacío" };
  }

  if (buffer.length > MAX_IMAGE_BYTES) {
    return { valid: false, error: "La imagen supera el límite de 5 MB" };
  }

  // JPEG: FF D8 FF
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { valid: true, mimeType: "image/jpeg", extension: "jpg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { valid: true, mimeType: "image/png", extension: "png" };
  }

  // WebP: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { valid: true, mimeType: "image/webp", extension: "webp" };
  }

  return {
    valid: false,
    error: "Formato no permitido. Solo se aceptan imágenes JPEG, PNG o WebP válidas.",
  };
}
