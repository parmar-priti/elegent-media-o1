/**
 * THE ELEGANT MEDIA - Events Listing Page Logic
 * - Temporary mock event dataset matching Admin Panel schema (frontend preview only)
 * - Automatic Upcoming / Ongoing / Past / Unscheduled status calculation
 * - Adaptive card rendering: hides missing description, dates, or Book Now URL cleanly
 * - Filter tabs: All Events, Upcoming, Ongoing, Past Events (Unscheduled shown under All Events only)
 */

document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  const eventsGrid = document.getElementById('eventsGrid');
  const emptyState = document.getElementById('eventsEmptyState');
  const emptyTitle = document.getElementById('eventsEmptyTitle');
  const emptyDesc = document.getElementById('eventsEmptyDesc');
  const resetFilterBtn = document.getElementById('eventsResetFilterBtn');
  const filterButtons = document.querySelectorAll('.event-filter-btn');

  if (!eventsGrid || !emptyState || filterButtons.length === 0) {
    return;
  }

  /**
   * Format a local Date object as YYYY-MM-DD.
   */
  function toIsoDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  /**
   * Generate a date string offset by `days` from today for preview sample data.
   */
  function offsetFromToday(days) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + days);
    return toIsoDateString(d);
  }

  function escapeXml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  /**
   * Generate a crisp 4:5 SVG poster data URI for frontend preview (no external network dependency).
   */
  function createSamplePoster({ tag, headline, subline, dark = true, edition }) {
    const bg = dark ? '#111827' : '#fafaf9';
    const fg = dark ? '#ffffff' : '#111827';
    const muted = dark ? '#9ca3af' : '#4b5563';
    const gridColor = dark ? 'rgba(255,255,255,0.06)' : 'rgba(17,24,39,0.06)';
    const badgeBg = dark ? 'rgba(235,18,62,0.18)' : '#fff0f3';
    const safeTag = escapeXml(tag);
    const safeHeadline = escapeXml(headline);
    const safeSubline = escapeXml(subline);
    const safeEdition = escapeXml(edition);

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000">
        <defs>
          <radialGradient id="glow" cx="82%" cy="18%" r="65%">
            <stop offset="0%" stop-color="#eb123e" stop-opacity="${dark ? '0.36' : '0.16'}"/>
            <stop offset="100%" stop-color="#eb123e" stop-opacity="0"/>
          </radialGradient>
          <pattern id="dots" width="40" height="40" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.5" fill="${gridColor}"/>
          </pattern>
        </defs>
        <rect width="800" height="1000" fill="${bg}"/>
        <rect width="800" height="1000" fill="url(#dots)"/>
        <rect width="800" height="1000" fill="url(#glow)"/>
        <circle cx="660" cy="210" r="170" fill="none" stroke="#eb123e" stroke-opacity="0.28" stroke-width="2" stroke-dasharray="10 12"/>
        <circle cx="660" cy="210" r="115" fill="none" stroke="${fg}" stroke-opacity="0.14" stroke-width="1.5"/>
        <rect x="64" y="72" width="220" height="42" rx="21" fill="${badgeBg}" stroke="#eb123e" stroke-opacity="0.35"/>
        <circle cx="90" cy="93" r="5" fill="#eb123e"/>
        <text x="108" y="99" fill="#eb123e" font-family="Plus Jakarta Sans, Inter, sans-serif" font-size="18" font-weight="700" letter-spacing="2">${safeTag}</text>
        <text x="64" y="640" fill="${fg}" font-family="Plus Jakarta Sans, Inter, sans-serif" font-size="58" font-weight="800">${safeHeadline}</text>
        <text x="64" y="704" fill="${muted}" font-family="Inter, sans-serif" font-size="26" font-weight="500">${safeSubline}</text>
        <line x1="64" y1="840" x2="736" y2="840" stroke="${fg}" stroke-opacity="0.14" stroke-width="1.5"/>
        <text x="64" y="902" fill="${fg}" font-family="Plus Jakarta Sans, Inter, sans-serif" font-size="20" font-weight="700" letter-spacing="2">THE ELEGANT MEDIA</text>
        <text x="736" y="902" text-anchor="end" fill="#eb123e" font-family="Plus Jakarta Sans, Inter, sans-serif" font-size="20" font-weight="700">${safeEdition}</text>
      </svg>
    `.trim();

    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  /**
   * Temporary mock events matching the Admin Panel canonical schema.
   * Demonstrates full cards as well as adaptive cards with optional fields omitted.
   */
  const MOCK_EVENTS = [
    {
      id: 'evt-ongoing-1',
      title: 'Brand Distinction Live Lab',
      description: 'An interactive multi-day studio experience exploring visual identity systems, campaign storytelling, and conversion-focused web design.',
      startDate: offsetFromToday(-1),
      endDate: offsetFromToday(2),
      posterUrl: createSamplePoster({
        tag: 'LIVE STUDIO',
        headline: 'Brand Distinction',
        subline: 'Identity, Content & Digital Craft',
        dark: true,
        edition: '2026 SERIES'
      }),
      bookNowUrl: 'https://theelegantmedia.example.com/events/brand-distinction-lab',
      published: true,
      createdAt: offsetFromToday(-12),
      updatedAt: offsetFromToday(-2)
    },
    {
      id: 'evt-ongoing-2',
      title: '3D & CGI Product Showcase',
      description: 'Live demonstrations of product CGI, motion graphics pipelines, and high-impact social video production for modern consumer brands.',
      startDate: offsetFromToday(0),
      endDate: offsetFromToday(1),
      posterUrl: createSamplePoster({
        tag: 'CREATIVE LAB',
        headline: 'CGI & Motion',
        subline: 'Visual Production Showcase',
        dark: false,
        edition: 'OPEN SESSION'
      }),
      bookNowUrl: '', // Demonstrates card with Book Now URL omitted
      published: true,
      createdAt: offsetFromToday(-9),
      updatedAt: offsetFromToday(-1)
    },
    {
      id: 'evt-upcoming-1',
      title: 'Digital Growth Summit 2026',
      description: 'A flagship gathering for founders and marketing leaders covering organic search, paid acquisition, and full-funnel brand positioning.',
      startDate: offsetFromToday(8),
      endDate: offsetFromToday(9),
      posterUrl: createSamplePoster({
        tag: 'SUMMIT',
        headline: 'Digital Growth',
        subline: 'Strategy, Search & Performance',
        dark: true,
        edition: 'EDITION 04'
      }),
      bookNowUrl: 'https://theelegantmedia.example.com/events/digital-growth-summit',
      published: true,
      createdAt: offsetFromToday(-6),
      updatedAt: offsetFromToday(-1)
    },
    {
      id: 'evt-upcoming-2',
      title: 'UI/UX & Conversion Workshop',
      description: '', // Demonstrates card with Description omitted
      startDate: offsetFromToday(22),
      endDate: offsetFromToday(22),
      posterUrl: createSamplePoster({
        tag: 'WORKSHOP',
        headline: 'UI/UX Clinic',
        subline: 'Design Systems & Landing Pages',
        dark: false,
        edition: 'LIMITED SEATS'
      }),
      bookNowUrl: 'https://theelegantmedia.example.com/events/ui-ux-workshop',
      published: true,
      createdAt: offsetFromToday(-5),
      updatedAt: offsetFromToday(-1)
    },
    {
      id: 'evt-unscheduled-1',
      title: 'Creative Direction Open Studio',
      description: '', // Demonstrates Title + Poster only (Unscheduled)
      startDate: '',
      endDate: '',
      posterUrl: createSamplePoster({
        tag: 'STUDIO PREVIEW',
        headline: 'Open Studio',
        subline: 'Poster & Concept Exhibition',
        dark: true,
        edition: 'SPECIAL FEATURE'
      }),
      bookNowUrl: '',
      published: true,
      createdAt: offsetFromToday(-3),
      updatedAt: offsetFromToday(0)
    },
    {
      id: 'evt-past-1',
      title: 'Content & Creator Roundtable',
      description: 'An intimate evening with brand strategists and creators unpacking editorial consistency, short-form video, and audience trust.',
      startDate: offsetFromToday(-16),
      endDate: offsetFromToday(-15),
      posterUrl: createSamplePoster({
        tag: 'ROUNDTABLE',
        headline: 'Creator Forum',
        subline: 'Editorial & Influencer Strategy',
        dark: true,
        edition: 'ARCHIVE'
      }),
      bookNowUrl: 'https://theelegantmedia.example.com/events/creator-roundtable',
      published: true,
      createdAt: offsetFromToday(-30),
      updatedAt: offsetFromToday(-15)
    },
    {
      id: 'evt-draft-1',
      title: 'Internal Brand Sprint (Draft)',
      description: 'Unpublished draft that must stay hidden from the public Events listing.',
      startDate: offsetFromToday(30),
      endDate: offsetFromToday(31),
      posterUrl: '',
      bookNowUrl: '',
      published: false,
      createdAt: offsetFromToday(-2),
      updatedAt: offsetFromToday(0)
    }
  ];

  /**
   * Future MongoDB API adapter hook.
   * Replace the resolved mock array with `fetch('/api/events')` during backend integration.
   */
  async function fetchPublicEvents() {
    return MOCK_EVENTS.filter((evt) => Boolean(evt.published));
  }

  /**
   * Parse YYYY-MM-DD into a local midnight Date object.
   */
  function parseLocalDate(dateStr) {
    if (typeof dateStr !== 'string' || !dateStr.trim()) return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
    if (!match) {
      const parsed = new Date(dateStr);
      if (Number.isNaN(parsed.getTime())) return null;
      parsed.setHours(0, 0, 0, 0);
      return parsed;
    }
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    return new Date(year, month, day, 0, 0, 0, 0);
  }

  /**
   * Determine event status ('upcoming' | 'ongoing' | 'past' | 'unscheduled') from dates.
   * Never invents dates when missing.
   */
  function getEventStatus(startDateStr, endDateStr, referenceDate = new Date()) {
    const start = parseLocalDate(startDateStr);
    const end = parseLocalDate(endDateStr || startDateStr);
    if (!start || !end) return 'unscheduled';

    const today = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate(),
      0, 0, 0, 0
    );

    if (today < start) return 'upcoming';
    if (today > end) return 'past';
    return 'ongoing';
  }

  /**
   * Format event start and end dates cleanly. Returns empty string if unscheduled.
   */
  function formatDateRange(startDateStr, endDateStr) {
    const start = parseLocalDate(startDateStr);
    const end = parseLocalDate(endDateStr || startDateStr);
    if (!start) return '';

    const fullFormatter = new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });

    if (!end || start.getTime() === end.getTime()) {
      return fullFormatter.format(start);
    }

    const sameYear = start.getFullYear() === end.getFullYear();
    const sameMonth = sameYear && start.getMonth() === end.getMonth();

    if (sameMonth) {
      const monthName = new Intl.DateTimeFormat('en-US', { month: 'short' }).format(start);
      return `${monthName} ${start.getDate()} – ${end.getDate()}, ${start.getFullYear()}`;
    }

    if (sameYear) {
      const shortFormatter = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
      return `${shortFormatter.format(start)} – ${fullFormatter.format(end)}`;
    }

    return `${fullFormatter.format(start)} – ${fullFormatter.format(end)}`;
  }

  /**
   * Validate external booking URLs (allow http/https only).
   */
  function getSafeExternalUrl(rawUrl) {
    if (typeof rawUrl !== 'string' || !rawUrl.trim()) return null;
    try {
      const parsed = new URL(rawUrl.trim());
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.toString();
      }
    } catch (_) {
      return null;
    }
    return null;
  }

  const STATUS_META = {
    ongoing: { label: 'Ongoing', className: 'status-ongoing', order: 0 },
    upcoming: { label: 'Upcoming', className: 'status-upcoming', order: 1 },
    unscheduled: { label: 'Unscheduled', className: 'status-past', order: 2 },
    past: { label: 'Past Event', className: 'status-past', order: 3 }
  };

  let activeFilter = 'all';
  let loadedEvents = [];

  /**
   * Sort events predictably per filter view.
   */
  function sortEvents(events, filter) {
    return [...events].sort((a, b) => {
      if (filter === 'all') {
        const orderDiff = STATUS_META[a.status].order - STATUS_META[b.status].order;
        if (orderDiff !== 0) return orderDiff;
      }

      const aStart = parseLocalDate(a.startDate)?.getTime() || 0;
      const bStart = parseLocalDate(b.startDate)?.getTime() || 0;

      if (a.status === 'past' && b.status === 'past') {
        return bStart - aStart;
      }
      return aStart - bStart;
    });
  }

  /**
   * Create an adaptive event card element.
   * Only renders sections with actual data (no empty labels, blank gaps, or broken images).
   */
  function createEventCard(eventItem) {
    const card = document.createElement('article');
    card.className = 'event-card';

    // 1. Fixed 4:5 Poster Frame
    const posterWrap = document.createElement('div');
    posterWrap.className = 'event-poster-wrap';

    const fallbackPoster = createSamplePoster({
      tag: 'EVENT',
      headline: (eventItem.title || 'Event').slice(0, 18),
      subline: 'The Elegant Media',
      dark: true,
      edition: '4:5 POSTER'
    });

    const posterImg = document.createElement('img');
    posterImg.className = 'event-poster-img';
    posterImg.src = (typeof eventItem.posterUrl === 'string' && eventItem.posterUrl.trim())
      ? eventItem.posterUrl.trim()
      : fallbackPoster;
    posterImg.alt = `${eventItem.title || 'Event'} poster`;
    posterImg.loading = 'lazy';
    posterImg.addEventListener('error', () => {
      posterImg.src = fallbackPoster;
    }, { once: true });

    posterWrap.appendChild(posterImg);
    card.appendChild(posterWrap);

    // 2. Adaptive Card Body
    const body = document.createElement('div');
    body.className = 'event-card-body';

    // Date & Status Meta Row (ONLY rendered when valid dates exist)
    const formattedDate = formatDateRange(eventItem.startDate, eventItem.endDate);
    if (formattedDate && eventItem.status !== 'unscheduled') {
      const statusInfo = STATUS_META[eventItem.status] || STATUS_META.upcoming;
      const metaRow = document.createElement('div');
      metaRow.className = 'event-meta-row';

      const dateEl = document.createElement('span');
      dateEl.className = 'event-date';
      dateEl.innerHTML = `
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect width="18" height="18" x="3" y="4" rx="2" ry="2"></rect>
          <line x1="16" y1="2" x2="16" y2="6"></line>
          <line x1="8" y1="2" x2="8" y2="6"></line>
          <line x1="3" y1="10" x2="21" y2="10"></line>
        </svg>
      `;
      const dateText = document.createElement('span');
      dateText.textContent = formattedDate;
      dateEl.appendChild(dateText);

      const statusBadge = document.createElement('span');
      statusBadge.className = `event-status-badge ${statusInfo.className}`;
      statusBadge.textContent = statusInfo.label;

      metaRow.appendChild(dateEl);
      metaRow.appendChild(statusBadge);
      body.appendChild(metaRow);
    }

    // Title (Always required)
    const titleEl = document.createElement('h2');
    titleEl.className = 'event-title';
    titleEl.textContent = (eventItem.title || '').trim() || 'Untitled Event';
    body.appendChild(titleEl);

    // Description (Hidden completely if missing)
    const cleanDesc = typeof eventItem.description === 'string' ? eventItem.description.trim() : '';
    if (cleanDesc) {
      const descEl = document.createElement('p');
      descEl.className = 'event-desc';
      descEl.textContent = cleanDesc;
      body.appendChild(descEl);
    }

    // Book Now CTA (Hidden completely if Book Now URL is missing or invalid)
    const safeUrl = getSafeExternalUrl(eventItem.bookNowUrl);
    if (safeUrl) {
      const actionsEl = document.createElement('div');
      actionsEl.className = 'event-card-actions';

      const bookLink = document.createElement('a');
      bookLink.className = 'btn btn-primary event-book-btn';
      bookLink.href = safeUrl;
      bookLink.target = '_blank';
      bookLink.rel = 'noopener noreferrer';
      bookLink.innerHTML = 'Book Now <span class="btn-arrow">→</span>';

      actionsEl.appendChild(bookLink);
      body.appendChild(actionsEl);
    }

    card.appendChild(body);
    return card;
  }

  /**
   * Render filtered events or show the empty state.
   */
  function renderEvents() {
    const now = new Date();
    const enrichedEvents = loadedEvents.map((evt) => ({
      ...evt,
      status: getEventStatus(evt.startDate, evt.endDate, now)
    }));

    // Unscheduled events appear under All Events, not under date-based filters
    const filtered = activeFilter === 'all'
      ? enrichedEvents
      : enrichedEvents.filter((evt) => evt.status === activeFilter);

    const ordered = sortEvents(filtered, activeFilter);

    eventsGrid.innerHTML = '';

    if (ordered.length === 0) {
      eventsGrid.hidden = true;
      emptyState.hidden = false;

      const filterCopy = {
        all: {
          title: 'No Events Available',
          desc: 'There are currently no published events. Check back soon for upcoming showcases and workshops.'
        },
        upcoming: {
          title: 'No Upcoming Events',
          desc: 'New sessions and brand experiences are currently being planned. Browse all events or check back soon.'
        },
        ongoing: {
          title: 'No Ongoing Events Right Now',
          desc: 'There are no live events running today. Explore upcoming sessions or browse all events.'
        },
        past: {
          title: 'No Past Events Yet',
          desc: 'Completed event archives will appear here once sessions conclude.'
        }
      };

      const copy = filterCopy[activeFilter] || filterCopy.all;
      emptyTitle.textContent = copy.title;
      emptyDesc.textContent = copy.desc;
      resetFilterBtn.hidden = activeFilter === 'all';
      return;
    }

    eventsGrid.hidden = false;
    emptyState.hidden = true;

    const fragment = document.createDocumentFragment();
    ordered.forEach((evt) => {
      fragment.appendChild(createEventCard(evt));
    });
    eventsGrid.appendChild(fragment);
  }

  /**
   * Switch active filter tab and re-render.
   */
  function setActiveFilter(filterValue) {
    activeFilter = filterValue;

    filterButtons.forEach((btn) => {
      const isMatch = btn.getAttribute('data-filter') === filterValue;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
    });

    renderEvents();
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextFilter = btn.getAttribute('data-filter') || 'all';
      setActiveFilter(nextFilter);
    });
  });

  if (resetFilterBtn) {
    resetFilterBtn.addEventListener('click', () => {
      setActiveFilter('all');
    });
  }

  fetchPublicEvents().then((events) => {
    loadedEvents = events;
    renderEvents();
  });
});
