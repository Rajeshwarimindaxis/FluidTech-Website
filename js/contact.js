document.addEventListener("DOMContentLoaded", () => {

  /* --- 1. SCROLL REVEAL ANIMATIONS --- */
  const observerOptions = {
    root: null,
    rootMargin: '0px',
    threshold: 0.15
  };

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('active');
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  const elementsToReveal = document.querySelectorAll('.reveal-up');
  elementsToReveal.forEach(el => revealObserver.observe(el));


  /* --- 2. CONTACT & QUOTE FORM SUBMISSION WITH MINDAXIS CRM INTEGRATION --- */
  const form = document.getElementById("contactForm") || document.getElementById("contact-form");
  const subjectInput = document.getElementById("userSubject") || document.getElementById("subject");

  // Auto-fill subject from localStorage if exists
  const savedSubject = localStorage.getItem("selectedProduct");
  if (savedSubject && subjectInput) {
    subjectInput.value = savedSubject;
    localStorage.removeItem("selectedProduct");
  }

  // Restrict phone input to digits only & max 10 chars
  const phoneInput = document.getElementById('userPhone') || (form && form.querySelector('input[type="tel"]'));
  if (phoneInput) {
    phoneInput.addEventListener('input', (e) => {
      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
    });
  }

  // Feedback helper
  function showFormFeedback(formElement, type, message, directWhatsAppUrl = '') {
    let alertBox = formElement.querySelector('.crm-form-alert');
    if (!alertBox) {
      alertBox = document.createElement('div');
      alertBox.className = 'crm-form-alert crm-feedback-banner';
      // Insert before submit button
      const submitBtn = formElement.querySelector('.submit-btn, button[type="submit"]');
      if (submitBtn) {
        formElement.insertBefore(alertBox, submitBtn);
      } else {
        formElement.appendChild(alertBox);
      }
    }

    if (type === 'success') {
      alertBox.className = 'crm-form-alert crm-feedback-banner crm-banner-success';
      alertBox.innerHTML = `<strong>✓ Enquiry Sent!</strong> ${message}`;
      alertBox.style.display = 'block';
    } else {
      alertBox.className = 'crm-form-alert crm-feedback-banner crm-banner-error';
      alertBox.innerHTML = `
        <div><strong>Notice:</strong> ${message}</div>
        ${directWhatsAppUrl ? `
          <div class="crm-banner-actions" style="margin-top: 8px;">
            <a href="${directWhatsAppUrl}" target="_blank" rel="noopener noreferrer" class="crm-banner-btn crm-banner-btn-secondary">
              <i class="fab fa-whatsapp"></i> Continue to WhatsApp Directly
            </a>
          </div>
        ` : ''}
      `;
      alertBox.style.display = 'block';
    }
  }

  function hideFormFeedback(formElement) {
    const alertBox = formElement.querySelector('.crm-form-alert');
    if (alertBox) {
      alertBox.style.display = 'none';
      alertBox.innerHTML = '';
    }
  }

  if (form) {
    let isSubmitting = false;

    const emailRegex = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;
    const nameRegex = /^[a-zA-Z\s.'-]{2,80}$/;
    const phoneRegex = /^[6-9]\d{9}$/;
    const repeatedDigitRegex = /^(\d)\1{9}$/;

    const fieldValidators = [
      {
        id: 'userName',
        errorId: 'userNameError',
        validate(val) {
          if (!val) return 'Please enter your full name.';
          const letterCount = (val.match(/[a-zA-Z]/g) || []).length;
          if (!nameRegex.test(val) || letterCount < 2) {
            return 'Please enter a valid name (letters only, at least 2 characters).';
          }
          return '';
        }
      },
      {
        id: 'userEmail',
        errorId: 'userEmailError',
        validate(val) {
          if (!val) return 'Please enter your email address.';
          if (!emailRegex.test(val)) {
            return 'Please enter a valid email address (e.g. rahul@company.com).';
          }
          return '';
        }
      },
      {
        id: 'userPhone',
        errorId: 'userPhoneError',
        validate(val) {
          if (!val) return 'Please enter your 10-digit mobile number.';
          if (!phoneRegex.test(val) || repeatedDigitRegex.test(val)) {
            return 'Please enter a valid 10-digit Indian mobile number (starting with 6–9).';
          }
          return '';
        }
      },
      {
        id: 'userAddress',
        errorId: 'userAddressError',
        validate(val) {
          if (!val) return 'Please enter your city or address.';
          const alphaCount = (val.match(/[a-zA-Z0-9]/g) || []).length;
          if (val.length < 3 || alphaCount < 2) {
            return 'Please enter a valid address (at least 3 characters).';
          }
          return '';
        }
      },
      {
        id: 'userSubject',
        errorId: 'userSubjectError',
        validate(val) {
          if (!val) return 'Please enter a subject.';
          if (val.length < 3) {
            return 'Subject must be at least 3 characters long.';
          }
          return '';
        }
      },
      {
        id: 'userTopic',
        errorId: 'userTopicError',
        event: 'change',
        validate(val) {
          if (!val) return 'Please select a machinery model.';
          return '';
        }
      },
      {
        id: 'userMessage',
        errorId: 'userMessageError',
        validate(val) {
          if (!val) return 'Please enter your message or specifications.';
          if (val.length < 10) {
            return 'Please provide at least 10 characters describing your requirement.';
          }
          if (val.length > 3000) {
            return 'Message cannot exceed 3000 characters.';
          }
          return '';
        }
      }
    ];

    function setFieldState(inputEl, errorEl, errorMsg) {
      if (!inputEl) return true;
      if (errorMsg) {
        inputEl.classList.add('invalid');
        inputEl.classList.remove('valid');
        inputEl.setAttribute('aria-invalid', 'true');
        if (errorEl) {
          errorEl.textContent = errorMsg;
          errorEl.classList.add('show');
          errorEl.style.display = 'block';
        }
        return false;
      }
      inputEl.classList.remove('invalid');
      inputEl.classList.add('valid');
      inputEl.setAttribute('aria-invalid', 'false');
      if (errorEl) {
        errorEl.classList.remove('show');
        errorEl.style.display = 'none';
      }
      return true;
    }

    function validateField(cfg) {
      const inputEl = document.getElementById(cfg.id);
      const errorEl = document.getElementById(cfg.errorId);
      if (!inputEl) return true;
      const val = inputEl.value.trim();
      const errorMsg = cfg.validate(val);
      return setFieldState(inputEl, errorEl, errorMsg);
    }

    function clearAllFieldStates() {
      fieldValidators.forEach((cfg) => {
        const inputEl = document.getElementById(cfg.id);
        const errorEl = document.getElementById(cfg.errorId);
        if (inputEl) {
          inputEl.classList.remove('invalid', 'valid');
          inputEl.removeAttribute('aria-invalid');
        }
        if (errorEl) {
          errorEl.classList.remove('show');
          errorEl.style.display = 'none';
        }
      });
    }

    // Wire real-time per-field validation on blur and input/change
    fieldValidators.forEach((cfg) => {
      const inputEl = document.getElementById(cfg.id);
      if (!inputEl) return;

      inputEl.addEventListener('blur', () => {
        validateField(cfg);
      });

      const liveEvent = cfg.event || 'input';
      inputEl.addEventListener(liveEvent, () => {
        if (inputEl.classList.contains('invalid') || inputEl.classList.contains('valid')) {
          validateField(cfg);
        }
      });
    });

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (isSubmitting) return;

      // Validate all fields and collect first invalid control
      let firstInvalidEl = null;
      let allValid = true;
      fieldValidators.forEach((cfg) => {
        const ok = validateField(cfg);
        if (!ok) {
          allValid = false;
          if (!firstInvalidEl) {
            firstInvalidEl = document.getElementById(cfg.id);
          }
        }
      });

      if (!allValid) {
        showFormFeedback(form, 'error', 'Please fix the highlighted fields above before submitting your enquiry.');
        if (firstInvalidEl) {
          firstInvalidEl.focus();
        }
        return;
      }

      // Read validated form inputs
      const name = document.getElementById('userName').value.trim();
      const email = document.getElementById('userEmail').value.trim();
      const phone = document.getElementById('userPhone').value.trim();
      const address = document.getElementById('userAddress').value.trim();
      const subject = document.getElementById('userSubject').value.trim();
      const topic = document.getElementById('userTopic').value;
      const message = document.getElementById('userMessage').value.trim();

      const submitBtn = form.querySelector('.submit-btn, button[type="submit"]');
      const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';

      // Set UI to busy/loading and prevent duplicate submissions
      isSubmitting = true;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="btn-text"><span class="crm-spinner"></span> SENDING ENQUIRY...</span>';
      }
      hideFormFeedback(form);

      // Prepare CRM message combining original message + extra fields as readable key-value pairs
      const extraFields = [
        { label: 'Subject', value: subject },
        { label: 'Machinery Type', value: topic },
        { label: 'Address', value: address }
      ];

      const crmMessage = (window.MindAxisCRM && typeof window.MindAxisCRM.buildFormattedMessage === 'function')
        ? window.MindAxisCRM.buildFormattedMessage(message, extraFields)
        : [
            `Message: ${message}`,
            `Subject: ${subject}`,
            `Machinery Type: ${topic}`,
            address ? `Address: ${address}` : ''
          ].filter(Boolean).join('\n');

      const crmPayload = {
        name: name,
        phoneNumber: phone,
        email: email,
        message: crmMessage
      };

      try {
        if (!window.MindAxisCRM || typeof window.MindAxisCRM.sendWebsiteEnquiry !== 'function') {
          throw new Error('CRM service is not available.');
        }

        // Send single POST request exclusively to MindAxis CRM
        await window.MindAxisCRM.sendWebsiteEnquiry(crmPayload);

        showFormFeedback(form, 'success', 'Thank you! Your enquiry has been submitted successfully. Our team will contact you shortly.');

        // Clear form and validation states only after confirmed CRM success
        form.reset();
        clearAllFieldStates();
      } catch (err) {
        console.warn('[MindAxis CRM] Website enquiry submission failed:', err.message);

        // Preserve customer input and allow retry
        showFormFeedback(
          form,
          'error',
          'Unable to submit your enquiry at the moment. Please try again.'
        );
      } finally {
        isSubmitting = false;
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnHtml;
        }
      }
    });
  }

  // Ripple effect for submit button
  const submitBtn = form ? form.querySelector('.submit-btn, .sendmsg-btn') : null;
  if (submitBtn) {
    submitBtn.addEventListener('click', function (e) {
      const rect = submitBtn.getBoundingClientRect();
      const ripple = document.createElement('span');

      ripple.className = 'ripple';
      ripple.style.height = ripple.style.width = Math.max(rect.width, rect.height) + 'px';
      ripple.style.left = e.clientX - rect.left - ripple.offsetWidth / 2 + 'px';
      ripple.style.top = e.clientY - rect.top - ripple.offsetHeight / 2 + 'px';

      submitBtn.appendChild(ripple);

      setTimeout(() => {
        ripple.remove();
      }, 600);
    });
  }
});


document.addEventListener("DOMContentLoaded", () => {

  // Dynamic Business Hours Logic (Checks IST Time)
  function checkBusinessHours() {
    const now = new Date();
    const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
    const ist = new Date(utc + (3600000 * 5.5));

    const day = ist.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
    const hours = ist.getHours();
    const minutes = ist.getMinutes();
    const timeFloat = hours + (minutes / 60);

    const badgeElement = document.getElementById('storeStatusBadge');
    const textElement = document.getElementById('storeStatusText');

    if (!badgeElement || !textElement) return;

    let isOpen = false;

    // Mon-Sat: 9:30 AM to 6:30 PM
    if (day >= 1 && day <= 6) {
      if (timeFloat >= 9.5 && timeFloat < 18.5) {
        isOpen = true;
      }
    }

    if (isOpen) {
      badgeElement.className = 'status-badge open';
      textElement.innerText = 'Open Now';
    } else {
      badgeElement.className = 'status-badge closed';
      textElement.innerText = 'Closed';
    }
  }

  checkBusinessHours();
  setInterval(checkBusinessHours, 60000);

  // Lazy-load secondary hero slider backgrounds after page load
  window.addEventListener("load", () => {
    document.querySelectorAll(".header-slide[data-bg]").forEach((slide) => {
      const bg = slide.getAttribute("data-bg");
      if (bg) {
        slide.style.backgroundImage = `url('${bg}')`;
        slide.removeAttribute("data-bg");
      }
    });
  }, { once: true });

  // Lazy-load Google Maps iframe only when user approaches map section
  const mapIframe = document.querySelector(".map-container iframe[data-src]");
  if (mapIframe) {
    const loadMap = () => {
      const src = mapIframe.getAttribute("data-src");
      if (src) {
        mapIframe.setAttribute("src", src);
        mapIframe.removeAttribute("data-src");
      }
    };
    if ("IntersectionObserver" in window) {
      const mapObs = new IntersectionObserver((entries, obs) => {
        if (entries.some((e) => e.isIntersecting)) {
          loadMap();
          obs.disconnect();
        }
      }, { rootMargin: "400px 0px" });
      mapObs.observe(mapIframe);
    } else {
      loadMap();
    }
  }

});