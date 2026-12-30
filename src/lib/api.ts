
import { supabase } from "./supabase";

export async function uploadImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select a valid image.");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Image size must be under 5 MB.");
  }

  let bitmap: ImageBitmap;

  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("The selected image could not be opened.");
  }

  try {
    const maxDimension = 2000;
    const scale = Math.min(
      1,
      maxDimension / Math.max(bitmap.width, bitmap.height),
    );

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Image processing is unavailable.");
    }

    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    const optimized = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Image optimization failed."));
        },
        "image/webp",
        0.82,
      );
    });

    const path = `${crypto.randomUUID()}.webp`;

    const { error } = await supabase.storage
      .from("portfolio-uploads")
      .upload(path, optimized, {
        contentType: "image/webp",
        cacheControl: "31536000",
        upsert: false,
      });

    if (error) throw error;

    const { data } = supabase.storage
      .from("portfolio-uploads")
      .getPublicUrl(path);

    return data.publicUrl;
  } finally {
    bitmap.close();
  }
}
