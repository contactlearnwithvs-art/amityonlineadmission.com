declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    __amityAnalyticsInitialized?: boolean;
  }
}

export type ConversionEventName =
  | 'form_start'
  | 'form_submit'
  | 'generate_lead'
  | 'click_whatsapp'
  | 'click_call'
  | 'apply_now_click'
  | 'course_page_view'
  | 'enquiry_success';

export interface AnalyticsEventParams {
  form_name?: string;
  source?: string;
  course?: string;
  page_path?: string;
  cta_label?: string;
  lead_id?: string;
  preferred_contact_time?: string;
}

const GA4_ID = (import.meta.env.VITE_GA4_MEASUREMENT_ID || '').trim();
const GTM_ID = (import.meta.env.VITE_GTM_ID || '').trim();

const VALID_GA4_PATTERN = /^G-[A-Z0-9]{6,16}$/i;
const VALID_GTM_PATTERN = /^GTM-[A-Z0-9]{4,14}$/i;

export function isAnalyticsConfigured(): boolean {
  return VALID_GA4_PATTERN.test(GA4_ID) || VALID_GTM_PATTERN.test(GTM_ID);
}

/**
 * Loads optional GA4 / GTM scripts once using env vars.
 * Safe no-op when measurement IDs are not configured.
 */
export function initAnalytics(): void {
  if (typeof window === 'undefined' || window.__amityAnalyticsInitialized) return;
  const hasGa4 = VALID_GA4_PATTERN.test(GA4_ID);
  const hasGtm = VALID_GTM_PATTERN.test(GTM_ID);
  if (!hasGa4 && !hasGtm) return;

  window.__amityAnalyticsInitialized = true;
  window.dataLayer = window.dataLayer || [];

  if (hasGtm && !document.getElementById('amity-gtm-script')) {
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    const gtmScript = document.createElement('script');
    gtmScript.id = 'amity-gtm-script';
    gtmScript.async = true;
    gtmScript.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GTM_ID)}`;
    document.head.appendChild(gtmScript);
  }

  if (hasGa4 && !document.getElementById('amity-ga4-script')) {
    const gaScript = document.createElement('script');
    gaScript.id = 'amity-ga4-script';
    gaScript.async = true;
    gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA4_ID)}`;
    document.head.appendChild(gaScript);

    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
    window.gtag('js', new Date());
    window.gtag('config', GA4_ID, {
      send_page_view: true,
      anonymize_ip: true,
    });
  }
}

/**
 * Tracks privacy-safe conversion events without sending any personal data (no name/email/phone).
 */
export function trackEvent(eventName: ConversionEventName, params: AnalyticsEventParams = {}): void {
  if (typeof window === 'undefined') return;
  const safeParams: Record<string, string> = {
    page_path: params.page_path || window.location.pathname,
  };
  if (params.form_name) safeParams.form_name = params.form_name.slice(0, 100);
  if (params.source) safeParams.source = params.source.slice(0, 60);
  if (params.course) safeParams.course = params.course.slice(0, 80);
  if (params.cta_label) safeParams.cta_label = params.cta_label.slice(0, 80);
  if (params.lead_id) safeParams.lead_id = params.lead_id.slice(0, 40);
  if (params.preferred_contact_time) {
    safeParams.preferred_contact_time = params.preferred_contact_time.slice(0, 40);
  }

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: eventName,
    ...safeParams,
  });

  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, safeParams);
  }
}

export function trackPageView(path: string, title?: string): void {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: 'page_view',
    page_path: path,
    page_title: title || document.title,
  });

  if (typeof window.gtag === 'function' && VALID_GA4_PATTERN.test(GA4_ID)) {
    window.gtag('config', GA4_ID, {
      page_path: path,
      page_title: title || document.title,
    });
  }
}
