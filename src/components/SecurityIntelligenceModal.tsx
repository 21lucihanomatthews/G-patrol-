import React, { useState, useEffect } from 'react';
import { X, Shield, TrendingUp, DollarSign, Zap, Lock, Award, Clock, Activity, CheckCircle2, AlertTriangle, BarChart3, Newspaper, ExternalLink, Radio, Globe, Loader2 } from 'lucide-react';
import { isProUser, PRO_PRICE_TEXT } from '../lib/subscription';
import { playClickSound } from '../lib/audio';
import { getAppSettings, AppSettings } from '../lib/settings';

interface SecurityIntelligenceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenUpgradeModal?: (reason?: string) => void;
}

interface SecurityNewsItem {
  id: string;
  title: string;
  source: string;
  timeAgo: string;
  category: string;
  summary: string;
  url: string;
}

export function SecurityIntelligenceModal({ isOpen, onClose, onOpenUpgradeModal }: SecurityIntelligenceModalProps) {
  const [isPro, setIsPro] = useState<boolean>(() => isProUser());
  const [settings, setSettings] = useState<AppSettings>(() => getAppSettings());
  const [newsList, setNewsList] = useState<SecurityNewsItem[]>([]);
  const [loadingNews, setLoadingNews] = useState<boolean>(true);

  useEffect(() => {
    const handleStatusChange = () => {
      setIsPro(isProUser());
    };
    const handleSettingsChange = () => {
      setSettings(getAppSettings());
    };
    window.addEventListener('subscription_status_changed', handleStatusChange);
    window.addEventListener('app_settings_changed', handleSettingsChange);
    return () => {
      window.removeEventListener('subscription_status_changed', handleStatusChange);
      window.removeEventListener('app_settings_changed', handleSettingsChange);
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      setLoadingNews(true);
      fetch(`/api/security-news?country=${encodeURIComponent(settings.country)}`)
        .then(res => res.json())
        .then(data => {
          if (data && data.items) {
            setNewsList(data.items);
          }
        })
        .catch(err => {
          console.error('Failed to fetch security news', err);
        })
        .finally(() => {
          setLoadingNews(false);
        });
    }
  }, [isOpen, settings.country]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 z-50 animate-fade-in">
      <div className="bg-white rounded-2xl max-w-xl w-full p-5 shadow-2xl border border-neutral-200 relative space-y-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-neutral-900 text-white rounded-xl shadow-xs">
              <BarChart3 className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-sm font-black text-neutral-900">Security Industry News & Intelligence</h3>
                <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200">
                  {isPro ? 'PRO UNLOCKED' : 'PRO SUBSCRIBER FEATURE'}
                </span>
              </div>
              <p className="text-[11px] text-neutral-500">
                Viewing live updates for <span className="font-bold text-neutral-800">{settings.country}</span> ({settings.currency})
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              playClickSound();
              onClose();
            }}
            className="p-1.5 text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 rounded-xl transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Pro Banner Callout if not Pro */}
        {!isPro && (
          <div className="bg-gradient-to-r from-neutral-900 to-amber-950 text-white p-3.5 rounded-xl border border-neutral-800 flex items-center justify-between gap-3 shadow-sm">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1 text-amber-400 text-xs font-black">
                <Zap className="w-3.5 h-3.5 fill-amber-400" />
                <span>Unlock Full Industry Intelligence Feed</span>
              </div>
              <p className="text-[11px] text-neutral-300">
                Get unlimited access to real-time security industry news and regional compliance feeds for {PRO_PRICE_TEXT}.
              </p>
            </div>
            <button
              onClick={() => {
                playClickSound();
                onClose();
                if (onOpenUpgradeModal) {
                  onOpenUpgradeModal('Unlock Security Rate & Salary Intelligence Suite with Pro Access!');
                }
              }}
              className="bg-amber-400 hover:bg-amber-300 text-neutral-950 text-xs font-extrabold px-3 py-2 rounded-xl shrink-0 transition-colors shadow-xs"
            >
              Upgrade
            </button>
          </div>
        )}

        {/* Content Section */}
        <div className="space-y-4">
          {/* Region Indicator Banner */}
          <div className="bg-amber-50 border border-amber-200 p-2.5 rounded-xl flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-amber-700" />
              <span className="font-bold text-amber-900">Active Region: {settings.country}</span>
            </div>
            <span className="text-[10px] text-amber-800 font-semibold">Currency: {settings.currency}</span>
          </div>

          {/* LATEST SECURITY INDUSTRY NEWS SECTION */}
          <div className="bg-neutral-50 p-3.5 rounded-xl border border-neutral-200 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-neutral-900 flex items-center gap-1.5">
                <Newspaper className="w-3.5 h-3.5 text-amber-600" />
                <span>Latest Security Industry News ({settings.country})</span>
              </h4>
              <span className="text-[9px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                <Radio className="w-2.5 h-2.5 animate-pulse" />
                <span>Live Feed</span>
              </span>
            </div>

            {loadingNews ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-neutral-500">
                <Loader2 className="w-6 h-6 animate-spin text-amber-600" />
                <span className="text-xs font-medium">Fetching real-time security industry reports...</span>
              </div>
            ) : newsList.length === 0 ? (
              <div className="py-8 text-center text-xs text-neutral-500">
                No recent news reports found for {settings.country}. Please check back later.
              </div>
            ) : (
              <div className="space-y-2.5">
                {newsList.map((news) => (
                  <div key={news.id} className="bg-white p-3 rounded-xl border border-neutral-200/95 hover:border-amber-400 transition-all space-y-1.5 shadow-2xs">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-extrabold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">{news.category}</span>
                      <span className="text-neutral-400 font-medium">{news.timeAgo} • {news.source}</span>
                    </div>
                    <h5 className="text-xs font-bold text-neutral-900 leading-snug">{news.title}</h5>
                    <p className="text-[11px] text-neutral-600 line-clamp-2">{news.summary}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] text-neutral-500 italic">Official Source: {news.source}</span>
                      <a
                        href={news.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] font-extrabold text-amber-700 hover:text-amber-900 bg-amber-50 hover:bg-amber-100 px-2.5 py-1 rounded-lg border border-amber-200 flex items-center gap-1.5 transition-colors"
                        onClick={() => playClickSound()}
                      >
                        <span>Read Full Report Online at Main Source</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Close */}
        <div className="pt-2 flex justify-end">
          <button
            onClick={() => {
              playClickSound();
              onClose();
            }}
            className="w-full py-2.5 bg-neutral-900 hover:bg-neutral-800 text-white font-bold rounded-xl text-xs transition-colors shadow-sm"
          >
            Close Security Intelligence
          </button>
        </div>
      </div>
    </div>
  );
}
