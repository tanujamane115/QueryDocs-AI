
import { useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';

export default function UploadArea({ onFilesSelected }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (files) => {
    if (files?.length) {
      onFilesSelected(Array.from(files).filter(
        file => file.type === 'application/pdf'
      ));
    }
  };

  return (
    <div
      className={`upload-area ${dragging ? 'dragging' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
    >
      <UploadCloud size={42} />
      <h3>Drag and drop your PDF here</h3>
      <p>or browse files from your computer</p>

      <button
        className="primary-btn"
        onClick={() => inputRef.current.click()}
      >
        Browse Files
      </button>

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        multiple
        hidden
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />
      <small>PDF files only</small>
    </div>
  );
}
