'use client';

import Link from 'next/link';
import { useEffect, useState, type CSSProperties } from 'react';
import { useTheme } from 'next-themes';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Globe2,
  Loader2,
  MapPin,
  Users,
} from 'lucide-react';
import {
  lumaListPageColors,
  lumaListPageFontStack,
} from '@/config/luma-page-theme';
import { routes } from '@/config/routes';
import { useMedia } from '@/hooks/use-media';
import api from '@/lib/api';

type CalendarPageColors = Record<keyof typeof lumaListPageColors, string>;

const lumaListPageDarkColors: CalendarPageColors = {
  ...lumaListPageColors,
  bg: '#070b0f',
  bgAlt: '#0b1117',
  bgCanvas: '#090f14',
  text: '#e5edf4',
  textStrong: '#f7fafc',
  textMuted: '#a7b4c3',
  textMutedStrong: '#cbd5e1',
  textSoft: '#9aa8b7',
  textSubtle: '#7b8898',
  textTertiary: '#8b98aa',
  surface: '#0d151c',
  surfaceRaised: '#111b24',
  surfaceSoft: '#17222c',
  surfaceHover: '#1d2a36',
  border: '#263644',
  borderSoft: '#223240',
  borderWarm: '#244147',
  borderDashed: '#36515d',
  borderCard: '#2a3b49',
  borderActive: '#22a6aa',
  strong: '#f8fafc',
  strongForeground: '#071013',
  accent: '#45c5c9',
  accentStrong: '#6bd8db',
  accentSoft: 'rgba(69, 197, 201, 0.14)',
  accentMuted: '#64d0d3',
  accentGradientFrom: '#102b31',
  accentGradientTo: '#0f242c',
  success: '#2db7bb',
  successSoft: 'rgba(45, 183, 187, 0.16)',
  secondary: '#4fcbd0',
  secondarySoft: 'rgba(79, 203, 208, 0.16)',
  rose: '#fb7185',
  roseSoft: 'rgba(251, 113, 133, 0.14)',
  danger: '#f87171',
  dangerSoft: 'rgba(248, 113, 113, 0.14)',
  overlay: 'rgba(0, 0, 0, 0.38)',
  toolbar: 'rgba(13, 21, 28, 0.92)',
  toolbarStrong: 'rgba(17, 27, 36, 0.96)',
  toolbarBorder: 'rgba(148, 163, 184, 0.20)',
  shadowPanel: '0 18px 44px rgba(0, 0, 0, 0.28)',
  shadowCard: '0 16px 36px rgba(0, 0, 0, 0.24)',
  shadowCardActive: '0 22px 44px rgba(0, 0, 0, 0.34)',
  shadowButton: '0 16px 28px rgba(45, 183, 187, 0.22)',
  shadowDrawer: '-24px 0 80px rgba(0, 0, 0, 0.42)',
  drawerScrim: 'rgba(3, 7, 10, 0.72)',
  drawerSurface: 'rgba(13, 21, 28, 0.98)',
  drawerToolbar: 'rgba(17, 27, 36, 0.94)',
  drawerToolbarBorder: '#223240',
};

type OwnerCalendar = {
  id: string;
  name: string;
  slug: string;
  description: string;
  tint_color: string;
  location_scope: 'city' | 'global';
  city: string;
  subscriber_count: number;
  is_default: boolean;
  event_count: number;
  upcoming_event_count: number;
};

function formatCountLabel(
  value: number,
  singular: string,
  plural = `${singular}s`
) {
  return `${value} ${value === 1 ? singular : plural}`;
}

function getTintColor(value: string | undefined, colors: CalendarPageColors) {
  const next = value?.trim();
  return next || colors.success;
}

function EmptyState({ colors: C }: { colors: CalendarPageColors }) {
  return (
    <div
      style={{
        borderRadius: '26px',
        border: `1px dashed ${C.borderDashed}`,
        background: C.surfaceRaised,
        padding: '42px 24px',
        textAlign: 'center',
      }}
    >
      <div
        style={{
          fontSize: '1.4rem',
          fontWeight: 800,
          letterSpacing: '-0.03em',
          color: C.textStrong,
        }}
      >
        No calendars yet
      </div>
      <p
        style={{
          margin: '10px auto 0',
          maxWidth: 460,
          color: C.textMuted,
          lineHeight: 1.7,
        }}
      >
        Create your first calendar to start grouping events into a shared
        workspace.
      </p>
      <Link
        href={routes.calendarsCreate}
        style={{ ...getCreateButtonStyle(C), marginTop: 18 }}
      >
        Create your first calendar
        <ArrowRight size={15} />
      </Link>
    </div>
  );
}

export default function CalendarsPage() {
  const isMobile = useMedia('(max-width: 768px)', false);
  const { resolvedTheme, theme } = useTheme();
  const isDarkTheme = (resolvedTheme ?? theme) === 'dark';
  const C: CalendarPageColors = isDarkTheme
    ? lumaListPageDarkColors
    : lumaListPageColors;
  const [calendars, setCalendars] = useState<OwnerCalendar[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadCalendars() {
      setLoading(true);
      setError('');

      try {
        const response = await api.get('/events/calendars');
        if (!active) return;
        setCalendars(
          Array.isArray(response.data) ? (response.data as OwnerCalendar[]) : []
        );
      } catch (err: any) {
        if (!active) return;
        setError(err?.response?.data?.detail || 'Unable to load calendars.');
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadCalendars();

    return () => {
      active = false;
    };
  }, []);

  return (
    <main
      style={{
        minHeight: '100vh',
        background:
          isDarkTheme
            ? 'linear-gradient(180deg, rgba(7,11,15,0.96) 0%, rgba(11,17,23,0.98) 42%, #090f14 100%)'
            : 'linear-gradient(180deg, rgba(247,250,252,0.72) 0%, rgba(255,255,255,0.96) 30%, #f8fbfd 100%)',
        color: C.text,
        fontFamily: lumaListPageFontStack,
      }}
    >
      <section
        style={{
          maxWidth: 1180,
          margin: '0 auto',
          padding: isMobile ? '20px 16px 56px' : '30px 20px 84px',
        }}
      >
        <div
          style={{
            display: 'grid',
            gap: isMobile ? '18px' : '24px',
            borderRadius: isMobile ? '24px' : '30px',
            border: `1px solid ${C.borderSoft}`,
            background:
              isDarkTheme
                ? 'radial-gradient(circle at top, rgba(22,70,76,0.48), rgba(13,21,28,0.98) 34%, rgba(9,15,20,0.98) 100%)'
                : 'radial-gradient(circle at top, rgba(226,242,245,0.9), rgba(255,255,255,0.98) 34%, rgba(248,251,253,0.98) 100%)',
            padding: isMobile ? '18px' : '20px',
            boxShadow: C.shadowPanel,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: isMobile ? 'stretch' : 'flex-end',
              gap: '18px',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'grid', gap: '10px' }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 12px',
                  borderRadius: '999px',
                  background: C.surfaceSoft,
                  border: `1px solid ${C.borderWarm}`,
                  color: C.accentMuted,
                  fontWeight: 800,
                  fontSize: '0.78rem',
                  width: 'fit-content',
                }}
              >
                <CheckCircle2 size={14} />
                Your calendar workspace
              </div>

              <div>
                <h1
                  style={{
                    margin: 0,
                    fontSize: 'clamp(2.2rem, 5vw, 3.4rem)',
                    lineHeight: 0.95,
                    letterSpacing: '-0.06em',
                    color: C.textStrong,
                  }}
                >
                  Calendars
                </h1>
                <p
                  style={{
                    margin: '10px 0 0',
                    color: C.textMuted,
                    fontSize: '1rem',
                    maxWidth: 700,
                    lineHeight: 1.7,
                  }}
                >
                  Create calendars to organize events, manage attendees, and
                  share your event collection with a clean, modern workspace
                  view.
                </p>
              </div>
            </div>

            {isMobile ? (
              <Link href={routes.calendarsCreate} style={getCreateButtonStyle(C)}>
                Create Calendar
                <ArrowRight size={15} />
              </Link>
            ) : null}
          </div>

          <section
            style={{
              borderRadius: isMobile ? '24px' : '30px',
              border: `1px solid ${C.borderSoft}`,
              background:
                isDarkTheme
                  ? 'linear-gradient(180deg, rgba(17,27,36,0.98) 0%, rgba(13,21,28,0.96) 100%)'
                  : 'linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(247,250,252,0.96) 100%)',
              padding: isMobile ? '20px' : '28px',
              boxShadow: C.shadowPanel,
            }}
          >
            <div
              style={{
                display: 'grid',
                gap: '10px',
                maxWidth: 720,
              }}
            >
              <h2
                style={{
                  margin: 0,
                  fontSize: '1.8rem',
                  lineHeight: 1.05,
                  letterSpacing: '-0.04em',
                  color: C.textStrong,
                }}
              >
                Your calendar workspace
              </h2>
              <p
                style={{
                  margin: 0,
                  color: C.textMuted,
                  lineHeight: 1.75,
                }}
              >
                Each calendar can hold public or city-specific events, giving
                you a clean way to group launches, community meetups, and brand
                programs.
              </p>
            </div>
          </section>

          {error ? (
            <div
              style={{
                padding: '14px 16px',
                borderRadius: '18px',
                background: C.dangerSoft,
                border: `1px solid ${C.roseSoft}`,
                color: C.danger,
                fontWeight: 700,
              }}
            >
              {error}
            </div>
          ) : null}

          <section
            style={{
              borderRadius: isMobile ? '24px' : '32px',
              border: `1px solid ${C.borderSoft}`,
              background: C.surface,
              padding: isMobile ? '18px' : '26px',
              boxShadow: C.shadowPanel,
            }}
          >
            {loading ? (
              <div
                style={{
                  minHeight: 240,
                  display: 'grid',
                  placeItems: 'center',
                  color: C.accentMuted,
                }}
              >
                <Loader2 className="animate-spin" size={36} />
              </div>
            ) : calendars.length === 0 ? (
              <EmptyState colors={C} />
            ) : (
              <div
                style={{
                  display: 'grid',
                  gap: isMobile ? '14px' : '18px',
                  gridTemplateColumns: isMobile
                    ? 'minmax(0, 1fr)'
                    : 'repeat(auto-fit, minmax(280px, 1fr))',
                }}
              >
                {calendars.map((calendar) => {
                  const tint = getTintColor(calendar.tint_color, C);

                  return (
                    <article
                      key={calendar.id}
                      style={{
                        borderRadius: isMobile ? '22px' : '28px',
                        border: `1px solid ${C.borderCard}`,
                        background: C.surfaceRaised,
                        padding: isMobile ? '18px' : '22px',
                        boxShadow: C.shadowCard,
                        display: 'grid',
                        gap: isMobile ? '14px' : '18px',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          justifyContent: 'space-between',
                          gap: '16px',
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '8px',
                              marginBottom: '10px',
                              padding: '6px 10px',
                              borderRadius: '999px',
                              background: C.accentSoft,
                              color: C.accent,
                              fontSize: '0.76rem',
                              fontWeight: 800,
                            }}
                          >
                            {calendar.location_scope === 'city'
                              ? calendar.city || 'City calendar'
                              : 'Global calendar'}
                          </div>
                          <h3
                            style={{
                              margin: 0,
                              fontSize: '1.45rem',
                              lineHeight: 1.15,
                              letterSpacing: '-0.03em',
                              color: C.text,
                            }}
                          >
                            {calendar.name}
                          </h3>
                        </div>

                        <span
                          aria-hidden="true"
                          style={{
                            width: 18,
                            height: 18,
                            borderRadius: '999px',
                            background: tint,
                            boxShadow: `0 0 0 6px ${C.surfaceSoft}`,
                            flexShrink: 0,
                            marginTop: 4,
                          }}
                        />
                      </div>

                      <p
                        style={{
                          margin: 0,
                          color: C.textMuted,
                          lineHeight: 1.7,
                          minHeight: 54,
                        }}
                      >
                        {calendar.description || 'No description added yet.'}
                      </p>

                      <div
                        style={{
                          display: 'grid',
                          gap: '10px',
                          gridTemplateColumns: isMobile
                            ? 'minmax(0, 1fr)'
                            : 'repeat(auto-fit, minmax(150px, 1fr))',
                        }}
                      >
                        <div style={getStatCardStyle(C)}>
                          <div style={getStatLabelStyle(C)}>
                            <Users size={15} />
                            Audience
                          </div>
                          <div style={getStatValueStyle(C)}>
                            {formatCountLabel(
                              calendar.subscriber_count,
                              'subscriber'
                            )}
                          </div>
                        </div>

                        <div style={getStatCardStyle(C)}>
                          <div style={getStatLabelStyle(C)}>
                            <CalendarDays size={15} />
                            Events
                          </div>
                          <div style={getStatValueStyle(C)}>
                            {formatCountLabel(calendar.event_count, 'event')}
                          </div>
                        </div>

                        <div style={getStatCardStyle(C)}>
                          <div style={getStatLabelStyle(C)}>
                            {calendar.location_scope === 'city' ? (
                              <MapPin size={15} />
                            ) : (
                              <Globe2 size={15} />
                            )}
                            Scope
                          </div>
                          <div style={getStatValueStyle(C)}>
                            {calendar.location_scope === 'city'
                              ? calendar.city || 'City'
                              : 'Global'}
                          </div>
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: '12px',
                          flexWrap: 'wrap',
                          flexDirection: isMobile ? 'column' : 'row',
                          alignItems: isMobile ? 'stretch' : 'center',
                        }}
                      >
                        <div
                          style={{
                            color: C.textTertiary,
                            fontSize: '0.92rem',
                            fontWeight: 700,
                          }}
                        >
                          {formatCountLabel(
                            calendar.upcoming_event_count,
                            'upcoming event'
                          )}
                        </div>

                        <Link
                          href={`/calendars/${calendar.slug}`}
                          style={{
                            ...getSecondaryActionStyle(C),
                            width: isMobile ? '100%' : 'auto',
                          }}
                        >
                          View calendar
                          <ArrowRight size={15} />
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </section>
    </main>
  );
}

function getCreateButtonStyle(C: CalendarPageColors): CSSProperties {
  return {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '8px',
  padding: '12px 18px',
  borderRadius: '16px',
  background: C.success,
  color: C.strongForeground,
  textDecoration: 'none',
  fontWeight: 700,
  boxShadow: C.shadowButton,
  width: 'fit-content',
  };
}

function getSecondaryActionStyle(C: CalendarPageColors): CSSProperties {
  return {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '8px',
  borderRadius: '14px',
  padding: '11px 14px',
  background: C.strong,
  color: C.strongForeground,
  border: `1px solid ${C.strong}`,
  textDecoration: 'none',
  fontWeight: 700,
  };
}

function getStatCardStyle(C: CalendarPageColors): CSSProperties {
  return {
    borderRadius: '18px',
    border: `1px solid ${C.borderSoft}`,
    background: C.surfaceSoft,
    padding: '14px 16px',
  };
}

function getStatLabelStyle(C: CalendarPageColors): CSSProperties {
  return {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    fontSize: '0.78rem',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    fontWeight: 800,
    color: C.accentMuted,
  };
}

function getStatValueStyle(C: CalendarPageColors): CSSProperties {
  return {
    marginTop: '8px',
    fontSize: '1rem',
    fontWeight: 700,
    color: C.text,
    lineHeight: 1.5,
  };
}























