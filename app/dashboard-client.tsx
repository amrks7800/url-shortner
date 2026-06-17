"use client";

import React, { useState, useTransition } from "react";
import {
  Link2,
  Copy,
  Check,
  Trash2,
  QrCode,
  BarChart3,
  Search,
  Sparkles,
  ExternalLink,
  X,
  Plus,
  TrendingUp,
  Calendar,
  Layers,
  Globe,
  Monitor,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { shortenUrl, deleteUrl, getUrlAnalytics, AnalyticsData } from "./actions";
import confetti from "canvas-confetti";

interface UrlItem {
  id: number;
  shortCode: string;
  originalUrl: string;
  title: string | null;
  createdAt: Date;
  clicksCount: number;
}

interface DashboardProps {
  initialUrls: UrlItem[];
}

export function Dashboard({ initialUrls }: DashboardProps) {
  const [urlsList, setUrlsList] = useState<UrlItem[]>(initialUrls);
  const [originalUrl, setOriginalUrl] = useState("");
  const [customAlias, setCustomAlias] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"date" | "clicks">("date");
  
  // States for shortening actions
  const [isShortening, setIsShortening] = useState(false);
  const [shortenError, setShortenError] = useState<string | null>(null);
  const [latestShortened, setLatestShortened] = useState<UrlItem | null>(null);
  
  // State for copying
  const [copiedId, setCopiedId] = useState<number | string | null>(null);
  
  // States for analytics modal
  const [selectedUrlId, setSelectedUrlId] = useState<number | null>(null);
  const [isAnalyticsLoading, setIsAnalyticsLoading] = useState(false);
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);

  // States for QR code preview
  const [showQrForId, setShowQrForId] = useState<number | null>(null);

  // Transition for deletion
  const [isPending, startTransition] = useTransition();

  // Helper to copy text to clipboard
  const handleCopy = async (text: string, id: number | string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  // Shorten submit handler
  const handleShortenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!originalUrl) return;

    setIsShortening(true);
    setShortenError(null);
    setLatestShortened(null);

    const res = await shortenUrl({ originalUrl, customAlias });

    setIsShortening(false);

    if (res.success) {
      // Trigger canvas-confetti
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#00f2fe", "#9d50bb", "#ff007f"],
      });

      const newUrlItem = {
        ...res.data,
        createdAt: new Date(res.data.createdAt),
      };

      setUrlsList((prev) => [newUrlItem, ...prev]);
      setLatestShortened(newUrlItem);
      
      // Reset inputs
      setOriginalUrl("");
      setCustomAlias("");
    } else {
      setShortenError(res.error || "An error occurred");
    }
  };

  // Delete handler
  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this shortened link? All analytics data will be lost.")) {
      return;
    }

    startTransition(async () => {
      const res = await deleteUrl(id);
      if (res.success) {
        setUrlsList((prev) => prev.filter((item) => item.id !== id));
        if (selectedUrlId === id) {
          setAnalyticsData(null);
          setSelectedUrlId(null);
        }
      } else {
        alert(res.error || "Failed to delete link");
      }
    });
  };

  // View analytics handler
  const handleViewAnalytics = async (urlId: number) => {
    setSelectedUrlId(urlId);
    setIsAnalyticsLoading(true);
    setAnalyticsData(null);

    const data = await getUrlAnalytics(urlId);
    
    setIsAnalyticsLoading(false);
    if (data) {
      setAnalyticsData(data);
    } else {
      setShortenError("Failed to fetch analytics for this link.");
      setSelectedUrlId(null);
    }
  };

  // Filter and sort the URLs list
  const filteredUrls = urlsList
    .filter((url) => {
      const query = searchQuery.toLowerCase();
      return (
        url.originalUrl.toLowerCase().includes(query) ||
        url.shortCode.toLowerCase().includes(query) ||
        (url.title && url.title.toLowerCase().includes(query))
      );
    })
    .sort((a, b) => {
      if (sortBy === "clicks") {
        return b.clicksCount - a.clicksCount;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  // Calculate high-level summary statistics
  const totalClicksAllTime = urlsList.reduce((sum, item) => sum + item.clicksCount, 0);
  const activeLinksCount = urlsList.length;

  return (
    <div className="min-h-screen bg-grid-pattern bg-radial-gradient py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-10">
        
        {/* Header */}
        <header className="flex flex-col items-center text-center space-y-3 animate-fade-in-up">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-neon-cyan/20 bg-neon-cyan/5 text-neon-cyan text-xs font-semibold tracking-wider uppercase">
            <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            Vibe Coded Link Management
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">
            <span className="bg-gradient-to-r from-neon-cyan via-neon-purple to-neon-pink bg-clip-text text-transparent">
              LYNX
            </span>{" "}
            <span className="text-zinc-200">SHORTENER</span>
          </h1>
          <p className="text-zinc-400 max-w-xl text-sm sm:text-base">
            Generate clean aliases, capture instant visual QR templates, and watch your visitor insights grow in a beautiful real-time analytics dashboard.
          </p>
        </header>

        {/* Stats Strip */}
        <section className="grid grid-cols-2 md:grid-cols-3 gap-4 animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
          <div className="glass-panel rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs font-medium uppercase tracking-wider">Active Codes</p>
              <h3 className="text-2xl font-bold text-zinc-100 mt-1">{activeLinksCount}</h3>
            </div>
            <div className="p-3 rounded-xl bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/20">
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <div className="glass-panel rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs font-medium uppercase tracking-wider">Accumulated Clicks</p>
              <h3 className="text-2xl font-bold text-zinc-100 mt-1">{totalClicksAllTime}</h3>
            </div>
            <div className="p-3 rounded-xl bg-neon-purple/10 text-neon-purple border border-neon-purple/20">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="glass-panel col-span-2 md:col-span-1 rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs font-medium uppercase tracking-wider">Server Engine</p>
              <h3 className="text-2xl font-bold text-zinc-100 mt-1">Neon HTTP</h3>
            </div>
            <div className="p-3 rounded-xl bg-neon-pink/10 text-neon-pink border border-neon-pink/20">
              <Globe className="w-5 h-5" />
            </div>
          </div>
        </section>

        {/* Main Grid: Form + List & Analytics */}
        <main className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left / Column 1 & 2: Forms and Lists */}
          <div className="lg:col-span-2 space-y-8 animate-fade-in-up" style={{ animationDelay: "0.2s" }}>
            
            {/* Shortener Box */}
            <section className="glass-panel glass-panel-glow rounded-3xl p-6 sm:p-8 neon-glow-cyan">
              <h2 className="text-xl font-bold text-zinc-100 mb-6 flex items-center gap-2">
                <Link2 className="w-5 h-5 text-neon-cyan" />
                Shorten a New Destination URL
              </h2>
              
              <form onSubmit={handleShortenSubmit} className="space-y-5">
                <div className="space-y-2">
                  <label htmlFor="originalUrl" className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                    Destination URL
                  </label>
                  <input
                    id="originalUrl"
                    type="text"
                    required
                    placeholder="https://example.com/very/long/path/name"
                    value={originalUrl}
                    onChange={(e) => setOriginalUrl(e.target.value)}
                    className="w-full bg-zinc-950/60 border border-zinc-800 rounded-xl px-4 py-3 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label htmlFor="customAlias" className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                      Custom Alias <span className="text-zinc-600 font-normal">(Optional)</span>
                    </label>
                  </div>
                  <div className="flex">
                    <span className="inline-flex items-center px-4 rounded-l-xl border border-r-0 border-zinc-800 bg-zinc-900 text-zinc-500 text-xs sm:text-sm font-medium">
                      lynx/
                    </span>
                    <input
                      id="customAlias"
                      type="text"
                      placeholder="marketing-campaign"
                      value={customAlias}
                      onChange={(e) => setCustomAlias(e.target.value)}
                      className="flex-1 min-w-0 bg-zinc-950/60 border border-zinc-800 rounded-r-xl px-4 py-3 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan transition-all"
                    />
                  </div>
                </div>

                {shortenError && (
                  <div className="p-3.5 rounded-xl border border-red-500/20 bg-red-500/5 text-red-400 text-xs font-medium">
                    {shortenError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isShortening}
                  className="w-full relative overflow-hidden group py-3.5 px-5 rounded-xl bg-gradient-to-r from-neon-cyan via-neon-purple to-neon-pink font-semibold text-zinc-950 text-sm hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
                >
                  {isShortening ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-zinc-950" />
                      Registering with Neon DB...
                    </>
                  ) : (
                    <>
                      <Plus className="w-4.5 h-4.5 text-zinc-950 stroke-[3px]" />
                      Shorten Destination
                    </>
                  )}
                </button>
              </form>

              {/* Latest generated results box */}
              {latestShortened && (
                <div className="mt-8 p-6 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 animate-fade-in-up space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-400 tracking-wide uppercase flex items-center gap-1.5">
                      <Check className="w-4.5 h-4.5 stroke-[3]" /> Shortened Successfully!
                    </span>
                    <button 
                      onClick={() => setLatestShortened(null)}
                      className="text-zinc-500 hover:text-zinc-300"
                    >
                      <X className="w-4.5 h-4.5" />
                    </button>
                  </div>
                  
                  <div className="space-y-1">
                    <span className="text-zinc-500 text-[10px] font-bold uppercase tracking-wider">Page Title</span>
                    <p className="text-zinc-200 text-sm font-semibold truncate">{latestShortened.title || "No title available"}</p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <div className="flex-1 bg-zinc-950/80 border border-zinc-800 rounded-xl px-4 py-3 flex items-center justify-between overflow-hidden">
                      <span className="text-neon-cyan font-mono text-sm truncate select-all">
                        {`${window.location.origin}/${latestShortened.shortCode}`}
                      </span>
                      <button
                        onClick={() => handleCopy(`${window.location.origin}/${latestShortened.shortCode}`, "latest")}
                        className="text-zinc-400 hover:text-zinc-100 p-1.5 rounded-lg hover:bg-zinc-900 transition-all ml-2"
                      >
                        {copiedId === "latest" ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>

                    <button
                      onClick={() => setShowQrForId(showQrForId === latestShortened.id ? null : latestShortened.id)}
                      className="py-3 px-4 rounded-xl border border-zinc-800 hover:border-zinc-700 bg-zinc-900/40 text-zinc-300 hover:text-zinc-100 transition-all text-sm flex items-center justify-center gap-2"
                    >
                      <QrCode className="w-4.5 h-4.5 text-neon-purple" />
                      {showQrForId === latestShortened.id ? "Hide QR" : "View QR"}
                    </button>
                  </div>

                  {showQrForId === latestShortened.id && (
                    <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-white/5 border border-zinc-800 animate-fade-in-up">
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(`${window.location.origin}/${latestShortened.shortCode}`)}&color=09090b`}
                        alt="QR Code"
                        className="w-36 h-36 bg-white p-2 rounded-lg"
                      />
                      <p className="text-zinc-500 text-[10px] mt-2 font-medium">Scan to visit dynamic short link</p>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* List & Search */}
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-zinc-200">Shortened Links Dashboard</h2>
                
                <div className="flex items-center gap-3">
                  {/* Sort Controls */}
                  <div className="flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5 text-xs">
                    <button
                      onClick={() => setSortBy("date")}
                      className={`px-3 py-1.5 rounded-md font-medium transition-all ${
                        sortBy === "date" ? "bg-zinc-800 text-zinc-100" : "text-zinc-500 hover:text-zinc-300"
                      }`}
                    >
                      Recent
                    </button>
                    <button
                      onClick={() => setSortBy("clicks")}
                      className={`px-3 py-1.5 rounded-md font-medium transition-all ${
                        sortBy === "clicks" ? "bg-zinc-800 text-zinc-100" : "text-zinc-500 hover:text-zinc-300"
                      }`}
                    >
                      Popular
                    </button>
                  </div>
                </div>
              </div>

              {/* Search Bar */}
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type="text"
                  placeholder="Search short codes, page titles, or original URLs..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-zinc-900/40 border border-zinc-800/80 rounded-xl pl-11 pr-4 py-3 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan/30 transition-all"
                />
              </div>

              {/* List Cards */}
              <div className="space-y-4">
                {filteredUrls.length === 0 ? (
                  <div className="glass-panel rounded-2xl p-10 text-center text-zinc-500 text-sm">
                    No links found. Pre-populate by shortening a URL above.
                  </div>
                ) : (
                  filteredUrls.map((item) => {
                    const shortUrl = `${window.location.origin}/${item.shortCode}`;
                    
                    return (
                      <div
                        key={item.id}
                        className={`glass-panel rounded-2xl p-5 border border-zinc-800/60 hover:border-zinc-700/80 transition-all group relative overflow-hidden ${
                          selectedUrlId === item.id ? "ring-1 ring-neon-purple bg-zinc-900/30" : ""
                        }`}
                      >
                        {/* Custom visual side-indicator */}
                        <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-gradient-to-b from-neon-cyan to-neon-purple opacity-0 group-hover:opacity-100 transition-opacity" />

                        <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                          
                          {/* Left: favicon and titles */}
                          <div className="flex gap-4 items-start flex-1 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center shrink-0 overflow-hidden">
                              <img
                                src={`https://www.google.com/s2/favicons?sz=64&domain=${new URL(item.originalUrl).hostname}`}
                                alt="favicon"
                                className="w-5.5 h-5.5 object-contain fallback-icon"
                                onError={(e) => {
                                  // Fallback to simple icon if favicon fetch fails
                                  e.currentTarget.style.display = "none";
                                }}
                              />
                            </div>
                            <div className="space-y-1 min-w-0">
                              <h4 className="font-semibold text-zinc-200 text-sm sm:text-base leading-tight truncate">
                                {item.title || new URL(item.originalUrl).hostname}
                              </h4>
                              
                              <p className="text-xs text-zinc-500 truncate max-w-sm sm:max-w-md">
                                {item.originalUrl}
                              </p>

                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1.5">
                                <a
                                  href={shortUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs font-mono font-bold text-neon-cyan hover:underline flex items-center gap-1 shrink-0"
                                >
                                  {item.shortCode}
                                  <ExternalLink className="w-3 h-3 text-neon-cyan" />
                                </a>
                                <span className="text-[10px] text-zinc-600 font-semibold">•</span>
                                <span className="text-[10px] text-zinc-500 flex items-center gap-1 shrink-0">
                                  <Calendar className="w-3 h-3" />
                                  {new Date(item.createdAt).toLocaleDateString()}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Right: clicks and action list */}
                          <div className="flex items-center gap-2 self-end sm:self-center shrink-0 w-full sm:w-auto justify-between sm:justify-start">
                            {/* Click count */}
                            <div className="px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-center min-w-[64px]">
                              <span className="block text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Clicks</span>
                              <span className="text-xs sm:text-sm font-bold text-zinc-200">{item.clicksCount}</span>
                            </div>

                            {/* Actions button strip */}
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => handleCopy(shortUrl, item.id)}
                                className="p-2 rounded-xl border border-zinc-800/80 bg-zinc-900/20 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition-all"
                                title="Copy Shortened URL"
                              >
                                {copiedId === item.id ? (
                                  <Check className="w-4 h-4 text-emerald-400" />
                                ) : (
                                  <Copy className="w-4 h-4" />
                                )}
                              </button>

                              <button
                                onClick={() => setShowQrForId(showQrForId === item.id ? null : item.id)}
                                className={`p-2 rounded-xl border border-zinc-800/80 transition-all ${
                                  showQrForId === item.id 
                                    ? "bg-neon-purple/15 border-neon-purple/35 text-neon-purple"
                                    : "bg-zinc-900/20 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200"
                                }`}
                                title="Toggle QR Code"
                              >
                                <QrCode className="w-4 h-4" />
                              </button>

                              <button
                                onClick={() => handleViewAnalytics(item.id)}
                                className={`p-2 rounded-xl border border-zinc-800/80 transition-all ${
                                  selectedUrlId === item.id
                                    ? "bg-neon-cyan/15 border-neon-cyan/35 text-neon-cyan"
                                    : "bg-zinc-900/20 hover:bg-zinc-800 text-zinc-400 hover:text-neon-cyan"
                                }`}
                                title="View Traffic Analytics"
                              >
                                <BarChart3 className="w-4 h-4" />
                              </button>

                              <button
                                onClick={() => handleDelete(item.id)}
                                disabled={isPending}
                                className="p-2 rounded-xl border border-zinc-800/80 bg-zinc-900/20 hover:bg-red-500/10 hover:border-red-500/30 text-zinc-500 hover:text-red-400 transition-all disabled:opacity-50"
                                title="Delete link"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* QR Code toggle reveal */}
                        {showQrForId === item.id && (
                          <div className="mt-4 p-4 border-t border-zinc-800 flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in-up">
                            <img
                              src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(shortUrl)}&color=09090b`}
                              alt="QR Code"
                              className="w-28 h-28 bg-white p-1.5 rounded-lg shrink-0"
                            />
                            <div className="text-center sm:text-left space-y-1">
                              <h5 className="text-xs font-semibold text-zinc-300">Scan & Visit Link</h5>
                              <p className="text-[10px] text-zinc-500 max-w-[200px]">
                                Visual code works on all camera applications. Perfect for newsletters or custom campaigns.
                              </p>
                              <a 
                                href={`https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(shortUrl)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[10px] text-neon-purple hover:underline font-semibold flex items-center justify-center sm:justify-start gap-0.5 mt-1"
                              >
                                Download HD Code <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          </div>

          {/* Right / Column 3: Sticky Real-time Analytics Board */}
          <div className="lg:col-span-1">
            <aside className="glass-panel rounded-3xl p-6 border border-zinc-800 neon-glow-purple lg:sticky lg:top-8 min-h-[450px]">
              {!selectedUrlId ? (
                <div className="h-[400px] flex flex-col items-center justify-center text-center space-y-4 p-4">
                  <div className="w-14 h-14 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-500 animate-pulse">
                    <BarChart3 className="w-6 h-6 text-neon-purple" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-bold text-zinc-300 text-sm sm:text-base">No Link Selected</h4>
                    <p className="text-xs text-zinc-500 max-w-[220px] mx-auto">
                      Click the analytics chart icon (<BarChart3 className="w-3 h-3 inline mx-0.5" />) on any list card to load historical logs.
                    </p>
                  </div>
                </div>
              ) : isAnalyticsLoading ? (
                <div className="h-[400px] flex flex-col items-center justify-center text-center space-y-3">
                  <RefreshCw className="w-8 h-8 text-neon-purple animate-spin" />
                  <p className="text-xs text-zinc-500">Querying Postgres metrics logs...</p>
                </div>
              ) : analyticsData ? (
                <div className="space-y-6 animate-fade-in-up">
                  
                  {/* Header Title */}
                  <div className="flex items-start justify-between gap-4 pb-4 border-b border-zinc-800/80">
                    <div className="min-w-0 space-y-1">
                      <span className="text-[10px] font-bold tracking-wider text-neon-purple uppercase">Active Analytics Report</span>
                      <h4 className="font-bold text-zinc-200 text-sm truncate leading-tight">
                        {analyticsData.urlInfo.title || "Selected Destination"}
                      </h4>
                      <p className="text-[10px] font-mono text-zinc-500 truncate">
                        lynx/{analyticsData.urlInfo.shortCode}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedUrlId(null);
                        setAnalyticsData(null);
                      }}
                      className="text-zinc-500 hover:text-zinc-300 p-1 hover:bg-zinc-800 rounded-lg"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Summary clicks badge */}
                  <div className="flex items-center justify-between p-3.5 rounded-xl bg-zinc-950 border border-zinc-800">
                    <div>
                      <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Total Traffic</p>
                      <h5 className="text-xl font-bold text-zinc-100">{analyticsData.urlInfo.clicksCount} clicks</h5>
                    </div>
                    <div className="px-2 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold flex items-center gap-1">
                      <TrendingUp className="w-3.5 h-3.5" /> Live
                    </div>
                  </div>

                  {/* Traffic over time (last 7 logs) */}
                  {analyticsData.clicksOverTime.length > 0 && (
                    <div className="space-y-3">
                      <h5 className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                        <TrendingUp className="w-3.5 h-3.5 text-neon-purple" /> Traffic Velocity
                      </h5>
                      <div className="h-28 flex items-end justify-between gap-2 bg-zinc-950/60 border border-zinc-800/50 rounded-xl p-4 pt-6">
                        {analyticsData.clicksOverTime.map((d, index) => {
                          const maxCount = Math.max(...analyticsData.clicksOverTime.map((o) => o.count), 1);
                          const heightPct = (d.count / maxCount) * 100;
                          const formattedDate = new Date(d.date).toLocaleDateString(undefined, { month: "short", day: "numeric" });
                          
                          return (
                            <div key={d.date} className="flex-1 flex flex-col items-center gap-1.5 h-full group/bar relative">
                              {/* Tooltip */}
                              <div className="absolute bottom-full mb-1 bg-zinc-800 border border-zinc-700 text-zinc-100 text-[10px] px-2 py-0.5 rounded shadow opacity-0 group-hover/bar:opacity-100 transition-opacity z-10 pointer-events-none whitespace-nowrap">
                                {d.count} click{d.count > 1 ? "s" : ""}
                              </div>
                              <div className="w-full bg-zinc-900 rounded-t-sm h-full flex items-end overflow-hidden">
                                <div 
                                  className="w-full bg-gradient-to-t from-neon-purple to-neon-cyan rounded-t-sm transition-all duration-500" 
                                  style={{ height: `${heightPct}%` }}
                                />
                              </div>
                              <span className="text-[9px] text-zinc-600 font-bold shrink-0">
                                {formattedDate}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Breakdown sections */}
                  <div className="space-y-5">
                    
                    {/* Referrers */}
                    <div className="space-y-2.5">
                      <h5 className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-neon-cyan" /> Top Channels
                      </h5>
                      <div className="space-y-2.5 bg-zinc-950/30 p-3.5 rounded-xl border border-zinc-900">
                        {analyticsData.referrers.length === 0 ? (
                          <p className="text-zinc-600 text-[10px] py-1 text-center">No channel statistics yet.</p>
                        ) : (
                          analyticsData.referrers.slice(0, 4).map((ref) => {
                            const percent = analyticsData.urlInfo.clicksCount > 0 
                              ? (ref.count / analyticsData.urlInfo.clicksCount) * 100 
                              : 0;
                            return (
                              <div key={ref.name} className="space-y-1">
                                <div className="flex justify-between text-xs">
                                  <span className="text-zinc-400 font-medium">{ref.name}</span>
                                  <span className="text-zinc-500 font-semibold">{ref.count} ({Math.round(percent)}%)</span>
                                </div>
                                <div className="w-full bg-zinc-900 rounded-full h-1.5 overflow-hidden">
                                  <div className="bg-neon-cyan h-full rounded-full" style={{ width: `${percent}%` }} />
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {/* Devices */}
                    <div className="space-y-2.5">
                      <h5 className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Monitor className="w-3.5 h-3.5 text-neon-pink" /> Device Distribution
                      </h5>
                      <div className="space-y-2.5 bg-zinc-950/30 p-3.5 rounded-xl border border-zinc-900">
                        {analyticsData.devices.length === 0 ? (
                          <p className="text-zinc-600 text-[10px] py-1 text-center">No device statistics yet.</p>
                        ) : (
                          analyticsData.devices.slice(0, 3).map((dev) => {
                            const percent = analyticsData.urlInfo.clicksCount > 0 
                              ? (dev.count / analyticsData.urlInfo.clicksCount) * 100 
                              : 0;
                            return (
                              <div key={dev.name} className="space-y-1">
                                <div className="flex justify-between text-xs">
                                  <span className="text-zinc-400 font-medium">{dev.name}</span>
                                  <span className="text-zinc-500 font-semibold">{dev.count} ({Math.round(percent)}%)</span>
                                </div>
                                <div className="w-full bg-zinc-900 rounded-full h-1.5 overflow-hidden">
                                  <div className="bg-neon-pink h-full rounded-full" style={{ width: `${percent}%` }} />
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {/* Geography & Browsers small grid */}
                    <div className="grid grid-cols-2 gap-3.5">
                      <div className="p-3 bg-zinc-950/50 border border-zinc-900 rounded-xl space-y-1.5">
                        <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider block">Top Origin</span>
                        <div className="flex items-center gap-1.5">
                          <Globe className="w-3.5 h-3.5 text-zinc-400" />
                          <span className="text-xs font-bold text-zinc-200 truncate">
                            {analyticsData.countries[0]?.name || "Unknown"}
                          </span>
                        </div>
                      </div>
                      <div className="p-3 bg-zinc-950/50 border border-zinc-900 rounded-xl space-y-1.5">
                        <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider block">Top Browser</span>
                        <div className="flex items-center gap-1.5">
                          <Monitor className="w-3.5 h-3.5 text-zinc-400" />
                          <span className="text-xs font-bold text-zinc-200 truncate">
                            {analyticsData.browsers[0]?.name || "Unknown"}
                          </span>
                        </div>
                      </div>
                    </div>

                  </div>

                </div>
              ) : null}
            </aside>
          </div>

        </main>

        {/* Footer */}
        <footer className="pt-8 border-t border-zinc-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-600 font-medium">
          <p>© {new Date().getFullYear()} Lynx Inc. Built with Next.js App Router, Tailwind v4, Drizzle, and Neon Postgres.</p>
          <div className="flex gap-4">
            <a href="https://neon.tech" target="_blank" rel="noopener noreferrer" className="hover:text-zinc-400 transition-colors">Neon Database</a>
            <span>•</span>
            <a href="https://orm.drizzle.team" target="_blank" rel="noopener noreferrer" className="hover:text-zinc-400 transition-colors">Drizzle ORM</a>
          </div>
        </footer>
        
      </div>
    </div>
  );
}
