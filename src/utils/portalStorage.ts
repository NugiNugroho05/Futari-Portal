import { supabase } from '../supabaseClient';
import { compressReceiptImageFile } from './receiptOcrScanner';

export const PORTAL_ATTACHMENTS_BUCKET = 'portal-attachments';

export type PortalAttachmentFolder = 'leave-attachments' | 'vehicle-photos';

/**
 * Uploads an image/document file to Supabase Storage bucket `portal-attachments`
 * inside `leave-attachments/` or `vehicle-photos/` and returns its public URL.
 * Automatically compresses high-resolution mobile camera/gallery images before upload.
 */
export async function uploadPortalAttachment(
  file: File,
  folder: PortalAttachmentFolder,
  identifierPrefix: string = 'item'
): Promise<string> {
  let fileToUpload = file;
  if (file.type.startsWith('image/')) {
    try {
      fileToUpload = await compressReceiptImageFile(file, 1600, 0.82);
    } catch {
      fileToUpload = file;
    }
  }

  const safePrefix = identifierPrefix
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32) || 'item';
  const extMatch = fileToUpload.name.match(/\.([a-zA-Z0-9]+)$/);
  const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
  const safeFileName = `${safePrefix}_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 7)}.${ext}`;
  const storagePath = `${folder}/${safeFileName}`;

  let uploadError: { message?: string } | null = null;
  try {
    const res = await supabase.storage
      .from(PORTAL_ATTACHMENTS_BUCKET)
      .upload(storagePath, fileToUpload, {
        cacheControl: '3600',
        upsert: true,
        contentType: fileToUpload.type || 'image/jpeg',
      });
    uploadError = res.error;
  } catch (networkErr: any) {
    throw new Error(
      `Koneksi terputus saat mengunggah lampiran. Pastikan internet stabil lalu coba lagi (${
        networkErr?.message || 'Network Error'
      }).`
    );
  }

  if (uploadError) {
    throw new Error(
      `Gagal mengunggah file ke storage (${PORTAL_ATTACHMENTS_BUCKET}/${folder}): ${
        uploadError.message || 'Upload ditolak'
      }`
    );
  }

  const { data } = supabase.storage
    .from(PORTAL_ATTACHMENTS_BUCKET)
    .getPublicUrl(storagePath);

  if (!data?.publicUrl) {
    throw new Error('Gagal mendapatkan public URL lampiran dari Supabase Storage.');
  }

  return data.publicUrl;
}

/**
 * Compresses a vehicle photo via HTML5 `<canvas>` (max width 1200px, JPEG quality 0.82)
 * and uploads it to `portal-attachments/vehicles/${vehicleId || Date.now()}-<rand>.jpg`.
 */
export async function uploadVehiclePhotoAttachment(
  file: File,
  vehicleId?: string | null
): Promise<string> {
  let fileToUpload = file;
  if (file.type.startsWith('image/')) {
    try {
      fileToUpload = await compressReceiptImageFile(file, 1200, 0.82);
    } catch {
      fileToUpload = file;
    }
  }

  const safeVehicleId =
    (vehicleId || '')
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, '')
      .slice(0, 48) || String(Date.now());
  const filePath = `vehicles/${safeVehicleId}-${Math.random()
    .toString(36)
    .slice(2, 7)}.jpg`;

  let uploadError: { message?: string } | null = null;
  try {
    const res = await supabase.storage
      .from(PORTAL_ATTACHMENTS_BUCKET)
      .upload(filePath, fileToUpload, {
        cacheControl: '3600',
        upsert: true,
        contentType: 'image/jpeg',
      });
    uploadError = res.error;
  } catch (networkErr: any) {
    throw new Error(
      `Koneksi terputus saat mengunggah foto kendaraan. Pastikan internet stabil lalu coba lagi (${
        networkErr?.message || 'Network Error'
      }).`
    );
  }

  if (uploadError) {
    throw new Error(
      `Gagal mengunggah foto ke storage (${PORTAL_ATTACHMENTS_BUCKET}/${filePath}): ${
        uploadError.message || 'Upload ditolak'
      }`
    );
  }

  const { data } = supabase.storage
    .from(PORTAL_ATTACHMENTS_BUCKET)
    .getPublicUrl(filePath);

  if (!data?.publicUrl) {
    throw new Error('Gagal mendapatkan public URL foto kendaraan dari Supabase Storage.');
  }

  return data.publicUrl;
}
