'use client';

import { useEffect, useState } from 'react';
import { Download, ExternalLink, Eye, Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface LogbookPreviewButtonProps {
  studentEmail?: string;
  studentName?: string;
  variant?: 'default' | 'outline' | 'secondary';
  size?: 'sm' | 'default';
  label?: string;
  modalTitle?: string;
  customPdfInlineUrl?: string;
  customPdfDownloadUrl?: string;
}

export function LogbookPreviewButton({
  studentEmail,
  studentName,
  variant = 'outline',
  size = 'sm',
  label = 'Preview Logbook',
  modalTitle = 'Logbook Preview',
  customPdfInlineUrl,
  customPdfDownloadUrl,
}: LogbookPreviewButtonProps) {
  const [open, setOpen] = useState(false);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const queryEmail = studentEmail ? `&studentEmail=${encodeURIComponent(studentEmail)}` : '';
  const pdfInlineUrl = customPdfInlineUrl ?? `/api/export/latex?format=pdf&inline=1${queryEmail}`;
  const pdfDownloadUrl = customPdfDownloadUrl ?? `/api/export/latex?format=pdf${queryEmail}`;

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    let createdUrl: string | null = null;

    async function loadPdf() {
      setLoadingPdf(true);
      setPdfError(null);
      try {
        const res = await fetch(pdfInlineUrl);
        if (!res.ok) {
          const errJson = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(errJson.error ?? `Failed to compile PDF (${res.status})`);
        }
        const blob = await res.blob();
        createdUrl = URL.createObjectURL(blob);
        if (!cancelled) {
          setPdfBlobUrl(createdUrl);
        }
      } catch (err) {
        if (!cancelled) {
          setPdfError(err instanceof Error ? err.message : 'Could not load PDF preview.');
        }
      } finally {
        if (!cancelled) {
          setLoadingPdf(false);
        }
      }
    }

    loadPdf();

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [open, pdfInlineUrl]);

  return (
    <>
      <Button variant={variant} size={size} onClick={() => setOpen(true)}>
        <Eye className="h-4 w-4" />
        {label}
      </Button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={modalTitle}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-6"
        >
          <div className="flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {modalTitle} {studentName ? `— ${studentName}` : ''}
                </h2>
                <p className="text-xs text-slate-500">
                  Review formatting, logos, tables, and signature blocks before downloading.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a href={pdfInlineUrl} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="sm">
                    <ExternalLink className="h-4 w-4" />
                    New Tab
                  </Button>
                </a>
                <a href={pdfDownloadUrl} download>
                  <Button size="sm">
                    <Download className="h-4 w-4" />
                    Download PDF
                  </Button>
                </a>
                <button
                  type="button"
                  aria-label="Close preview"
                  onClick={() => {
                    setOpen(false);
                    setPdfBlobUrl(null);
                  }}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-hidden bg-slate-100">
              {loadingPdf ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-slate-600">
                  <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                  <p className="text-sm font-medium">Preparing PDF preview...</p>
                </div>
              ) : pdfError ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
                  <p className="text-sm font-medium text-red-700">{pdfError}</p>
                  <a href={pdfInlineUrl} target="_blank" rel="noopener noreferrer">
                    <Button variant="outline" size="sm">
                      Open PDF in New Tab
                    </Button>
                  </a>
                </div>
              ) : pdfBlobUrl ? (
                <object
                  data={pdfBlobUrl}
                  type="application/pdf"
                  className="h-full w-full"
                  aria-label={modalTitle}
                >
                  <iframe
                    title={modalTitle}
                    src={pdfBlobUrl}
                    className="h-full w-full border-0"
                  />
                </object>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
