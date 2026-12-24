import { createContext, useContext, useState } from 'react';

const DocumentContext = createContext(null);
const STORAGE_KEY = 'querydocs_selected_document';

export function DocumentProvider({ children }) {
  const [document, setDocumentState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const setDocument = (doc) => {
    setDocumentState(doc);
    try {
      if (doc) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          id: doc.id,
          filename: doc.filename,
          totalPages: doc.totalPages ?? doc.pages ?? 0,
          indexingStatus: doc.indexingStatus ?? doc.indexing_status ?? 'Completed',
          chunkCount: doc.chunkCount ?? doc.chunk_count ?? 0
        }));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <DocumentContext.Provider value={{ document, setDocument }}>
      {children}
    </DocumentContext.Provider>
  );
}

export function useDocument() {
  return useContext(DocumentContext);
}
