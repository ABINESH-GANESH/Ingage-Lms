import { auth as firebaseAuth } from '../config/firebase';
import type { UserProfile } from '../types';

export type NotificationType = 'success' | 'error' | 'warning' | 'info';
export type PortalRole = 'student' | 'instructor' | 'inspector' | 'admin';

export interface NotificationDefinition {
  id: string;
  type: NotificationType;
  roles: PortalRole[];
  template: (data?: Record<string, any>) => string;
}

const ALL_ROLES: PortalRole[] = ['student', 'instructor', 'inspector', 'admin'];
const STAFF_ROLES: PortalRole[] = ['instructor', 'inspector', 'admin'];

const cleanValue = (val: unknown, fallback = ''): string => {
  if (val === null || val === undefined) return fallback;
  const str = String(val).trim();
  if (!str || str === 'undefined' || str === 'null' || str === '[object Object]') {
    return fallback;
  }
  return str;
};

export function getUserPortalRole(userOrRole?: UserProfile | string | null): PortalRole {
  let rawRole = '';
  if (typeof userOrRole === 'string') {
    rawRole = userOrRole;
  } else if (userOrRole && typeof userOrRole === 'object' && userOrRole.role) {
    rawRole = userOrRole.role;
  } else if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem('ingage_user');
      if (stored) {
        const parsed = JSON.parse(stored);
        rawRole = parsed?.role || '';
      }
    } catch {
      // ignore storage parse error
    }
  }

  const upper = String(rawRole || '').toUpperCase();
  if (upper.includes('ADMIN')) return 'admin';
  if (upper.includes('INSPECTOR')) return 'inspector';
  if (upper.includes('INSTRUCTOR') || upper.includes('FACULTY')) return 'instructor';
  return 'student';
}

export function resolveUserDisplayName(user?: Partial<UserProfile> | any): string {
  const candidates = [
    user?.name,
    user?.fullName,
    user?.displayName,
    user?.personalInfo?.fullName,
    firebaseAuth?.currentUser?.displayName,
  ];

  for (const c of candidates) {
    const cleaned = cleanValue(c);
    if (cleaned) return cleaned;
  }

  const email = cleanValue(user?.email || firebaseAuth?.currentUser?.email);
  if (email && email.includes('@')) {
    return email.split('@')[0];
  }

  return '';
}

/**
 * Centralized InGage LMS Notification Catalog
 */
export const NOTIFICATIONS: Record<string, NotificationDefinition> = {
  // Authentication
  AUTH_LOGIN_SUCCESS: {
    id: 'AUTH_LOGIN_SUCCESS',
    type: 'success',
    roles: ALL_ROLES,
    template: (d) => {
      const name = cleanValue(d?.userName);
      return name
        ? `Welcome back, ${name}! You have successfully signed in.`
        : 'Welcome back! You have successfully signed in.';
    },
  },
  AUTH_SIGNUP_SUCCESS: {
    id: 'AUTH_SIGNUP_SUCCESS',
    type: 'success',
    roles: ALL_ROLES,
    template: () => 'Your account has been created successfully.',
  },
  AUTH_LOGOUT_SUCCESS: {
    id: 'AUTH_LOGOUT_SUCCESS',
    type: 'info',
    roles: ALL_ROLES,
    template: () => 'You have successfully signed out.',
  },
  AUTH_PROFILE_UPDATED: {
    id: 'AUTH_PROFILE_UPDATED',
    type: 'success',
    roles: ALL_ROLES,
    template: () => 'Your profile has been updated successfully.',
  },
  AUTH_PASSWORD_UPDATED: {
    id: 'AUTH_PASSWORD_UPDATED',
    type: 'success',
    roles: ALL_ROLES,
    template: () => 'Your password has been updated successfully.',
  },
  AUTH_SESSION_EXPIRED: {
    id: 'AUTH_SESSION_EXPIRED',
    type: 'warning',
    roles: ALL_ROLES,
    template: () => 'Your session has expired. Please sign in again.',
  },
  AUTH_REQUIRED: {
    id: 'AUTH_REQUIRED',
    type: 'info',
    roles: ALL_ROLES,
    template: (d) => {
      const target = cleanValue(d?.target);
      return target ? `Please sign in to access ${target}.` : 'Please sign in to continue.';
    },
  },

  // Course & Learning Activities
  COURSE_ENROLLED: {
    id: 'COURSE_ENROLLED',
    type: 'success',
    roles: ALL_ROLES,
    template: (d) => {
      const courseName = cleanValue(d?.courseName, 'this course');
      return `You have successfully enrolled in ${courseName}.`;
    },
  },
  COURSE_AVAILABLE: {
    id: 'COURSE_AVAILABLE',
    type: 'info',
    roles: ALL_ROLES,
    template: (d) => {
      const courseName = cleanValue(d?.courseName, 'Your course');
      return `${courseName} is now available in My Learning.`;
    },
  },
  COURSE_COMPLETED: {
    id: 'COURSE_COMPLETED',
    type: 'success',
    roles: ALL_ROLES,
    template: (d) => {
      const courseName = cleanValue(d?.courseName, 'this course');
      return `Congratulations! You have completed ${courseName}.`;
    },
  },
  LESSON_COMPLETED: {
    id: 'LESSON_COMPLETED',
    type: 'success',
    roles: ALL_ROLES,
    template: (d) => {
      const lessonName = cleanValue(d?.lessonName, 'this lesson');
      return `Congratulations! You have completed ${lessonName}.`;
    },
  },
  MODULE_COMPLETED: {
    id: 'MODULE_COMPLETED',
    type: 'success',
    roles: ALL_ROLES,
    template: (d) => {
      const moduleName = cleanValue(d?.moduleName, 'this module');
      return `You have completed ${moduleName} successfully.`;
    },
  },
  PROGRESS_SAVED: {
    id: 'PROGRESS_SAVED',
    type: 'success',
    roles: ALL_ROLES,
    template: () => 'Your learning progress has been saved.',
  },
  ASSIGNMENT_SUBMITTED: {
    id: 'ASSIGNMENT_SUBMITTED',
    type: 'success',
    roles: ALL_ROLES,
    template: () => 'Your assignment has been submitted successfully.',
  },
  ASSESSMENT_SUBMITTED: {
    id: 'ASSESSMENT_SUBMITTED',
    type: 'success',
    roles: ALL_ROLES,
    template: () => 'Your assessment has been submitted successfully.',
  },
  CERTIFICATE_GENERATED: {
    id: 'CERTIFICATE_GENERATED',
    type: 'success',
    roles: ALL_ROLES,
    template: () => 'Your certificate is ready to download.',
  },

  // Payments
  PAYMENT_SUCCESS: {
    id: 'PAYMENT_SUCCESS',
    type: 'success',
    roles: ALL_ROLES,
    template: () => 'Your payment was completed successfully.',
  },
  PAYMENT_FAILED: {
    id: 'PAYMENT_FAILED',
    type: 'error',
    roles: ALL_ROLES,
    template: () => 'Your payment could not be processed. Please try again.',
  },
  PAYMENT_CANCELLED: {
    id: 'PAYMENT_CANCELLED',
    type: 'info',
    roles: ALL_ROLES,
    template: () => 'Payment was cancelled.',
  },
  ENROLLMENT_CONFIRMED: {
    id: 'ENROLLMENT_CONFIRMED',
    type: 'success',
    roles: ALL_ROLES,
    template: (d) => {
      const courseName = cleanValue(d?.courseName, 'your course');
      return `Your enrollment in ${courseName} is confirmed.`;
    },
  },

  // File Uploads
  UPLOAD_SUCCESS: {
    id: 'UPLOAD_SUCCESS',
    type: 'success',
    roles: ALL_ROLES,
    template: () => 'Your file has been uploaded successfully.',
  },
  UPLOAD_FAILED: {
    id: 'UPLOAD_FAILED',
    type: 'error',
    roles: ALL_ROLES,
    template: () => 'Unable to upload your file. Please try again.',
  },

  // Instructor & Staff Operations
  COURSE_CREATED: {
    id: 'COURSE_CREATED',
    type: 'success',
    roles: STAFF_ROLES,
    template: () => 'Course created successfully.',
  },
  COURSE_UPDATED: {
    id: 'COURSE_UPDATED',
    type: 'success',
    roles: STAFF_ROLES,
    template: () => 'Course details have been updated successfully.',
  },
  COURSE_PUBLISHED: {
    id: 'COURSE_PUBLISHED',
    type: 'success',
    roles: STAFF_ROLES,
    template: () => 'Course published successfully.',
  },
  MODULE_CREATED: {
    id: 'MODULE_CREATED',
    type: 'success',
    roles: STAFF_ROLES,
    template: () => 'Module created successfully.',
  },
  LESSON_ADDED: {
    id: 'LESSON_ADDED',
    type: 'success',
    roles: STAFF_ROLES,
    template: () => 'Lesson added successfully.',
  },

  // Admin Operations
  ADMIN_USER_CREATED: {
    id: 'ADMIN_USER_CREATED',
    type: 'success',
    roles: ['admin'],
    template: () => 'User created successfully.',
  },
  ADMIN_USER_UPDATED: {
    id: 'ADMIN_USER_UPDATED',
    type: 'success',
    roles: ['admin'],
    template: () => 'User updated successfully.',
  },
  ADMIN_USER_DELETED: {
    id: 'ADMIN_USER_DELETED',
    type: 'success',
    roles: ['admin'],
    template: () => 'User deleted successfully.',
  },
  ADMIN_SETTINGS_SAVED: {
    id: 'ADMIN_SETTINGS_SAVED',
    type: 'success',
    roles: ['admin'],
    template: () => 'Admin settings saved successfully.',
  },

  // General
  NETWORK_ERROR: {
    id: 'NETWORK_ERROR',
    type: 'error',
    roles: ALL_ROLES,
    template: () => 'Unable to connect. Please check your internet connection.',
  },
  GENERAL_ERROR: {
    id: 'GENERAL_ERROR',
    type: 'error',
    roles: ALL_ROLES,
    template: () => 'Something went wrong. Please try again.',
  },
};

// Patterns that must NEVER appear in Student Portal toast notifications
const TECHNICAL_PATTERNS: RegExp[] = [
  /firebase/i,
  /firestore/i,
  /auth\/[a-z-]+/i,
  /axioserror/i,
  /request failed with status code/i,
  /\b(400|401|403|404|413|500|502|503|504)\b/,
  /\bcors\b/i,
  /\berr_[a-z_]+/i,
  /\beconn(refused|reset|aborted)/i,
  /cloudinary/i,
  /\bdatabase\b/i,
  /\bbackend\b/i,
  /\bendpoint\b/i,
  /\bstack\s*trace\b/i,
  /syntaxerror|typeerror|referenceerror/i,
  /\benvironment variable/i,
  /\bserver\s*(error|config|misconfigured)/i,
  /\bmigration\b/i,
  /\bsignature with backend/i,
];

/**
 * Sanitizes any notification message before display.
 * - Replaces undefined/null placeholders
 * - Strips technical/internal details in the Student Portal
 */
export function sanitizeNotificationMessage(
  rawMessage: string,
  type: NotificationType = 'info',
  role: PortalRole = getUserPortalRole()
): string {
  let msg = cleanValue(rawMessage);
  if (!msg) return type === 'error' ? 'Something went wrong. Please try again.' : '';

  // Remove accidental undefined/null tokens in strings
  msg = msg.replace(/\b(undefined|null)\b/gi, '').replace(/\s{2,}/g, ' ').trim();

  if (role === 'student') {
    const isTechnical = TECHNICAL_PATTERNS.some((rx) => rx.test(msg));
    if (isTechnical) {
      if (/401|unauthorized|token|session|expired/i.test(msg)) {
        return 'Your session has expired. Please sign in again.';
      }
      if (/network|econn|internet|timeout|offline/i.test(msg)) {
        return 'Unable to connect. Please check your internet connection.';
      }
      if (/413|upload|file/i.test(msg)) {
        return 'Unable to upload your file. Please try again.';
      }
      return 'Something went wrong. Please try again.';
    }
  }

  return msg;
}

export function getFriendlyErrorMessage(
  err: any,
  fallback = 'Something went wrong. Please try again.',
  role: PortalRole = getUserPortalRole()
): string {
  const raw =
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    fallback;

  if (role === 'student') {
    // Log full error for developers while keeping student UI clean
    console.warn('[InGage Notification Sanitizer]', raw);
  }

  return sanitizeNotificationMessage(String(raw), 'error', role) || fallback;
}

export function formatNotification(
  id: keyof typeof NOTIFICATIONS,
  data?: Record<string, any>,
  role: PortalRole = getUserPortalRole()
): { message: string; type: NotificationType; allowed: boolean } {
  const def = NOTIFICATIONS[id];
  if (!def) {
    return { message: '', type: 'info', allowed: false };
  }
  const allowed = def.roles.includes(role);
  const raw = def.template(data);
  const message = sanitizeNotificationMessage(raw, def.type, role);
  return { message, type: def.type, allowed };
}
