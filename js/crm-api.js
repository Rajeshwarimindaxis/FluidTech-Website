/**
 * ============================================================================
 * MindAxis CRM Integration Client & WhatsApp Enquiry Workflow
 * ============================================================================
 * Handles:
 * 1. MindAxis ASP.NET Core CRM API integration (/api/website-enquiries, /api/whatsapp-enquiries, /api/website-interactions)
 * 2. Responsive WhatsApp Enquiry Modal matching Fluid-Tech branding
 * 3. Non-blocking Website Interaction Tracking (WhatsApp, Phone, Email, Quote)
 * 4. Popup blocker resilient WhatsApp redirection
 * 5. Robust error handling, retry workflows, and input preservation
 */

(function () {
  'use strict';

  if (window.__mindAxisCrmInitialized) return;
  window.__mindAxisCrmInitialized = true;

  // Ensure config exists or fallback
  const config = window.MINDAXIS_CRM_CONFIG || {
    baseUrl: 'https://api.mindaxissoftware.com/api',
    companyCode: 'CMP#119',
    business: {
      companyName: 'Fluid-Tech',
      whatsappNumber: '919881049924',
      phoneDisplay: '+91 98810 49924',
      email: 'fluidtechpune@gmail.com'
    },
    endpoints: {
      websiteEnquiries: '/website-enquiries',
      whatsappEnquiries: '/whatsapp-enquiries',
      websiteInteractions: '/website-interactions'
    },
    interactionTypes: {
      whatsapp: 'WhatsAppClick',
      call: 'CallClick',
      email: 'EmailClick',
      enquiry: 'EnquiryClick'
    },
    maxMessageLength: 4000,
    timeoutMs: 10000
  };

  // Debounce tracker for interaction clicks
  const recentInteractions = new Map();

  /**
   * Automatically ensure modal styles are loaded
   */
  function ensureCss() {
    if (typeof document === 'undefined') return;
    if (!document.querySelector('link[href*="crm-modal.css"]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'assets/css/crm-modal.css?v=2';
      document.head.appendChild(link);
    }
  }
  ensureCss();

  /**
   * Safe fetch with timeout
   */
  async function fetchWithTimeout(url, options = {}) {
    const timeout = config.timeoutMs || 10000;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal
      });
      return response;
    } catch (err) {
      if (err.name === 'AbortError') {
        throw new Error('Request timed out after ' + timeout / 1000 + 's. Please check your internet connection.');
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * MindAxis CRM API Service
   */
  const MindAxisCRM = {
    config: config,

    /**
     * Build a readable key-value message from primary message + extra form fields
     */
    buildFormattedMessage(primaryMessage, extraFields = []) {
      const lines = [];
      const trimmedPrimary = primaryMessage != null ? String(primaryMessage).trim() : '';
      if (trimmedPrimary) {
        lines.push('Message: ' + trimmedPrimary);
      }

      if (Array.isArray(extraFields)) {
        extraFields.forEach((field) => {
          if (!field || !field.label) return;
          const rawVal = field.value;
          if (rawVal === undefined || rawVal === null) return;

          let formattedVal = '';
          if (Array.isArray(rawVal)) {
            const cleanItems = rawVal.map((v) => String(v).trim()).filter(Boolean);
            if (!cleanItems.length) return;
            formattedVal = cleanItems.join(', ');
          } else if (typeof rawVal === 'boolean') {
            formattedVal = rawVal ? 'Yes' : 'No';
          } else if (typeof rawVal === 'number') {
            if (Number.isNaN(rawVal)) return;
            formattedVal = String(rawVal);
          } else {
            formattedVal = String(rawVal).trim();
            if (!formattedVal) return;
          }

          lines.push(String(field.label).trim() + ': ' + formattedVal);
        });
      }

      const finalMessage = lines.join('\n');
      const maxLen = config.maxMessageLength || 4000;
      if (finalMessage.length > maxLen) {
        throw new Error('Enquiry message exceeds maximum allowed length of ' + maxLen + ' characters.');
      }
      return finalMessage;
    },

    /**
     * Submit Contact / Website Enquiry
     * POST /website-enquiries
     * Backend DTO: WebsiteEnquiryCreateDto { companyCode, name, phoneNumber, email, message }
     */
    async sendWebsiteEnquiry({ name, phoneNumber, email, message }) {
      if (!config.companyCode || config.companyCode === 'COMPANY_CODE_PLACEHOLDER') {
        throw new Error('Company code is not configured.');
      }
      if (!name || !name.trim()) throw new Error('Customer name is required.');
      if (!phoneNumber || !phoneNumber.trim()) throw new Error('Phone number is required.');
      if (!message || !message.trim()) throw new Error('Enquiry message is required.');

      const url = config.baseUrl + config.endpoints.websiteEnquiries;
      const payload = {
        companyCode: config.companyCode,
        name: name.trim(),
        phoneNumber: phoneNumber.trim(),
        email: email && email.trim() ? email.trim() : null,
        message: message.trim()
      };

      const response = await fetchWithTimeout(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        let errMessage = 'Server returned HTTP ' + response.status;
        try {
          const errData = await response.json();
          if (errData && errData.message) errMessage = errData.message;
          else if (errData && errData.title) errMessage = errData.title;
        } catch (_) { }
        throw new Error(errMessage);
      }

      if (response.status === 204) return { success: true };
      const text = await response.text();
      if (!text) return { success: true };
      try {
        return JSON.parse(text);
      } catch (_) {
        return { success: true, raw: text };
      }
    },

    /**
     * Submit WhatsApp Enquiry
     * POST /whatsapp-enquiries
     * Backend DTO: WhatsAppEnquiryCreateDto { companyCode, name, phoneNumber, service }
     */
    async sendWhatsAppEnquiry({ name, phoneNumber, service }) {
      if (!config.companyCode || config.companyCode === 'COMPANY_CODE_PLACEHOLDER') {
        throw new Error('Company code is not configured.');
      }
      if (!name || !name.trim()) throw new Error('Customer name is required.');
      if (!phoneNumber || !phoneNumber.trim()) throw new Error('Phone number is required.');
      if (!service || !service.trim()) throw new Error('Service / product selection is required.');

      const url = config.baseUrl + config.endpoints.whatsappEnquiries;
      const payload = {
        companyCode: config.companyCode,
        name: name.trim(),
        phoneNumber: phoneNumber.trim(),
        service: service.trim()
      };

      const response = await fetchWithTimeout(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        let errMessage = 'Server returned HTTP ' + response.status;
        try {
          const errData = await response.json();
          if (errData && errData.message) errMessage = errData.message;
          else if (errData && errData.title) errMessage = errData.title;
        } catch (_) { }
        throw new Error(errMessage);
      }

      if (response.status === 204) return { success: true };
      const text = await response.text();
      if (!text) return { success: true };
      try {
        return JSON.parse(text);
      } catch (_) {
        return { success: true, raw: text };
      }
    },

    /**
     * Track Website Interaction
     * POST /api/website-interactions
     * Backend DTO: WebsiteInteractionCreateDto { companyCode, interactionType }
     * Non-blocking, fails gracefully, debounces duplicate rapid clicks.
     */
    trackInteraction(interactionType) {
      if (!interactionType) return;

      // Prevent duplicate tracking within 1.5s
      const now = Date.now();
      const last = recentInteractions.get(interactionType) || 0;
      if (now - last < 1500) return;
      recentInteractions.set(interactionType, now);

      const url = config.baseUrl + config.endpoints.websiteInteractions;
      const payload = {
        companyCode: config.companyCode,
        interactionType: interactionType
      };

      try {
        fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload),
          keepalive: true
        }).catch(() => {
          // Silent fallback - tracking must never break user experience
        });
      } catch (_) { }
    },

    /**
     * Build WhatsApp URL with customer details
     */
    buildWhatsAppUrl({ name, phoneNumber, service }) {
      const waNumber = config.business.whatsappNumber || '919881049924';
      const lines = [
        'Hello Fluid-Tech,',
        '',
        'I would like to enquire about your products & automation solutions:',
        '• Name: ' + (name || ''),
        '• Phone: ' + (phoneNumber || ''),
        '• Machine / Requirement: ' + (service || 'General Enquiry'),
        '• Source: ' + window.location.href,
        '',
        'Please share specifications and pricing.'
      ];
      const messageText = lines.join('\n');
      return 'https://wa.me/' + waNumber + '?text=' + encodeURIComponent(messageText);
    }
  };

  /* ==========================================================================
     WHATSAPP ENQUIRY MODAL UI
     ========================================================================== */

  let modalElement = null;
  let activeTempWindow = null;

  function ensureModal() {
    if (modalElement) return modalElement;

    // Create Modal DOM Structure (kept hidden until explicitly opened on WhatsApp click)
    const modal = document.createElement('div');
    modal.id = 'crmWhatsAppModal';
    modal.className = 'crm-modal-backdrop';
    modal.hidden = true;
    modal.style.display = 'none';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'crmModalTitle');

    modal.innerHTML = `
      <div class="crm-modal-dialog">
        <div class="crm-modal-header">
          <div class="crm-modal-header-content">
            <div class="crm-modal-icon-badge">
              <i class="fab fa-whatsapp"></i>
            </div>
            <div class="crm-modal-title-wrap">
              <h3 id="crmModalTitle">Quick WhatsApp Enquiry</h3>
              <p>Connect directly with our Pune engineering team</p>
            </div>
          </div>
          <button type="button" class="crm-modal-close-btn" id="crmModalCloseBtn" aria-label="Close modal">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>

        <div class="crm-modal-body">
          <!-- Feedback Banners -->
          <div id="crmModalBanner" class="crm-feedback-banner"></div>

          <form id="crmWhatsAppForm" novalidate>
            <!-- Name -->
            <div class="crm-form-group">
              <label for="crmWaName">Full Name <span class="crm-req">*</span></label>
              <input type="text" id="crmWaName" name="name" class="crm-input" placeholder="e.g. Rahul Sharma" autocomplete="name" required>
              <div class="crm-field-error" id="crmWaNameError">Please enter your name.</div>
            </div>

            <!-- Phone -->
            <div class="crm-form-group">
              <label for="crmWaPhone">WhatsApp / Mobile Number <span class="crm-req">*</span></label>
              <input type="tel" id="crmWaPhone" name="phoneNumber" class="crm-input" placeholder="e.g. 9881049924" maxlength="10" pattern="[0-9]{10}" autocomplete="tel" required>
              <div class="crm-field-error" id="crmWaPhoneError">Please enter a valid 10-digit mobile number.</div>
            </div>

            <!-- Machine / Service -->
            <div class="crm-form-group">
              <label for="crmWaService">Machinery / Product Requirement <span class="crm-req">*</span></label>
              <select id="crmWaService" name="service" class="crm-select" required>
                <option value="Positive Displacement Flow Meters">Positive Displacement Flow Meters (FT2300)</option>
                <option value="Industrial Diesel Dispenser">Industrial Diesel Dispenser</option>
                <option value="Industrial Dispenser">Industrial Dispenser</option>
                <option value="Tanker Decanting & Unloading System">Tanker Decanting & Unloading System</option>
                <option value="DG Fuel Consumption Monitoring System">DG Fuel Consumption Monitoring System</option>
                <option value="Liquid & Oil Filling Machine">Liquid & Oil Filling Machine</option>
                <option value="Oil Filtration & Purification System">Oil Filtration & Purification System</option>
                <option value="Preset Batching System">Preset Batching System</option>
                <option value="PLC / SCADA Automation Panel">PLC / SCADA Automation Panel</option>
                <option value="General Industrial Automation Enquiry">Other / General Industrial Automation</option>
              </select>
              <div class="crm-field-error" id="crmWaServiceError">Please select a requirement.</div>
            </div>

            <div class="crm-modal-footer">
              <button type="submit" class="crm-submit-btn" id="crmWaSubmitBtn">
                <i class="fab fa-whatsapp"></i>
                <span id="crmWaSubmitText">Start WhatsApp Chat</span>
              </button>
              <div class="crm-disclaimer">
                We respect your privacy. Your details are saved directly with Fluid-Tech Pune sales team.
              </div>
            </div>
          </form>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    modalElement = modal;

    // Attach internal modal handlers
    attachModalHandlers(modal);

    return modal;
  }

  function attachModalHandlers(modal) {
    const closeBtn = modal.querySelector('#crmModalCloseBtn');
    const form = modal.querySelector('#crmWhatsAppForm');
    const nameInput = modal.querySelector('#crmWaName');
    const phoneInput = modal.querySelector('#crmWaPhone');
    const serviceInput = modal.querySelector('#crmWaService');
    const submitBtn = modal.querySelector('#crmWaSubmitBtn');
    const submitText = modal.querySelector('#crmWaSubmitText');
    const banner = modal.querySelector('#crmModalBanner');

    // Restrict phone to 10 digits
    phoneInput.addEventListener('input', (e) => {
      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
      if (e.target.value.length === 10) {
        phoneInput.classList.remove('crm-invalid');
        modal.querySelector('#crmWaPhoneError').classList.remove('crm-visible');
      }
    });

    nameInput.addEventListener('input', () => {
      if (nameInput.value.trim().length > 1) {
        nameInput.classList.remove('crm-invalid');
        modal.querySelector('#crmWaNameError').classList.remove('crm-visible');
      }
    });

    // Close on close button or backdrop click
    closeBtn.addEventListener('click', closeWhatsAppModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeWhatsAppModal();
      }
    });

    // Close on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('crm-active')) {
        closeWhatsAppModal();
      }
    });

    // Form submission
    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const name = nameInput.value.trim();
      const phone = phoneInput.value.trim();
      const service = serviceInput.value;

      let isValid = true;

      if (!name || name.length < 2) {
        nameInput.classList.add('crm-invalid');
        modal.querySelector('#crmWaNameError').classList.add('crm-visible');
        isValid = false;
      } else {
        nameInput.classList.remove('crm-invalid');
        modal.querySelector('#crmWaNameError').classList.remove('crm-visible');
      }

      if (!phone || phone.length !== 10) {
        phoneInput.classList.add('crm-invalid');
        modal.querySelector('#crmWaPhoneError').classList.add('crm-visible');
        isValid = false;
      } else {
        phoneInput.classList.remove('crm-invalid');
        modal.querySelector('#crmWaPhoneError').classList.remove('crm-visible');
      }

      if (!isValid) return;

      // Handle popup blocker by opening window synchronously on user click gesture
      try {
        activeTempWindow = window.open('about:blank', '_blank');
      } catch (_) {
        activeTempWindow = null;
      }

      // UI busy state
      submitBtn.disabled = true;
      submitText.innerHTML = '<span class="crm-spinner"></span> Connecting...';
      hideBanner(banner);

      const customerData = { name, phoneNumber: phone, service };

      try {
        // Send to MindAxis CRM
        await MindAxisCRM.sendWhatsAppEnquiry(customerData);

        // Success: Build WhatsApp URL and navigate
        const whatsappUrl = MindAxisCRM.buildWhatsAppUrl(customerData);

        if (activeTempWindow && !activeTempWindow.closed) {
          activeTempWindow.location.href = whatsappUrl;
        } else {
          window.open(whatsappUrl, '_blank');
        }

        // Show success banner
        showSuccessBanner(
          banner,
          '✓ Enquiry saved to CRM! Redirecting to WhatsApp chat...'
        );

        // Reset and close after brief moment
        setTimeout(() => {
          form.reset();
          closeWhatsAppModal();
          submitBtn.disabled = false;
          submitText.textContent = 'Start WhatsApp Chat';
          hideBanner(banner);
        }, 1600);

      } catch (err) {
        console.warn('[MindAxis CRM] WhatsApp enquiry API notice:', err.message);

        // Close blank window if opened
        if (activeTempWindow && !activeTempWindow.closed) {
          activeTempWindow.close();
        }
        activeTempWindow = null;

        // Prepare direct WhatsApp fallback URL
        const whatsappUrl = MindAxisCRM.buildWhatsAppUrl(customerData);

        // Show informative error banner with retry or direct continue
        showErrorBanner(
          banner,
          `Notice: Could not sync with CRM database (${err.message}). Your details are safe — you can retry or continue to WhatsApp directly:`,
          whatsappUrl
        );

        submitBtn.disabled = false;
        submitText.textContent = 'Retry Submission';
      }
    });
  }

  function showSuccessBanner(banner, message) {
    banner.className = 'crm-feedback-banner crm-banner-success';
    banner.innerHTML = message;
    banner.style.display = 'block';
  }

  function showErrorBanner(banner, message, directWhatsAppUrl) {
    banner.className = 'crm-feedback-banner crm-banner-error';
    banner.innerHTML = `
      <div>${message}</div>
      <div class="crm-banner-actions">
        <a href="${directWhatsAppUrl}" target="_blank" rel="noopener noreferrer" class="crm-banner-btn crm-banner-btn-secondary" id="crmDirectWaBtn">
          <i class="fab fa-whatsapp"></i> Continue to WhatsApp Directly
        </a>
      </div>
    `;
    banner.style.display = 'block';

    const directBtn = banner.querySelector('#crmDirectWaBtn');
    if (directBtn) {
      directBtn.addEventListener('click', () => {
        setTimeout(closeWhatsAppModal, 500);
      });
    }
  }

  function hideBanner(banner) {
    banner.className = 'crm-feedback-banner';
    banner.innerHTML = '';
    banner.style.display = 'none';
  }

  /**
   * Open the WhatsApp Enquiry Modal
   */
  function openWhatsAppModal(options = {}) {
    ensureCss();
    const modal = ensureModal();
    const serviceInput = modal.querySelector('#crmWaService');
    const nameInput = modal.querySelector('#crmWaName');
    const banner = modal.querySelector('#crmModalBanner');

    hideBanner(banner);

    // Pre-select service based on page or option
    const detectedService = options.service || detectServiceFromContext();
    if (detectedService && serviceInput) {
      let matched = false;
      for (let i = 0; i < serviceInput.options.length; i++) {
        if (serviceInput.options[i].value.toLowerCase().includes(detectedService.toLowerCase()) ||
            detectedService.toLowerCase().includes(serviceInput.options[i].value.toLowerCase())) {
          serviceInput.selectedIndex = i;
          matched = true;
          break;
        }
      }
      if (!matched && detectedService) {
        // Add temporary option if not in default list
        const opt = document.createElement('option');
        opt.value = detectedService;
        opt.textContent = detectedService;
        opt.selected = true;
        serviceInput.appendChild(opt);
      }
    }

    modal.hidden = false;
    modal.style.display = 'flex';
    void modal.offsetWidth;
    modal.classList.add('crm-active');
    document.body.style.overflow = 'hidden';

    // Focus name input after animation
    setTimeout(() => {
      if (nameInput) nameInput.focus();
    }, 150);
  }

  /**
   * Close the WhatsApp Enquiry Modal
   */
  function closeWhatsAppModal() {
    if (!modalElement) return;
    modalElement.classList.remove('crm-active');
    modalElement.style.display = 'none';
    modalElement.hidden = true;
    document.body.style.overflow = '';
  }

  /**
   * Detect Machinery/Product service from current page or context
   */
  function detectServiceFromContext(targetElement) {
    // If inside a specific product showcase card
    if (targetElement) {
      const showcase = targetElement.closest('.product-showcase, .product-card, article');
      if (showcase) {
        const titleEl = showcase.querySelector('h2, h3, .product-title, .title');
        if (titleEl && titleEl.textContent.trim()) {
          return titleEl.textContent.trim();
        }
      }
    }

    // From current page path
    const path = window.location.pathname.toLowerCase();
    if (path.includes('pd-flow-meter')) return 'Positive Displacement Flow Meters';
    if (path.includes('diesel-dispenser')) return 'Industrial Diesel Dispenser';
    if (path.includes('industrial-dispenser')) return 'Industrial Dispenser';
    if (path.includes('tanker-unloading')) return 'Tanker Decanting & Unloading System';
    if (path.includes('dg-fuel-consumption')) return 'DG Fuel Consumption Monitoring System';
    if (path.includes('oil-filling-machine')) return 'Liquid & Oil Filling Machine';
    if (path.includes('oil-purification') || path.includes('filtration')) return 'Oil Filtration & Purification System';
    if (path.includes('preset-batching')) return 'Preset Batching System';
    if (path.includes('oil-dispensing')) return 'Industrial Dispenser';
    if (path.includes('chemical-flow')) return 'Positive Displacement Flow Meters';

    // From document title
    const docTitle = document.title;
    if (docTitle && !docTitle.toLowerCase().includes('contact')) {
      const parts = docTitle.split('|')[0].trim();
      if (parts && parts.length < 50) return parts;
    }

    return 'Positive Displacement Flow Meters';
  }

  /* ==========================================================================
     GLOBAL EVENT LISTENERS FOR CLICKS & INTERACTIONS
     ========================================================================== */

  function initCRMInteractions() {
    // Do NOT inject modal DOM on page load; create lazily only when WhatsApp icon is clicked.
    window.addEventListener('pagehide', closeWhatsAppModal);

    // Global Delegated Click Handler for all interactions
    document.addEventListener('click', (e) => {
      // Find closest anchor tag
      const link = e.target.closest('a');
      if (!link) return;

      const href = (link.getAttribute('href') || '').trim();

      // 1. WHATSAPP LINK CLICKS
      if (href.includes('wa.me') || href.includes('whatsapp.com') || link.classList.contains('float-whatsapp')) {
        // Track WhatsApp button click
        MindAxisCRM.trackInteraction(config.interactionTypes.whatsapp || 'WhatsAppClick');

        // Prevent opening wa.me directly without enquiry form
        e.preventDefault();
        e.stopPropagation();

        const service = detectServiceFromContext(link);
        openWhatsAppModal({ service });
        return;
      }

      // 2. PHONE / CALL LINK CLICKS
      if (href.startsWith('tel:')) {
        MindAxisCRM.trackInteraction(config.interactionTypes.call || 'CallClick');
        // Do NOT prevent default — allow phone dialer to open
        return;
      }

      // 3. EMAIL LINK CLICKS
      if (href.startsWith('mailto:') || href.includes('mail.google.com')) {
        MindAxisCRM.trackInteraction(config.interactionTypes.email || 'EmailClick');
        // Do NOT prevent default — allow email client to open
        return;
      }

      // 4. GET QUOTE / GET ENQUIRY BUTTON CLICKS
      if (
        link.classList.contains('btn-get-quote') ||
        link.classList.contains('btn-get-quote-mobile') ||
        link.classList.contains('btn-quote') ||
        link.classList.contains('btn-dark') && (link.textContent || '').toLowerCase().includes('enquiry')
      ) {
        MindAxisCRM.trackInteraction(config.interactionTypes.enquiry || 'EnquiryClick');
        // Do NOT prevent default — allow navigation to contact-us.html
        return;
      }
    }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCRMInteractions);
  } else {
    initCRMInteractions();
  }

  // Expose public API
  window.MindAxisCRM = MindAxisCRM;
  window.openWhatsAppModal = openWhatsAppModal;
  window.closeWhatsAppModal = closeWhatsAppModal;

})();
