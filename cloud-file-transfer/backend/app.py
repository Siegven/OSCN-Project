import os
from functools import wraps

from dotenv import load_dotenv
from flask import Flask, g, jsonify, request
from flask_cors import CORS
from werkzeug.utils import secure_filename

from firebase_config import (
    get_all_files,
    get_download_url,
    get_files,
    get_user_downloads,
    upload_file,
    verify_token,
)

load_dotenv()

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": os.getenv("CORS_ORIGINS", "*")}})
app.config["MAX_CONTENT_LENGTH"] = int(os.getenv("MAX_CONTENT_LENGTH", 100 * 1024 * 1024))


def auth_required(route_handler):
    @wraps(route_handler)
    def wrapper(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            return jsonify({"error": "Authentication required."}), 401

        token = auth_header.split(" ", 1)[1].strip()
        if not token:
            return jsonify({"error": "Authentication required."}), 401

        try:
            g.current_user = verify_token(token)
        except ValueError as exc:
            return jsonify({"error": str(exc)}), 401
        except Exception:
            return jsonify({"error": "Unable to verify authentication token."}), 401

        return route_handler(*args, **kwargs)

    return wrapper


@app.get("/")
def health_check():
    return jsonify({"message": "Cloud File Transfer System API is running."})


@app.post("/upload")
@auth_required
def upload():
    if "file" not in request.files:
        return jsonify({"error": "No file part found in the request."}), 400

    file = request.files["file"]
    if file.filename == "":
        return jsonify({"error": "No file selected."}), 400

    try:
        original_name = secure_filename(file.filename)
        metadata = upload_file(file, g.current_user)
        metadata["filename"] = original_name
        return jsonify({"message": "File uploaded successfully.", "file": metadata}), 201
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


@app.get("/files")
@auth_required
def list_files():
    try:
        return jsonify({"files": get_all_files()}), 200
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


@app.get("/my-files")
@auth_required
def my_files():
    try:
        return jsonify({"files": get_files(g.current_user["uid"])}), 200
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


@app.get("/activity")
@auth_required
def activity():
    try:
        downloads = get_user_downloads(g.current_user["uid"])
        return jsonify({"downloads": downloads}), 200
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


@app.get("/download/<file_id>")
@auth_required
def download(file_id):
    try:
        url = get_download_url(file_id, g.current_user)
        return jsonify({"download_url": url}), 200
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 404
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


if __name__ == "__main__":
    port = int(os.getenv("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=os.getenv("FLASK_DEBUG", "false").lower() == "true")
