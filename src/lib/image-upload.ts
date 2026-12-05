import "server-only";
import sharp from "sharp";
import { BodyError } from "./request-body";

const imageTypes = ["image/jpeg", "image/png", "image/webp"];
const formats = ["jpeg", "png", "webp"];

export async function prepareImage(file: File, { maxBytes, maxSide, maxPixels = 24000000 }: { maxBytes: number; maxSide: number; maxPixels?: number }) {
  if (!file.size || !imageTypes.includes(file.type)) {
    throw new BodyError(400, "Sélectionnez une image JPEG, PNG ou WebP.");
  }
  if (file.size > maxBytes) throw new BodyError(413, "Image trop volumineuse.");

  try {
    const input = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: maxPixels, failOn: "error" });
    const metadata = await input.metadata();
    if (!formats.includes(metadata.format ?? "") || (metadata.pages ?? 1) !== 1) {
      throw new BodyError(400, "Utilisez une image fixe JPEG, PNG ou WebP.");
    }
    const image = await input.rotate().resize({ width: maxSide, height: maxSide, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 86 }).toBuffer();
    if (image.length > 2000000) throw new BodyError(413, "L’image est trop lourde après conversion.");
    return image;
  } catch (error) {
    if (error instanceof BodyError) throw error;
    throw new BodyError(400, "L’image est invalide ou ses dimensions sont trop grandes.");
  }
}
