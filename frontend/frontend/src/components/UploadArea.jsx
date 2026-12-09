
import { useRef, useState } from 'react';
import { UploadCloud, LoaderCircle } from 'lucide-react';

export default function UploadArea({ onFilesSelected, disabled = false }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (files) => {
    if (disabled) return;

    const pdfFiles = Array.from(files || []).filter(
      file =>
        file.type === 'application/pdf' &&
        file.name.toLowerCase().endsWith('.pdf')
    );

    if (pdfFiles.length) {
      onFilesSelected(pdfFiles);
    }
  };

  return (
    <div
      className={`upload-area ${dragging ? 'dragging' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setDragging(true);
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
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
      >
        {disabled ? (
          <>
            <LoaderCircle size={17} />
            Uploading...
          </>
        ) : (
          'Browse Files'
        )}
      </button>

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        multiple
        hidden
        disabled={disabled}
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <small>PDF files only · Maximum 5 MB per file</small>
    </div>
  );
}
