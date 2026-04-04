import os
import uuid
from datetime import datetime, timedelta, timezone

import firebase_admin
from dotenv import load_dotenv
from firebase_admin import credentials, firestore, storage
from werkzeug.utils import secure_filename

load_dotenv()

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
SERVICE_ACCOUNT_PATH = os.getenv(
    "FIREBASE_SERVICE_ACCOUNT",
    os.path.join(os.path.dirname(BASE_DIR), "..", "firebase-key.json"),
)
FILES_COLLECTION = os.getenv("FIRESTORE_COLLECTION", "files")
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
    if hasattr(value, "timestamp"):
        return value.astimezone(timezone.utc).isoformat()
    return str(value)


def upload_file(file):
    original_name = secure_filename(file.filename or "upload")
    extension = os.path.splitext(original_name)[1]
    storage_name = f"uploads/{uuid.uuid4().hex}{extension}"
    stream = file.stream
    stream.seek(0, os.SEEK_END)
    size = stream.tell()
    stream.seek(0)

    blob = bucket.blob(storage_name)
    blob.upload_from_file(stream, content_type=file.mimetype)

    metadata = save_metadata(original_name, storage_name, size)
    return metadata


def save_metadata(filename, url, size):
    payload = {
        "filename": filename,
        "storage_path": url,
        "size": int(size or 0),
        "uploaded_at": firestore.SERVER_TIMESTAMP,
    }
    doc_ref = db.collection(FILES_COLLECTION).document()
    doc_ref.set(payload)

    return {
        "id": doc_ref.id,
        "filename": filename,
        "storage_path": url,
        "size": int(size or 0),
        "uploaded_at": datetime.now(timezone.utc).isoformat(),
    }


def get_files():
    docs = (
        db.collection(FILES_COLLECTION)
        .order_by("uploaded_at", direction=firestore.Query.DESCENDING)
        .stream()
    )

    results = []
    for doc in docs:
        data = doc.to_dict() or {}
        results.append(
            {
                "id": doc.id,
                "filename": data.get("filename", "Unknown"),
                "storage_path": data.get("storage_path", ""),
                "size": int(data.get("size", 0)),
                "uploaded_at": _format_timestamp(data.get("uploaded_at")),
            }
        )
    return results


def get_download_url(file_id):
    doc = db.collection(FILES_COLLECTION).document(file_id).get()
    if not doc.exists:
        raise ValueError("File not found.")

    data = doc.to_dict() or {}
    storage_path = data.get("storage_path")
    if not storage_path:
        raise ValueError("Storage path missing for this file.")

    blob = bucket.blob(storage_path)
    expiration = datetime.utcnow() + timedelta(minutes=SIGNED_URL_EXPIRATION_MINUTES)
    return blob.generate_signed_url(expiration=expiration, method="GET")
