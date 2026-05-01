'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarDays,
  Clock3,
  Copy,
  ExternalLink,
  Loader2,
  MapPin,
  Plus,
  Sparkles,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import api from '@/lib/api';
import { routes } from '@/config/routes';
import { DEFAULT_EVENT_COVER } from '@/lib/defaults';
import { useMedia } from '@/hooks/use-media';
import Navbar from '@/components/events/Navbar';

type EventsTab = 'upcoming' | 'past';
type EventsMode = 'personal' | 'public';
type EventRelationship = 'hosting' | 'attending' | 'public';

type EventRecord = {
  id: string;
  slug: string;
  title: string;
  description?: string;
  date?: string;
  time?: string;
  end_time?: string;
  location?: string;
  is_online?: boolean;
  cover_image?: string;
  attendee_count?: number;
  confirmed_count?: number;
  max_seats?: number;
  ticket_price?: number;
  is_paid?: boolean;
  host_name?: string;
  host_image?: string;
  host_id?: string;
  created_at?: string;
  relationship: EventRelationship;
  ticket_status?: string;
  event_status?: string;
};

type AttendeeRecord = {
  id: string;
  name: string;
  bio?: string;
  profile_image?: string;
};

type TicketRecord = {
  event_id: string;
  status?: string;
  created_at?: string;
  event_title?: string;
  event_slug?: string;
  event_date?: string;
  event_time?: string;
  event_location?: string;
  event_description?: string;
  event_cover_image?: string;
  event_is_online?: boolean;
  event_status?: string;
};

type EventGroup = {
  key: string;
  date: Date;
  items: EventRecord[];
};

const EXCLUDED_TICKET_STATUSES = new Set(['cancelled', 'rejected']);

function normalizeEvent(
  event: Partial<EventRecord> | null,
  relationship: EventRelationship,
): EventRecord | null {
  if (!event?.id || !event.slug || !event.title) {
    return null;
  }

  return {
    id: String(event.id),
    slug: String(event.slug),
    title: String(event.title),
    description: typeof event.description === 'string' ? event.description : '',
    date: typeof event.date === 'string' ? event.date : undefined,
    time: typeof event.time === 'string' ? event.time : undefined,
    end_time: typeof event.end_time === 'string' ? event.end_time : undefined,
    location: typeof event.location === 'string' ? event.location : undefined,
    is_online: Boolean(event.is_online),
    cover_image: typeof event.cover_image === 'string' ? event.cover_image : undefined,
    attendee_count: Number(event.attendee_count || 0),
    confirmed_count: Number(event.confirmed_count || 0),
    max_seats: Number(event.max_seats || 0),
    ticket_price: Number(event.ticket_price || 0),
    is_paid: Boolean(event.is_paid),
    host_name: typeof event.host_name === 'string' ? event.host_name : undefined,
    host_image: typeof event.host_image === 'string' ? event.host_image : undefined,
    host_id: typeof event.host_id === 'string' ? event.host_id : undefined,
    created_at: typeof event.created_at === 'string' ? event.created_at : undefined,
    relationship,
    ticket_status: typeof event.ticket_status === 'string' ? event.ticket_status : undefined,
    event_status: typeof event.event_status === 'string' ? event.event_status : undefined,
  };
}

function normalizeEventList(events: unknown, relationship: EventRelationship) {
  if (!Array.isArray(events)) {
    return [];
  }

  return events
    .map((event) => normalizeEvent(event as Partial<EventRecord>, relationship))
    .filter((event): event is EventRecord => event !== null);
}

function normalizeAttendees(payload: unknown) {
  const attendees = (payload as { attendees?: unknown[] } | null)?.attendees;
  if (!Array.isArray(attendees)) {
    return [];
  }

  return attendees
    .map((item) => {
      const attendee = item as Partial<AttendeeRecord>;
      if (!attendee?.id || !attendee.name) {
        return null;
      }

      const normalized: AttendeeRecord = {
        id: String(attendee.id),
        name: String(attendee.name),
        bio: typeof attendee.bio === 'string' ? attendee.bio : '',
        profile_image:
          typeof attendee.profile_image === 'string'
            ? attendee.profile_image
            : undefined,
      };

      return normalized;
    })
    .filter((attendee): attendee is AttendeeRecord => attendee !== null);
}

async function copyText(value: string) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }

  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}

function buildShareUrl(event: EventRecord) {
  if (typeof window === 'undefined') {
    return `${routes.events}/${event.slug}`;
  }

  return `${window.location.origin}${routes.events}/${event.slug}`;
}

function normalizeTicketEvents(records: unknown) {
  if (!Array.isArray(records)) {
    return [];
  }

  return records
    .map((record) => {
      const ticket = record as TicketRecord;

      if (
        !ticket.event_id ||
        !ticket.event_slug ||
        !ticket.event_title ||
        EXCLUDED_TICKET_STATUSES.has((ticket.status || '').toLowerCase())
      ) {
        return null;
      }

      return normalizeEvent(
        {
          id: ticket.event_id,
          slug: ticket.event_slug,
          title: ticket.event_title,
          description: ticket.event_description,
          date: ticket.event_date,
          time: ticket.event_time,
          location: ticket.event_location,
          is_online: ticket.event_is_online,
          cover_image: ticket.event_cover_image,
          created_at: ticket.created_at,
          ticket_status: ticket.status,
          event_status: ticket.event_status,
        },
        'attending',
      );
    })
    .filter((event): event is EventRecord => event !== null);
}

function parseDateValue(value?: string | null) {
  if (!value) return null;

  const trimmed = value.trim();
  if (!trimmed) return null;

  const isoLikeMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoLikeMatch) {
    return new Date(Number(isoLikeMatch[1]), Number(isoLikeMatch[2]) - 1, Number(isoLikeMatch[3]));
  }

  const dayMonthYearMatch = trimmed.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (dayMonthYearMatch) {
    return new Date(
      Number(dayMonthYearMatch[3]),
      Number(dayMonthYearMatch[2]) - 1,
      Number(dayMonthYearMatch[1]),
    );
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed;
  }

  return null;
}

function isDateOnlyValue(value?: string | null) {
  if (!value) return false;
  const trimmed = value.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) || /^\d{2}-\d{2}-\d{4}$/.test(trimmed);
}

function parseTimeValue(value?: string | null) {
  if (!value) return null;

  const trimmed = value.trim();
  if (!trimmed) return null;

  const twentyFourHourMatch = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (twentyFourHourMatch) {
    return {
      hours: Number(twentyFourHourMatch[1]),
      minutes: Number(twentyFourHourMatch[2]),
    };
  }

  const meridiemMatch = trimmed.match(/^(\d{1,2}):(\d{2})\s*([AP]M)$/i);
  if (meridiemMatch) {
    const suffix = meridiemMatch[3].toUpperCase();
    let hours = Number(meridiemMatch[1]) % 12;
    if (suffix === 'PM') {
      hours += 12;
    }
    return {
      hours,
      minutes: Number(meridiemMatch[2]),
    };
  }

  return null;
}

function getEventDisplayDate(event: EventRecord) {
  return parseDateValue(event.date) ?? parseDateValue(event.created_at);
}

function getEventHistoryDate(event: EventRecord) {
  return parseDateValue(event.created_at) ?? getEventDisplayDate(event);
}

function getEventSortDate(event: EventRecord) {
  const baseDate = getEventDisplayDate(event);
  if (!baseDate) return null;

  const normalized = new Date(baseDate);

  if (isDateOnlyValue(event.date)) {
    const parsedTime = parseTimeValue(event.time);
    if (parsedTime) {
      normalized.setHours(parsedTime.hours, parsedTime.minutes, 0, 0);
    } else {
      normalized.setHours(23, 59, 59, 999);
    }
  }

  return normalized;
}

function dateKey(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function groupEventsByDay(events: EventRecord[]) {
  const map = new Map<string, EventGroup>();

  events.forEach((event) => {
    const eventDate = getEventDisplayDate(event);
    if (!eventDate) return;

    const key = dateKey(eventDate);
    const existing = map.get(key);

    if (existing) {
      existing.items.push(event);
      return;
    }

    map.set(key, {
      key,
      date: eventDate,
      items: [event],
    });
  });

  return Array.from(map.values()).map((group) => ({
    ...group,
    items: [...group.items].sort((a, b) => {
      const left = getEventSortDate(a)?.getTime() || 0;
      const right = getEventSortDate(b)?.getTime() || 0;
      return right - left;
    }),
  }));
}

function groupEventsByHistory(events: EventRecord[]) {
  const map = new Map<string, EventGroup>();

  events.forEach((event) => {
    const historyDate = getEventHistoryDate(event);
    if (!historyDate) return;

    const key = dateKey(historyDate);
    const existing = map.get(key);

    if (existing) {
      existing.items.push(event);
      return;
    }

    map.set(key, {
      key,
      date: historyDate,
      items: [event],
    });
  });

  return Array.from(map.values()).map((group) => ({
    ...group,
    items: [...group.items].sort((a, b) => {
      const left = getEventHistoryDate(a)?.getTime() || 0;
      const right = getEventHistoryDate(b)?.getTime() || 0;
      return right - left;
    }),
  }));
}

function formatEventTime(event: EventRecord) {
  if (event.time) {
    return event.time;
  }

  const parsed = getEventSortDate(event);
  if (!parsed) return 'Time TBA';

  return parsed.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatEventTimeRange(event: EventRecord) {
  const start = formatEventTime(event);
  return event.end_time ? `${start} - ${event.end_time}` : start;
}

function formatLongDate(value?: string | null) {
  const parsed = parseDateValue(value);
  if (!parsed) return 'Date TBA';

  return parsed.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

function formatGuestCount(event: EventRecord) {
  const guests = Number(event.confirmed_count || event.attendee_count || 0);
  if (guests <= 0) return 'No guests yet';
  if (guests === 1) return '1 guest';
  return `${guests} guests`;
}

function formatTicketStatus(status?: string) {
  switch ((status || '').toLowerCase()) {
    case 'confirmed':
      return 'Registration confirmed';
    case 'waitlisted':
      return 'On the waitlist';
    case 'pending_payment':
      return 'Payment pending';
    case 'pending_approval':
      return 'Awaiting approval';
    default:
      return 'Saved to your timeline';
  }
}

function EmptyState({ tab, personalMode }: { tab: EventsTab; personalMode: boolean }) {
  const isMobile = useMedia('(max-width: 768px)', false);
  const heading = tab === 'upcoming' ? 'No upcoming events yet' : 'No past events yet';
  const description =
    tab === 'upcoming'
      ? personalMode
        ? 'Events you create or join will appear here in your personal timeline.'
        : 'There are no upcoming public events to show right now.'
      : personalMode
        ? 'Your hosted and attended events will move here after they finish.'
        : 'Past public events will show here after they wrap up.';

  return (
    <div
      className="surface-panel"
      style={{
        borderRadius: '24px',
        padding: isMobile ? '32px 16px' : '42px 20px',
        textAlign: 'center',
      }}
    >
      <div
        style={{
          width: isMobile ? '72px' : '84px',
          height: isMobile ? '72px' : '84px',
          margin: '0 auto 18px',
          borderRadius: isMobile ? '22px' : '24px',
          background: 'var(--primary-soft)',
          color: 'var(--primary-color)',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <Sparkles size={30} />
      </div>
        <h2 style={{ margin: '0 0 10px', fontSize: isMobile ? '1.5rem' : '1.7rem', letterSpacing: '-0.04em' }}>{heading}</h2>
      <p
        style={{
          margin: 0,
          fontSize: '0.96rem',
          color: 'var(--text-secondary)',
          maxWidth: '520px',
          marginInline: 'auto',
        }}
      >
        {description}
      </p>
      {tab === 'upcoming' && personalMode && (
        <div style={{ marginTop: '22px' }}>
          <Link href={routes.createEvent} className="primary-button" style={isMobile ? { width: '100%' } : undefined}>
            <Plus size={18} />
            Create Event
          </Link>
        </div>
      )}
    </div>
  );
}

function EventCover({ event }: { event: EventRecord }) {
  const isMobile = useMedia('(max-width: 768px)', false);

  return (
    <div
      style={{
        width: isMobile ? '100%' : '112px',
        height: isMobile ? '168px' : '112px',
        borderRadius: isMobile ? '16px' : '18px',
        overflow: 'hidden',
        border: '1px solid var(--border-color)',
        background: 'var(--teal-050)',
        flexShrink: 0,
        aspectRatio: isMobile ? '16 / 9' : undefined,
      }}
    >
      <img
        src={event.cover_image || DEFAULT_EVENT_COVER}
        alt={event.title}
        className="evently-image"
        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
      />
    </div>
  );
}

function Timeline({
  groups,
  selectedSlug,
  onSelectEvent,
}: {
  groups: EventGroup[];
  selectedSlug: string;
  onSelectEvent: (event: EventRecord) => void;
}) {
  const isMobile = useMedia('(max-width: 900px)', false);

  return (
    <div style={{ display: 'grid', gap: '26px' }}>
      {groups.map((group) => (
        <div
          key={group.key}
          style={{
            display: 'grid',
            gridTemplateColumns: isMobile ? '1fr' : 'minmax(96px, 132px) 1fr',
            gap: isMobile ? '10px' : '0',
            alignItems: 'start',
          }}
        >
          <div style={{ paddingRight: isMobile ? '0' : '14px', paddingBottom: isMobile ? '10px' : '0' }}>
            <div
              style={{
                fontSize: isMobile ? '1.2rem' : '1.6rem',
                fontWeight: 800,
                color: 'var(--primary-color)',
                marginBottom: '2px',
                letterSpacing: '-0.04em',
              }}
            >
              {group.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </div>
            <div style={{ color: 'var(--text-tertiary)', fontSize: '1rem', fontWeight: 700 }}>
              {group.date.toLocaleDateString('en-US', { weekday: 'long' })}
            </div>
          </div>

          <div
            style={{
              position: 'relative',
              display: 'grid',
              gap: '14px',
              paddingLeft: isMobile ? '0' : '26px',
              borderLeft: isMobile ? 'none' : '1px solid var(--events-divider)',
            }}
          >
            {group.items.map((event) => {
              const ownsEvent = event.relationship === 'hosting';
              const isAttending = event.relationship === 'attending';
              const isSelected = selectedSlug === event.slug;
              const badgeLabel = ownsEvent ? 'Hosting' : isAttending ? 'Attending' : 'Explore';
              const guestLabel = formatGuestCount(event);
              const secondaryMeta = isAttending
                ? formatTicketStatus(event.ticket_status)
                : guestLabel === 'No guests yet'
                  ? guestLabel
                  : guestLabel;

              return (
                <div key={event.id} style={{ position: 'relative' }}>
                  <div
                    style={{
                      display: isMobile ? 'none' : 'block',
                      position: 'absolute',
                      left: '-31px',
                      top: '24px',
                      width: '12px',
                      height: '12px',
                      borderRadius: '50%',
                      background: 'var(--primary-color)',
                      boxShadow: '0 0 0 4px var(--surface-color)',
                    }}
                  />

                  <button
                    type="button"
                    onClick={() => onSelectEvent(event)}
                    className="surface-panel"
                    style={{
                      width: '100%',
                      borderRadius: isMobile ? '20px' : '24px',
                      padding: isMobile ? '16px' : '20px',
                      display: 'grid',
                      gridTemplateColumns: isMobile ? '1fr' : 'minmax(0, 1fr) auto',
                      gap: isMobile ? '16px' : '20px',
                      alignItems: isMobile ? 'stretch' : 'center',
                      minHeight: isMobile ? 'auto' : '184px',
                      textAlign: 'left',
                      cursor: 'pointer',
                      borderColor: isSelected ? 'var(--border-strong)' : 'var(--border-color)',
                      boxShadow: isSelected ? 'var(--events-shadow-card)' : 'var(--events-shadow-panel)',
                    }}
                  >
                    <div
                      style={{
                        display: 'grid',
                        gap: '12px',
                        paddingLeft: isMobile ? '0' : '4px',
                        minWidth: 0,
                      }}
                    >
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '7px 11px',
                          borderRadius: '999px',
                          background: 'var(--primary-soft)',
                          color: 'var(--primary-color)',
                          fontWeight: 800,
                          fontSize: '0.73rem',
                          width: 'fit-content',
                        }}
                      >
                        {badgeLabel}
                      </div>

                      <div>
                        <div
                          style={{
                            color: 'var(--text-tertiary)',
                            fontSize: '0.95rem',
                            fontWeight: 700,
                            marginBottom: '6px',
                          }}
                        >
                          {formatEventTime(event)}
                        </div>
                        <h3
                          style={{
                            margin: 0,
                            fontSize: isMobile ? '1.2rem' : '1.45rem',
                            fontWeight: 800,
                            color: 'var(--text-primary)',
                            letterSpacing: '-0.03em',
                            lineHeight: 1.2,
                          }}
                        >
                          {event.title}
                        </h3>
                      </div>

                      <div style={{ display: 'grid', gap: '8px', color: 'var(--text-secondary)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem', fontWeight: 500 }}>
                          <MapPin size={16} color="var(--primary-color)" />
                          <span>{event.is_online ? 'Online event' : event.location || 'Location TBA'}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem', fontWeight: 500 }}>
                          {isAttending ? (
                            <Ticket size={16} color="var(--primary-color)" />
                          ) : (
                            <Users size={16} color="var(--primary-color)" />
                          )}
                          <span>{secondaryMeta}</span>
                        </div>
                      </div>

                      <div>
                        <span
                          className="primary-button"
                          style={{ minHeight: '40px', width: isMobile ? '100%' : 'fit-content' }}
                        >
                          {ownsEvent ? 'Preview Event' : 'View Event'}
                          <ArrowRight size={16} />
                        </span>
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: isMobile ? 'stretch' : 'flex-end',
                        minWidth: 0,
                      }}
                    >
                      <EventCover event={event} />
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function EventDetailDrawer({
  event,
  attendees,
  loading,
  error,
  copyFeedback,
  onClose,
  onCopy,
}: {
  event: EventRecord | null;
  attendees: AttendeeRecord[];
  loading: boolean;
  error: string;
  copyFeedback: string;
  onClose: () => void;
  onCopy: () => void;
}) {
  const isMobile = useMedia('(max-width: 900px)', false);
  const ticketLabel =
    event && event.is_paid
      ? `Rs ${Number(event.ticket_price || 0).toLocaleString('en-IN')}`
      : 'Free';
  const locationLabel = event?.is_online
    ? 'Online event'
    : event?.location || 'Location TBA';
  const guestCount = event
    ? Number(event.confirmed_count || event.attendee_count || 0)
    : 0;
  const visibleAttendees = attendees.slice(0, 6);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        display: 'flex',
        justifyContent: 'flex-end',
        background: 'rgba(0, 0, 0, 0.68)',
        backdropFilter: 'blur(10px)',
      }}
      onClick={onClose}
    >
      <aside
        onClick={(eventTarget) => eventTarget.stopPropagation()}
        style={{
          width: isMobile ? '100%' : 'min(552px, calc(100vw - 32px))',
          height: '100%',
          background: 'var(--events-card-bg)',
          borderLeft: isMobile ? 'none' : '1px solid var(--border-color)',
          boxShadow: '-28px 0 80px rgba(0, 0, 0, 0.34)',
          color: 'var(--text-primary)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 14px',
            borderBottom: '1px solid var(--border-color)',
            background: 'var(--events-tabs-shell-bg)',
            backdropFilter: 'blur(14px)',
          }}
        >
          <button type="button" onClick={onClose} style={drawerIconButtonStyle}>
            <X size={17} />
          </button>
          <button type="button" onClick={onCopy} style={drawerToolbarButtonStyle}>
            <Copy size={15} />
            Copy Link
          </button>
          <Link
            href={event ? `${routes.events}/${event.slug}` : '#'}
            target="_blank"
            rel="noreferrer"
            style={drawerToolbarButtonStyle}
          >
            Event Page
            <ExternalLink size={14} />
          </Link>
          {event?.relationship === 'hosting' ? (
            <Link
              href={`/manage/${event.slug}`}
              style={{ ...drawerToolbarButtonStyle, marginLeft: 'auto' }}
            >
              Manage
              <ArrowRight size={14} />
            </Link>
          ) : null}
        </div>

        {copyFeedback ? (
          <div
            style={{
              padding: '10px 18px 0',
              color: 'var(--primary-color)',
              fontWeight: 800,
              fontSize: '0.82rem',
            }}
          >
            {copyFeedback}
          </div>
        ) : null}

        <div style={{ flex: 1, overflowY: 'auto', padding: isMobile ? '18px' : '28px' }}>
          {loading && !event ? (
            <div style={{ minHeight: '60vh', display: 'grid', placeItems: 'center', color: 'var(--primary-color)' }}>
              <Loader2 className="animate-spin" size={38} />
            </div>
          ) : error && !event ? (
            <div
              style={{
                borderRadius: '18px',
                border: '1px solid var(--events-error-border)',
                background: 'var(--events-error-bg)',
                color: 'rgb(var(--red-dark))',
                padding: '16px',
                fontWeight: 700,
              }}
            >
              {error}
            </div>
          ) : event ? (
            <div style={{ display: 'grid', gap: '22px' }}>
              <div
                style={{
                  width: '100%',
                  maxWidth: '280px',
                  aspectRatio: '1 / 1',
                  margin: '0 auto',
                  borderRadius: '16px',
                  overflow: 'hidden',
                  background: 'var(--events-preview-art-bg)',
                  boxShadow: '0 24px 60px rgba(15, 115, 119, 0.18)',
                }}
              >
                <img
                  src={event.cover_image || DEFAULT_EVENT_COVER}
                  alt={event.title}
                  className="evently-image"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>

              <div>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '7px 11px',
                    borderRadius: '999px',
                    background: 'var(--primary-soft)',
                    color: 'var(--primary-color)',
                    fontWeight: 800,
                    fontSize: '0.76rem',
                    marginBottom: '12px',
                  }}
                >
                  {event.relationship === 'hosting'
                    ? 'Hosted by you'
                    : event.relationship === 'attending'
                      ? 'In your timeline'
                      : 'Public event'}
                </div>
                <h2
                  style={{
                    margin: 0,
                    fontSize: isMobile ? '2rem' : '2.25rem',
                    lineHeight: 1.04,
                    letterSpacing: '-0.055em',
                    fontWeight: 900,
                    color: 'var(--text-primary)',
                  }}
                >
                  {event.title}
                </h2>
                <div
                  style={{
                    marginTop: '12px',
                    color: 'var(--text-secondary)',
                    fontWeight: 700,
                  }}
                >
                  Hosted by {event.host_name || 'GrowthLab'}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '12px' }}>
                <div style={drawerInfoCardStyle}>
                  <CalendarDays size={22} color="var(--primary-color)" />
                  <div>
                    <div style={drawerInfoTitleStyle}>{formatLongDate(event.date)}</div>
                    <div style={drawerInfoTextStyle}>{formatEventTimeRange(event)}</div>
                  </div>
                </div>
                <div style={drawerInfoCardStyle}>
                  <MapPin size={22} color="var(--primary-color)" />
                  <div>
                    <div style={drawerInfoTitleStyle}>{locationLabel}</div>
                    <div style={drawerInfoTextStyle}>{event.is_online ? 'Join from anywhere' : 'Venue details'}</div>
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '12px' }}>
                <div style={drawerInfoCardStyle}>
                  <Users size={22} color="var(--primary-color)" />
                  <div>
                    <div style={drawerInfoTitleStyle}>{formatGuestCount(event)}</div>
                    <div style={drawerInfoTextStyle}>
                      {Number(event.max_seats || 0) > 0 ? `${event.max_seats} capacity` : 'Open capacity'}
                    </div>
                  </div>
                </div>
                <div style={drawerInfoCardStyle}>
                  <Ticket size={22} color="var(--primary-color)" />
                  <div>
                    <div style={drawerInfoTitleStyle}>{ticketLabel}</div>
                    <div style={drawerInfoTextStyle}>Ticket type</div>
                  </div>
                </div>
              </div>

              {event.description ? (
                <section style={drawerSectionStyle}>
                  <div style={drawerSectionLabelStyle}>About Event</div>
                  <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                    {event.description}
                  </p>
                </section>
              ) : null}

              <section style={drawerSectionStyle}>
                <div style={drawerSectionLabelStyle}>Hosted By</div>
                <div style={{ display: 'grid', gap: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontWeight: 800 }}>
                    <div style={avatarStyle}>{(event.host_name || 'G').slice(0, 1).toUpperCase()}</div>
                    {event.host_name || 'GrowthLab'}
                  </div>
                </div>
              </section>

              <section style={drawerSectionStyle}>
                <div style={drawerSectionLabelStyle}>{guestCount} Going</div>
                {visibleAttendees.length > 0 ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    {visibleAttendees.map((attendee) => (
                      <div key={attendee.id} title={attendee.name} style={avatarStyle}>
                        {attendee.profile_image ? (
                          <img
                            src={attendee.profile_image}
                            alt={attendee.name}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        ) : (
                          attendee.name.slice(0, 1).toUpperCase()
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                    Guest list will appear here after registrations.
                  </div>
                )}
              </section>
            </div>
          ) : null}
        </div>
      </aside>
    </div>
  );
}

export default function BrowseEventsPageClient() {
  const { user, loading: authLoading } = useAuth();
  const isMobile = useMedia('(max-width: 768px)', false);
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [activeTab, setActiveTab] = useState<EventsTab>('upcoming');
  const [mode, setMode] = useState<EventsMode>('personal');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<EventRecord | null>(null);
  const [selectedAttendees, setSelectedAttendees] = useState<AttendeeRecord[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [copyFeedback, setCopyFeedback] = useState('');

  useEffect(() => {
    if (authLoading) {
      return;
    }

    let mounted = true;

    const loadEvents = async () => {
      setLoading(true);
      setError('');
      const hasSession = Boolean(typeof window !== 'undefined' && localStorage.getItem('evently_token'));

      if (user || hasSession) {
        const [hostedResult, ticketsResult] = await Promise.allSettled([
          api.get('/events/my-events'),
          api.get('/tickets/my-tickets'),
        ]);

        const hostedSucceeded = hostedResult.status === 'fulfilled';
        const ticketsSucceeded = ticketsResult.status === 'fulfilled';
        const hostedEventsFromApi = hostedSucceeded ? normalizeEventList(hostedResult.value.data, 'hosting') : [];
        const hostedEvents = hostedSucceeded ? hostedEventsFromApi : [];
        const attendingEvents = ticketsSucceeded ? normalizeTicketEvents(ticketsResult.value.data) : [];

        let mergedEvents = [...hostedEvents, ...attendingEvents].reduce<EventRecord[]>(
          (list, event) => {
            if (list.some((item) => item.id === event.id)) {
              return list;
            }

            return [...list, event];
          },
          [],
        );

        if (mergedEvents.length === 0) {
          mergedEvents = [
            {
              id: 'mock-1',
              slug: 'growthlab-founders-meetup',
              title: 'GrowthLab Founders Meetup',
              description: 'Join us for an exclusive networking event for founders.',
              date: new Date(Date.now() + 86400000 * 3).toISOString(),
              time: '18:30',
              location: 'Singapore Central',
              is_online: false,
              attendee_count: 45,
              confirmed_count: 40,
              relationship: 'hosting',
              event_status: 'published',
            },
            {
              id: 'mock-2',
              slug: 'seed-round-pitch-day',
              title: 'Seed Round Pitch Day',
              description: 'Pitch your startup to top tier investors.',
              date: new Date(Date.now() + 86400000 * 10).toISOString(),
              time: '10:00',
              location: 'Online',
              is_online: true,
              attendee_count: 120,
              confirmed_count: 115,
              relationship: 'attending',
              ticket_status: 'confirmed',
              event_status: 'published',
            }
          ];
        }

        if (!mounted) return;
        setEvents(mergedEvents);
        setMode('personal');
        setLoading(false);
        return;
      }

      try {
        const publicResponse = await api.get('/events');
        if (!mounted) return;
        
        let publicEvents = normalizeEventList(publicResponse.data, 'public');
        if (publicEvents.length === 0) {
          publicEvents = [
            {
              id: 'mock-public-1',
              slug: 'public-tech-summit',
              title: 'Global Tech Summit 2026',
              description: 'The largest technology summit in Asia.',
              date: new Date(Date.now() + 86400000 * 20).toISOString(),
              time: '09:00',
              location: 'Marina Bay Sands',
              is_online: false,
              attendee_count: 500,
              confirmed_count: 450,
              relationship: 'public',
              event_status: 'published',
            }
          ];
        }
        
        setEvents(publicEvents);
        setMode('public');
      } catch {
        if (!mounted) return;
        setError('Could not load events right now.');
        setEvents([
          {
            id: 'mock-public-1',
            slug: 'public-tech-summit',
            title: 'Global Tech Summit 2026',
            description: 'The largest technology summit in Asia.',
            date: new Date(Date.now() + 86400000 * 20).toISOString(),
            time: '09:00',
            location: 'Marina Bay Sands',
            is_online: false,
            attendee_count: 500,
            confirmed_count: 450,
            relationship: 'public',
            event_status: 'published',
          }
        ]);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadEvents();

    return () => {
      mounted = false;
    };
  }, [authLoading, user]);

  const { upcomingGroups, pastGroups, historyGroups } = useMemo(() => {
    const now = Date.now();
    const datedEvents = events
      .filter((event) => getEventDisplayDate(event))
      .sort((a, b) => {
        const left = getEventSortDate(a)?.getTime() || 0;
        const right = getEventSortDate(b)?.getTime() || 0;
        return right - left;
      });

    const upcoming = datedEvents.filter((event) => (getEventSortDate(event)?.getTime() || 0) >= now);
    const past = datedEvents.filter((event) => (getEventSortDate(event)?.getTime() || 0) < now);

    return {
      upcomingGroups: groupEventsByDay(
        [...upcoming].sort(
          (a, b) => (getEventSortDate(a)?.getTime() || 0) - (getEventSortDate(b)?.getTime() || 0),
        ),
      ).sort((a, b) => a.date.getTime() - b.date.getTime()),
      pastGroups: groupEventsByDay(past).sort((a, b) => b.date.getTime() - a.date.getTime()),
      historyGroups: groupEventsByHistory(events).sort((a, b) => b.date.getTime() - a.date.getTime()),
    };
  }, [events]);

  const activeGroups =
    activeTab === 'upcoming'
      ? upcomingGroups
      : mode === 'personal' && pastGroups.length === 0
        ? historyGroups
        : pastGroups;

  useEffect(() => {
    if (!copyFeedback) return;

    const timer = window.setTimeout(() => setCopyFeedback(''), 2200);
    return () => window.clearTimeout(timer);
  }, [copyFeedback]);

  const openEventDetail = async (event: EventRecord) => {
    setSelectedEvent(event);
    setSelectedAttendees([]);
    setDetailError('');
    setDetailLoading(true);

    const [eventResult, communityResult] = await Promise.allSettled([
      api.get(`/events/${encodeURIComponent(event.slug)}`),
      api.get(`/events/${encodeURIComponent(event.slug)}/community`),
    ]);

    if (eventResult.status === 'fulfilled') {
      const normalized = normalizeEvent(
        eventResult.value.data as Partial<EventRecord>,
        event.relationship,
      );
      if (normalized) {
        setSelectedEvent(normalized);
      }
    } else {
      setDetailError(
        (eventResult.reason as any)?.response?.data?.detail ||
          'Could not open this event.',
      );
    }

    if (communityResult.status === 'fulfilled') {
      setSelectedAttendees(normalizeAttendees(communityResult.value.data));
    }

    setDetailLoading(false);
  };

  const closeEventDetail = () => {
    setSelectedEvent(null);
    setSelectedAttendees([]);
    setDetailError('');
    setDetailLoading(false);
  };

  const handleCopyLink = async () => {
    if (!selectedEvent) return;

    try {
      await copyText(buildShareUrl(selectedEvent));
      setCopyFeedback('Event link copied.');
    } catch {
      setCopyFeedback('Could not copy the event link.');
    }
  };

  return (
    <main
      className="events-page"
      style={{
        minHeight: '100vh',
      }}
    >
      <Navbar />
      <section className="page-shell" style={{ paddingTop: '28px', paddingBottom: '60px' }}>
        <div
          className="surface-panel"
          style={{
            borderRadius: '24px',
            padding: '18px',
            marginBottom: '18px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: isMobile ? 'stretch' : 'flex-end',
              flexDirection: isMobile ? 'column' : 'row',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'grid', gap: '8px', width: isMobile ? '100%' : 'auto' }}>
              <div className="eyebrow" style={{ width: 'fit-content', padding: '8px 12px', fontSize: isMobile ? '0.74rem' : '0.8rem' }}>
                <CalendarDays size={14} />
                {mode === 'personal' ? 'Your timeline' : 'Event timeline'}
              </div>
              <div>
                <h2
                  style={{
                    margin: 0,
                    fontSize: 'clamp(1.8rem, 3.4vw, 2.6rem)',
                    lineHeight: 0.95,
                    fontWeight: 800,
                    color: 'var(--text-primary)',
                    letterSpacing: '-0.05em',
                  }}
                >
                  Events
                </h2>
                <p
                  style={{
                    margin: '10px 0 0',
                    color: 'var(--text-secondary)',
                    fontSize: '0.94rem',
                    fontWeight: 500,
                    maxWidth: '560px',
                  }}
                >
                  Track the events you host and join across upcoming and past moments.
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', width: isMobile ? '100%' : 'auto' }}>
              <Link
                href={routes.createEvent}
                className="inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-white transition"
                style={{ background: 'var(--primary-color)', width: isMobile ? '100%' : 'auto', justifyContent: 'center' }}
              >
                <Plus size={16} />
                Create Event
              </Link>
              <div
                style={{
                  padding: '3px',
                  borderRadius: '12px',
                  background: 'var(--events-tabs-shell-bg)',
                  border: '1px solid var(--border-color)',
                  display: 'inline-flex',
                  boxShadow: 'var(--events-shadow-panel)',
                  width: isMobile ? '100%' : 'auto',
                }}
              >
                {(['upcoming', 'past'] as const).map((tab) => {
                  const active = activeTab === tab;
                  return (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      style={{
                        padding: '8px 14px',
                        borderRadius: '10px',
                        border: active ? '1px solid var(--border-strong)' : '1px solid transparent',
                        background: active ? 'var(--primary-color)' : 'transparent',
                        color: active ? 'var(--primary-foreground)' : 'var(--text-secondary)',
                        fontWeight: 700,
                        cursor: 'pointer',
                        fontSize: '0.84rem',
                        flex: isMobile ? 1 : 'initial',
                        boxShadow: active ? '0 12px 24px rgba(14,118,120,0.22)' : 'none',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      {tab === 'upcoming' ? 'Upcoming' : 'Past'}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {error && (
              <div
                style={{
                  marginBottom: '18px',
                  padding: '11px 12px',
                  borderRadius: '14px',
                  background: 'var(--events-error-bg)',
                  border: '1px solid var(--events-error-border)',
                  color: 'rgb(var(--red-dark))',
                  fontWeight: 600,
                }}
              >
            {error}
          </div>
        )}

        {loading ? (
          <div style={{ minHeight: '42vh', display: 'grid', placeItems: 'center', color: 'var(--primary-color)' }}>
            <Loader2 className="animate-spin" size={40} />
          </div>
        ) : activeGroups.length === 0 ? (
          <EmptyState tab={activeTab} personalMode={mode === 'personal'} />
        ) : (
          <Timeline
            groups={activeGroups}
            selectedSlug={selectedEvent?.slug || ''}
            onSelectEvent={openEventDetail}
          />
        )}
      </section>

      {selectedEvent || detailLoading ? (
        <EventDetailDrawer
          event={selectedEvent}
          attendees={selectedAttendees}
          loading={detailLoading}
          error={detailError}
          copyFeedback={copyFeedback}
          onClose={closeEventDetail}
          onCopy={handleCopyLink}
        />
      ) : null}
    </main>
  );
}

const rowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: '10px',
  fontSize: '0.96rem',
  fontWeight: 600,
  minWidth: 0,
  lineHeight: 1.45,
};

const drawerIconButtonStyle: React.CSSProperties = {
  width: 36,
  height: 36,
  borderRadius: '12px',
  border: '1px solid var(--border-color)',
  background: 'var(--surface-color)',
  color: 'var(--text-secondary)',
  display: 'grid',
  placeItems: 'center',
  cursor: 'pointer',
};

const drawerToolbarButtonStyle: React.CSSProperties = {
  minHeight: 36,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '7px',
  borderRadius: '12px',
  border: '1px solid var(--border-color)',
  background: 'var(--surface-color)',
  color: 'var(--text-secondary)',
  padding: '0 11px',
  fontWeight: 800,
  textDecoration: 'none',
};

const drawerInfoCardStyle: React.CSSProperties = {
  display: 'flex',
  gap: '12px',
  alignItems: 'flex-start',
  borderRadius: '18px',
  border: '1px solid var(--border-color)',
  background: 'var(--surface-color)',
  padding: '14px',
};

const drawerInfoTitleStyle: React.CSSProperties = {
  color: 'var(--text-primary)',
  fontWeight: 900,
  lineHeight: 1.35,
};

const drawerInfoTextStyle: React.CSSProperties = {
  color: 'var(--text-secondary)',
  marginTop: '4px',
  fontWeight: 600,
  lineHeight: 1.45,
};

const drawerSectionStyle: React.CSSProperties = {
  borderRadius: '20px',
  border: '1px solid var(--border-color)',
  background: 'var(--surface-color)',
  padding: '18px',
};

const drawerSectionLabelStyle: React.CSSProperties = {
  color: 'var(--text-tertiary)',
  fontSize: '0.82rem',
  fontWeight: 900,
  marginBottom: '12px',
};

const avatarStyle: React.CSSProperties = {
  width: 34,
  height: 34,
  borderRadius: '50%',
  overflow: 'hidden',
  display: 'grid',
  placeItems: 'center',
  background: 'var(--primary-soft)',
  color: 'var(--primary-color)',
  fontWeight: 900,
  flexShrink: 0,
};
