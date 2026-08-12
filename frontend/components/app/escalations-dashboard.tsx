'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldAlert,
  UserCheck,
  Clock,
  CheckCircle2,
  RefreshCw,
  PhoneCall,
  AlertCircle,
  FileText,
  Search,
  Filter,
  Check,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface EscalationTicket {
  ticket_id: string;
  caller_name: string;
  contact_number: string;
  category: string;
  issue_summary: string;
  actions_checked: string;
  urgency: 'Low' | 'Medium' | 'High' | 'Emergency';
  language: string;
  follow_up_method: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
  created_at: string;
  updated_at: string;
  notes?: string;
}

export function EscalationsDashboard() {
  const [tickets, setTickets] = useState<EscalationTicket[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  const fetchTickets = async (filter = statusFilter) => {
    setLoading(true);
    try {
      const param = filter !== 'ALL' ? `?status=${filter}` : '';
      const res = await fetch(`/api/escalations${param}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.tickets)) {
        setTickets(data.tickets);
      }
    } catch (err) {
      console.error('Failed to fetch escalation tickets:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, [statusFilter]);

  const handleUpdateStatus = async (ticketId: string, newStatus: string, triggerCallback = false) => {
    setActionLoading(ticketId);
    setSuccessNotice(null);
    try {
      const res = await fetch('/api/escalations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticket_id: ticketId,
          status: newStatus,
          notes: triggerCallback ? 'Resolved and resolution callback dispatched.' : `Marked as ${newStatus}`,
          trigger_callback: triggerCallback,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessNotice(
          triggerCallback
            ? `Ticket ${ticketId} resolved & outbound callback dispatched to citizen!`
            : `Ticket ${ticketId} status updated to ${newStatus}.`
        );
        fetchTickets();
      }
    } catch (err) {
      console.error('Failed to update ticket status:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const openCount = tickets.filter((t) => t.status === 'OPEN').length;
  const inProgressCount = tickets.filter((t) => t.status === 'IN_PROGRESS').length;
  const resolvedCount = tickets.filter((t) => t.status === 'RESOLVED').length;

  return (
    <div className="w-full max-w-5xl mx-auto p-4 md:p-6 space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                Human Help Escalation Center
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                  Day 7
                </span>
              </h2>
              <p className="text-xs text-muted-foreground">
                Supervisor Dashboard for reviewing, managing, and resolving citizen escalation requests
              </p>
            </div>
          </div>
        </div>

        {/* Action Button & Refresh */}
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchTickets()}
            disabled={loading}
            className="flex items-center gap-2 border-border/60 hover:bg-accent"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Notice Banner */}
      {successNotice && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-medium"
        >
          <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
          <span>{successNotice}</span>
        </motion.div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-red-500/20 bg-red-500/5 dark:bg-red-500/10 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-red-600 dark:text-red-400 uppercase tracking-wider">Open Requests</p>
            <h3 className="text-2xl font-bold text-foreground mt-1">{openCount}</h3>
          </div>
          <AlertCircle className="h-8 w-8 text-red-500/40" />
        </div>

        <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/5 dark:bg-amber-500/10 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-amber-600 dark:text-amber-400 uppercase tracking-wider">In Progress</p>
            <h3 className="text-2xl font-bold text-foreground mt-1">{inProgressCount}</h3>
          </div>
          <Clock className="h-8 w-8 text-amber-500/40" />
        </div>

        <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Resolved</p>
            <h3 className="text-2xl font-bold text-foreground mt-1">{resolvedCount}</h3>
          </div>
          <ShieldCheck className="h-8 w-8 text-emerald-500/40" />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-2 overflow-x-auto">
        {['ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED'].map((f) => (
          <button
            key={f}
            onClick={() => setStatusFilter(f)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition ${
              statusFilter === f
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
            }`}
          >
            {f === 'ALL' ? 'All Tickets' : f.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Tickets List */}
      {loading ? (
        <div className="py-12 text-center text-muted-foreground text-xs flex flex-col items-center gap-2">
          <RefreshCw className="h-6 w-6 animate-spin text-primary" />
          Fetching escalation records from SQLite database...
        </div>
      ) : tickets.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground text-xs border border-dashed rounded-xl p-8">
          <FileText className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
          No escalation tickets found matching filter '{statusFilter}'.
        </div>
      ) : (
        <div className="space-y-4">
          <AnimatePresence>
            {tickets.map((t) => (
              <motion.div
                key={t.ticket_id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="p-5 rounded-2xl border border-border/80 bg-card/60 backdrop-blur-sm shadow-sm hover:shadow-md transition flex flex-col md:flex-row items-start justify-between gap-4"
              >
                {/* Main Details */}
                <div className="space-y-2.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-md border border-amber-500/20">
                      {t.ticket_id}
                    </span>

                    {/* Urgency badge */}
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        t.urgency === 'Emergency'
                          ? 'bg-red-500 text-white animate-pulse'
                          : t.urgency === 'High'
                          ? 'bg-orange-500/20 text-orange-600 dark:text-orange-400 border border-orange-500/30'
                          : 'bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                      }`}
                    >
                      {t.urgency} Urgency
                    </span>

                    {/* Status badge */}
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        t.status === 'OPEN'
                          ? 'bg-red-500/10 text-red-500 border border-red-500/20'
                          : t.status === 'IN_PROGRESS'
                          ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                          : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>

                  {/* Caller & Category */}
                  <div>
                    <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                      {t.caller_name}
                      <span className="text-xs font-normal text-muted-foreground">({t.contact_number})</span>
                    </h4>
                    <p className="text-xs font-medium text-amber-600 dark:text-amber-400 mt-0.5">
                      Category: {t.category}
                    </p>
                  </div>

                  {/* Sanitized summary */}
                  <div className="bg-muted/40 p-3 rounded-xl border border-border/40 text-xs">
                    <span className="font-semibold text-muted-foreground block text-[10px] uppercase tracking-wider mb-1">
                      Sanitized Issue Summary
                    </span>
                    <p className="text-foreground/90">{t.issue_summary}</p>

                    {t.actions_checked && (
                      <div className="mt-2 pt-2 border-t border-border/40 text-[11px] text-muted-foreground">
                        <span className="font-semibold text-foreground">Actions Checked by Agent:</span> {t.actions_checked}
                      </div>
                    )}
                  </div>

                  <div className="text-[11px] text-muted-foreground flex flex-wrap gap-4">
                    <span>
                      <strong>Follow-Up:</strong> {t.follow_up_method || 'Phone Call'} ({t.language || 'hi'})
                    </span>
                    <span>
                      <strong>Created:</strong> {new Date(t.created_at).toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Supervisor Control Actions */}
                <div className="flex flex-col gap-2 w-full md:w-48 flex-shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-border">
                  {t.status === 'OPEN' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleUpdateStatus(t.ticket_id, 'IN_PROGRESS')}
                      disabled={actionLoading === t.ticket_id}
                      className="w-full text-xs flex items-center justify-center gap-1.5"
                    >
                      <Clock className="h-3.5 w-3.5" />
                      Mark In Progress
                    </Button>
                  )}

                  {t.status !== 'RESOLVED' && (
                    <Button
                      size="sm"
                      variant="default"
                      onClick={() => handleUpdateStatus(t.ticket_id, 'RESOLVED')}
                      disabled={actionLoading === t.ticket_id}
                      className="w-full text-xs bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Resolved
                    </Button>
                  )}

                  {/* Resolution Callback Button */}
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleUpdateStatus(t.ticket_id, 'RESOLVED', true)}
                    disabled={actionLoading === t.ticket_id}
                    className="w-full text-xs border border-primary/20 hover:bg-primary/10 flex items-center justify-center gap-1.5"
                  >
                    <PhoneCall className="h-3.5 w-3.5 text-primary" />
                    Call Back Citizen
                  </Button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
