import { supabase } from '../supabaseClient';

export const PORTAL_ATTACHMENTS_BUCKET = 'portal-attachments';

export type PortalAttachmentFolder = 'leave-attachments' | 'vehicle-photos';

/**
 * Uploads an image/document file to Supabase Storage bucket `portal-attachments`
 * inside `leave-attachments/` or `vehicle-photos/` and returns its public URL.
 */
export async function uploadPortalAttachment(
  file: File,
  folder: PortalAttachmentFolder,
  identifierPrefix: string = 'item'
): Promise<string> {
  const safePrefix = identifierPrefix
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32) || 'item';
  const extMatch = file.name.match(/\.([a-zA-Z0-9]+)$/);
  const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
  const safeFileName = `${safePrefix}_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 7)}.${ext}`;
  const storagePath = `${folder}/${safeFileName}`;

  const { error: uploadError } = await supabase.storage
    .from(PORTAL_ATTACHMENTS_BUCKET)
    .upload(storagePath, file, {
      cacheControl: '3600',
      upsert: true,
      contentType: file.type || 'image/jpeg',
    });

  if (uploadError) {
    throw new Error(
      `Gagal mengunggah file ke storage (${PORTAL_ATTACHMENTS_BUCKET}/${folder}): ${uploadError.message}`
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
