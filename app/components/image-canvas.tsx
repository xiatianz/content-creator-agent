"use client";

import { useState, useCallback, useEffect } from "react";
import { cn } from "@/lib/utils";

interface ImageCanvasProps {
  url: string | null;
  prompt: string | null;
  rawPrompt: string | null;
  aspectRatio: string;
  isGenerating: boolean;
  error: string | null;
}

export function ImageCanvas({
  url,
  prompt,
  rawPrompt,
  aspectRatio,
  isGenerating,
  error,
}: ImageCanvasProps) {
  const [zoomOpen, setZoomOpen] = useState(false);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied">("idle");
  const [copyUrlStatus, setCopyUrlStatus] = useState<"idle" | "copied">("idle");
  const [generationTime, setGenerationTime] = useState(0);

  // Simple loading timer to keep the user engaged
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isGenerating) {
      setGenerationTime(0);
      timer = setInterval(() => {
        setGenerationTime((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isGenerating]);

  const copyToClipboard = useCallback((text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopyStatus("copied");
      setTimeout(() => setCopyStatus("idle"), 2000);
    });
  }, []);

  const copyUrlToClipboard = useCallback((text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopyUrlStatus("copied");
      setTimeout(() => setCopyUrlStatus("idle"), 2000);
    });
  }, []);

  const downloadImage = useCallback(() => {
    if (!url) return;
    const downloadUrl = `/api/download-image?url=${encodeURIComponent(url)}`;
    window.location.href = downloadUrl;
  }, [url]);

  // Determine aspect ratio class
  const getRatioClass = () => {
    switch (aspectRatio) {
      case "16:9":
        return "aspect-video";
      case "9:16":
        return "aspect-[9/16]";
      case "4:3":
        return "aspect-[4/3]";
      case "1:1":
      default:
        return "aspect-square";
    }
  };

  return (
    <div className="flex flex-1 flex-col rounded-xl border border-slate-200 bg-white p-3 shadow-sm dark:border-white/10 dark:bg-slate-950 sm:p-4 lg:h-full lg:overflow-hidden">
      {/* Top action bar */}
      <div className="mb-3 flex flex-col gap-3 border-b border-slate-100 pb-3 dark:border-white/5 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
        <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          创意画布
        </h2>
        {url && !isGenerating && (
          <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
            <button
              onClick={() => copyToClipboard(prompt || "")}
              className="flex h-10 min-w-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-white/5 sm:h-8 sm:px-3 sm:text-xs"
              title="复制AI润色后的英文提示词"
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
              </svg>
              <span className="truncate sm:hidden">{copyStatus === "copied" ? "已复制" : "提示词"}</span>
              <span className="hidden sm:inline">{copyStatus === "copied" ? "已复制" : "复制提示词"}</span>
            </button>
            <button
              onClick={() => copyUrlToClipboard(url)}
              className="flex h-10 min-w-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-white/5 sm:h-8 sm:px-3 sm:text-xs"
              title="复制图片临时链接（24小时内有效）"
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
              </svg>
              <span className="truncate sm:hidden">{copyUrlStatus === "copied" ? "已复制" : "URL"}</span>
              <span className="hidden sm:inline">{copyUrlStatus === "copied" ? "已复制 (24h有效)" : "复制链接"}</span>
            </button>
            <button
              onClick={downloadImage}
              className="flex h-10 min-w-0 items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-2 text-[11px] font-medium text-white shadow-sm transition hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-600 sm:h-8 sm:px-3 sm:text-xs"
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              <span className="truncate sm:hidden">下载</span>
              <span className="hidden sm:inline">下载大图</span>
            </button>
          </div>
        )}
        {copyUrlStatus === "copied" && (
          <p className="-mt-1 text-[10px] leading-4 text-slate-400 sm:hidden">URL 已复制，图片链接 24 小时内有效。</p>
        )}
      </div>

      {/* Main Canvas Area */}
      <div className="relative flex min-h-[320px] flex-1 items-center justify-center lg:min-h-0 lg:overflow-hidden">
        {/* Case 1: Generating Loading State */}
        {isGenerating && (
          <div className="mx-auto flex w-full max-w-lg animate-pulse flex-col items-center justify-center p-3 sm:p-6">
            <div className={cn(
              "relative flex w-full flex-col items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-white/5 dark:bg-slate-900",
              getRatioClass()
            )}>
              {/* Shimmer Effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full animate-shimmer" />
              <div className="flex flex-col items-center gap-3 z-10">
                <svg className="h-8 w-8 animate-spin text-brand-600 dark:text-brand-400" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <div className="text-center">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">正在生成艺术画作...</p>
                  <p className="mt-1 text-[10px] text-slate-400">已用时 {generationTime} 秒</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Case 2: Error State */}
        {!isGenerating && error && (
          <div className="text-center p-6 max-w-sm mx-auto">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 dark:bg-red-950/20 text-red-500 mb-3">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">渲染失败</h3>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{error}</p>
          </div>
        )}

        {/* Case 3: Image Render State */}
        {!isGenerating && !error && url && (
          <div className="flex h-full w-full flex-col items-center justify-center py-2 lg:overflow-hidden">
            <div className="group relative flex max-h-full max-w-full items-center justify-center">
              <img
                src={url}
                alt={prompt || "AI Art"}
                className={cn(
                  "max-h-[54vh] cursor-zoom-in rounded-lg border border-slate-200 object-contain shadow-md transition duration-200 hover:brightness-95 dark:border-white/10 lg:max-h-[58vh]",
                  getRatioClass()
                )}
                onClick={() => setZoomOpen(true)}
              />
              <button
                onClick={() => setZoomOpen(true)}
                className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-lg bg-black/60 text-white backdrop-blur-sm transition hover:bg-black/80 sm:hidden sm:group-hover:flex"
                title="全屏预览"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5v-4m0 4h-4m4 0l-5-5" />
                </svg>
              </button>
            </div>
            <div className="mt-4 w-full max-w-lg text-center">
              <p className="line-clamp-2 px-2 text-[11px] leading-5 text-slate-500 dark:text-slate-400 sm:px-4" title={rawPrompt || ""}>
                <span className="font-semibold text-slate-700 dark:text-slate-300">原意图: </span>
                {rawPrompt}
              </p>
            </div>
          </div>
        )}

        {/* Case 4: Initial Empty State */}
        {!isGenerating && !error && !url && (
          <div className="text-center p-6">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-white/5 mb-3 text-slate-400">
              <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">创意画布空置中</h3>
            <p className="mx-auto mt-1 max-w-[260px] text-[11px] leading-5 text-slate-500 dark:text-slate-400">
              描述你的创意，点击开始渲染后，生成结果会优先展示在这里。
            </p>
          </div>
        )}
      </div>

      {/* Lightbox / Zoom Modal */}
      {zoomOpen && url && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90 p-4 transition-all duration-300">
          <button
            onClick={() => setZoomOpen(false)}
            className="absolute right-4 top-4 z-[210] flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm transition hover:bg-white/20"
            aria-label="关闭预览"
          >
            &times;
          </button>
          <div className="max-h-full max-w-full flex flex-col items-center justify-center gap-4">
            <img
              src={url}
              alt={prompt || "AI Art Fullscreen"}
              className="max-h-[85vh] max-w-full rounded-lg object-contain shadow-2xl"
            />
            {prompt && (
              <p className="max-w-2xl text-center text-xs text-white/80 bg-black/60 px-4 py-2 rounded-lg backdrop-blur-sm line-clamp-2">
                {prompt}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
