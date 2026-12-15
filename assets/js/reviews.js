document.addEventListener("DOMContentLoaded", () => {
  const GOOGLE_REVIEW_URL =
    "https://maps.google.com/?q=Fluid-Tech,+S+No.+82/7,+Ganesh+Residency,+Anant+IND+Estate,+NDA+Road,+Shivane,+Pune+-+411023";

  // 1. Generate QR Code for Fluid-Tech Google Review
  const qrContainer = document.getElementById("googleReviewQr");
  if (qrContainer && typeof QRCode !== "undefined") {
    new QRCode(qrContainer, {
      text: GOOGLE_REVIEW_URL,
      width: 170,
      height: 170,
      colorDark: "#071B2F",
      colorLight: "#FFFFFF",
      correctLevel: QRCode.CorrectLevel.M,
    });
  }

  // 2. Download / Print Standee Card
  const downloadStandeeBtn = document.getElementById("downloadStandeeBtn");
  if (downloadStandeeBtn) {
    downloadStandeeBtn.addEventListener("click", () => {
      window.print();
    });
  }

  // 3. 1-Click 5-Star Review Helper (Fluid-Tech Products)
  const reviewTemplates = {
    "pd-meters":
      '"Excellent experience with Fluid-Tech Pune! Their Positive Displacement (PD) Flow Meters are highly accurate, durable, and built with top-notch industrial quality. Prompt technical support and smooth delivery. Highly recommended!"',
    "fuel-dispensing":
      '"Very satisfied with Fluid-Tech Pune\'s Fuel & Oil Dispensing Systems. Accurate batching, sturdy build, and reliable after-sales service. A trusted partner for industrial fluid automation."',
    "tanker-unloading":
      '"We installed the Tanker Unloading System from Fluid-Tech Pune and the performance has been outstanding. Zero leakage, fast unloading, and precise metering. Great engineering team!"',
    "oil-filling":
      '"Fluid-Tech Pune delivered our Oil Filling & Filtration System on time with great quality. Easy to operate, consistent accuracy, and responsive support team. Highly recommended for industrial setups!"',
  };

  const categoryPills = document.querySelectorAll("#reviewCategoryPills .cat-pill");
  const reviewTextarea = document.getElementById("prewrittenReviewText");

  categoryPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      categoryPills.forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      const key = pill.getAttribute("data-category");
      if (reviewTextarea && reviewTemplates[key]) {
        reviewTextarea.value = reviewTemplates[key];
      }
    });
  });

  // Toast helper
  const toastEl = document.getElementById("reviewToast");
  const toastMsgEl = document.getElementById("reviewToastMsg");
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl || !toastMsgEl) return;
    toastMsgEl.textContent = message;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("show");
    }, 2600);
  }

  async function copyReviewText() {
    if (!reviewTextarea) return false;
    const cleanText = reviewTextarea.value.replace(/^"|"$/g, "");
    try {
      await navigator.clipboard.writeText(cleanText);
      return true;
    } catch {
      reviewTextarea.select();
      document.execCommand("copy");
      return true;
    }
  }

  const copyInlineBtn = document.getElementById("copyReviewInlineBtn");
  if (copyInlineBtn) {
    copyInlineBtn.addEventListener("click", async () => {
      await copyReviewText();
      showToast("Review text copied to clipboard!");
    });
  }

  const copyAndOpenBtn = document.getElementById("copyAndOpenGoogleBtn");
  if (copyAndOpenBtn) {
    copyAndOpenBtn.addEventListener("click", async () => {
      await copyReviewText();
      showToast("Review copied! Opening Google Maps...");
      window.open(GOOGLE_REVIEW_URL, "_blank", "noopener,noreferrer");
    });
  }

  // 4. Customer Reviews Carousel
  const reviewsData = [
    {
      name: "Rajesh Kulkarni",
      initials: "RK",
      date: "2 weeks ago",
      rating: 5,
      text: "Excellent quality PD flow meters and prompt technical support from Fluid-Tech Pune. Accuracy and build quality are far better than other suppliers we tried.",
    },
    {
      name: "Amit Deshmukh",
      initials: "AD",
      date: "1 month ago",
      rating: 5,
      text: "We procured a Tanker Unloading System and Diesel Dispenser from Fluid-Tech. Smooth commissioning and very reliable performance at our plant.",
    },
    {
      name: "Sandeep Patil",
      initials: "SP",
      date: "2 months ago",
      rating: 5,
      text: "Great experience working with Fluid-Tech for our DG Fuel Consumption Monitoring System. Transparent pricing and quick after-sales support.",
    },
    {
      name: "Vikram Joshi",
      initials: "VJ",
      date: "3 months ago",
      rating: 5,
      text: "Their Dual Channel Oil Filling Machine increased our packaging speed significantly with zero spillage. Highly recommended for industrial automation.",
    },
    {
      name: "Prashant Shinde",
      initials: "PS",
      date: "4 months ago",
      rating: 5,
      text: "Very knowledgeable engineering team in Pune. They helped us select the right SS316 chemical flow meter for our process line.",
    },
  ];

  const slideCard = document.getElementById("reviewSlideCard");
  const dotsContainer = document.getElementById("reviewCarouselDots");
  const prevBtn = document.getElementById("prevReviewBtn");
  const nextBtn = document.getElementById("nextReviewBtn");
  let currentIndex = 0;

  function renderReview(index) {
    if (!slideCard) return;
    const item = reviewsData[index];
    const starsHtml = Array.from({ length: item.rating })
      .map(() => '<i class="fa-solid fa-star"></i>')
      .join("");

    slideCard.innerHTML = `
      <div class="reviewer-header">
        <div class="reviewer-avatar">
          ${item.initials}
          <span class="reviewer-g-badge">G</span>
        </div>
        <div class="reviewer-meta">
          <div class="reviewer-name-row">
            <span>${item.name}</span>
            <i class="fa-solid fa-circle-check verified-tick" title="Verified Customer"></i>
          </div>
          <span class="reviewer-date">${item.date}</span>
        </div>
      </div>
      <div class="reviewer-stars" aria-label="${item.rating} out of 5 stars">${starsHtml}</div>
      <p class="reviewer-comment">${item.text}</p>
    `;

    if (dotsContainer) {
      const dots = dotsContainer.querySelectorAll(".carousel-dot-btn");
      dots.forEach((dot, i) => {
        dot.classList.toggle("active", i === index);
      });
    }
  }

  if (dotsContainer) {
    reviewsData.forEach((_, idx) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "carousel-dot-btn" + (idx === 0 ? " active" : "");
      dot.setAttribute("aria-label", `Show review ${idx + 1}`);
      dot.addEventListener("click", () => {
        currentIndex = idx;
        renderReview(currentIndex);
      });
      dotsContainer.appendChild(dot);
    });
  }

  if (prevBtn) {
    prevBtn.addEventListener("click", () => {
      currentIndex = (currentIndex - 1 + reviewsData.length) % reviewsData.length;
      renderReview(currentIndex);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      currentIndex = (currentIndex + 1) % reviewsData.length;
      renderReview(currentIndex);
    });
  }

  renderReview(0);
});

