import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eye, ShieldAlert } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { SearchBar } from '@/components/common/SearchBar';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Pagination } from '@/components/common/Pagination';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { Loading } from '@/components/common/Loading';
import { ErrorState } from '@/components/common/ErrorState';
import { EmptyState } from '@/components/common/EmptyState';
import { auditService } from '@/services/auditService';
import { ApiError } from '@/services/api';
import type { SecurityEvent, SeverityLevel } from '@/types';
import { formatDateTime } from '@/utils/format';

export const SecurityEventsPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [eventType, setEventType] = useState('');
  const [severity, setSeverity] = useState<SeverityLevel | 'all'>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [selectedEvent, setSelectedEvent] = useState<SecurityEvent | null>(null);
  const pageSize = 12;

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['security-events', { search, eventType, severity, fromDate, toDate, page, pageSize }],
    queryFn: () =>
      auditService.listSecurityEvents({
        search: search || undefined,
        eventType: eventType || undefined,
        severity,
        from: fromDate || undefined,
        to: toDate || undefined,
        page,
        limit: pageSize,
      }),
  });

  const severityVariant = (level: SeverityLevel) => {
    if (level === 'critical' || level === 'high') return 'danger';
    if (level === 'medium') return 'warning';
    return 'default';
  };

  const columns: Column<SecurityEvent>[] = [
    {
      key: 'severity',
      header: 'Severity',
      render: (evt) => (
        <Badge variant={severityVariant(evt.severity)} className="uppercase">
          {evt.severity}
        </Badge>
      ),
    },
    {
      key: 'eventType',
      header: 'Event Type',
      render: (evt) => (
        <span className="font-mono text-xs text-vault-text">
          {evt.eventType.replace(/_/g, ' ')}
        </span>
      ),
    },
    {
      key: 'description',
      header: 'Description',
      render: (evt) => <span className="text-vault-text">{evt.description}</span>,
    },
    {
      key: 'actor',
      header: 'Actor / Source',
      render: (evt) => (
        <span className="text-vault-muted">{evt.actorEmail || evt.ipAddress || '—'}</span>
      ),
    },
    {
      key: 'timestamp',
      header: 'Timestamp',
      render: (evt) => (
        <span className="text-vault-muted whitespace-nowrap">{formatDateTime(evt.timestamp)}</span>
      ),
    },
    {
      key: 'details',
      header: 'Details',
      render: (evt) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setSelectedEvent(evt)}
          leftIcon={<Eye className="h-3.5 w-3.5" />}
        >
          Inspect
        </Button>
      ),
    },
  ];

  return (
    <DashboardLayout
      title="Security Events"
      breadcrumbs={[{ label: 'Security', to: '/security' }, { label: 'Security Events' }]}
    >
      <div className="space-y-6">
        <div className="rounded-xl border border-vault-border bg-vault-card p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search events..."
          />
          <select
            aria-label="Filter by event type"
            value={eventType}
            onChange={(e) => {
              setEventType(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-vault-border bg-vault-bg px-3 py-2 text-sm text-vault-text"
          >
            <option value="">All event types</option>
            <option value="unauthorized_access">Unauthorized Access</option>
            <option value="failed_login">Failed Login</option>
            <option value="permission_violation">Permission Violation</option>
            <option value="invalid_api_access">Invalid API Access</option>
            <option value="suspicious_session">Suspicious Session</option>
          </select>
          <select
            aria-label="Filter by severity"
            value={severity}
            onChange={(e) => {
              setSeverity(e.target.value as SeverityLevel | 'all');
              setPage(1);
            }}
            className="rounded-lg border border-vault-border bg-vault-bg px-3 py-2 text-sm text-vault-text"
          >
            <option value="all">All severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <input
            type="date"
            aria-label="From date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-vault-border bg-vault-bg px-3 py-2 text-sm text-vault-text"
          />
          <input
            type="date"
            aria-label="To date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-vault-border bg-vault-bg px-3 py-2 text-sm text-vault-text"
          />
        </div>

        {isLoading ? (
          <Loading label="Loading security events..." />
        ) : isError ? (
          <ErrorState
            message={error instanceof ApiError ? error.message : 'Unable to load security events.'}
            onRetry={() => void refetch()}
          />
        ) : !data || data.events.length === 0 ? (
          <EmptyState
            icon={<ShieldAlert className="h-6 w-6" />}
            title="No security events found"
            description="No suspicious activity or security alerts match your current filters."
          />
        ) : (
          <>
            <DataTable columns={columns} data={data.events} keyExtractor={(evt) => evt.id} />
            <Pagination
              currentPage={page}
              totalItems={data.total}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      <Modal
        isOpen={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        title="Security Event Details"
      >
        {selectedEvent && (
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between border-b border-vault-border pb-2">
              <dt className="text-vault-muted">Event ID</dt>
              <dd className="font-mono text-xs text-vault-text">{selectedEvent.id}</dd>
            </div>
            <div className="flex justify-between border-b border-vault-border pb-2">
              <dt className="text-vault-muted">Type</dt>
              <dd className="font-mono text-xs text-vault-text">{selectedEvent.eventType}</dd>
            </div>
            <div className="flex justify-between border-b border-vault-border pb-2">
              <dt className="text-vault-muted">Severity</dt>
              <dd>
                <Badge variant={severityVariant(selectedEvent.severity)}>
                  {selectedEvent.severity}
                </Badge>
              </dd>
            </div>
            <div className="flex justify-between border-b border-vault-border pb-2">
              <dt className="text-vault-muted">Actor</dt>
              <dd className="text-vault-text">{selectedEvent.actorEmail || 'Unknown'}</dd>
            </div>
            <div className="flex justify-between border-b border-vault-border pb-2">
              <dt className="text-vault-muted">IP Address</dt>
              <dd className="font-mono text-xs text-vault-text">{selectedEvent.ipAddress || '—'}</dd>
            </div>
            <div className="flex justify-between border-b border-vault-border pb-2">
              <dt className="text-vault-muted">Timestamp</dt>
              <dd className="text-vault-text">{formatDateTime(selectedEvent.timestamp)}</dd>
            </div>
            <div>
              <dt className="text-vault-muted mb-1">Description</dt>
              <dd className="rounded-lg bg-vault-bg p-3 text-vault-text">
                {selectedEvent.description}
              </dd>
            </div>
          </dl>
        )}
      </Modal>
    </DashboardLayout>
  );
};
