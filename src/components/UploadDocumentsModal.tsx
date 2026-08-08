import React, { useState, useEffect } from 'react';
import { StoredDocument } from '../types';
import { FileUp, X, Check, Trash2, Download, Eye, FileText, File, FileCode, Image as ImageIcon, Shield, HardDrive, Zap } from 'lucide-react';
import { canUploadDocument, FREE_LIMITS } from '../lib/subscription';
import { fetchDocumentsApi, uploadDocumentApi, deleteDocumentApi } from '../lib/api';

interface UploadDocumentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenUpgradeModal?: (reason?: string) => void;
}

const DEFAULT_DOCUMENTS: StoredDocument[] = [
  {
    id: 'doc-1',
    name: 'Shift_Roster_And_Patrol_Guidelines.pdf',
    size: 1420000, // 1.4 MB
    type: 'application/pdf',
    uploadDate: new Date(Date.now() - 86400000 * 2).toLocaleDateString() + ' 09:30 AM',
  },
  {
    id: 'doc-2',
    name: 'Emergency_Evacuation_SOP_Sector_A.docx',
    size: 850000, // 850 KB
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    uploadDate: new Date(Date.now() - 86400000).toLocaleDateString() + ' 14:15 PM',
  },
];

export function UploadDocumentsModal({ isOpen, onClose, onOpenUpgradeModal }: UploadDocumentsModalProps) {
  const [documents, setDocuments] = useState<StoredDocument[]>(() => {
    const saved = localStorage.getItem('patrol_stored_documents');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved documents', e);
      }
    }
    return DEFAULT_DOCUMENTS;
  });

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [selectedDocPreview, setSelectedDocPreview] = useState<StoredDocument | null>(null);

  useEffect(() => {
    localStorage.setItem('patrol_stored_documents', JSON.stringify(documents));
  }, [documents]);

  useEffect(() => {
    if (isOpen) {
      fetchDocumentsApi().then((data) => {
        if (data && Array.isArray(data)) {
          setDocuments(data);
        }
      });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const processUploadedFiles = (files: FileList | File[]) => {
    if (!canUploadDocument(documents.length)) {
      if (onOpenUpgradeModal) {
        onClose();
        onOpenUpgradeModal(`Trial user document vault limit reached (${FREE_LIMITS.maxDocuments} documents max). Upgrade for R49,99/monthly for unlimited document storage!`);
      } else {
        alert(`Trial document limit reached (${FREE_LIMITS.maxDocuments} files max). Please upgrade to Pro for R49,99/monthly for unlimited vault storage.`);
      }
      return;
    }

    const newDocs: StoredDocument[] = [];
    const fileArray = Array.from(files);

    if (fileArray.length === 0) return;

    fileArray.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const newDoc: StoredDocument = {
          id: 'doc-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5),
          name: file.name,
          size: file.size,
          type: file.type || file.name.split('.').pop() || 'document',
          uploadDate: new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          dataUrl: reader.result as string,
        };
        setDocuments((prev) => [newDoc, ...prev]);
        uploadDocumentApi(newDoc);
      };
      reader.readAsDataURL(file);
    });

    setToastMsg(`${fileArray.length} file(s) safely uploaded and stored!`);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processUploadedFiles(e.target.files);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processUploadedFiles(e.dataTransfer.files);
    }
  };

  const handleDeleteDoc = (id: string) => {
    setDocuments((prev) => prev.filter((doc) => doc.id !== id));
    deleteDocumentApi(id);
  };

  const handleDownloadDoc = (doc: StoredDocument) => {
    if (doc.dataUrl) {
      const a = document.createElement('a');
      a.href = doc.dataUrl;
      a.download = doc.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else {
      alert(`Simulating download for safely stored document: ${doc.name}`);
    }
  };

  const getFileIcon = (mimeOrName: string) => {
    const str = mimeOrName.toLowerCase();
    if (str.includes('image') || str.includes('png') || str.includes('jpg')) {
      return <ImageIcon className="w-5 h-5 text-purple-600" />;
    }
    if (str.includes('pdf')) {
      return <FileText className="w-5 h-5 text-red-600" />;
    }
    if (str.includes('word') || str.includes('doc')) {
      return <FileText className="w-5 h-5 text-blue-600" />;
    }
    if (str.includes('code') || str.includes('json') || str.includes('html')) {
      return <FileCode className="w-5 h-5 text-amber-600" />;
    }
    return <File className="w-5 h-5 text-neutral-600" />;
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 animate-fade-in">
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-neutral-200 overflow-hidden relative">
        {/* Header Bar */}
        <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between bg-neutral-900 text-white shrink-0">
          <div className="flex items-center gap-2">
            <HardDrive className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-bold">Secure Document Vault</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-neutral-400 hover:text-white rounded-full hover:bg-neutral-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toast Feedback */}
        {toastMsg && (
          <div className="bg-emerald-600 text-white px-4 py-2 text-xs font-bold text-center flex items-center justify-center gap-2 shrink-0 animate-fade-in">
            <Check className="w-4 h-4 stroke-[3]" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {/* Multiple File Upload Dropzone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all cursor-pointer relative ${
              dragActive
                ? 'border-emerald-500 bg-emerald-50/50 scale-[1.01]'
                : 'border-neutral-300 hover:border-neutral-400 bg-neutral-50/60'
            }`}
          >
            <input
              type="file"
              multiple
              onChange={handleFileInput}
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              title="Upload Multiple Files"
            />
            <div className="w-12 h-12 bg-neutral-900 text-white rounded-2xl flex items-center justify-center mx-auto shadow-md mb-2">
              <FileUp className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-bold text-neutral-900">
              Upload Files to App (Multiple Supported)
            </h4>
            <p className="text-xs text-neutral-500 mt-1">
              Drag & drop device files here, or click to choose files from device
            </p>
            <p className="text-[10px] font-mono text-neutral-400 mt-1">
              PDF, DOCX, XLSX, Images, Scans • Safe Local Storage
            </p>
          </div>

          {/* Stored Document Count Header */}
          <div className="flex items-center justify-between pt-2">
            <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wider flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-emerald-600" />
              <span>Saved Documents ({documents.length})</span>
            </h4>
            <span className="text-[10px] text-neutral-400">Safely saved on device</span>
          </div>

          {/* Documents List */}
          {documents.length === 0 ? (
            <div className="text-center py-8 bg-neutral-50 rounded-2xl border border-neutral-200 text-neutral-400 text-xs">
              No stored documents yet. Upload device files above.
            </div>
          ) : (
            <div className="space-y-2">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="p-3 bg-white rounded-2xl border border-neutral-200/80 shadow-2xs hover:border-neutral-300 transition-all flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="p-2.5 bg-neutral-100 rounded-xl shrink-0">
                      {getFileIcon(doc.type || doc.name)}
                    </div>
                    <div className="min-w-0">
                      <h5 className="font-semibold text-xs text-neutral-900 truncate">
                        {doc.name}
                      </h5>
                      <p className="text-[10px] text-neutral-500 flex items-center gap-2 mt-0.5">
                        <span className="font-mono">{formatFileSize(doc.size)}</span>
                        <span>•</span>
                        <span>{doc.uploadDate}</span>
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => setSelectedDocPreview(doc)}
                      className="p-1.5 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 rounded-lg transition-colors"
                      title="View Details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => handleDownloadDoc(doc)}
                      className="p-1.5 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 rounded-lg transition-colors"
                      title="Download to Device"
                    >
                      <Download className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => handleDeleteDoc(doc.id)}
                      className="p-1.5 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete Document"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Modal footer */}
        <div className="p-4 border-t border-neutral-100 bg-neutral-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-neutral-900 text-white text-xs font-bold rounded-xl hover:bg-neutral-800 transition-colors"
          >
            Done
          </button>
        </div>
      </div>

      {/* Document Detail Preview Overlay */}
      {selectedDocPreview && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-60">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4 border border-neutral-200">
            <div className="flex items-center justify-between border-b pb-3">
              <h4 className="font-bold text-sm text-neutral-900 truncate">
                {selectedDocPreview.name}
              </h4>
              <button
                onClick={() => setSelectedDocPreview(null)}
                className="p-1 text-neutral-400 hover:text-neutral-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="bg-neutral-50 p-3 rounded-xl border space-y-1">
                <div className="flex justify-between"><span className="text-neutral-500">File Size:</span><span className="font-mono font-bold">{formatFileSize(selectedDocPreview.size)}</span></div>
                <div className="flex justify-between"><span className="text-neutral-500">File Type:</span><span className="font-mono">{selectedDocPreview.type}</span></div>
                <div className="flex justify-between"><span className="text-neutral-500">Saved Date:</span><span>{selectedDocPreview.uploadDate}</span></div>
              </div>

              {selectedDocPreview.dataUrl && selectedDocPreview.dataUrl.startsWith('data:image') && (
                <div className="rounded-xl overflow-hidden border max-h-48 bg-neutral-950 flex items-center justify-center">
                  <img src={selectedDocPreview.dataUrl} alt="Preview" className="max-h-48 object-contain" />
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => {
                  handleDownloadDoc(selectedDocPreview);
                  setSelectedDocPreview(null);
                }}
                className="flex-1 py-2 bg-neutral-900 text-white font-bold rounded-xl text-xs hover:bg-neutral-800 flex items-center justify-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>Download File</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
