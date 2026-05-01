'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import {
  CalendarPlus2,
  CalendarRange,
  Compass,
  Menu,
  Ticket,
  X,
} from 'lucide-react';
import { routes } from '@/config/routes';

const linkStyle: React.CSSProperties = {
  color: 'var(--text-secondary)',
  fontSize: '0.92rem',
  fontWeight: 700,
  display: 'inline-flex',
  alignItems: 'center',
  gap: 7,
};

const iconButtonStyle: React.CSSProperties = {
  width: '40px',
  height: '40px',
  borderRadius: '12px',
  border: '1px solid var(--border-color)',
  background: 'var(--surface-color)',
  color: 'var(--text-secondary)',
  display: 'grid',
  placeItems: 'center',
  cursor: 'pointer',
  boxShadow: '0 10px 20px rgba(16,36,42,0.05)',
};

type NavbarProps = {
  className?: string;
  style?: React.CSSProperties;
};

const Navbar = ({ className, style }: NavbarProps = {}) => {
  const { user } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const router = useRouter();

  const createEventHref = user
    ? routes.createEvent === '/create-event'
      ? '/create-event/form'
      : routes.createEvent
    : '/create-event/continue?redirect=/create-event/form';

  const handleCreateClick = () => {
    router.push(createEventHref);
    setIsMenuOpen(false);
  };

  return (
    <nav
      className={className}
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        padding: '12px 0',
        backdropFilter: 'blur(20px)',
        background: 'var(--surface-color)',
        borderBottom: '1px solid var(--border-color)',
        ...style,
      }}
    >
      <div
        className="page-shell"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
          }}
        >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>

          <div
            className="desktop-menu"
            style={{
              display: 'none',
              alignItems: 'center',
              gap: '16px',
            }}
          >
            <Link href={routes.events} style={linkStyle}>
              <Ticket size={18} strokeWidth={2} />
              Events
            </Link>
            <Link href={routes.discover} style={linkStyle}>
              <Compass size={18} strokeWidth={2} />
              Discover
            </Link>
            <Link href={routes.calendars} style={linkStyle}>
              <CalendarRange size={18} strokeWidth={2} />
              Calendars
            </Link>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button onClick={handleCreateClick} className="primary-button desktop-menu" style={{ minHeight: '40px', display: 'none' }}>
            <CalendarPlus2 size={18} />
            Create Event
          </button>

          <button
            className="mobile-toggle"
            onClick={() => setIsMenuOpen((current) => !current)}
            style={iconButtonStyle}
            aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
          >
            {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      <style
        dangerouslySetInnerHTML={{
          __html: `
            @media (min-width: 980px) {
              .desktop-menu { display: flex !important; }
              .mobile-toggle { display: none !important; }
            }
          `,
        }}
      />

      {isMenuOpen && (
        <div className="page-shell" style={{ marginTop: '14px' }}>
          <div
            className="glass-panel"
            style={{
              borderRadius: '22px',
              padding: '14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <Link href={routes.events} onClick={() => setIsMenuOpen(false)} style={mobileLinkStyle}>
              <Ticket size={18} />
              Events
            </Link>
            <Link href={routes.discover} onClick={() => setIsMenuOpen(false)} style={mobileLinkStyle}>
              <Compass size={18} />
              Discover
            </Link>
            <Link href={routes.calendars} onClick={() => setIsMenuOpen(false)} style={mobileLinkStyle}>
              <CalendarRange size={18} />
              Calendars
            </Link>
            <button onClick={handleCreateClick} className="primary-button" style={{ width: '100%' }}>
              <CalendarPlus2 size={18} />
              Create Event
            </button>
          </div>
        </div>
      )}
    </nav>
  );
};

const mobileLinkStyle: React.CSSProperties = {
  padding: '12px 14px',
  borderRadius: '14px',
  border: '1px solid var(--border-color)',
  background: 'var(--surface-color)',
  color: 'var(--text-primary)',
  fontWeight: 700,
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
};

export default Navbar;
