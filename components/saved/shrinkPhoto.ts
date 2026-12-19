// Phone photos are several megabytes; localStorage only holds about 5 MB for the whole app.
// Shrinking to 1024px on the long side as a JPEG gives about 100-200 KB, still easy to read a garage sign.

const LONGEST_SIDE_PIXELS = 1024;
const JPEG_QUALITY = 0.7;

/** Turns a photo file into a small JPEG data URL that can be saved in the store. */
export async function shrinkPhoto(photoFile: File): Promise<string> {
  // imageOrientation: "from-image" keeps a phone photo the right way up.
  const image = await createImageBitmap(photoFile, { imageOrientation: "from-image" });

  const scale = Math.min(1, LONGEST_SIDE_PIXELS / Math.max(image.width, image.height));
  const width = Math.round(image.width * scale);
  const height = Math.round(image.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser can't resize photos");

  context.drawImage(image, 0, 0, width, height);
  image.close();

  return canvas.toDataURL("image/jpeg", JPEG_QUALITY);
}
