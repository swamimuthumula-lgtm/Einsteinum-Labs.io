import { invalidatePortalCache, setCachedUser } from './portalCache';

const endpoint = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/custom-auth`;
const TOKEN_KEY = 'custom-auth-token';

export type CustomUser = {
  id: string;
  full_name: string;
  email: string;
  role: 'student' | 'admin';
  approval_status: 'pending' | 'approved' | 'rejected';
};

export type AdminUserRecord = {
  id: string;
  full_name: string | null;
  email: string | null;
  role?: 'student' | 'admin';
  approval_status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  approved_at?: string | null;
  last_login_at?: string | null;
};

export type StudentEnrollment = {
  id: string;
  status: 'active' | 'completed' | 'revoked';
  enrolled_at: string;
  completed_at: string | null;
  course_id: string;
  courses: {
    id: string;
    slug: string;
    title: string;
    level: string | null;
    duration: string | null;
  } | null;
};

export type LessonProgressRecord = {
  topic_id: string;
  completed_at: string | null;
  last_viewed_at: string;
};

export type SubmissionRecord = {
  id: string;
  user_id: string;
  course_id: string;
  module_id: string | null;
  topic_id: string | null;
  notes: string | null;
  file_name: string;
  file_size: number;
  file_type: string;
  storage_path: string;
  download_url: string | null;
  status: 'submitted' | 'in_review' | 'reviewed' | 'needs_revision';
  feedback: string | null;
  reviewed_at: string | null;
  created_at: string;
  users?: { full_name: string | null; email: string | null } | null;
  courses?: { title: string } | null;
  course_modules?: { title: string; module_number: number } | null;
  course_topics?: { title: string; topic_number: number } | null;
};

export type StudentProgressSummary = {
  userId: string;
  fullName: string;
  email: string;
  lastActiveAt: string | null;
  totalCompleted: number;
  totalTopics: number;
  overallPct: number;
  courses: Array<{
    courseId: string;
    courseTitle: string;
    completedCount: number;
    totalCount: number;
    progressPct: number;
    completedTopics: Array<{
      id: string;
      title: string;
      moduleTitle: string;
      completedAt: string;
    }>;
  }>;
};

export type CustomAuthAction =
  | 'login'
  | 'signup'
  | 'checkResetEmail'
  | 'resetPasswordByEmail'
  | 'requestPasswordReset'
  | 'completePasswordReset'
  | 'logout'
  | 'me'
  | 'admin.listPending'
  | 'admin.listUsers'
  | 'admin.listStudentProgress'
  | 'admin.updateApproval'
  | 'admin.enrollUser'
  | 'admin.approveAndEnroll'
  | 'admin.issuePasswordResetCode'
  | 'admin.updateCourse'
  | 'admin.createModule'
  | 'admin.updateModule'
  | 'admin.deleteModule'
  | 'admin.createTopic'
  | 'admin.updateTopic'
  | 'admin.deleteTopic'
  | 'admin.uploadResource'
  | 'admin.createResourceUploadUrl'
  | 'student.listEnrollments'
  | 'student.listProgress'
  | 'student.updateProgress'
  | 'student.createSubmission'
  | 'student.listSubmissions'
  | 'student.deleteSubmission'
  | 'admin.listSubmissions'
  | 'admin.reviewSubmission';

export class CustomAuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'CustomAuthError';
    this.status = status;
  }
}

export type CustomAuthResponse = {
  token?: string;
  pending?: boolean;
  user?: CustomUser;
  users?: AdminUserRecord[];
  enrollment?: { id: string; status: string; enrolled_at: string; course_id: string };
  enrollments?: StudentEnrollment[];
  progress?: LessonProgressRecord | LessonProgressRecord[];
  studentProgress?: StudentProgressSummary[];
  course?: Record<string, unknown>;
  module?: Record<string, unknown>;
  topic?: Record<string, unknown>;
  submission?: SubmissionRecord;
  submissions?: SubmissionRecord[];
  deleted?: boolean;
  verified?: boolean;
  reset?: boolean;
  resetCode?: string;
  delivery?: 'email' | 'admin';
  message?: string;
  url?: string;
  signedUrl?: string;
  publicUrl?: string;
  fileName?: string;
  fileSize?: number;
  fileSizeLabel?: string;
  fileType?: string;
  storagePath?: string;
  error?: string;
};

export function getCustomToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function clearCustomSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  setCachedUser(null);
  invalidatePortalCache();
}

export async function customAuth(
  action: CustomAuthAction,
  payload: Record<string, unknown> = {},
): Promise<CustomAuthResponse> {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...payload }),
  });

  let data: CustomAuthResponse;
  try {
    data = (await response.json()) as CustomAuthResponse;
  } catch {
    throw new CustomAuthError('Received an invalid response from the authentication service.', response.status);
  }

  if (!response.ok) {
    throw new CustomAuthError(data.error || 'Authentication request failed.', response.status);
  }

  if (data.token) {
    localStorage.setItem(TOKEN_KEY, data.token);
  }

  return data;
}
