import { describe, expect, it } from 'vitest';
import {
  LANDING_CONTACT_EMAIL,
  LANDING_CONTACT_PHONE,
  LANDING_INTRO_VIDEO_SRC,
  APP_STORE_BADGE_SRC,
  APP_STORE_URL,
  PLAY_STORE_BADGE_SRC,
  PLAY_STORE_URL,
  gradeClassLabel,
  gradeStageLabel,
  landingContactMailtoHref,
  landingContactTelHref,
  landingContactWhatsAppHref,
  preferredMobileStoreUrl,
  studentAuthNotice,
} from './landingUi';

describe('LANDING_INTRO_VIDEO_SRC', () => {
  it('points at the public intro mp4 asset', () => {
    expect(LANDING_INTRO_VIDEO_SRC).toBe('/yallahesa-intro.mp4');
    expect(LANDING_INTRO_VIDEO_SRC.startsWith('/')).toBe(true);
    expect(LANDING_INTRO_VIDEO_SRC.endsWith('.mp4')).toBe(true);
  });
});

describe('store urls', () => {
  it('points at the published Play Store and App Store listings', () => {
    expect(PLAY_STORE_URL).toContain('com.ahmedhemdan.yallahesa');
    expect(APP_STORE_URL).toContain('id6795196854');
  });

  it('exposes local App Store and Google Play badge assets', () => {
    expect(APP_STORE_BADGE_SRC).toBe('/badges/app-store.png');
    expect(PLAY_STORE_BADGE_SRC).toBe('/badges/google-play.png');
  });

  it('prefers App Store on Apple devices and Play otherwise', () => {
    expect(preferredMobileStoreUrl('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)')).toBe(APP_STORE_URL);
    expect(preferredMobileStoreUrl('Mozilla/5.0 (iPad; CPU OS 16_0 like Mac OS X)')).toBe(APP_STORE_URL);
    expect(preferredMobileStoreUrl('Mozilla/5.0 (Linux; Android 14)')).toBe(PLAY_STORE_URL);
    expect(preferredMobileStoreUrl('Mozilla/5.0 (Windows NT 10.0)')).toBe(PLAY_STORE_URL);
    expect(preferredMobileStoreUrl('')).toBe(PLAY_STORE_URL);
  });
});

describe('gradeStageLabel', () => {
  it('maps grades to Arabic stage labels', () => {
    expect(gradeStageLabel('ابتدائي')).toBe('الابتدائية');
    expect(gradeStageLabel('إعدادي')).toBe('الإعدادية');
    expect(gradeStageLabel('ثانوي')).toBe('الثانوية');
  });
});

describe('gradeClassLabel', () => {
  it('maps grades to class captions used in the preview', () => {
    expect(gradeClassLabel('ابتدائي')).toBe('الابتدائي');
    expect(gradeClassLabel('إعدادي')).toBe('الإعدادي');
    expect(gradeClassLabel('ثانوي')).toBe('الثالث الثانوي');
  });
});

describe('landing contact', () => {
  it('exposes the admin phone and public support email', () => {
    expect(LANDING_CONTACT_PHONE).toBe('01152407478');
    expect(LANDING_CONTACT_EMAIL).toBe('ahmexhemdan@gmail.com');
  });

  it('builds safe tel, mailto, and WhatsApp links', () => {
    expect(landingContactTelHref()).toBe('tel:+201152407478');
    expect(landingContactMailtoHref()).toBe('mailto:ahmexhemdan@gmail.com');
    expect(landingContactWhatsAppHref()).toBe('https://wa.me/201152407478');
  });
});

describe('studentAuthNotice', () => {
  it('points students to mobile for login and register', () => {
    expect(studentAuthNotice('login')).toMatch(/تطبيق/);
    expect(studentAuthNotice('login')).toMatch(/إدارة/);
    expect(studentAuthNotice('register')).toMatch(/تطبيق/);
    expect(studentAuthNotice('register')).not.toEqual(studentAuthNotice('login'));
  });
});
