import os
import uuid
from datetime import datetime, timedelta, timezone

import firebase_admin
from dotenv import load_dotenv
from firebase_admin import auth, credentials, firestore, storage
from werkzeug.utils import secure_filename

load_dotenv()

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
SERVICE_ACCOUNT_PATH = os.getenv(
    "FIREBASE_SERVICE_ACCOUNT",
    os.path.join(os.path.dirname(BASE_DIR), "..", "firebase-key.json"),
)
FILES_COLLECTION = os.getenv("FIRESTORE_COLLECTION", "files")
DOWNLOADS_COLLECTION = os.getenv("FIRESTORE_DOWNLOADS_COLLECTION", "downloads")
SIGNED_URL_EXPIRATION_MINUTES = int(os.getenv("SIGNED_URL_EXPIRATION_MINUTES", "60"))


if not firebase_admin._apps:
    if not os.path.exists(SERVICE_ACCOUNT_PATH):
        raise FileNotFoundError(
            f"Firebase service account file not found at {SERVICE_ACCOUNT_PATH}."
        )

    cred = credentials.Certificate(SERVICE_ACCOUNT_PATH)
    PROJECT_ID = os.getenv("FIREBASE_PROJECT_ID") or cred.project_id
    DEFAULT_BUCKET = (
        os.getenv("FIREBASE_STORAGE_BUCKET")
        or "file-transfer-system-2cf8b.firebasestorage.app"
    )
    init_options = {}
    if DEFAULT_BUCKET:
        init_options["storageBucket"] = DEFAULT_BUCKET
    if PROJECT_ID:
        init_options["projectId"] = PROJECT_ID
    firebase_admin.initialize_app(cred, init_options)


db = firestore.client()
bucket = storage.bucket()


def _format_timestamp(value):
    if value is None:
        return None
    if hasattr(value, "astimezone"):
        return value.astimezone(timezone.utc).isoformat()
    return str(value)


def _user_payload(user):
    return {
        "uid": user.get("uid"),
        "email": user.get("email", ""),
        "name": user.get("name") or user.get("email", "Unknown user"),
        "picture": user.get("picture", ""),
    }


def _serialize_file(doc):
    data = doc.to_dict() or {}
    return {
        "id": doc.id,
        "filename": data.get("filename", "Unknown"),
        "storage_path": data.get("storage_path", ""),
        "size": int(data.get("size", 0)),
        "uploaded_at": _format_timestamp(data.get("uploaded_at")),
        "uploaded_by": data.get("uploaded_by", {}),
    }


def _serialize_download(doc):
    data = doc.to_dict() or {}
    return {
        "id": doc.id,
        "file_id": data.get("file_id", ""),
        "filename": data.get("filename", "Unknown"),
        "size": int(data.get("size", 0)),
        "downloaded_at": _format_timestamp(data.get("downloaded_at")),
        "storage_path": data.get("storage_path", ""),
    }


def verify_token(token):
    try:
        decoded = auth.verify_id_token(token)
    except Exception as exc:
        raise ValueError("Invalid or expired authentication token.") from exc

    return {
        "uid": decoded.get("uid"),
        "email": decoded.get("email", ""),
        "name": decoded.get("name", ""),
        "picture": decoded.get("picture", ""),
    }


def upload_file(file, user):
    original_name = secure_filename(file.filename or "upload")
    extension = os.path.splitext(original_name)[1]
    storage_name = f"uploads/{user['uid']}/{uuid.uuid4().hex}{extension}"
    stream = file.stream
    stream.seek(0, os.SEEK_END)
    size = stream.tell()
    stream.seek(0)

    blob = bucket.blob(storage_name)
    blob.upload_from_file(stream, content_type=file.mimetype)

    metadata = save_metadata(original_name, storage_name, size, user)
    return metadata


def save_metadata(filename, storage_path, size, user):
    payload = {
        "filename": filename,
        "storage_path": storage_path,
        "size": int(size or 0),
        "uploaded_at": firestore.SERVER_TIMESTAMP,
        "uploaded_by": _user_payload(user),
    }
    doc_ref = db.collection(FILES_COLLECTION).document()
    doc_ref.set(payload)

    return {
        "id": doc_ref.id,
        "filename": filename,
        "storage_path": storage_path,
        "size": int(size or 0),
        "uploaded_at": datetime.now(timezone.utc).isoformat(),
        "uploaded_by": _user_payload(user),
    }


def get_files(user_uid):
    docs = db.collection(FILES_COLLECTION).where("uploaded_by.uid", "==", user_uid).stream()
    results = [_serialize_file(doc) for doc in docs]
    results.sort(key=lambda item: item.get("uploaded_at") or "", reverse=True)
    return results


def get_all_files():
    docs = db.collection(FILES_COLLECTION).stream()
    results = [_serialize_file(doc) for doc in docs]
    results.sort(key=lambda item: item.get("uploaded_at") or "", reverse=True)
    return results


def save_download_activity(file_id, file_data, user):
    payload = {
        "file_id": file_id,
        "filename": file_data.get("filename", "Unknown"),
        "size": int(file_data.get("size", 0)),
        "storage_path": file_data.get("storage_path", ""),
        "downloaded_at": firestore.SERVER_TIMESTAMP,
        "downloaded_by": _user_payload(user),
    }
    db.collection(DOWNLOADS_COLLECTION).document().set(payload)


def get_user_downloads(user_uid):
    docs = (
        db.collection(DOWNLOADS_COLLECTION)
        .where("downloaded_by.uid", "==", user_uid)
        .stream()
    )
    results = [_serialize_download(doc) for doc in docs]
    results.sort(key=lambda item: item.get("downloaded_at") or "", reverse=True)
    return results


def get_download_url(file_id, user):
    doc = db.collection(FILES_COLLECTION).document(file_id).get()
    if not doc.exists:
        raise ValueError("File not found.")

    data = doc.to_dict() or {}
    storage_path = data.get("storage_path")
    if not storage_path:
        raise ValueError("Storage path missing for this file.")

    save_download_activity(file_id, data, user)

    blob = bucket.blob(storage_path)
    expiration = datetime.utcnow() + timedelta(minutes=SIGNED_URL_EXPIRATION_MINUTES)
    return blob.generate_signed_url(expiration=expiration, method="GET")
