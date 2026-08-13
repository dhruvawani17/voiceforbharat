'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  PhoneCall,
  CheckCircle2,
  XCircle,
  TrendingUp,
  RefreshCw,
  Search,
  Filter,
  ShieldCheck,
  Zap,
  Activity,
  AlertTriangle,
  Clock,
  Smartphone,
  Phone,
  BarChart3,
  Flame,
} from 'lucide-react';

interface CallRecord {
  call_id: string;
  room_name: string;
  caller_id: string;
  channel: string;
  status: 'SUCCESS' | 'FAILED' | 'IN_PROGRESS';
  failure_category?: string;
  success_outcome?: string;
  duration_seconds: number;
  started_at: string;
  ended_at?: string;
  summary: string;
  tools_used: string[];
  notes?: string;
}

interface AnalyticsData {
  total_calls: number;
  successful_calls: number;
  failed_calls: number;
  in_progress_calls: number;
  success_rate: number;
  failure_categories: Record<string, number>;
  success_outcomes: Record<string, number>;
  channels_breakdown: Record<string, number>;
  recent_calls: CallRecord[];
  definition_of_success?: string;
}

export function AnalyticsDashboard() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  
  const [channelFilter, setChannelFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [simulating, setSimulating] = useState(false);

  const fetchAnalytics = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const params = new URLSearchParams();
      if (channelFilter !== 'All') params.append('channel', channelFilter);
      if (statusFilter !== 'All') params.append('status', statusFilter);
      if (searchQuery.trim()) params.append('search', searchQuery.trim());

      const res = await fetch(`/api/analytics?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setData(json);
      }
    } catch (err) {
      console.error('Failed to fetch analytics:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [channelFilter, statusFilter, searchQuery]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  // Auto-refresh interval every 5 seconds
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      fetchAnalytics();
    }, 5000);
    return () => clearInterval(interval);
  }, [autoRefresh, fetchAnalytics]);

  const handleSimulateCall = async (outcomeType: 'SCHEME' | 'RATES' = 'SCHEME') => {
    setSimulating(true);
    try {
      const payload =
        outcomeType === 'SCHEME'
          ? {
              status: 'SUCCESS',
              channel: 'Browser',
              success_outcome: 'SCHEME_CHECK_COMPLETED',
              summary: 'Caller requested PM Mudra Scheme details and verified eligibility successfully.',
              duration: 48,
              tools_used: ['check_scheme_eligibility', 'save_caller_info'],
              caller_id: 'Anonymized Browser Caller',
            }
          : {
              status: 'SUCCESS',
              channel: 'Browser',
              success_outcome: 'RATES_INFO_PROVIDED',
              summary: 'Caller inquired about live FD interest rates and Mudra loan interest terms.',
              duration: 35,
              tools_used: ['fetch_live_financial_rates'],
              caller_id: 'Anonymized Browser Caller',
            };

      await fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      await fetchAnalytics(true);
    } catch (err) {
      console.error('Simulation error:', err);
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-6 space-y-6 text-foreground">
      {/* Header & Title Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card/70 backdrop-blur-md p-6 rounded-2xl border border-border/60 shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
              <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              Day 8 Objective
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <Flame className="w-3 h-3 text-orange-500" />
              Murf Falcon TTS Accelerated
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-foreground via-foreground/90 to-foreground/70 bg-clip-text text-transparent">
            FinSaathi Call Analytics Dashboard
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time telemetry, outcome tracking, and success metrics for browser & SIP voice calls.
          </p>
        </div>

        {/* Refresh & Controls */}
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer text-muted-foreground hover:text-foreground transition">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded border-gray-300 text-primary focus:ring-primary h-4 w-4"
            />
            Auto-refresh (5s)
          </label>

          <button
            onClick={() => fetchAnalytics(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-secondary hover:bg-secondary/80 text-secondary-foreground border border-border shadow-sm transition disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Definition of Success & PII Scrubbing Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent p-4 rounded-xl border border-emerald-500/20 flex items-start gap-3">
          <div className="p-2 bg-emerald-500/20 rounded-lg text-emerald-600 dark:text-emerald-400 mt-0.5">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
              Definition of Call Success (Step 1)
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
              A call is tagged <strong className="text-emerald-500">SUCCESSFUL</strong> when the caller completes a scheme eligibility check, live interest rates lookup, creates an escalation request, registers an opt-out, or saves profile memory.
              A call is tagged <strong className="text-rose-500">FAILED</strong> if disconnected prematurely before completing a task or if an answering machine is detected.
            </p>
          </div>
        </div>

        <div className="bg-gradient-to-r from-blue-500/10 via-indigo-500/5 to-transparent p-4 rounded-xl border border-blue-500/20 flex items-start gap-3">
          <div className="p-2 bg-blue-500/20 rounded-lg text-blue-600 dark:text-blue-400 mt-0.5">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-blue-600 dark:text-blue-400">
              Caller Privacy (Step 6)
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
              Automatic regex PII scrubbing sanitizes card numbers, account details, passwords, PINs, and sensitive information before storage. Phone numbers are masked for privacy.
            </p>
          </div>
        </div>
      </div>

      {/* TOP METRICS GRID (Step 3 Requirement) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Total Calls */}
        <div className="bg-card p-5 rounded-2xl border border-border shadow-md relative overflow-hidden group hover:border-primary/40 transition">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition text-primary">
            <PhoneCall className="w-16 h-16" />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Total Calls
            </span>
            <div className="p-2 bg-primary/10 rounded-xl text-primary">
              <PhoneCall className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black tracking-tight text-foreground">
              {loading ? '...' : data?.total_calls ?? 0}
            </span>
            <span className="text-xs text-muted-foreground font-medium">all channels</span>
          </div>
        </div>

        {/* Metric 2: Successful Calls */}
        <div className="bg-card p-5 rounded-2xl border border-emerald-500/20 shadow-md relative overflow-hidden group hover:border-emerald-500/40 transition">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition text-emerald-500">
            <CheckCircle2 className="w-16 h-16" />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Successful Calls
            </span>
            <div className="p-2 bg-emerald-500/10 rounded-xl text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black tracking-tight text-emerald-600 dark:text-emerald-400">
              {loading ? '...' : data?.successful_calls ?? 0}
            </span>
            <span className="text-xs text-emerald-600/70 dark:text-emerald-400/70 font-medium">task completed</span>
          </div>
        </div>

        {/* Metric 3: Failed Calls */}
        <div className="bg-card p-5 rounded-2xl border border-rose-500/20 shadow-md relative overflow-hidden group hover:border-rose-500/40 transition">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition text-rose-500">
            <XCircle className="w-16 h-16" />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
              Failed Calls
            </span>
            <div className="p-2 bg-rose-500/10 rounded-xl text-rose-600 dark:text-rose-400">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black tracking-tight text-rose-600 dark:text-rose-400">
              {loading ? '...' : data?.failed_calls ?? 0}
            </span>
            <span className="text-xs text-rose-600/70 dark:text-rose-400/70 font-medium">incomplete / hangup</span>
          </div>
        </div>

        {/* Metric 4: Success Rate % */}
        <div className="bg-card p-5 rounded-2xl border border-indigo-500/20 shadow-md relative overflow-hidden group hover:border-indigo-500/40 transition">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition text-indigo-500">
            <TrendingUp className="w-16 h-16" />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Success Rate
            </span>
            <div className="p-2 bg-indigo-500/10 rounded-xl text-indigo-600 dark:text-indigo-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black tracking-tight text-indigo-600 dark:text-indigo-400">
              {loading ? '...' : `${data?.success_rate ?? 0}%`}
            </span>
            <span className="text-xs text-indigo-600/70 dark:text-indigo-400/70 font-medium">completion %</span>
          </div>
        </div>
      </div>

      {/* QUICK SIMULATION / TEST BUTTONS */}
      <div className="bg-card/50 p-4 rounded-xl border border-border flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-primary animate-pulse" />
          <span className="text-xs font-semibold text-foreground">Quick Test Controls (Step 5):</span>
          <span className="text-xs text-muted-foreground hidden md:inline">Simulate calls to verify real-time dashboard updates</span>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            onClick={() => handleSimulateCall('SCHEME')}
            disabled={simulating}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md transition disabled:opacity-50"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Test Scheme Call (+1)
          </button>
          <button
            onClick={() => handleSimulateCall('RATES')}
            disabled={simulating}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md transition disabled:opacity-50"
          >
            <Zap className="w-3.5 h-3.5" />
            Test Live Rates Call (+1)
          </button>
        </div>
      </div>

      {/* CATEGORY BREAKDOWNS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Success Outcomes Breakdown */}
        <div className="bg-card p-5 rounded-2xl border border-border shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-border">
            <BarChart3 className="w-4 h-4 text-emerald-500" />
            <h3 className="text-sm font-bold">Success Outcomes Breakdown</h3>
          </div>

          {!data || Object.keys(data.success_outcomes || {}).length === 0 ? (
            <p className="text-xs text-muted-foreground italic py-4 text-center">
              No successful calls recorded yet. Initiate a call or run a test above.
            </p>
          ) : (
            <div className="space-y-3">
              {Object.entries(data.success_outcomes).map(([outcome, count]) => (
                <div key={outcome} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-foreground/90">{outcome.replace(/_/g, ' ')}</span>
                    <span className="font-bold text-emerald-500">{count} call(s)</span>
                  </div>
                  <div className="w-full bg-secondary rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, (count / (data.successful_calls || 1)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Failure Categories Breakdown */}
        <div className="bg-card p-5 rounded-2xl border border-border shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-border">
            <AlertTriangle className="w-4 h-4 text-rose-500" />
            <h3 className="text-sm font-bold">Failure Types Breakdown</h3>
          </div>

          {!data || Object.keys(data.failure_categories || {}).length === 0 ? (
            <p className="text-xs text-muted-foreground italic py-4 text-center">
              No failed calls recorded yet.
            </p>
          ) : (
            <div className="space-y-3">
              {Object.entries(data.failure_categories).map(([category, count]) => (
                <div key={category} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-foreground/90">{category.replace(/_/g, ' ')}</span>
                    <span className="font-bold text-rose-500">{count} call(s)</span>
                  </div>
                  <div className="w-full bg-secondary rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-rose-500 h-2 rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, (count / (data.failed_calls || 1)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* CALL HISTORY TABLE SECTION */}
      <div className="bg-card rounded-2xl border border-border shadow-lg overflow-hidden space-y-4 p-5">
        {/* Table Header Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pb-2 border-b border-border">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" />
            <h3 className="text-base font-bold">Recent Call Logs</h3>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative flex-1 sm:w-56">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search call ID or summary..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-secondary/50 pl-8 pr-3 py-1.5 rounded-xl text-xs border border-border focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            {/* Channel filter */}
            <div className="flex items-center gap-1 bg-secondary/50 p-1 rounded-xl border border-border text-xs">
              <Filter className="w-3 h-3 text-muted-foreground ml-1.5" />
              {['All', 'Browser', 'SIP', 'Outbound'].map((ch) => (
                <button
                  key={ch}
                  onClick={() => setChannelFilter(ch)}
                  className={`px-2.5 py-1 rounded-lg font-medium transition ${
                    channelFilter === ch
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {ch}
                </button>
              ))}
            </div>

            {/* Status filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-secondary/50 px-3 py-1.5 rounded-xl border border-border text-xs font-medium focus:outline-none"
            >
              <option value="All">All Statuses</option>
              <option value="SUCCESS">Success Only</option>
              <option value="FAILED">Failed Only</option>
              <option value="IN_PROGRESS">In Progress</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border/60 bg-muted/30 text-muted-foreground font-semibold">
                <th className="py-3 px-4">Call ID / Time</th>
                <th className="py-3 px-4">Channel</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Outcome / Category</th>
                <th className="py-3 px-4">Duration</th>
                <th className="py-3 px-4">Tools & Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground italic">
                    Loading telemetry data...
                  </td>
                </tr>
              ) : !data || data.recent_calls.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground italic">
                    No call logs match your current filters. Make a call or simulate one above.
                  </td>
                </tr>
              ) : (
                data.recent_calls.map((call) => (
                  <tr key={call.call_id} className="hover:bg-muted/20 transition">
                    {/* Call ID & Time */}
                    <td className="py-3 px-4 font-mono text-[11px] whitespace-nowrap">
                      <div className="font-semibold text-foreground">{call.call_id}</div>
                      <div className="text-[10px] text-muted-foreground">
                        {new Date(call.started_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </div>
                    </td>

                    {/* Channel */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-secondary text-secondary-foreground border border-border">
                        {call.channel === 'SIP' ? (
                          <Phone className="w-3 h-3 text-indigo-500" />
                        ) : call.channel === 'Outbound' ? (
                          <Smartphone className="w-3 h-3 text-amber-500" />
                        ) : (
                          <PhoneCall className="w-3 h-3 text-sky-500" />
                        )}
                        {call.channel}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      {call.status === 'SUCCESS' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                          <CheckCircle2 className="w-3 h-3" />
                          SUCCESS
                        </span>
                      ) : call.status === 'FAILED' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                          <XCircle className="w-3 h-3" />
                          FAILED
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20 animate-pulse">
                          <Activity className="w-3 h-3" />
                          IN PROGRESS
                        </span>
                      )}
                    </td>

                    {/* Outcome / Category */}
                    <td className="py-3 px-4 text-muted-foreground whitespace-nowrap">
                      {call.status === 'SUCCESS' ? (
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                          {(call.success_outcome || 'Completed').replace(/_/g, ' ')}
                        </span>
                      ) : call.status === 'FAILED' ? (
                        <span className="font-semibold text-rose-600 dark:text-rose-400">
                          {(call.failure_category || 'User Hangup').replace(/_/g, ' ')}
                        </span>
                      ) : (
                        <span>Active Call Leg</span>
                      )}
                    </td>

                    {/* Duration */}
                    <td className="py-3 px-4 font-mono whitespace-nowrap text-muted-foreground">
                      {call.duration_seconds > 0 ? `${call.duration_seconds}s` : 'Active'}
                    </td>

                    {/* Tools & Summary */}
                    <td className="py-3 px-4">
                      <div className="space-y-1">
                        {call.tools_used && call.tools_used.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {call.tools_used.map((t, idx) => (
                              <span
                                key={idx}
                                className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-primary/10 text-primary border border-primary/20"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                        <p className="text-muted-foreground text-[11px] line-clamp-1 max-w-md">
                          {call.summary || 'Standard caller session.'}
                        </p>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
