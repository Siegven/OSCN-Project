import os
from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS
from werkzeug.utils import secure_filename

from firebase_config import get_download_url, get_files, upload_file

load_dotenv()

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": os.getenv("CORS_ORIGINS", "*")}})
app.config["MAX_CONTENT_LENGTH"] = int(os.getenv("MAX_CONTENT_LENGTH", 100 * 1024 * 1024))


@app.get("/")
def health_check():
    return jsonify({"message": "Cloud File Transfer System API is running."})


@app.post("/upload")
def upload():
    if "file" not in request.files:
        return jsonify({"error": "No file part found in the request."}), 400

    file = request.files["file"]
    if file.filename == "":
        return jsonify({"error": "No file selected."}), 400

    try:
        original_name = secure_filename(file.filename)
        metadata = upload_file(file)
        metadata["filename"] = original_name
        return jsonify({"message": "File uploaded successfully.", "file": metadata}), 201
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


@app.get("/files")
def list_files():
    try:
        return jsonify({"files": get_files()}), 200
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


@app.get("/download/<file_id>")
def download(file_id):
    try:
        url = get_download_url(file_id)
        return jsonify({"download_url": url}), 200
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 404
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


if __name__ == "__main__":
    port = int(os.getenv("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=os.getenv("FLASK_DEBUG", "false").lower() == "true")
