'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Download, FileText, Lock, Save } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { ReportChapter } from '@/types/database';

export default function StudentReportBuilderPage() {
  const queryClient = useQueryClient();
  const [selectedKey, setSelectedKey] = useState<string>('ch1_introduction');
  const [draftContent, setDraftContent] = useState<Record<string, string>>({});
  const [exportError, setExportError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['report-chapters'],
    queryFn: async () => {
      const res = await fetch('/api/report/chapters');
      if (!res.ok) throw new Error('Failed to load chapters');
      return (await res.json()) as { chapters: ReportChapter[] };
    },
  });

  const chapters = data?.chapters ?? [];
  const activeChapter = chapters.find((c) => c.chapter_key === selectedKey) ?? chapters[0];
  const allApproved = chapters.length > 0 && chapters.every((c) => c.status === 'approved');

  const saveChapter = useMutation({
    mutationFn: async (params: { chapter_key: string; content: string }) => {
      const res = await fetch('/api/report/chapters', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      if (!res.ok) throw new Error('Save failed');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['report-chapters'] });
    },
  });

  async function handleExport(format: 'pdf' | 'docx') {
    setExportError(null);
    const res = await fetch(`/api/report/export?format=${format}`);
    if (!res.ok) {
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      setExportError(json.error ?? 'Export blocked.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `internship_report.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6">
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/student">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4" />
                Back to Dashboard
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Internship Report Builder</h1>
              <p className="text-xs text-slate-500">
                12 chapters · Times New Roman 12pt, 1.5 spacing · Auto-locked hours tables
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={allApproved ? 'success' : 'warning'}>
              {allApproved ? 'Mentor Approved' : 'Awaiting Mentor Approval'}
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleExport('docx')}
              disabled={!allApproved}
            >
              <FileText className="h-4 w-4" />
              Export DOCX
            </Button>
            <Button size="sm" onClick={() => handleExport('pdf')} disabled={!allApproved}>
              <Download className="h-4 w-4" />
              Export PDF
            </Button>
          </div>
        </div>

        {exportError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {exportError}
          </div>
        )}

        {isLoading ? (
          <p className="text-sm text-slate-500">Loading chapters...</p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
            <Card className="h-fit">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Chapters ({chapters.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 p-3 pt-0">
                {chapters.map((ch) => (
                  <button
                    key={ch.chapter_key}
                    type="button"
                    onClick={() => setSelectedKey(ch.chapter_key)}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition ${
                      activeChapter?.chapter_key === ch.chapter_key
                        ? 'bg-indigo-50 font-semibold text-indigo-800'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="truncate">{ch.title}</span>
                    <span className="ml-2 shrink-0 text-[10px] text-slate-500">
                      {ch.word_count}w
                    </span>
                  </button>
                ))}
              </CardContent>
            </Card>

            {activeChapter && (
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle>{activeChapter.title}</CardTitle>
                      <CardDescription>
                        Version {activeChapter.version} · Word count: {activeChapter.word_count}
                      </CardDescription>
                    </div>
                    <Button
                      size="sm"
                      disabled={saveChapter.isPending}
                      onClick={() =>
                        saveChapter.mutate({
                          chapter_key: activeChapter.chapter_key,
                          content: draftContent[activeChapter.chapter_key] ?? activeChapter.content,
                        })
                      }
                    >
                      <Save className="h-4 w-4" />
                      {saveChapter.isPending ? 'Saving...' : 'Save Chapter'}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {activeChapter.chapter_key === 'ch2_learning_plan' && (
                    <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                      <Lock className="h-4 w-4 shrink-0" />
                      <span>
                        Week-wise activity table, hours summary table, and field-work table are
                        auto-generated from verified entries and locked during export.
                      </span>
                    </div>
                  )}

                  <textarea
                    rows={14}
                    className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm leading-relaxed text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                    value={draftContent[activeChapter.chapter_key] ?? activeChapter.content}
                    onChange={(e) =>
                      setDraftContent((prev) => ({
                        ...prev,
                        [activeChapter.chapter_key]: e.target.value,
                      }))
                    }
                  />
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

