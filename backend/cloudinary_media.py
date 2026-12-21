def normalize_cloudinary_public_id(public_id):
    if isinstance(public_id, str) and public_id.startswith("etoile/"):
        return public_id[len("etoile/"):]
    return public_id


def cloudinary_resource_query(resource_type):
    return {"media_metadata": "true"} if resource_type == "video" else {}


def get_cloudinary_video_duration(asset):
    duration = asset.get("duration")
    return asset.get("video_duration") if duration is None else duration
