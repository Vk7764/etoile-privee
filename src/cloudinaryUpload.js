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
