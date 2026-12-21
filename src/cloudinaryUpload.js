export function appendCloudinarySignedParams(form, sign) {
  if (!sign?.api_key || !sign?.signature || !sign?.signed_params) {
    throw new Error('Cloudinary returned incomplete upload authorization.');
  }
  form.append('api_key', sign.api_key);
  form.append('signature', sign.signature);
  for (const [name, value] of Object.entries(sign.signed_params)) {
    form.append(name, String(value));
  }
}

export function getCloudinaryUploadError(data) {
  const detail = data?.error?.message;
  return detail ? `Cloudinary upload failed: ${detail}` : 'Cloudinary rejected the media upload.';
}

export function normalizeCloudinaryPublicId(publicId) {
  if (typeof publicId !== 'string' || !publicId) {
    throw new Error('Cloudinary returned an invalid asset identifier.');
  }
  return publicId.startsWith('etoile/') ? publicId.slice('etoile/'.length) : publicId;
}

export function getCloudinaryUploadProgress(event) {
  if (!event?.lengthComputable || !Number.isFinite(event.total) || event.total <= 0) {
    return null;
  }
  const uploaded = Math.min(100, Math.round((event.loaded / event.total) * 100));
  return { uploaded, remaining: 100 - uploaded };
}

export function uploadCloudinaryFile(url, form, onProgress, timeoutMs = 45000) {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('POST', url);
    request.timeout = timeoutMs;
    request.upload.onprogress = (event) => {
      const progress = getCloudinaryUploadProgress(event);
      if (progress && onProgress) onProgress(progress);
    };
    request.onload = () => {
      let data = {};
      try {
        data = JSON.parse(request.responseText);
      } catch {
        reject(new Error('Cloudinary returned an unreadable upload response.'));
        return;
      }
      if (request.status < 200 || request.status >= 300 || !data.secure_url) {
        reject(new Error(getCloudinaryUploadError(data)));
        return;
      }
      onProgress?.({ uploaded: 100, remaining: 0 });
      resolve(data);
    };
    request.onerror = () => reject(new Error('Media upload failed. Check your connection and retry.'));
    request.onabort = () => reject(new Error('Media upload was interrupted.'));
    request.ontimeout = () => reject(new Error('Media upload timed out. Please retry.'));
    request.send(form);
  });
}
