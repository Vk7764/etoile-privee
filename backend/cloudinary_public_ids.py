def normalize_cloudinary_public_id(public_id):
    if isinstance(public_id, str) and public_id.startswith("etoile/"):
        return public_id[len("etoile/"):]
    return public_id
