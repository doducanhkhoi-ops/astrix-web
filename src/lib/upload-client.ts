export type UploadKind = 'image' | 'model3d';

const MAX_BYTES: Record<UploadKind, number> = {
  image: 5 * 1024 * 1024,
  model3d: 15 * 1024 * 1024
};

export async function uploadAdminAsset(
  file: File,
  kind: UploadKind,
  en = false
): Promise<{ ok: true; url: string } | { ok: false; message: string }> {
  const maxBytes = MAX_BYTES[kind];
  if (file.size > maxBytes) {
    return {
      ok: false,
      message:
        kind === 'image'
          ? en
            ? 'Image exceeds maximum size of 5 MB.'
            : 'Ảnh vượt quá dung lượng tối đa 5 MB.'
          : en
            ? '3D file exceeds maximum size of 15 MB.'
            : 'File 3D vượt quá dung lượng tối đa 15 MB.'
    };
  }

  try {
    const signRes = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind,
        filename: file.name,
        size: file.size
      })
    });
    const signData = (await signRes.json()) as {
      ok?: boolean;
      message?: string;
      strategy?: 'supabase_signed' | 'local_multipart';
      signedUrl?: string;
      publicUrl?: string;
    };

    if (!signRes.ok || !signData.ok) {
      return {
        ok: false,
        message: signData.message || (en ? 'Upload failed.' : 'Tải lên thất bại.')
      };
    }

    if (signData.strategy === 'supabase_signed' && signData.signedUrl && signData.publicUrl) {
      const putRes = await fetch(signData.signedUrl, {
        method: 'PUT',
        headers: {
          'Content-Type':
            file.type || (kind === 'model3d' ? 'model/gltf-binary' : 'application/octet-stream'),
          'x-upsert': 'false'
        },
        body: file
      });
      if (!putRes.ok) {
        return {
          ok: false,
          message: en ? 'Failed to upload file to storage.' : 'Không thể đẩy tệp lên kho lưu trữ.'
        };
      }
      return { ok: true, url: signData.publicUrl };
    }

    // Local multipart fallback
    const formData = new FormData();
    formData.append('kind', kind);
    formData.append('file', file);
    const upRes = await fetch('/api/upload', {
      method: 'POST',
      body: formData
    });
    const upData = (await upRes.json()) as { ok?: boolean; url?: string; message?: string };
    if (!upRes.ok || !upData.ok || !upData.url) {
      return {
        ok: false,
        message: upData.message || (en ? 'Upload failed.' : 'Tải lên thất bại.')
      };
    }
    return { ok: true, url: upData.url };
  } catch {
    return {
      ok: false,
      message: en ? 'Network error during upload.' : 'Lỗi kết nối khi tải tệp lên.'
    };
  }
}
