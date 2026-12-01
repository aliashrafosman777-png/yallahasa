import { buildWaMeUrl, normalizePhoneDigits } from './supportWhatsApp';

export type LandingGrade = 'ابتدائي' | 'إعدادي' | 'ثانوي';
export type StudentAuthMode = 'login' | 'register';

/** Public landing support contacts (same admin phone + privacy/refund email). */
export const LANDING_CONTACT_PHONE = '01152407478';
export const LANDING_CONTACT_EMAIL = 'ahmexhemdan@gmail.com';

export function landingContactTelHref(phone = LANDING_CONTACT_PHONE): string {
  const digits = normalizePhoneDigits(phone);
  return digits ? `tel:+${digits}` : `tel:${String(phone || '').replace(/\s+/g, '')}`;
}

export function landingContactMailtoHref(email = LANDING_CONTACT_EMAIL): string {
  return `mailto:${String(email || '').trim()}`;
}

export function landingContactWhatsAppHref(phone = LANDING_CONTACT_PHONE): string | null {
  return buildWaMeUrl(phone);
}

/** Public intro video served from `admin/public/yallahesa-intro.mp4`. */
export const LANDING_INTRO_VIDEO_SRC = '/yallahesa-intro.mp4';

/** Same package / App Store Connect ids as `mobile/app.config.js` + `mobile/eas.json`. */
export const MOBILE_ANDROID_PACKAGE_ID = 'com.ahmedhemdan.yallahesa';
export const MOBILE_IOS_APP_STORE_ID = '6795196854';

export const PLAY_STORE_URL = `https://play.google.com/store/apps/details?id=${MOBILE_ANDROID_PACKAGE_ID}`;
export const APP_STORE_URL = `https://apps.apple.com/app/id${MOBILE_IOS_APP_STORE_ID}`;

/** Official-style store badges served from `admin/public/badges/`. */
export const APP_STORE_BADGE_SRC = '/badges/app-store.png';
export const PLAY_STORE_BADGE_SRC = '/badges/google-play.png';

/** Prefer App Store on iOS/iPadOS, otherwise Google Play. */
export function preferredMobileStoreUrl(userAgent = ''): string {
  const ua = String(userAgent || '');
  if (/iPhone|iPad|iPod/i.test(ua)) return APP_STORE_URL;
  return PLAY_STORE_URL;
}

export function gradeStageLabel(grade: LandingGrade): string {
	if (grade === 'ابتدائي') return 'الابتدائية';
	if (grade === 'إعدادي') return 'الإعدادية';
	return 'الثانوية';
}

export function gradeClassLabel(grade: LandingGrade): string {
	if (grade === 'ثانوي') return 'الثالث الثانوي';
	if (grade === 'إعدادي') return 'الإعدادي';
	return 'الابتدائي';
}

export function studentAuthNotice(mode: StudentAuthMode): string {
	if (mode === 'login') {
		return 'دخول الطلاب متاح عبر تطبيق يلا حصة على الموبايل. هذه الصفحة للتعريف بالمنصة، ولوحة الويب للإدارة فقط.';
	}
	return 'إنشاء حساب الطالب يتم من تطبيق الموبايل. حمّل التطبيق وابدأ مجاناً.';
}
