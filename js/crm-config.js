/**
 * ============================================================================
 * MindAxis CRM Integration Configuration
 * ============================================================================
 * Central configuration for CRM APIs, company code, and business contact info.
 * Keep the company code in this one central configuration location.
 */

const MINDAXIS_CRM_CONFIG = {
  // MindAxis ASP.NET Core CRM API Base URL (already includes /api)
  baseUrl: "https://api.mindaxissoftware.com/api",

  // Assigned Company Code for Fluid-Tech Pune
  // Replace COMPANY_CODE_PLACEHOLDER with the correct company code assigned to this website before deploying
  companyCode: "CMP#119",

  // Existing business contact info preserved from website
  business: {
    companyName: "Fluid-Tech",
    whatsappNumber: "919881049924",
    phoneDisplay: "+91 98810 49924",
    email: "fluidtechpune@gmail.com",
    address: "Fluid-Tech, S No. 82/7, Fourth Floor, Flat No A15, Ganesh Residency, Anant IND Estate, NDA Road, Shivane, Pune - 411023"
  },

  // API Endpoints supported by MindAxis CRM (appended to baseUrl without duplicate /api)
  endpoints: {
    websiteEnquiries: "/website-enquiries",
    whatsappEnquiries: "/whatsapp-enquiries",
    websiteInteractions: "/website-interactions"
  },

  // Supported interaction types verified against the MindAxis backend
  interactionTypes: {
    whatsapp: "WhatsAppClick",
    call: "CallClick",
    email: "EmailClick",
    enquiry: "EnquiryClick"
  },

  // Maximum message length and network timeout
  maxMessageLength: 4000,
  timeoutMs: 10000
};

// Expose globally
if (typeof window !== "undefined") {
  window.MINDAXIS_CRM_CONFIG = MINDAXIS_CRM_CONFIG;
}
