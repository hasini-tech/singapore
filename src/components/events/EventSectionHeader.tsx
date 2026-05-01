'use client';

import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { CalendarDays } from 'lucide-react';
import {
  lumaListPageColors,
  lumaListPageFontStack,
} from '@/config/luma-page-theme';
import { routes } from '@/config/routes';
import { useMedia } from '@/hooks/use-media';

const C = lumaListPageColors;

type TabKey = 'events' | 'calendars' | 'discover';

type EventSectionHeaderProps = {
  active: TabKey;
  actionHref?: string;
  actionLabel?: string;
  actionIcon?: ReactNode;
};

const tabs: Array<{ key: TabKey; href: string; label: string }> = [
  { key: 'events', href: routes.luma.events, label: 'Events' },
  { key: 'calendars', href: routes.calendars, label: 'Calendars' },
  { key: 'discover', href: routes.discover, label: 'Discover' },
];

export default function EventSectionHeader({
  active,
  actionHref,
  actionLabel,
  actionIcon,
}: EventSectionHeaderProps) {
  const isMobile = useMedia('(max-width: 768px)', false);

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 20,
        borderBottom: `1px solid ${C.toolbarBorder}`,
        background: C.toolbarStrong,
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
      }}
    >
      <div
        style={{
          maxWidth: 1180,
          margin: '0 auto',
          padding: isMobile ? '12px 16px' : '14px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '14px',
          flexWrap: 'wrap',
          fontFamily: lumaListPageFontStack,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: isMobile ? '12px' : '16px',
            flexWrap: 'wrap',
            minWidth: 0,
          }}
        >
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: '999px',
              background: `linear-gradient(135deg, ${C.accentGradientFrom}, ${C.accentGradientTo})`,
              display: 'grid',
              placeItems: 'center',
              color: C.accentMuted,
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.8)',
              flexShrink: 0,
            }}
          >
            <CalendarDays size={16} />
          </div>

          <nav
            aria-label="Event sections"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: isMobile ? '8px' : '10px',
              flexWrap: 'wrap',
            }}
          >
            {tabs.map((tab) => {
              const isActive = tab.key === active;

              return (
                <Link
                  key={tab.key}
                  href={tab.href}
                  style={{
                    ...tabStyle,
                    background: isActive ? C.surfaceSoft : 'transparent',
                    color: isActive ? C.textStrong : C.textMutedStrong,
                    borderColor: isActive ? C.border : 'transparent',
                  }}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {actionHref && actionLabel ? (
          <Link
            href={actionHref}
            style={{
              ...actionStyle,
              width: isMobile ? '100%' : 'auto',
            }}
          >
            {actionLabel}
            {actionIcon}
          </Link>
        ) : null}
      </div>
    </header>
  );
}

const tabStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: 42,
  padding: '10px 14px',
  borderRadius: 14,
  border: '1px solid transparent',
  textDecoration: 'none',
  fontSize: '0.98rem',
  fontWeight: 700,
  transition: 'background 160ms ease, color 160ms ease, border-color 160ms ease',
};

const actionStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  minHeight: 46,
  padding: '12px 18px',
  borderRadius: 16,
  background: C.success,
  color: C.strongForeground,
  textDecoration: 'none',
  fontWeight: 700,
  boxShadow: C.shadowButton,
};
