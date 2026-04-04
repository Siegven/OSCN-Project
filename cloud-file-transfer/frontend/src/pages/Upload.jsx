import FileUpload from '../components/FileUpload';

function Upload({ onUploadSuccess }) {
  return (
    <section>
      <FileUpload onUploadSuccess={onUploadSuccess} />
    </section>
  );
}

export default Upload;
