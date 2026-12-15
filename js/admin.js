/**
 * THE ELEGANT MEDIA - Admin Dashboard Logic (Frontend Preview)
 * - Mock login & navigation (no permanent localStorage backend replacement)
 * - In-memory data services structured for future MongoDB + Cloudinary API integration
 * - Consistent Event schema & adaptive Public Card preview matching js/events.js
 * - Complete Events CRUD, 4:5 poster upload/replacement preview, and Inquiries management
 */

document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  /* =========================================================================
     DATE & POSTER UTILITIES (Consistent with js/events.js)
     ========================================================================= */
  function toIsoDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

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

  function createSamplePoster({ tag, headline, subline, dark = true, edition }) {
    const bg = dark ? '#111827' : '#fafaf9';
    const fg = dark ? '#ffffff' : '#111827';
    const muted = dark ? '#9ca3af' : '#4b5563';
    const gridColor = dark ? 'rgba(255,255,255,0.06)' : 'rgba(17,24,39,0.06)';
    const badgeBg = dark ? 'rgba(235,18,62,0.18)' : '#fff0f3';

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
        <text x="108" y="99" fill="#eb123e" font-family="Plus Jakarta Sans, Inter, sans-serif" font-size="18" font-weight="700" letter-spacing="2">${escapeXml(tag)}</text>
        <text x="64" y="640" fill="${fg}" font-family="Plus Jakarta Sans, Inter, sans-serif" font-size="58" font-weight="800">${escapeXml(headline)}</text>
        <text x="64" y="704" fill="${muted}" font-family="Inter, sans-serif" font-size="26" font-weight="500">${escapeXml(subline)}</text>
        <line x1="64" y1="840" x2="736" y2="840" stroke="${fg}" stroke-opacity="0.14" stroke-width="1.5"/>
        <text x="64" y="902" fill="${fg}" font-family="Plus Jakarta Sans, Inter, sans-serif" font-size="20" font-weight="700" letter-spacing="2">THE ELEGANT MEDIA</text>
        <text x="736" y="902" text-anchor="end" fill="#eb123e" font-family="Plus Jakarta Sans, Inter, sans-serif" font-size="20" font-weight="700">${escapeXml(edition)}</text>
      </svg>
    `.trim();

    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  function parseLocalDate(dateStr) {
    if (typeof dateStr !== 'string' || !dateStr.trim()) return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
    if (!match) {
      const parsed = new Date(dateStr);
      if (Number.isNaN(parsed.getTime())) return null;
      parsed.setHours(0, 0, 0, 0);
      return parsed;
    }
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 0, 0, 0, 0);
  }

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

  function formatDateRange(startDateStr, endDateStr) {
    const start = parseLocalDate(startDateStr);
    const end = parseLocalDate(endDateStr || startDateStr);
    if (!start) return '';

    const fullFmt = new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });

    if (!end || start.getTime() === end.getTime()) {
      return fullFmt.format(start);
    }

    const sameYear = start.getFullYear() === end.getFullYear();
    const sameMonth = sameYear && start.getMonth() === end.getMonth();

    if (sameMonth) {
      const m = new Intl.DateTimeFormat('en-US', { month: 'short' }).format(start);
      return `${m} ${start.getDate()} – ${end.getDate()}, ${start.getFullYear()}`;
    }

    if (sameYear) {
      const shortFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
      return `${shortFmt.format(start)} – ${fullFmt.format(end)}`;
    }

    return `${fullFmt.format(start)} – ${fullFmt.format(end)}`;
  }

  function formatSingleDate(dateStr) {
    const d = parseLocalDate(dateStr);
    if (!d) return '';
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }).format(d);
  }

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
    ongoing: { label: 'Ongoing', pillClass: 'status-ongoing' },
    upcoming: { label: 'Upcoming', pillClass: 'status-upcoming' },
    past: { label: 'Past Event', pillClass: 'status-past' },
    unscheduled: { label: 'Unscheduled', pillClass: 'status-unscheduled' }
  };

  /* =========================================================================
     IN-MEMORY MOCK STORE & API-READY SERVICE ADAPTERS
     ========================================================================= */
  const SAMPLE_POSTER_PRESETS = [
    () => createSamplePoster({
      tag: 'FEATURED',
      headline: 'Brand Showcase',
      subline: 'Strategy, Design & Digital Impact',
      dark: true,
      edition: '2026 SERIES'
    }),
    () => createSamplePoster({
      tag: 'WORKSHOP',
      headline: 'Creative Studio',
      subline: 'Identity & Visual Storytelling',
      dark: false,
      edition: 'OPEN SESSION'
    })
  ];
  let samplePosterIdx = 0;

  let eventsStore = [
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
      bookNowUrl: '',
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
      description: '',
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
      description: '',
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
      description: 'Draft planning session awaiting final 4:5 poster upload before publishing.',
      startDate: offsetFromToday(30),
      endDate: offsetFromToday(31),
      posterUrl: '',
      bookNowUrl: '',
      published: false,
      createdAt: offsetFromToday(-2),
      updatedAt: offsetFromToday(0)
    }
  ];

  let inquiriesStore = [
    {
      id: 'inq-101',
      name: 'Aarav Mehta',
      email: 'aarav.mehta@novaretail.in',
      phone: '+91 98250 11420',
      service: 'Digital 360° Branding',
      message: 'We are launching a new D2C skincare line next quarter and need complete visual identity, packaging direction, and launch campaign support.',
      submittedAt: offsetFromToday(0),
      status: 'New'
    },
    {
      id: 'inq-102',
      name: 'Sneha Kulkarni',
      email: 'sneha@vervearchitects.com',
      phone: '+91 98981 44512',
      service: 'Website Development',
      message: 'Looking to redesign our corporate portfolio website with faster mobile performance and a clean project inquiry flow.',
      submittedAt: offsetFromToday(-1),
      status: 'New'
    },
    {
      id: 'inq-103',
      name: 'Rohan Desai',
      email: 'rohan.d@zenithfoods.co',
      phone: '+91 97123 88901',
      service: 'Social Media Marketing',
      message: 'Interested in monthly short-form video reels and performance marketing for our restaurant group across Ahmedabad and Surat.',
      submittedAt: offsetFromToday(-3),
      status: 'Contacted'
    },
    {
      id: 'inq-104',
      name: 'Kavya Nair',
      email: 'kavya@luminahealth.io',
      phone: '+91 99090 33118',
      service: 'UI/UX Design',
      message: 'Need a high-converting landing page UI/UX design for our upcoming wellness app launch.',
      submittedAt: offsetFromToday(-7),
      status: 'Resolved'
    }
  ];

  /**
   * API-ready async service wrappers (currently operate on in-memory stores).
   * Replace internals with fetch('/api/admin/...') when connecting MongoDB + Cloudinary.
   */
  const AdminDataService = {
    async listEvents() {
      return [...eventsStore];
    },
    async createEvent(payload) {
      const now = offsetFromToday(0);
      const record = {
        id: `evt-${Date.now()}`,
        title: payload.title,
        posterUrl: payload.posterUrl,
        description: payload.description,
        startDate: payload.startDate,
        endDate: payload.endDate,
        bookNowUrl: payload.bookNowUrl,
        published: Boolean(payload.published),
        createdAt: now,
        updatedAt: now
      };
      eventsStore.unshift(record);
      return record;
    },
    async updateEvent(id, payload) {
      const idx = eventsStore.findIndex((e) => e.id === id);
      if (idx === -1) throw new Error('Event not found');
      eventsStore[idx] = {
        ...eventsStore[idx],
        ...payload,
        updatedAt: offsetFromToday(0)
      };
      return eventsStore[idx];
    },
    async deleteEvent(id) {
      eventsStore = eventsStore.filter((e) => e.id !== id);
    },
    async listInquiries() {
      return [...inquiriesStore];
    },
    async updateInquiryStatus(id, status) {
      const idx = inquiriesStore.findIndex((i) => i.id === id);
      if (idx === -1) throw new Error('Inquiry not found');
      inquiriesStore[idx] = { ...inquiriesStore[idx], status };
      return inquiriesStore[idx];
    },
    async deleteInquiry(id) {
      inquiriesStore = inquiriesStore.filter((i) => i.id !== id);
    }
  };

  /* =========================================================================
     STATE & DOM REFERENCES
     ========================================================================= */
  const state = {
    authenticated: false,
    activeNav: 'dashboard',
    eventFilter: 'all',
    eventSearch: '',
    inquiryFilter: 'all',
    inquirySearch: '',
    editingEventId: null,
    draftPosterUrl: '',
    draftPosterFileName: '',
    pendingDelete: null, // { type: 'event' | 'inquiry', id, label }
    activeInquiryId: null
  };

  // Login DOM
  const loginView = document.getElementById('adminLoginView');
  const appShell = document.getElementById('adminAppShell');
  const loginForm = document.getElementById('adminLoginForm');
  const loginIdentifier = document.getElementById('loginIdentifier');
  const loginPassword = document.getElementById('loginPassword');
  const togglePasswordBtn = document.getElementById('togglePasswordBtn');
  const eyeIconShow = document.getElementById('eyeIconShow');
  const eyeIconHide = document.getElementById('eyeIconHide');
  const fillDemoBtn = document.getElementById('fillDemoBtn');
  const loginErrorBanner = document.getElementById('loginErrorBanner');
  const logoutBtn = document.getElementById('logoutBtn');

  // Navigation & Topbar DOM
  const sidebar = document.getElementById('adminSidebar');
  const sidebarOverlay = document.getElementById('sidebarOverlay');
  const mobileSidebarBtn = document.getElementById('mobileSidebarBtn');
  const sidebarCloseBtn = document.getElementById('sidebarCloseBtn');
  const sidebarNavButtons = document.querySelectorAll('.sidebar-nav-item[data-nav]');
  const topbarTitle = document.getElementById('topbarTitle');
  const topbarSubtitle = document.getElementById('topbarSubtitle');
  const topbarAddEventBtn = document.getElementById('topbarAddEventBtn');
  const sidebarEventsCount = document.getElementById('sidebarEventsCount');
  const sidebarNewInquiriesCount = document.getElementById('sidebarNewInquiriesCount');

  // Views
  const views = {
    dashboard: document.getElementById('view-dashboard'),
    events: document.getElementById('view-events'),
    inquiries: document.getElementById('view-inquiries'),
    settings: document.getElementById('view-settings')
  };

  // Events List & Form DOM
  const eventsListView = document.getElementById('eventsListView');
  const eventFormView = document.getElementById('eventFormView');
  const eventsSearchInput = document.getElementById('eventsSearchInput');
  const eventFilterChips = document.querySelectorAll('[data-event-filter]');
  const eventsTableWrap = document.getElementById('eventsTableWrap');
  const eventsTableBody = document.getElementById('eventsTableBody');
  const eventsMobileList = document.getElementById('eventsMobileList');
  const eventsAdminEmptyState = document.getElementById('eventsAdminEmptyState');

  const eventEditorForm = document.getElementById('eventEditorForm');
  const eventFormHeading = document.getElementById('eventFormHeading');
  const eventEditIdInput = document.getElementById('eventEditId');
  const eventTitleInput = document.getElementById('eventTitleInput');
  const eventPosterFileInput = document.getElementById('eventPosterFileInput');
  const selectPosterBtn = document.getElementById('selectPosterBtn');
  const useSamplePosterBtn = document.getElementById('useSamplePosterBtn');
  const removePosterBtn = document.getElementById('removePosterBtn');
  const posterFileNameText = document.getElementById('posterFileNameText');
  const eventDescInput = document.getElementById('eventDescInput');
  const eventStartDateInput = document.getElementById('eventStartDateInput');
  const eventEndDateInput = document.getElementById('eventEndDateInput');
  const clearDatesBtn = document.getElementById('clearDatesBtn');
  const editorComputedStatus = document.getElementById('editorComputedStatus');
  const eventBookUrlInput = document.getElementById('eventBookUrlInput');
  const eventPublishedInput = document.getElementById('eventPublishedInput');
  const eventFormErrorBanner = document.getElementById('eventFormErrorBanner');
  const adminPosterPreviewImg = document.getElementById('adminPosterPreviewImg');
  const adminPosterEmptyPlaceholder = document.getElementById('adminPosterEmptyPlaceholder');
  const livePublicCardPreviewContainer = document.getElementById('livePublicCardPreviewContainer');

  // Inquiries DOM
  const inquiriesSearchInput = document.getElementById('inquiriesSearchInput');
  const inquiryFilterChips = document.querySelectorAll('[data-inquiry-filter]');
  const inquiriesTableWrap = document.getElementById('inquiriesTableWrap');
  const inquiriesTableBody = document.getElementById('inquiriesTableBody');
  const inquiriesMobileList = document.getElementById('inquiriesMobileList');
  const inquiriesEmptyState = document.getElementById('inquiriesEmptyState');
  const resetInquiriesFilterBtn = document.getElementById('resetInquiriesFilterBtn');

  // Modals & Toast DOM
  const confirmDeleteModal = document.getElementById('confirmDeleteModal');
  const deleteModalMessage = document.getElementById('deleteModalMessage');
  const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
  const inquiryDetailModal = document.getElementById('inquiryDetailModal');
  const inquiryModalSubmitted = document.getElementById('inquiryModalSubmitted');
  const inquiryModalBody = document.getElementById('inquiryModalBody');
  const inquiryModalStatusSelect = document.getElementById('inquiryModalStatusSelect');
  const inquiryModalDeleteBtn = document.getElementById('inquiryModalDeleteBtn');
  const publicPreviewModal = document.getElementById('publicPreviewModal');
  const publicPreviewModalBody = document.getElementById('publicPreviewModalBody');
  const toastRegion = document.getElementById('toastRegion');

  /* =========================================================================
     UI HELPERS (Toast, Modals, Sidebar, Adaptive Public Card Renderer)
     ========================================================================= */
  function showToast(message, type = 'default') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    toastRegion.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3200);
  }

  function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.hidden = false;
  }

  function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.hidden = true;
  }

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeModal(btn.getAttribute('data-close-modal'));
    });
  });

  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        backdrop.hidden = true;
      }
    });
  });

  function setSidebarOpen(isOpen) {
    sidebar.classList.toggle('open', isOpen);
    sidebarOverlay.classList.toggle('open', isOpen);
  }

  mobileSidebarBtn.addEventListener('click', () => setSidebarOpen(true));
  sidebarCloseBtn.addEventListener('click', () => setSidebarOpen(false));
  sidebarOverlay.addEventListener('click', () => setSidebarOpen(false));

  /**
   * Build an adaptive Public Events Card matching events.html behavior:
   * - Hides description if empty
   * - Hides date/status row if dates are missing (unscheduled)
   * - Hides Book Now button if URL is empty
   */
  function buildAdaptivePublicCardElement(evt) {
    const card = document.createElement('article');
    card.className = 'preview-event-card';

    const posterWrap = document.createElement('div');
    posterWrap.className = 'preview-poster-wrap';

    if (evt.posterUrl && evt.posterUrl.trim()) {
      const img = document.createElement('img');
      img.src = evt.posterUrl.trim();
      img.alt = `${evt.title || 'Event'} poster`;
      posterWrap.appendChild(img);
    } else {
      const placeholder = document.createElement('div');
      placeholder.className = 'poster-empty-placeholder';
      placeholder.style.height = '100%';
      placeholder.style.justifyContent = 'center';
      placeholder.innerHTML = '<span>No Poster Attached</span><small>Poster required before publishing</small>';
      posterWrap.appendChild(placeholder);
    }
    card.appendChild(posterWrap);

    const body = document.createElement('div');
    body.className = 'preview-card-body';

    const status = getEventStatus(evt.startDate, evt.endDate);
    const formattedDate = formatDateRange(evt.startDate, evt.endDate);
    if (formattedDate && status !== 'unscheduled') {
      const metaRow = document.createElement('div');
      metaRow.className = 'preview-meta-row';

      const dateSpan = document.createElement('span');
      dateSpan.className = 'preview-date';
      dateSpan.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <rect width="18" height="18" x="3" y="4" rx="2" ry="2"></rect>
          <line x1="16" y1="2" x2="16" y2="6"></line>
          <line x1="8" y1="2" x2="8" y2="6"></line>
          <line x1="3" y1="10" x2="21" y2="10"></line>
        </svg>
      `;
      const dateText = document.createElement('span');
      dateText.textContent = formattedDate;
      dateSpan.appendChild(dateText);

      const badge = document.createElement('span');
      const meta = STATUS_META[status];
      badge.className = `status-pill ${meta.pillClass}`;
      badge.textContent = meta.label;

      metaRow.appendChild(dateSpan);
      metaRow.appendChild(badge);
      body.appendChild(metaRow);
    }

    const titleEl = document.createElement('h4');
    titleEl.className = 'preview-title';
    titleEl.textContent = (evt.title || '').trim() || 'Untitled Event';
    body.appendChild(titleEl);

    const cleanDesc = (evt.description || '').trim();
    if (cleanDesc) {
      const descEl = document.createElement('p');
      descEl.className = 'preview-desc';
      descEl.textContent = cleanDesc;
      body.appendChild(descEl);
    }

    const safeUrl = getSafeExternalUrl(evt.bookNowUrl);
    if (safeUrl) {
      const btn = document.createElement('a');
      btn.className = 'btn btn-primary btn-sm btn-full';
      btn.href = safeUrl;
      btn.target = '_blank';
      btn.rel = 'noopener noreferrer';
      btn.textContent = 'Book Now →';
      body.appendChild(btn);
    }

    card.appendChild(body);
    return card;
  }

  /* =========================================================================
     LOGIN FLOW (Mock Preview Only)
     ========================================================================= */
  togglePasswordBtn.addEventListener('click', () => {
    const isHidden = loginPassword.type === 'password';
    loginPassword.type = isHidden ? 'text' : 'password';
    togglePasswordBtn.setAttribute('aria-pressed', isHidden ? 'true' : 'false');
    togglePasswordBtn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
    eyeIconShow.hidden = isHidden;
    eyeIconHide.hidden = !isHidden;
  });

  fillDemoBtn.addEventListener('click', () => {
    loginIdentifier.value = 'admin@theelegantmedia.com';
    loginPassword.value = 'Elegant@2026';
    loginErrorBanner.hidden = true;
  });

  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const idVal = loginIdentifier.value.trim();
    const passVal = loginPassword.value;

    if (!idVal) {
      loginErrorBanner.textContent = 'Please enter your admin email or username.';
      loginErrorBanner.hidden = false;
      loginIdentifier.focus();
      return;
    }

    if (!passVal || passVal.length < 6) {
      loginErrorBanner.textContent = 'Please enter a valid password (minimum 6 characters).';
      loginErrorBanner.hidden = false;
      loginPassword.focus();
      return;
    }

    const validUser = idVal.toLowerCase() === 'admin@theelegantmedia.com' || idVal.toLowerCase() === 'admin';
    const validPass = passVal === 'Elegant@2026';

    if (!validUser || !validPass) {
      loginErrorBanner.textContent = 'Invalid preview credentials. Use admin@theelegantmedia.com and Elegant@2026.';
      loginErrorBanner.hidden = false;
      return;
    }

    loginErrorBanner.hidden = true;
    state.authenticated = true;
    loginView.hidden = true;
    appShell.hidden = false;
    navigateTo('dashboard');
    showToast('Signed in to Admin Preview', 'success');
  });

  logoutBtn.addEventListener('click', () => {
    state.authenticated = false;
    setSidebarOpen(false);
    appShell.hidden = true;
    loginView.hidden = false;
    loginPassword.value = '';
    showToast('Signed out');
  });

  /* =========================================================================
     NAVIGATION
     ========================================================================= */
  const VIEW_META = {
    dashboard: {
      title: 'Dashboard',
      subtitle: 'Overview of events, publishing status, and visitor inquiries'
    },
    events: {
      title: 'Events Management',
      subtitle: 'Create, edit, publish, and schedule events with 4:5 posters'
    },
    inquiries: {
      title: 'Contact Inquiries',
      subtitle: 'Track and update visitor submissions from Contact Us'
    },
    settings: {
      title: 'Settings',
      subtitle: 'Admin profile details and account configuration preview'
    }
  };

  function navigateTo(sectionKey) {
    state.activeNav = sectionKey;

    sidebarNavButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-nav') === sectionKey);
    });

    Object.entries(views).forEach(([key, el]) => {
      if (!el) return;
      el.hidden = key !== sectionKey;
    });

    const meta = VIEW_META[sectionKey] || VIEW_META.dashboard;
    topbarTitle.textContent = meta.title;
    topbarSubtitle.textContent = meta.subtitle;

    if (sectionKey === 'events') {
      showEventsListSubView();
    }

    setSidebarOpen(false);
    refreshAllViews();
  }

  sidebarNavButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      navigateTo(btn.getAttribute('data-nav'));
    });
  });

  document.querySelectorAll('.sidebar-brand[data-nav]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      navigateTo('dashboard');
    });
  });

  document.getElementById('dashViewAllEventsBtn').addEventListener('click', () => navigateTo('events'));
  document.getElementById('dashViewAllInquiriesBtn').addEventListener('click', () => navigateTo('inquiries'));
  topbarAddEventBtn.addEventListener('click', () => {
    navigateTo('events');
    openEventForm(null);
  });

  /* =========================================================================
     DASHBOARD OVERVIEW RENDERING
     ========================================================================= */
  async function renderDashboard() {
    const [events, inquiries] = await Promise.all([
      AdminDataService.listEvents(),
      AdminDataService.listInquiries()
    ]);

    const enrichedEvents = events.map((e) => ({
      ...e,
      status: getEventStatus(e.startDate, e.endDate)
    }));

    document.getElementById('statTotalEvents').textContent = enrichedEvents.length;
    document.getElementById('statPublishedEvents').textContent = enrichedEvents.filter((e) => e.published).length;
    document.getElementById('statUpcomingEvents').textContent = enrichedEvents.filter((e) => e.status === 'upcoming').length;
    document.getElementById('statOngoingEvents').textContent = enrichedEvents.filter((e) => e.status === 'ongoing').length;
    document.getElementById('statPastEvents').textContent = enrichedEvents.filter((e) => e.status === 'past').length;
    document.getElementById('statTotalInquiries').textContent = inquiries.length;
    const newInqCount = inquiries.filter((i) => i.status === 'New').length;
    document.getElementById('statNewInquiries').textContent = newInqCount;

    sidebarEventsCount.textContent = enrichedEvents.length;
    sidebarNewInquiriesCount.textContent = newInqCount;

    // Recent Events
    const recentEventsHost = document.getElementById('recentEventsList');
    recentEventsHost.innerHTML = '';
    const recentEvents = enrichedEvents.slice(0, 4);

    if (recentEvents.length === 0) {
      recentEventsHost.innerHTML = '<p class="field-help-text">No events created yet.</p>';
    } else {
      const list = document.createElement('div');
      list.className = 'recent-list';
      recentEvents.forEach((evt) => {
        const row = document.createElement('div');
        row.className = 'recent-item';

        const left = document.createElement('div');
        left.className = 'recent-item-left';
        if (evt.posterUrl) {
          const img = document.createElement('img');
          img.className = 'recent-thumb';
          img.src = evt.posterUrl;
          img.alt = evt.title;
          left.appendChild(img);
        } else {
          const ph = document.createElement('div');
          ph.className = 'recent-thumb-placeholder';
          ph.textContent = '4:5';
          left.appendChild(ph);
        }

        const info = document.createElement('div');
        info.style.minWidth = '0';
        const title = document.createElement('div');
        title.className = 'recent-title';
        title.textContent = evt.title;
        const meta = document.createElement('div');
        meta.className = 'recent-meta';
        meta.textContent = formatDateRange(evt.startDate, evt.endDate) || 'Unscheduled';
        info.appendChild(title);
        info.appendChild(meta);
        left.appendChild(info);

        const right = document.createElement('div');
        right.className = 'recent-item-right';

        const statusBadge = document.createElement('span');
        const st = STATUS_META[evt.status];
        statusBadge.className = `status-pill ${st.pillClass}`;
        statusBadge.textContent = st.label;

        const pubBadge = document.createElement('span');
        pubBadge.className = `status-pill ${evt.published ? 'status-published' : 'status-draft'}`;
        pubBadge.textContent = evt.published ? 'Published' : 'Draft';

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'icon-action-btn';
        editBtn.textContent = 'Edit';
        editBtn.addEventListener('click', () => {
          navigateTo('events');
          openEventForm(evt.id);
        });

        right.appendChild(statusBadge);
        right.appendChild(pubBadge);
        right.appendChild(editBtn);

        row.appendChild(left);
        row.appendChild(right);
        list.appendChild(row);
      });
      recentEventsHost.appendChild(list);
    }

    // Recent Inquiries
    const recentInqHost = document.getElementById('recentInquiriesList');
    recentInqHost.innerHTML = '';
    const recentInqs = inquiries.slice(0, 4);

    if (recentInqs.length === 0) {
      recentInqHost.innerHTML = '<p class="field-help-text">No inquiries yet.</p>';
    } else {
      const list = document.createElement('div');
      list.className = 'recent-list';
      recentInqs.forEach((inq) => {
        const row = document.createElement('div');
        row.className = 'recent-item';

        const left = document.createElement('div');
        left.className = 'recent-item-left';
        const info = document.createElement('div');
        info.style.minWidth = '0';
        const title = document.createElement('div');
        title.className = 'recent-title';
        title.textContent = inq.name;
        const meta = document.createElement('div');
        meta.className = 'recent-meta';
        meta.textContent = `${inq.service} • ${formatSingleDate(inq.submittedAt)}`;
        info.appendChild(title);
        info.appendChild(meta);
        left.appendChild(info);

        const right = document.createElement('div');
        right.className = 'recent-item-right';

        const badge = document.createElement('span');
        badge.className = `status-pill status-${inq.status.toLowerCase()}`;
        badge.textContent = inq.status;

        const viewBtn = document.createElement('button');
        viewBtn.type = 'button';
        viewBtn.className = 'icon-action-btn';
        viewBtn.textContent = 'View';
        viewBtn.addEventListener('click', () => openInquiryModal(inq.id));

        right.appendChild(badge);
        right.appendChild(viewBtn);
        row.appendChild(left);
        row.appendChild(right);
        list.appendChild(row);
      });
      recentInqHost.appendChild(list);
    }
  }

  /* =========================================================================
     EVENTS MANAGEMENT (List + Add/Edit + Publish + Delete)
     ========================================================================= */
  function showEventsListSubView() {
    eventsListView.hidden = false;
    eventFormView.hidden = true;
  }

  function showEventFormSubView() {
    eventsListView.hidden = true;
    eventFormView.hidden = false;
  }

  async function renderEventsManagement() {
    const events = await AdminDataService.listEvents();
    const query = state.eventSearch.trim().toLowerCase();

    const enriched = events.map((e) => ({
      ...e,
      status: getEventStatus(e.startDate, e.endDate)
    }));

    const filtered = enriched.filter((evt) => {
      const matchesQuery = !query ||
        evt.title.toLowerCase().includes(query) ||
        (evt.description || '').toLowerCase().includes(query);

      if (!matchesQuery) return false;
      if (state.eventFilter === 'all') return true;
      if (state.eventFilter === 'published') return evt.published;
      if (state.eventFilter === 'draft') return !evt.published;
      return evt.status === state.eventFilter;
    });

    eventsTableBody.innerHTML = '';
    eventsMobileList.innerHTML = '';

    if (filtered.length === 0) {
      eventsTableWrap.hidden = true;
      eventsMobileList.style.display = 'none';
      eventsAdminEmptyState.hidden = false;
      return;
    }

    eventsTableWrap.hidden = false;
    eventsMobileList.style.display = '';
    eventsAdminEmptyState.hidden = true;

    filtered.forEach((evt) => {
      const statusMeta = STATUS_META[evt.status];
      const scheduleText = formatDateRange(evt.startDate, evt.endDate) || 'Unscheduled';

      // Desktop Table Row
      const tr = document.createElement('tr');

      // Event cell
      const tdEvent = document.createElement('td');
      const cellWrap = document.createElement('div');
      cellWrap.className = 'table-event-cell';
      if (evt.posterUrl) {
        const thumb = document.createElement('img');
        thumb.className = 'table-poster-thumb';
        thumb.src = evt.posterUrl;
        thumb.alt = evt.title;
        cellWrap.appendChild(thumb);
      } else {
        const emptyThumb = document.createElement('div');
        emptyThumb.className = 'table-poster-empty';
        emptyThumb.textContent = 'No Poster';
        cellWrap.appendChild(emptyThumb);
      }
      const textWrap = document.createElement('div');
      const titleDiv = document.createElement('div');
      titleDiv.className = 'table-primary-text';
      titleDiv.textContent = evt.title;
      const subDiv = document.createElement('div');
      subDiv.className = 'table-secondary-text';
      const detailParts = [];
      if (evt.description) detailParts.push(evt.description);
      if (evt.bookNowUrl) detailParts.push('Book Now linked');
      subDiv.textContent = detailParts.length ? detailParts.join(' • ') : 'Title & poster only';
      textWrap.appendChild(titleDiv);
      textWrap.appendChild(subDiv);
      cellWrap.appendChild(textWrap);
      tdEvent.appendChild(cellWrap);

      // Schedule cell
      const tdSched = document.createElement('td');
      tdSched.textContent = scheduleText;

      // Timeline status cell
      const tdStatus = document.createElement('td');
      const stPill = document.createElement('span');
      stPill.className = `status-pill ${statusMeta.pillClass}`;
      stPill.textContent = statusMeta.label;
      tdStatus.appendChild(stPill);

      // Visibility cell
      const tdPub = document.createElement('td');
      const pubPill = document.createElement('span');
      pubPill.className = `status-pill ${evt.published ? 'status-published' : 'status-draft'}`;
      pubPill.textContent = evt.published ? 'Published' : 'Draft';
      tdPub.appendChild(pubPill);

      // Actions cell
      const tdActions = document.createElement('td');
      tdActions.className = 'text-right';
      const actions = document.createElement('div');
      actions.className = 'row-actions';

      const pubToggleBtn = document.createElement('button');
      pubToggleBtn.type = 'button';
      pubToggleBtn.className = 'icon-action-btn';
      pubToggleBtn.textContent = evt.published ? 'Unpublish' : 'Publish';
      pubToggleBtn.addEventListener('click', () => handleTogglePublish(evt.id));

      const previewBtn = document.createElement('button');
      previewBtn.type = 'button';
      previewBtn.className = 'icon-action-btn';
      previewBtn.textContent = 'Preview';
      previewBtn.addEventListener('click', () => openPublicCardPreviewModal(evt));

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'icon-action-btn';
      editBtn.textContent = 'Edit';
      editBtn.addEventListener('click', () => openEventForm(evt.id));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-action-btn danger';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', () => promptDelete('event', evt.id, evt.title));

      actions.appendChild(pubToggleBtn);
      actions.appendChild(previewBtn);
      actions.appendChild(editBtn);
      actions.appendChild(delBtn);
      tdActions.appendChild(actions);

      tr.appendChild(tdEvent);
      tr.appendChild(tdSched);
      tr.appendChild(tdStatus);
      tr.appendChild(tdPub);
      tr.appendChild(tdActions);
      eventsTableBody.appendChild(tr);

      // Mobile Record Card
      const mCard = document.createElement('div');
      mCard.className = 'mobile-record-card';

      const mTop = document.createElement('div');
      mTop.className = 'table-event-cell';
      if (evt.posterUrl) {
        const thumb = document.createElement('img');
        thumb.className = 'table-poster-thumb';
        thumb.src = evt.posterUrl;
        thumb.alt = evt.title;
        mTop.appendChild(thumb);
      } else {
        const emptyThumb = document.createElement('div');
        emptyThumb.className = 'table-poster-empty';
        emptyThumb.textContent = 'No Poster';
        mTop.appendChild(emptyThumb);
      }
      const mMeta = document.createElement('div');
      const mTitle = document.createElement('div');
      mTitle.className = 'table-primary-text';
      mTitle.textContent = evt.title;
      const mDate = document.createElement('div');
      mDate.className = 'recent-meta';
      mDate.textContent = scheduleText;
      mMeta.appendChild(mTitle);
      mMeta.appendChild(mDate);
      mTop.appendChild(mMeta);

      const mBadges = document.createElement('div');
      mBadges.style.display = 'flex';
      mBadges.style.gap = '0.5rem';
      mBadges.style.flexWrap = 'wrap';
      const mSt = stPill.cloneNode(true);
      const mPub = pubPill.cloneNode(true);
      mBadges.appendChild(mSt);
      mBadges.appendChild(mPub);

      const mActions = document.createElement('div');
      mActions.className = 'row-actions';
      mActions.style.justifyContent = 'flex-start';
      mActions.style.flexWrap = 'wrap';

      const mPubBtn = pubToggleBtn.cloneNode(true);
      mPubBtn.addEventListener('click', () => handleTogglePublish(evt.id));
      const mPrevBtn = previewBtn.cloneNode(true);
      mPrevBtn.addEventListener('click', () => openPublicCardPreviewModal(evt));
      const mEditBtn = editBtn.cloneNode(true);
      mEditBtn.addEventListener('click', () => openEventForm(evt.id));
      const mDelBtn = delBtn.cloneNode(true);
      mDelBtn.addEventListener('click', () => promptDelete('event', evt.id, evt.title));

      mActions.appendChild(mPubBtn);
      mActions.appendChild(mPrevBtn);
      mActions.appendChild(mEditBtn);
      mActions.appendChild(mDelBtn);

      mCard.appendChild(mTop);
      mCard.appendChild(mBadges);
      mCard.appendChild(mActions);
      eventsMobileList.appendChild(mCard);
    });
  }

  async function handleTogglePublish(eventId) {
    const all = await AdminDataService.listEvents();
    const target = all.find((e) => e.id === eventId);
    if (!target) return;

    if (!target.published && (!target.posterUrl || !target.posterUrl.trim())) {
      showToast('Upload a 4:5 poster before publishing this event.');
      openEventForm(target.id);
      eventFormErrorBanner.textContent = 'An Event Poster is required before publishing.';
      eventFormErrorBanner.hidden = false;
      return;
    }

    await AdminDataService.updateEvent(eventId, { published: !target.published });
    showToast(target.published ? 'Event unpublished (saved as draft)' : 'Event published!', 'success');
    refreshAllViews();
  }

  function openPublicCardPreviewModal(evt) {
    publicPreviewModalBody.innerHTML = '';
    publicPreviewModalBody.appendChild(buildAdaptivePublicCardElement(evt));
    openModal('publicPreviewModal');
  }

  eventsSearchInput.addEventListener('input', (e) => {
    state.eventSearch = e.target.value;
    renderEventsManagement();
  });

  eventFilterChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      state.eventFilter = chip.getAttribute('data-event-filter') || 'all';
      eventFilterChips.forEach((c) => c.classList.toggle('active', c === chip));
      renderEventsManagement();
    });
  });

  document.getElementById('addNewEventBtn').addEventListener('click', () => openEventForm(null));
  document.getElementById('eventsEmptyAddBtn').addEventListener('click', () => openEventForm(null));
  document.getElementById('backToEventsBtn').addEventListener('click', showEventsListSubView);
  document.getElementById('cancelEventFormBtn').addEventListener('click', showEventsListSubView);

  /* =========================================================================
     EVENT EDITOR FORM + 4:5 POSTER PREVIEW + LIVE ADAPTIVE CARD PREVIEW
     ========================================================================= */
  async function openEventForm(eventId) {
    state.editingEventId = eventId;
    eventFormErrorBanner.hidden = true;
    eventPosterFileInput.value = '';

    if (eventId) {
      const all = await AdminDataService.listEvents();
      const existing = all.find((e) => e.id === eventId);
      if (!existing) return;

      eventFormHeading.textContent = 'Edit Event';
      eventEditIdInput.value = existing.id;
      eventTitleInput.value = existing.title;
      eventDescInput.value = existing.description || '';
      eventStartDateInput.value = existing.startDate || '';
      eventEndDateInput.value = existing.endDate || '';
      eventBookUrlInput.value = existing.bookNowUrl || '';
      eventPublishedInput.checked = Boolean(existing.published);
      state.draftPosterUrl = existing.posterUrl || '';
      state.draftPosterFileName = existing.posterUrl ? 'Current event poster' : '';
    } else {
      eventFormHeading.textContent = 'Add New Event';
      eventEditIdInput.value = '';
      eventTitleInput.value = '';
      eventDescInput.value = '';
      eventStartDateInput.value = '';
      eventEndDateInput.value = '';
      eventBookUrlInput.value = '';
      eventPublishedInput.checked = false;
      state.draftPosterUrl = '';
      state.draftPosterFileName = '';
    }

    syncEditorPreviews();
    showEventFormSubView();
  }

  function syncEditorPreviews() {
    // 1. Poster Preview
    if (state.draftPosterUrl) {
      adminPosterPreviewImg.src = state.draftPosterUrl;
      adminPosterPreviewImg.hidden = false;
      adminPosterEmptyPlaceholder.hidden = true;
      removePosterBtn.hidden = false;
      posterFileNameText.textContent = state.draftPosterFileName || '4:5 poster attached';
    } else {
      adminPosterPreviewImg.removeAttribute('src');
      adminPosterPreviewImg.hidden = true;
      adminPosterEmptyPlaceholder.hidden = false;
      removePosterBtn.hidden = true;
      posterFileNameText.textContent = 'No poster uploaded yet. Upload PNG/JPG/WebP or use a sample poster to publish.';
    }

    // 2. Computed Schedule Status
    const startVal = eventStartDateInput.value;
    const endVal = eventEndDateInput.value;
    const status = getEventStatus(startVal, endVal);
    const meta = STATUS_META[status];
    editorComputedStatus.className = `status-pill ${meta.pillClass}`;
    editorComputedStatus.textContent = meta.label;

    // 3. Live Adaptive Public Card Preview
    const draftObj = {
      title: eventTitleInput.value,
      posterUrl: state.draftPosterUrl,
      description: eventDescInput.value,
      startDate: startVal,
      endDate: endVal,
      bookNowUrl: eventBookUrlInput.value,
      published: eventPublishedInput.checked
    };
    livePublicCardPreviewContainer.innerHTML = '';
    livePublicCardPreviewContainer.appendChild(buildAdaptivePublicCardElement(draftObj));
  }

  selectPosterBtn.addEventListener('click', () => {
    eventPosterFileInput.click();
  });

  eventPosterFileInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      eventFormErrorBanner.textContent = 'Please select a valid image file (PNG, JPG, WebP).';
      eventFormErrorBanner.hidden = false;
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      state.draftPosterUrl = typeof reader.result === 'string' ? reader.result : '';
      state.draftPosterFileName = file.name;
      eventFormErrorBanner.hidden = true;
      syncEditorPreviews();
    };
    reader.readAsDataURL(file);
  });

  useSamplePosterBtn.addEventListener('click', () => {
    const generator = SAMPLE_POSTER_PRESETS[samplePosterIdx % SAMPLE_POSTER_PRESETS.length];
    samplePosterIdx += 1;
    state.draftPosterUrl = generator();
    state.draftPosterFileName = 'Sample 4:5 Poster';
    eventFormErrorBanner.hidden = true;
    syncEditorPreviews();
  });

  removePosterBtn.addEventListener('click', () => {
    state.draftPosterUrl = '';
    state.draftPosterFileName = '';
    eventPosterFileInput.value = '';
    syncEditorPreviews();
  });

  clearDatesBtn.addEventListener('click', () => {
    eventStartDateInput.value = '';
    eventEndDateInput.value = '';
    syncEditorPreviews();
  });

  [eventTitleInput, eventDescInput, eventStartDateInput, eventEndDateInput, eventBookUrlInput, eventPublishedInput].forEach((el) => {
    el.addEventListener('input', syncEditorPreviews);
    el.addEventListener('change', syncEditorPreviews);
  });

  eventEditorForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    eventFormErrorBanner.hidden = true;

    const title = eventTitleInput.value.trim();
    const description = eventDescInput.value.trim();
    const startDate = eventStartDateInput.value.trim();
    const endDate = eventEndDateInput.value.trim();
    const bookNowUrl = eventBookUrlInput.value.trim();
    const published = eventPublishedInput.checked;

    if (!title) {
      eventFormErrorBanner.textContent = 'Event Title is required.';
      eventFormErrorBanner.hidden = false;
      eventTitleInput.focus();
      return;
    }

    if (!startDate && endDate) {
      eventFormErrorBanner.textContent = 'Please enter a Start Date when an End Date is specified.';
      eventFormErrorBanner.hidden = false;
      eventStartDateInput.focus();
      return;
    }

    if (startDate && endDate) {
      const s = parseLocalDate(startDate);
      const en = parseLocalDate(endDate);
      if (s && en && en < s) {
        eventFormErrorBanner.textContent = 'End Date cannot be earlier than Start Date.';
        eventFormErrorBanner.hidden = false;
        eventEndDateInput.focus();
        return;
      }
    }

    if (bookNowUrl && !getSafeExternalUrl(bookNowUrl)) {
      eventFormErrorBanner.textContent = 'Please enter a valid Book Now URL starting with https:// or http://.';
      eventFormErrorBanner.hidden = false;
      eventBookUrlInput.focus();
      return;
    }

    if (published && !state.draftPosterUrl) {
      eventFormErrorBanner.textContent = 'An Event Poster is required before publishing. Upload a poster or uncheck Publish to save as a draft.';
      eventFormErrorBanner.hidden = false;
      return;
    }

    const payload = {
      title,
      posterUrl: state.draftPosterUrl,
      description,
      startDate,
      endDate: startDate && !endDate ? startDate : endDate,
      bookNowUrl,
      published
    };

    if (state.editingEventId) {
      await AdminDataService.updateEvent(state.editingEventId, payload);
      showToast('Event updated', 'success');
    } else {
      await AdminDataService.createEvent(payload);
      showToast('Event created', 'success');
    }

    showEventsListSubView();
    refreshAllViews();
  });

  /* =========================================================================
     CONTACT INQUIRIES MANAGEMENT
     ========================================================================= */
  async function renderInquiriesManagement() {
    const inquiries = await AdminDataService.listInquiries();
    const query = state.inquirySearch.trim().toLowerCase();

    const filtered = inquiries.filter((inq) => {
      const matchesStatus = state.inquiryFilter === 'all' || inq.status === state.inquiryFilter;
      if (!matchesStatus) return false;
      if (!query) return true;
      return (
        inq.name.toLowerCase().includes(query) ||
        inq.email.toLowerCase().includes(query) ||
        inq.phone.toLowerCase().includes(query) ||
        inq.service.toLowerCase().includes(query) ||
        inq.message.toLowerCase().includes(query)
      );
    });

    inquiriesTableBody.innerHTML = '';
    inquiriesMobileList.innerHTML = '';

    if (filtered.length === 0) {
      inquiriesTableWrap.hidden = true;
      inquiriesMobileList.style.display = 'none';
      inquiriesEmptyState.hidden = false;
      return;
    }

    inquiriesTableWrap.hidden = false;
    inquiriesMobileList.style.display = '';
    inquiriesEmptyState.hidden = true;

    filtered.forEach((inq) => {
      // Desktop row
      const tr = document.createElement('tr');

      const tdVisitor = document.createElement('td');
      const vName = document.createElement('div');
      vName.className = 'table-primary-text';
      vName.textContent = inq.name;
      const vService = document.createElement('div');
      vService.className = 'table-secondary-text';
      vService.textContent = inq.service;
      tdVisitor.appendChild(vName);
      tdVisitor.appendChild(vService);

      const tdContact = document.createElement('td');
      const cEmail = document.createElement('div');
      cEmail.style.fontWeight = '600';
      cEmail.textContent = inq.email;
      const cPhone = document.createElement('div');
      cPhone.className = 'recent-meta';
      cPhone.textContent = inq.phone;
      tdContact.appendChild(cEmail);
      tdContact.appendChild(cPhone);

      const tdMsg = document.createElement('td');
      const msgDiv = document.createElement('div');
      msgDiv.className = 'table-secondary-text';
      msgDiv.textContent = inq.message;
      tdMsg.appendChild(msgDiv);

      const tdDate = document.createElement('td');
      tdDate.textContent = formatSingleDate(inq.submittedAt);

      const tdStatus = document.createElement('td');
      const statusSel = document.createElement('select');
      statusSel.className = 'form-control form-select-sm';
      statusSel.setAttribute('aria-label', `Status for ${inq.name}`);
      ['New', 'Contacted', 'Resolved'].forEach((optVal) => {
        const opt = document.createElement('option');
        opt.value = optVal;
        opt.textContent = optVal;
        if (inq.status === optVal) opt.selected = true;
        statusSel.appendChild(opt);
      });
      statusSel.addEventListener('change', async (e) => {
        await AdminDataService.updateInquiryStatus(inq.id, e.target.value);
        showToast(`Marked ${inq.name} as ${e.target.value}`, 'success');
        refreshAllViews();
      });
      tdStatus.appendChild(statusSel);

      const tdActions = document.createElement('td');
      tdActions.className = 'text-right';
      const actions = document.createElement('div');
      actions.className = 'row-actions';

      const viewBtn = document.createElement('button');
      viewBtn.type = 'button';
      viewBtn.className = 'icon-action-btn';
      viewBtn.textContent = 'View';
      viewBtn.addEventListener('click', () => openInquiryModal(inq.id));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-action-btn danger';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', () => promptDelete('inquiry', inq.id, inq.name));

      actions.appendChild(viewBtn);
      actions.appendChild(delBtn);
      tdActions.appendChild(actions);

      tr.appendChild(tdVisitor);
      tr.appendChild(tdContact);
      tr.appendChild(tdMsg);
      tr.appendChild(tdDate);
      tr.appendChild(tdStatus);
      tr.appendChild(tdActions);
      inquiriesTableBody.appendChild(tr);

      // Mobile card
      const mCard = document.createElement('div');
      mCard.className = 'mobile-record-card';

      const mHead = document.createElement('div');
      mHead.style.display = 'flex';
      mHead.style.justifyContent = 'space-between';
      mHead.style.alignItems = 'flex-start';
      mHead.style.gap = '0.5rem';

      const mLeft = document.createElement('div');
      const mTitle = document.createElement('div');
      mTitle.className = 'table-primary-text';
      mTitle.textContent = inq.name;
      const mSub = document.createElement('div');
      mSub.className = 'recent-meta';
      mSub.textContent = `${inq.email} • ${inq.phone}`;
      mLeft.appendChild(mTitle);
      mLeft.appendChild(mSub);

      const mBadge = document.createElement('span');
      mBadge.className = `status-pill status-${inq.status.toLowerCase()}`;
      mBadge.textContent = inq.status;

      mHead.appendChild(mLeft);
      mHead.appendChild(mBadge);

      const mMsg = document.createElement('p');
      mMsg.style.fontSize = '0.85rem';
      mMsg.style.color = 'var(--text-secondary)';
      mMsg.textContent = inq.message;

      const mFoot = document.createElement('div');
      mFoot.className = 'row-actions';
      mFoot.style.justifyContent = 'space-between';
      mFoot.style.width = '100%';

      const mDate = document.createElement('span');
      mDate.className = 'recent-meta';
      mDate.textContent = formatSingleDate(inq.submittedAt);

      const mBtns = document.createElement('div');
      mBtns.style.display = 'flex';
      mBtns.style.gap = '0.4rem';
      const mView = viewBtn.cloneNode(true);
      mView.addEventListener('click', () => openInquiryModal(inq.id));
      const mDel = delBtn.cloneNode(true);
      mDel.addEventListener('click', () => promptDelete('inquiry', inq.id, inq.name));
      mBtns.appendChild(mView);
      mBtns.appendChild(mDel);

      mFoot.appendChild(mDate);
      mFoot.appendChild(mBtns);

      mCard.appendChild(mHead);
      mCard.appendChild(mMsg);
      mCard.appendChild(mFoot);
      inquiriesMobileList.appendChild(mCard);
    });
  }

  async function openInquiryModal(inquiryId) {
    const inquiries = await AdminDataService.listInquiries();
    const inq = inquiries.find((i) => i.id === inquiryId);
    if (!inq) return;

    state.activeInquiryId = inq.id;
    inquiryModalSubmitted.textContent = `Submitted ${formatSingleDate(inq.submittedAt)} • Service: ${inq.service}`;
    inquiryModalStatusSelect.value = inq.status;

    inquiryModalBody.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'inquiry-detail-grid';

    const items = [
      { label: 'Visitor Name', value: inq.name },
      { label: 'Requested Service', value: inq.service },
      { label: 'Email Address', value: inq.email, href: `mailto:${inq.email}` },
      { label: 'Phone Number', value: inq.phone, href: `tel:${inq.phone.replace(/\s+/g, '')}` }
    ];

    items.forEach((item) => {
      const cell = document.createElement('div');
      const lbl = document.createElement('div');
      lbl.className = 'detail-item-label';
      lbl.textContent = item.label;
      const val = document.createElement('div');
      val.className = 'detail-item-val';
      if (item.href) {
        const a = document.createElement('a');
        a.href = item.href;
        a.style.color = 'var(--brand-accent)';
        a.textContent = item.value;
        val.appendChild(a);
      } else {
        val.textContent = item.value;
      }
      cell.appendChild(lbl);
      cell.appendChild(val);
      grid.appendChild(cell);
    });

    const msgLabel = document.createElement('div');
    msgLabel.className = 'detail-item-label';
    msgLabel.textContent = 'Visitor Message';

    const msgBox = document.createElement('div');
    msgBox.className = 'inquiry-message-box';
    msgBox.textContent = inq.message || 'No additional message provided.';

    inquiryModalBody.appendChild(grid);
    inquiryModalBody.appendChild(msgLabel);
    inquiryModalBody.appendChild(msgBox);
    openModal('inquiryDetailModal');
  }

  inquiryModalStatusSelect.addEventListener('change', async (e) => {
    if (!state.activeInquiryId) return;
    await AdminDataService.updateInquiryStatus(state.activeInquiryId, e.target.value);
    showToast(`Inquiry status updated to ${e.target.value}`, 'success');
    refreshAllViews();
  });

  inquiryModalDeleteBtn.addEventListener('click', async () => {
    if (!state.activeInquiryId) return;
    const inquiries = await AdminDataService.listInquiries();
    const target = inquiries.find((i) => i.id === state.activeInquiryId);
    closeModal('inquiryDetailModal');
    if (target) {
      promptDelete('inquiry', target.id, target.name);
    }
  });

  inquiriesSearchInput.addEventListener('input', (e) => {
    state.inquirySearch = e.target.value;
    renderInquiriesManagement();
  });

  inquiryFilterChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      state.inquiryFilter = chip.getAttribute('data-inquiry-filter') || 'all';
      inquiryFilterChips.forEach((c) => c.classList.toggle('active', c === chip));
      renderInquiriesManagement();
    });
  });

  resetInquiriesFilterBtn.addEventListener('click', () => {
    state.inquiryFilter = 'all';
    state.inquirySearch = '';
    inquiriesSearchInput.value = '';
    inquiryFilterChips.forEach((c) => c.classList.toggle('active', c.getAttribute('data-inquiry-filter') === 'all'));
    renderInquiriesManagement();
  });

  /* =========================================================================
     DELETE CONFIRMATION MODAL
     ========================================================================= */
  function promptDelete(type, id, label) {
    state.pendingDelete = { type, id, label };
    deleteModalMessage.textContent = type === 'event'
      ? `Are you sure you want to delete the event "${label}"? This removes it from the preview list.`
      : `Are you sure you want to delete the inquiry from "${label}"?`;
    openModal('confirmDeleteModal');
  }

  confirmDeleteBtn.addEventListener('click', async () => {
    if (!state.pendingDelete) return;
    const { type, id } = state.pendingDelete;

    if (type === 'event') {
      await AdminDataService.deleteEvent(id);
      showToast('Event deleted');
    } else if (type === 'inquiry') {
      await AdminDataService.deleteInquiry(id);
      showToast('Inquiry deleted');
    }

    state.pendingDelete = null;
    closeModal('confirmDeleteModal');
    refreshAllViews();
  });

  /* =========================================================================
     SETTINGS FORM (Preview UI Only)
     ========================================================================= */
  document.getElementById('settingsProfileForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('settingsAdminName').value.trim() || 'Admin';
    const email = document.getElementById('settingsAdminEmail').value.trim() || 'admin@theelegantmedia.com';

    document.getElementById('sidebarAdminName').textContent = name;
    document.getElementById('sidebarAdminEmail').textContent = email;

    const initials = name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || 'EM';
    document.getElementById('sidebarAvatar').textContent = initials;

    showToast('Profile preview updated (in-memory only)', 'success');
  });

  /* =========================================================================
     REFRESH HELPER
     ========================================================================= */
  function refreshAllViews() {
    renderDashboard();
    renderEventsManagement();
    renderInquiriesManagement();
  }
});
