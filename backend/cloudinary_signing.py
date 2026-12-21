import hashlib


def cloudinary_string_to_sign(params):
    return "&".join(f"{key}={params[key]}" for key in sorted(params))


def cloudinary_signature(params, api_secret):
    return hashlib.sha1(
        f"{cloudinary_string_to_sign(params)}{api_secret}".encode("utf-8")
    ).hexdigest()
