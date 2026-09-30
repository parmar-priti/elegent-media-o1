/**
 * THE ELEGANT MEDIA - Main Website Logic
 * - Sticky navigation blur on scroll
 * - Mobile hamburger menu drawer
 * - Service category tabs & smooth filters
 * - Quick service pre-selection into contact dropdown
 * - Interactive contact form validation & feedback
 * - Scroll-triggered reveal animations
 * - Legal modal triggers (Privacy & Terms)
 */

document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  // 1. Sticky Header Blur on Scroll
  const header = document.querySelector('.site-header');
  const handleScroll = () => {
    if (window.scrollY > 40) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  };
  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();

  // 2. Active Nav Link on Scroll
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-link');

  const highlightNav = () => {
    const scrollY = window.pageYOffset;
    sections.forEach(current => {
      const sectionHeight = current.offsetHeight;
      const sectionTop = current.offsetTop - 120;
      const sectionId = current.getAttribute('id');
      if (scrollY > sectionTop && scrollY <= sectionTop + sectionHeight) {
        navLinks.forEach(link => {
          link.classList.remove('active');
          if (link.getAttribute('href') === `#${sectionId}`) {
            link.classList.add('active');
          }
        });
      }
    });
  };
  window.addEventListener('scroll', highlightNav, { passive: true });

  // 3. Mobile Navigation Drawer
  const mobileToggle = document.getElementById('mobileNavToggle');
  const mobileDrawer = document.getElementById('mobileMenuDrawer');
  const mobileOverlay = document.getElementById('mobileMenuOverlay');
  const mobileLinks = document.querySelectorAll('.mobile-link, .mobile-drawer-cta');

  const toggleMobileMenu = (open) => {
    const shouldOpen = open !== undefined ? open : !mobileDrawer.classList.contains('open');
    if (shouldOpen) {
      mobileToggle.classList.add('open');
      mobileDrawer.classList.add('open');
      mobileOverlay.classList.add('open');
      document.body.style.overflow = 'hidden';
    } else {
      mobileToggle.classList.remove('open');
      mobileDrawer.classList.remove('open');
      mobileOverlay.classList.remove('open');
      document.body.style.overflow = '';
    }
  };

  if (mobileToggle) {
    mobileToggle.addEventListener('click', () => toggleMobileMenu());
  }
  if (mobileOverlay) {
    mobileOverlay.addEventListener('click', () => toggleMobileMenu(false));
  }
  mobileLinks.forEach(link => {
    link.addEventListener('click', () => toggleMobileMenu(false));
  });

  // 4. Interactive Service Category Tabs
  const tabBtns = document.querySelectorAll('.service-tab-btn');
  const servicePanels = document.querySelectorAll('.service-panel');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const category = btn.getAttribute('data-category');

      tabBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      servicePanels.forEach(panel => {
        panel.classList.remove('active');
        if (panel.id === `service-category-${category}`) {
          panel.classList.add('active');
        }
      });
    });
  });

  // 5. Quick Enquire on Service Card -> Preselect in Form
  const serviceSelect = document.getElementById('serviceSelect');
  const quickEnquireLinks = document.querySelectorAll('.service-action-link');

  quickEnquireLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      const serviceName = link.getAttribute('data-service');
      if (serviceName && serviceSelect) {
        for (let i = 0; i < serviceSelect.options.length; i++) {
          if (serviceSelect.options[i].value === serviceName) {
            serviceSelect.selectedIndex = i;
            break;
          }
        }
      }
    });
  });

  // 6. Contact Form Interactive Submission & Validation
  const contactForm = document.getElementById('contactForm');
  const formFeedback = document.getElementById('formFeedback');

  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const nameInput = document.getElementById('fullName');
      const emailInput = document.getElementById('emailAddress');
      const phoneInput = document.getElementById('phoneNumber');
      const serviceInput = document.getElementById('serviceSelect');
      const messageInput = document.getElementById('messageText');

      if (!nameInput.value.trim() || !emailInput.value.trim() || !phoneInput.value.trim() || !serviceInput.value) {
        showFeedback('Please fill in all required fields to submit your enquiry.', 'error');
        return;
      }

      // Email format check
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailPattern.test(emailInput.value.trim())) {
        showFeedback('Please provide a valid email address.', 'error');
        return;
      }

      // Submit feedback simulation
      const submitBtn = contactForm.querySelector('button[type="submit"]');
      const originalText = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = 'Sending Enquiry...';

      setTimeout(() => {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
        showFeedback('Thank you for reaching out. Your enquiry has been received. Our team will connect with you shortly.', 'success');
        contactForm.reset();
      }, 700);
    });
  }

  function showFeedback(message, type) {
    if (!formFeedback) return;
    formFeedback.textContent = message;
    formFeedback.className = `form-feedback ${type}`;
    formFeedback.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // 7. Scroll Reveal Observer
  const revealElements = document.querySelectorAll('.reveal');
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('active');
      }
    });
  }, {
    threshold: 0.12,
    rootMargin: '0px 0px -40px 0px'
  });

  revealElements.forEach(el => revealObserver.observe(el));

  // 8. Legal Modals (Privacy & Terms)
  const privacyTrigger = document.getElementById('privacyPolicyTrigger');
  const termsTrigger = document.getElementById('termsTrigger');
  const legalModal = document.getElementById('legalModal');
  const modalClose = document.getElementById('modalCloseBtn');
  const modalTitle = document.getElementById('modalTitle');
  const modalBody = document.getElementById('modalBody');

  const legalContent = {
    privacy: {
      title: 'Privacy Policy',
      content: `
        <p><strong>The Elegant Media</strong> ("we", "our", or "us") respects your privacy and is committed to protecting your personal data.</p>
        <p>This privacy policy explains how we handle your personal information when you visit our website or interact with our services.</p>
        <p><strong>1. Information We Collect:</strong> When you complete our contact form, we collect your name, email address, phone number, and project details exclusively for client communication and quotation purposes.</p>
        <p><strong>2. How We Use Your Data:</strong> Your data is used strictly to communicate regarding your service inquiry and provide professional digital solutions. We never sell, lease, or share your details with unauthorized third parties.</p>
        <p><strong>3. Security:</strong> We employ industry-standard protocols to ensure your data is stored and transmitted securely.</p>
        <p>For any privacy inquiries, reach us directly at <a href="mailto:theelegantmedia@gmail.com" style="color: var(--brand-accent);">theelegantmedia@gmail.com</a>.</p>
      `
    },
    terms: {
      title: 'Terms & Conditions',
      content: `
        <p>Welcome to <strong>The Elegant Media</strong>. By browsing this website and engaging our services, you agree to comply with and be bound by the following terms.</p>
        <p><strong>1. Intellectual Property:</strong> All content, logos, branding, graphics, and interface designs on this website are the property of The Elegant Media.</p>
        <p><strong>2. Service Scope:</strong> All digital marketing, creative, digital experience, and branding projects are governed by individual client agreements detailing specific deliverables, timelines, and payment terms.</p>
        <p><strong>3. Confidentiality:</strong> We treat all client business information, strategic plans, and proprietary assets with strict confidentiality.</p>
        <p>For inquiries regarding our terms, contact us at <a href="mailto:theelegantmedia@gmail.com" style="color: var(--brand-accent);">theelegantmedia@gmail.com</a> or <a href="tel:+918238823882" style="color: var(--brand-accent);">+91 8238823882</a>.</p>
      `
    }
  };

  const openLegalModal = (type) => {
    if (!legalModal) return;
    const data = legalContent[type];
    if (!data) return;
    modalTitle.textContent = data.title;
    modalBody.innerHTML = data.content;
    legalModal.classList.add('open');
    document.body.style.overflow = 'hidden';
  };

  const closeLegalModal = () => {
    if (!legalModal) return;
    legalModal.classList.remove('open');
    document.body.style.overflow = '';
  };

  if (privacyTrigger) {
    privacyTrigger.addEventListener('click', (e) => {
      e.preventDefault();
      openLegalModal('privacy');
    });
  }

  if (termsTrigger) {
    termsTrigger.addEventListener('click', (e) => {
      e.preventDefault();
      openLegalModal('terms');
    });
  }

  if (modalClose) {
    modalClose.addEventListener('click', closeLegalModal);
  }

  if (legalModal) {
    legalModal.addEventListener('click', (e) => {
      if (e.target === legalModal) {
        closeLegalModal();
      }
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && legalModal && legalModal.classList.contains('open')) {
      closeLegalModal();
    }
  });
});
