
import { useState } from 'react';
import { Send, Bot, User, LoaderCircle, FileText } from 'lucide-react';

import api from '../services/api';
import { useDocument } from '../context/DocumentContext';

export default function Chat() {
  const { document } = useDocument();

  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const sendMessage = async (e) => {
    e.preventDefault();

    if (!question.trim() || !document?.text || loading) return;

    const userQuestion = question.trim();

    setMessages(prev => [
      ...prev,
      { role: 'user', text: userQuestion }
    ]);

    setQuestion('');
    setLoading(true);
    setError('');

    try {
      const response = await api.post('/ai/ask', {
        documentText: document.text,
        question: userQuestion
      });

      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          text: response.data.answer
        }
      ]);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to get an answer. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">

      <div className="page-heading">
        <h2>AI Document Chat</h2>
        <p className="muted">
          Ask questions and get answers from your uploaded PDF.
        </p>
      </div>

      <div className="card" style={{ padding: 25, marginTop: 20 }}>

        {document ? (
          <div className="selected-file">
            <FileText size={20} />
            <span>{document.filename}</span>
          </div>
        ) : (
          <p className="error-message">
            No document uploaded. Please upload a PDF first.
          </p>
        )}

        <div style={{ marginTop: 25 }}>
          {messages.length === 0 && document && (
            <p className="muted">
              <Bot size={20} /> Start asking questions about your PDF.
            </p>
          )}

          {messages.map((msg, index) => (
            <div
              key={index}
              style={{ marginBottom: 20 }}
            >
              <strong>
                {msg.role === 'user' ? (
                  <><User size={18} /> You</>
                ) : (
                  <><Bot size={18} /> DocuMind AI</>
                )}
              </strong>

              <p style={{ whiteSpace: 'pre-wrap', marginTop: 8 }}>
                {msg.text}
              </p>
            </div>
          ))}

          {loading && (
            <p className="muted">
              <LoaderCircle size={18} /> AI is thinking...
            </p>
          )}

          {error && (
            <p className="error-message">{error}</p>
          )}
        </div>

        <form
          onSubmit={sendMessage}
          style={{ display: 'flex', gap: 10, marginTop: 20 }}
        >
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask something about your document..."
            disabled={!document || loading}
          />

          <button
            className="primary-btn"
            type="submit"
            disabled={!document || loading || !question.trim()}
          >
            <Send size={17} />
            Send
          </button>
        </form>

      </div>
    </div>
  );
}
