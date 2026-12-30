import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required");
}

const db = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const cors = {
  "Access-Control-Allow-Origin": Deno.env.get("APP_ORIGIN") ?? "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

type UserRole = "student" | "admin";
type ApprovalStatus = "pending" | "approved" | "rejected";
type User = {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  approval_status: ApprovalStatus;
};

type Body = {
  action?: string;
  fullName?: string;
  email?: string;
  password?: string;
  token?: string;
  userId?: string;
  status?: string;
  filter?: string;
  courseSlug?: string;
  enrollmentId?: string;
  topicId?: string;
  completed?: unknown;
  courseId?: string;
  moduleId?: string;
  title?: string;
  duration?: string;
  description?: string;
  projectHeadline?: string;
  summary?: string;
  handsOnLab?: string;
  keyTakeaways?: unknown;
  videoUrl?: string | null;
  posterUrl?: string | null;
  resources?: unknown;
  notes?: string;
  fileName?: string;
  fileType?: string;
  fileSize?: number;
  fileBase64?: string;
  submissionId?: string;
  feedback?: string;
  level?: string;
  tagline?: string;
  overview?: string;
  prerequisites?: string;
};

class HttpError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: cors });

function generateResetCode(): string {
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  return String(bytes[0] % 1_000_000).padStart(6, "0");
}

async function sendResetEmail(toEmail: string, fullName: string, code: string): Promise<boolean> {
  const apiKey = Deno.env.get("RESEND_API_KEY")?.trim();
  if (!apiKey) return false;
  const fromEmail =
    Deno.env.get("RESEND_FROM_EMAIL")?.trim() || "EinsteiniumLabs.io <onboarding@resend.dev>";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject: "Your EinsteiniumLabs.io password reset code",
        html: `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#0f1f2b;">
          <h2 style="margin:0 0 12px;">Reset your password</h2>
          <p>Hi ${fullName || "there"},</p>
          <p>Use this 6-digit verification code to reset your EinsteiniumLabs.io password. It expires in 15 minutes:</p>
          <p style="font-size:28px;font-weight:700;letter-spacing:6px;background:#ebf7f6;color:#0a6e66;padding:14px 18px;border-radius:10px;text-align:center;">${code}</p>
          <p style="font-size:13px;color:#5f7381;">If you did not request this, you can safely ignore this email.</p>
        </div>`,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function digest(value: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function generateToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isApprovalStatus(value: unknown): value is "approved" | "rejected" {
  return value === "approved" || value === "rejected";
}

async function requireUser(token?: string): Promise<User> {
  if (!token || typeof token !== "string") {
    throw new HttpError("Authentication required.", 401);
  }
  const tokenHash = await digest(token);
  const { data: session, error: sessionError } = await db
    .from("user_sessions")
    .select("user_id, expires_at")
    .eq("token_hash", tokenHash)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (sessionError) throw sessionError;
  if (!session) throw new HttpError("Session expired. Please sign in again.", 401);

  const { data: user, error: userError } = await db
    .from("users")
    .select("id, full_name, email, role, approval_status")
    .eq("id", session.user_id)
    .maybeSingle();

  if (userError) throw userError;
  if (!user) throw new HttpError("User not found.", 401);
  return user as User;
}

function requireApproved(user: User) {
  if (user.approval_status === "rejected") {
    throw new HttpError("Your account request was not approved.", 403);
  }
  if (user.approval_status !== "approved") {
    throw new HttpError("Your account is still awaiting admin approval.", 403);
  }
}

function requireAdmin(user: User) {
  requireApproved(user);
  if (user.role !== "admin") {
    throw new HttpError("Admin access required.", 403);
  }
}

function isSafeHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function sanitizeResources(raw: unknown): Array<{ title: string; url: string; type?: string; size?: string }> {
  if (!Array.isArray(raw)) return [];
  const cleaned: Array<{ title: string; url: string; type?: string; size?: string }> = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const title = typeof rec.title === "string" ? rec.title.trim() : "";
    const url = typeof rec.url === "string" ? rec.url.trim() : "";
    if (!title || !url || !isSafeHttpUrl(url)) continue;
    const type = typeof rec.type === "string" && rec.type.trim() ? rec.type.trim() : undefined;
    const size = typeof rec.size === "string" && rec.size.trim() ? rec.size.trim() : undefined;
    cleaned.push({ title, url, ...(type ? { type } : {}), ...(size ? { size } : {}) });
  }
  return cleaned;
}

function sanitizeTakeaways(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter((item) => item.length > 0);
}

function isMissingColumnError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return error.code === "PGRST204" || error.code === "42703" || (error.message ?? "").includes("column");
}

const SUBMISSIONS_BUCKET = "student-submissions";
const RESOURCES_BUCKET = "course-resources";
const MAX_SUBMISSION_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_RESOURCE_BYTES = 200 * 1024 * 1024; // 200 MB
const ALLOWED_SUBMISSION_EXTENSIONS = new Set([
  ".sql", ".py", ".ipynb", ".doc", ".docx", ".pdf", ".txt", ".csv", ".xlsx", ".xls", ".md", ".zip",
]);
const ALLOWED_RESOURCE_EXTENSIONS = new Set([
  ".pdf", ".sql", ".py", ".ipynb", ".csv", ".xlsx", ".xls", ".doc", ".docx",
  ".ppt", ".pptx", ".txt", ".md", ".json", ".zip", ".png", ".jpg", ".jpeg", ".webp",
  ".mp4", ".webm", ".mov", ".m4v",
]);

function formatByteLabel(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileExtension(name: string): string {
  const idx = name.lastIndexOf(".");
  return idx >= 0 ? name.slice(idx).toLowerCase() : "";
}

function sanitizeFileName(raw: string): string {
  const base = raw.split(/[\\/]/).pop() ?? "submission";
  const cleaned = base.replace(/[^a-zA-Z0-9._-]+/g, "_").replace(/^\.+/, "").slice(0, 120);
  return cleaned || "submission";
}

function decodeBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function isMissingRelationError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return error.code === "PGRST205" || error.code === "42P01" || (error.message ?? "").includes("Could not find the table");
}

async function attachSignedUrls(rows: Array<Record<string, unknown>>): Promise<Array<Record<string, unknown>>> {
  if (rows.length === 0) return [];
  const paths = rows
    .map((r) => (typeof r.storage_path === "string" ? r.storage_path : ""))
    .filter(Boolean);
  if (paths.length === 0) return rows;

  const { data: signed } = await db.storage
    .from(SUBMISSIONS_BUCKET)
    .createSignedUrls(paths, 60 * 60);

  const urlMap = new Map<string, string>();
  if (Array.isArray(signed)) {
    for (const item of signed) {
      if (item?.path && item?.signedUrl) {
        urlMap.set(item.path, item.signedUrl);
      }
    }
  }

  return rows.map((row) => ({
    ...row,
    download_url:
      typeof row.storage_path === "string" ? (urlMap.get(row.storage_path) ?? null) : null,
  }));
}

function slugPart(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 18) || "item";
}

async function tryWriteAudit(entries: Array<Record<string, unknown>>) {
  try {
    await db.from("audit_logs").insert(entries);
  } catch (err) {
    console.warn("audit_logs insert skipped:", err);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  try {
    let body: Body;
    try {
      body = (await req.json()) as Body;
    } catch {
      return json({ error: "Invalid JSON payload." }, 400);
    }

    const action = body.action;
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

    // ---------------- Public Auth Actions ----------------
    if (action === "signup") {
      const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
      const password = typeof body.password === "string" ? body.password : "";
      if (fullName.length < 2 || !isValidEmail(email) || password.length < 8) {
        return json(
          { error: "Full name (2+ chars), valid email, and an 8-character password are required." },
          400,
        );
      }
      const { data, error } = await db.rpc("create_custom_user", {
        input_name: fullName,
        input_email: email,
        input_password: password,
      });
      if (error) {
        return json(
          { error: error.code === "23505" ? "An account with this email already exists." : error.message },
          error.code === "23505" ? 409 : 400,
        );
      }
      // Do not issue a session token until an admin approves the account.
      return json({ user: data?.[0] ?? null, pending: true }, 201);
    }

    if (action === "login") {
      const password = typeof body.password === "string" ? body.password : "";
      if (!isValidEmail(email) || !password) {
        return json({ error: "Valid email and password are required." }, 400);
      }
      const { data, error } = await db.rpc("verify_custom_password", {
        input_email: email,
        input_password: password,
      });
      if (error || !data?.length) {
        return json({ error: "Invalid email or password." }, 401);
      }

      const u = data[0] as User;
      if (u.approval_status === "rejected") {
        return json(
          { error: "Your account request was not approved. Please contact the EinsteiniumLabs.io team." },
          403,
        );
      }
      if (u.approval_status === "pending") {
        return json(
          { error: "Your account is pending admin approval. We will notify you once access is ready." },
          403,
        );
      }

      const rawToken = generateToken();
      const { error: sessionError } = await db.from("user_sessions").insert({
        user_id: u.id,
        token_hash: await digest(rawToken),
        expires_at: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
      });
      if (sessionError) throw sessionError;

      return json({ token: rawToken, user: u });
    }

    if (action === "checkResetEmail") {
      if (!isValidEmail(email)) {
        return json({ error: "Please enter a valid email address." }, 400);
      }

      const { data: targetUser, error: userErr } = await db
        .from("users")
        .select("id, email, approval_status")
        .eq("email", email)
        .maybeSingle();

      if (userErr) throw userErr;
      if (!targetUser) {
        return json({ error: "No account found with this email address." }, 404);
      }
      if (targetUser.approval_status === "pending") {
        return json(
          { error: "Your account is pending admin approval. Password reset is available after approval." },
          403,
        );
      }
      if (targetUser.approval_status === "rejected") {
        return json({ error: "Your account request was not approved." }, 403);
      }

      return json({ verified: true });
    }

    if (action === "resetPasswordByEmail") {
      const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
      if (!isValidEmail(email)) {
        return json({ error: "Please enter a valid email address." }, 400);
      }
      if (newPassword.length < 8) {
        return json({ error: "New password must be at least 8 characters long." }, 400);
      }

      const { data: targetUser, error: userErr } = await db
        .from("users")
        .select("id, email, approval_status")
        .eq("email", email)
        .maybeSingle();

      if (userErr) throw userErr;
      if (!targetUser) {
        return json({ error: "No account found with this email address." }, 404);
      }
      if (targetUser.approval_status !== "approved") {
        return json(
          {
            error:
              targetUser.approval_status === "pending"
                ? "Your account is pending admin approval."
                : "This account request was not approved.",
          },
          403,
        );
      }

      const { data: resetOk, error: rpcErr } = await db.rpc("reset_custom_password", {
        input_user_id: targetUser.id,
        input_new_password: newPassword,
      });
      if (rpcErr) {
        return json(
          {
            error: rpcErr.message.includes("reset_custom_password")
              ? "Run supabase/migrations/008_password_resets.sql in Supabase SQL Editor first."
              : rpcErr.message,
          },
          400,
        );
      }
      if (!resetOk) {
        return json({ error: "Unable to update password." }, 400);
      }

      await tryWriteAudit([
        {
          actor_user_id: targetUser.id,
          action: "password.reset",
          entity_type: "user",
          entity_id: targetUser.id,
          metadata: { email: targetUser.email },
        },
      ]);

      return json({ reset: true });
    }

    if (action === "requestPasswordReset") {
      if (!isValidEmail(email)) {
        return json({ error: "Please enter a valid email address." }, 400);
      }

      const { data: targetUser } = await db
        .from("users")
        .select("id, full_name, email, approval_status")
        .eq("email", email)
        .maybeSingle();

      const hasResend = Boolean(Deno.env.get("RESEND_API_KEY")?.trim());
      if (targetUser && targetUser.approval_status !== "rejected") {
        const code = generateResetCode();
        const codeHash = await digest(code);
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

        await db
          .from("password_reset_tokens")
          .update({ used_at: new Date().toISOString() })
          .eq("user_id", targetUser.id)
          .is("used_at", null);

        const { error: insertErr } = await db.from("password_reset_tokens").insert({
          user_id: targetUser.id,
          code_hash: codeHash,
          expires_at: expiresAt,
        });
        if (insertErr) {
          return json(
            {
              error: insertErr.message.includes("password_reset_tokens")
                ? "Run supabase/migrations/008_password_resets.sql in Supabase SQL Editor to enable password resets."
                : insertErr.message,
            },
            400,
          );
        }

        if (hasResend) {
          const emailed = await sendResetEmail(targetUser.email, targetUser.full_name ?? "", code);
          if (emailed) {
            return json({
              delivery: "email",
              message: "If an account exists for that email, a 6-digit reset code has been sent.",
            });
          }
        }
      }

      return json({
        delivery: hasResend ? "email" : "admin",
        message: hasResend
          ? "If an account exists for that email, a 6-digit reset code has been sent."
          : "Reset request recorded. Ask your administrator for a 6-digit reset code from Admin Requests, then enter it below.",
      });
    }

    if (action === "completePasswordReset") {
      const code = typeof body.code === "string" ? body.code.trim() : "";
      const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
      if (!isValidEmail(email) || !/^\d{6}$/.test(code)) {
        return json({ error: "Valid email and 6-digit reset code are required." }, 400);
      }
      if (newPassword.length < 8) {
        return json({ error: "New password must be at least 8 characters long." }, 400);
      }

      const { data: targetUser } = await db
        .from("users")
        .select("id, email")
        .eq("email", email)
        .maybeSingle();

      if (!targetUser) {
        return json({ error: "Invalid or expired reset code." }, 400);
      }

      const codeHash = await digest(code);
      const { data: tokenRow, error: tokenErr } = await db
        .from("password_reset_tokens")
        .select("id, expires_at")
        .eq("user_id", targetUser.id)
        .eq("code_hash", codeHash)
        .is("used_at", null)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (tokenErr || !tokenRow || new Date(tokenRow.expires_at).getTime() < Date.now()) {
        return json({ error: "Invalid or expired reset code." }, 400);
      }

      const { data: resetOk, error: rpcErr } = await db.rpc("reset_custom_password", {
        input_user_id: targetUser.id,
        input_new_password: newPassword,
      });
      if (rpcErr || !resetOk) {
        return json({ error: rpcErr?.message ?? "Unable to update password." }, 400);
      }

      await db
        .from("password_reset_tokens")
        .update({ used_at: new Date().toISOString() })
        .eq("id", tokenRow.id);

      await tryWriteAudit([
        {
          actor_user_id: targetUser.id,
          action: "password.reset",
          entity_type: "user",
          entity_id: targetUser.id,
          metadata: { email: targetUser.email },
        },
      ]);

      return json({ reset: true });
    }

    if (action === "logout") {
      if (body.token && typeof body.token === "string") {
        await db.from("user_sessions").delete().eq("token_hash", await digest(body.token));
      }
      return json({ ok: true });
    }

    // ---------------- Authenticated Actions ----------------
    const user = await requireUser(body.token);

    if (action === "me") {
      return json({ user });
    }

    // ---------------- Admin Actions ----------------
    if (action === "admin.listPending") {
      requireAdmin(user);
      const { data, error } = await db
        .from("users")
        .select("id, full_name, email, role, approval_status, created_at")
        .eq("approval_status", "pending")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return json({ users: data ?? [] });
    }

    if (action === "admin.listUsers") {
      requireAdmin(user);
      let query = db
        .from("users")
        .select("id, full_name, email, role, approval_status, created_at")
        .order("created_at", { ascending: false });
      if (body.filter === "pending" || body.filter === "approved" || body.filter === "rejected") {
        query = query.eq("approval_status", body.filter);
      }
      const { data, error } = await query;
      if (error) throw error;
      return json({ users: data ?? [] });
    }

    if (action === "admin.updateApproval") {
      requireAdmin(user);
      if (!body.userId || !isApprovalStatus(body.status)) {
        return json({ error: "A valid userId and status (approved or rejected) are required." }, 400);
      }

      const patch: Record<string, unknown> = { approval_status: body.status };
      const { data, error } = await db
        .from("users")
        .update(patch)
        .eq("id", body.userId)
        .select("id, full_name, email, role, approval_status")
        .maybeSingle();

      if (error) throw error;
      if (!data) return json({ error: "Learner not found." }, 404);

      // Revoke active sessions immediately if a learner is rejected.
      if (body.status === "rejected") {
        await db.from("user_sessions").delete().eq("user_id", body.userId);
      }

      await tryWriteAudit([
        {
          actor_user_id: user.id,
          action: `user.${body.status}`,
          entity_type: "user",
          entity_id: body.userId,
        },
      ]);
      return json({ user: data });
    }

    if (action === "admin.enrollUser") {
      requireAdmin(user);
      if (!body.userId || !body.courseSlug) {
        return json({ error: "userId and courseSlug are required." }, 400);
      }

      const { data: target, error: targetError } = await db
        .from("users")
        .select("id, approval_status")
        .eq("id", body.userId)
        .maybeSingle();
      if (targetError) throw targetError;
      if (!target) return json({ error: "Learner not found." }, 404);
      if (target.approval_status !== "approved") {
        return json({ error: "The learner must be approved before enrollment." }, 400);
      }

      const { data: course, error: courseError } = await db
        .from("courses")
        .select("id, slug")
        .eq("slug", body.courseSlug)
        .maybeSingle();
      if (courseError) throw courseError;
      if (!course) return json({ error: "Course not found." }, 404);

      const { data, error } = await db
        .from("enrollments")
        .upsert(
          { user_id: body.userId, course_id: course.id, status: "active" },
          { onConflict: "user_id,course_id" },
        )
        .select("id, status, enrolled_at, course_id")
        .single();
      if (error) throw error;

      await tryWriteAudit([
        {
          actor_user_id: user.id,
          action: "user.enrolled",
          entity_type: "enrollment",
          entity_id: data.id,
          metadata: { user_id: body.userId, course_slug: body.courseSlug },
        },
      ]);
      return json({ enrollment: data });
    }

    if (action === "admin.approveAndEnroll") {
      requireAdmin(user);
      if (!body.userId || !body.courseSlug) {
        return json({ error: "userId and courseSlug are required." }, 400);
      }

      // Validate target learner and course exist before mutating state.
      const [{ data: target, error: targetError }, { data: course, error: courseError }] =
        await Promise.all([
          db.from("users").select("id, approval_status").eq("id", body.userId).maybeSingle(),
          db.from("courses").select("id, slug").eq("slug", body.courseSlug).maybeSingle(),
        ]);
      if (targetError) throw targetError;
      if (courseError) throw courseError;
      if (!target) return json({ error: "Learner not found." }, 404);
      if (!course) return json({ error: "Course not found." }, 404);

      const { data: enrollment, error: enrollError } = await db
        .from("enrollments")
        .upsert(
          { user_id: body.userId, course_id: course.id, status: "active" },
          { onConflict: "user_id,course_id" },
        )
        .select("id, status, enrolled_at, course_id")
        .single();
      if (enrollError) throw enrollError;

      const { data: updatedUser, error: approveError } = await db
        .from("users")
        .update({ approval_status: "approved" })
        .eq("id", body.userId)
        .select("id, full_name, email, role, approval_status")
        .single();

      if (approveError) {
        // Roll back enrollment so state stays consistent.
        await db.from("enrollments").delete().eq("id", enrollment.id);
        throw approveError;
      }

      await tryWriteAudit([
        {
          actor_user_id: user.id,
          action: "user.approved",
          entity_type: "user",
          entity_id: body.userId,
        },
        {
          actor_user_id: user.id,
          action: "user.enrolled",
          entity_type: "enrollment",
          entity_id: enrollment.id,
          metadata: { user_id: body.userId, course_slug: body.courseSlug },
        },
      ]);

      return json({ user: updatedUser, enrollment });
    }

    if (action === "admin.issuePasswordResetCode") {
      requireAdmin(user);
      const targetUserId = typeof body.userId === "string" ? body.userId.trim() : "";
      if (!targetUserId) {
        return json({ error: "userId is required." }, 400);
      }

      const code = generateResetCode();
      const codeHash = await digest(code);
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

      await db
        .from("password_reset_tokens")
        .update({ used_at: new Date().toISOString() })
        .eq("user_id", targetUserId)
        .is("used_at", null);

      const { error: insertErr } = await db.from("password_reset_tokens").insert({
        user_id: targetUserId,
        code_hash: codeHash,
        expires_at: expiresAt,
      });
      if (insertErr) {
        return json(
          {
            error: insertErr.message.includes("password_reset_tokens")
              ? "Run supabase/migrations/008_password_resets.sql in Supabase SQL Editor first."
              : insertErr.message,
          },
          400,
        );
      }

      await tryWriteAudit([
        {
          actor_user_id: user.id,
          action: "password.reset_code_issued",
          entity_type: "user",
          entity_id: targetUserId,
        },
      ]);

      return json({ resetCode: code, expiresInMinutes: 15 });
    }

    if (action === "admin.updateCourse") {
      requireAdmin(user);
      const courseId = typeof body.courseId === "string" ? body.courseId.trim() : "";
      if (!courseId) return json({ error: "courseId is required." }, 400);

      const patch: Record<string, unknown> = {};
      if (typeof body.title === "string") {
        const trimmed = body.title.trim();
        if (trimmed.length < 2) return json({ error: "Course title must be at least 2 characters." }, 400);
        patch.title = trimmed;
      }
      if (typeof body.level === "string") patch.level = body.level.trim() || null;
      if (typeof body.duration === "string") patch.duration = body.duration.trim() || null;
      if (typeof body.tagline === "string") patch.tagline = body.tagline.trim() || null;
      if (typeof body.overview === "string") patch.overview = body.overview.trim() || null;
      if (typeof body.prerequisites === "string") patch.prerequisites = body.prerequisites.trim() || null;

      if (Object.keys(patch).length === 0) {
        return json({ error: "No course fields provided to update." }, 400);
      }

      const { data: updated, error } = await db
        .from("courses")
        .update(patch)
        .eq("id", courseId)
        .select("*")
        .maybeSingle();
      if (error) throw error;
      if (!updated) return json({ error: "Course not found." }, 404);

      await tryWriteAudit([
        {
          actor_user_id: user.id,
          action: "course.updated",
          entity_type: "course",
          entity_id: courseId,
        },
      ]);
      return json({ course: updated });
    }

    if (action === "admin.updateModule") {
      requireAdmin(user);
      const moduleId = typeof body.moduleId === "string" ? body.moduleId.trim() : "";
      if (!moduleId) return json({ error: "moduleId is required." }, 400);

      const patch: Record<string, unknown> = {};
      if (typeof body.title === "string") {
        const trimmed = body.title.trim();
        if (trimmed.length < 2) return json({ error: "Module title must be at least 2 characters." }, 400);
        patch.title = trimmed;
      }
      if (typeof body.duration === "string") patch.duration = body.duration.trim() || null;
      if (typeof body.description === "string") patch.description = body.description.trim();
      if (typeof body.projectHeadline === "string") {
        patch.project_headline = body.projectHeadline.trim() || null;
      }

      if (Object.keys(patch).length === 0) {
        return json({ error: "No module fields provided to update." }, 400);
      }

      const { data: updated, error } = await db
        .from("course_modules")
        .update(patch)
        .eq("id", moduleId)
        .select("*")
        .maybeSingle();
      if (error) throw error;
      if (!updated) return json({ error: "Module not found." }, 404);

      await tryWriteAudit([
        {
          actor_user_id: user.id,
          action: "module.updated",
          entity_type: "course_module",
          entity_id: moduleId,
        },
      ]);
      return json({ module: updated });
    }

    if (action === "admin.deleteModule") {
      requireAdmin(user);
      const moduleId = typeof body.moduleId === "string" ? body.moduleId.trim() : "";
      if (!moduleId) return json({ error: "moduleId is required." }, 400);

      const { data: deleted, error } = await db
        .from("course_modules")
        .delete()
        .eq("id", moduleId)
        .select("id")
        .maybeSingle();
      if (error) throw error;
      if (!deleted) return json({ error: "Module not found." }, 404);

      await tryWriteAudit([
        {
          actor_user_id: user.id,
          action: "module.deleted",
          entity_type: "course_module",
          entity_id: moduleId,
        },
      ]);
      return json({ deleted: true, id: moduleId });
    }

    if (action === "admin.createModule") {
      requireAdmin(user);
      const courseId = typeof body.courseId === "string" ? body.courseId.trim() : "";
      const title = typeof body.title === "string" ? body.title.trim() : "";
      if (!courseId || title.length < 2) {
        return json({ error: "A valid course and module title (2+ chars) are required." }, 400);
      }

      const { data: course, error: courseError } = await db
        .from("courses")
        .select("id, slug")
        .eq("id", courseId)
        .maybeSingle();
      if (courseError) throw courseError;
      if (!course) return json({ error: "Course not found." }, 404);

      const { data: existingMods, error: listError } = await db
        .from("course_modules")
        .select("module_number")
        .eq("course_id", courseId)
        .order("module_number", { ascending: false })
        .limit(1);
      if (listError) throw listError;

      const nextNum = (existingMods?.[0]?.module_number ?? 0) + 1;
      const id = `${slugPart(course.slug)}-m${nextNum}-${Date.now().toString(36).slice(-4)}`;

      const { data: created, error } = await db
        .from("course_modules")
        .insert({
          id,
          course_id: courseId,
          module_number: nextNum,
          title,
          duration: typeof body.duration === "string" && body.duration.trim() ? body.duration.trim() : `Module ${String(nextNum).padStart(2, "0")}`,
          description: typeof body.description === "string" ? body.description.trim() : "",
          project_headline:
            typeof body.projectHeadline === "string" && body.projectHeadline.trim()
              ? body.projectHeadline.trim()
              : null,
        })
        .select("*")
        .single();
      if (error) throw error;

      await tryWriteAudit([
        {
          actor_user_id: user.id,
          action: "module.created",
          entity_type: "course_module",
          entity_id: id,
          metadata: { course_id: courseId, title },
        },
      ]);
      return json({ module: created }, 201);
    }

    if (action === "admin.createTopic") {
      requireAdmin(user);
      const moduleId = typeof body.moduleId === "string" ? body.moduleId.trim() : "";
      const title = typeof body.title === "string" ? body.title.trim() : "";
      if (!moduleId || title.length < 2) {
        return json({ error: "A valid module and topic title (2+ chars) are required." }, 400);
      }

      const rawVideoUrl = typeof body.videoUrl === "string" ? body.videoUrl.trim() : "";
      const rawPosterUrl = typeof body.posterUrl === "string" ? body.posterUrl.trim() : "";
      if (rawVideoUrl && !isSafeHttpUrl(rawVideoUrl)) {
        return json({ error: "Video URL must start with https:// or http://." }, 400);
      }
      if (rawPosterUrl && !isSafeHttpUrl(rawPosterUrl)) {
        return json({ error: "Poster URL must start with https:// or http://." }, 400);
      }

      const { data: mod, error: modError } = await db
        .from("course_modules")
        .select("id")
        .eq("id", moduleId)
        .maybeSingle();
      if (modError) throw modError;
      if (!mod) return json({ error: "Module not found." }, 404);

      const { data: existingTopics, error: listError } = await db
        .from("course_topics")
        .select("topic_number")
        .eq("module_id", moduleId)
        .order("topic_number", { ascending: false })
        .limit(1);
      if (listError) throw listError;

      const nextNum = (existingTopics?.[0]?.topic_number ?? 0) + 1;
      const id = `${moduleId}-t${nextNum}-${Date.now().toString(36).slice(-4)}`;
      const resources = sanitizeResources(body.resources);
      const takeaways = sanitizeTakeaways(body.keyTakeaways);

      const baseRow: Record<string, unknown> = {
        id,
        module_id: moduleId,
        topic_number: nextNum,
        title,
        duration:
          typeof body.duration === "string" && body.duration.trim()
            ? body.duration.trim()
            : "Core Topic",
        summary: typeof body.summary === "string" ? body.summary.trim() : "",
        key_takeaways: takeaways,
        hands_on_lab:
          typeof body.handsOnLab === "string" && body.handsOnLab.trim()
            ? body.handsOnLab.trim()
            : null,
      };

      const fullRow: Record<string, unknown> = {
        ...baseRow,
        video_url: rawVideoUrl || null,
        poster_url: rawPosterUrl || null,
        resources,
        ...(Array.isArray(body.recordings) || body.transcript !== undefined
          ? {
              content: {
                ...(Array.isArray(body.recordings) ? { recordings: body.recordings } : {}),
                ...(body.transcript !== undefined ? { transcript: body.transcript } : {}),
              },
            }
          : {}),
      };

      const { data: created, error } = await db
        .from("course_topics")
        .insert(fullRow)
        .select("*")
        .single();

      if (error) {
        if (isMissingColumnError(error)) {
          return json(
            {
              error:
                "Database is missing video_url / poster_url / resources columns on course_topics. Run supabase/migrations/003_align_live_schema.sql in Supabase SQL Editor first.",
            },
            400,
          );
        }
        throw error;
      }

      await tryWriteAudit([
        {
          actor_user_id: user.id,
          action: "topic.created",
          entity_type: "course_topic",
          entity_id: id,
          metadata: { module_id: moduleId, title, has_video: Boolean(rawVideoUrl) },
        },
      ]);
      return json({ topic: created }, 201);
    }

    if (action === "admin.updateTopic") {
      requireAdmin(user);
      const topicId = typeof body.topicId === "string" ? body.topicId.trim() : "";
      if (!topicId) {
        return json({ error: "topicId is required." }, 400);
      }

      const patch: Record<string, unknown> = {};
      if (typeof body.title === "string") {
        const trimmed = body.title.trim();
        if (trimmed.length < 2) return json({ error: "Topic title must be at least 2 characters." }, 400);
        patch.title = trimmed;
      }
      if (typeof body.moduleId === "string" && body.moduleId.trim()) {
        patch.module_id = body.moduleId.trim();
      }
      if (typeof body.duration === "string") {
        patch.duration = body.duration.trim() || "Core Topic";
      }
      if (typeof body.summary === "string") {
        patch.summary = body.summary.trim();
      }
      if (typeof body.handsOnLab === "string") {
        patch.hands_on_lab = body.handsOnLab.trim() || null;
      }
      if (body.keyTakeaways !== undefined) {
        patch.key_takeaways = sanitizeTakeaways(body.keyTakeaways);
      }
      if (body.videoUrl !== undefined) {
        const raw = typeof body.videoUrl === "string" ? body.videoUrl.trim() : "";
        if (raw && !isSafeHttpUrl(raw)) {
          return json({ error: "Video URL must start with https:// or http://." }, 400);
        }
        patch.video_url = raw || null;
      }
      if (body.posterUrl !== undefined) {
        const raw = typeof body.posterUrl === "string" ? body.posterUrl.trim() : "";
        if (raw && !isSafeHttpUrl(raw)) {
          return json({ error: "Poster URL must start with https:// or http://." }, 400);
        }
        patch.poster_url = raw || null;
      }
      if (body.resources !== undefined) {
        patch.resources = sanitizeResources(body.resources);
      }
      if (Array.isArray(body.recordings) || body.transcript !== undefined) {
        const { data: existingRow } = await db
          .from("course_topics")
          .select("content")
          .eq("id", topicId)
          .maybeSingle();
        const existingContent =
          existingRow?.content && typeof existingRow.content === "object"
            ? (existingRow.content as Record<string, unknown>)
            : {};
        patch.content = {
          ...existingContent,
          ...(Array.isArray(body.recordings) ? { recordings: body.recordings } : {}),
          ...(body.transcript !== undefined ? { transcript: body.transcript } : {}),
        };
      }

      if (Object.keys(patch).length === 0) {
        return json({ error: "No topic fields provided to update." }, 400);
      }

      const { data: updated, error } = await db
        .from("course_topics")
        .update(patch)
        .eq("id", topicId)
        .select("*")
        .maybeSingle();

      if (error) {
        if (isMissingColumnError(error)) {
          return json(
            {
              error:
                "Database is missing video_url / poster_url / resources columns on course_topics. Run supabase/migrations/003_align_live_schema.sql in Supabase SQL Editor first.",
            },
            400,
          );
        }
        throw error;
      }
      if (!updated) return json({ error: "Topic not found." }, 404);

      await tryWriteAudit([
        {
          actor_user_id: user.id,
          action: "topic.updated",
          entity_type: "course_topic",
          entity_id: topicId,
        },
      ]);
      return json({ topic: updated });
    }

    if (action === "admin.uploadResource") {
      requireAdmin(user);
      const rawFileName = typeof body.fileName === "string" ? body.fileName.trim() : "";
      const rawBase64 = typeof body.fileBase64 === "string" ? body.fileBase64 : "";
      const folderRaw =
        (typeof body.topicId === "string" && body.topicId.trim()) ||
        (typeof body.moduleId === "string" && body.moduleId.trim()) ||
        "general";
      const safeFolder = folderRaw.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 64) || "general";

      if (!rawFileName || !rawBase64) {
        return json({ error: "Please choose a file to upload." }, 400);
      }

      const safeName = sanitizeFileName(rawFileName);
      const ext = getFileExtension(safeName);
      if (!ALLOWED_RESOURCE_EXTENSIONS.has(ext)) {
        return json(
          {
            error: `Unsupported file type (${ext || "unknown"}). Allowed: ${[...ALLOWED_RESOURCE_EXTENSIONS].join(", ")}.`,
          },
          400,
        );
      }

      let bytes: Uint8Array;
      try {
        bytes = decodeBase64(rawBase64);
      } catch {
        return json({ error: "Invalid file encoding. Please re-select your file and try again." }, 400);
      }

      if (bytes.byteLength === 0) return json({ error: "Uploaded file is empty." }, 400);
      if (bytes.byteLength > MAX_RESOURCE_BYTES) {
        return json({ error: "File exceeds the 200 MB maximum upload size." }, 400);
      }

      const storagePath = `${safeFolder}/${Date.now()}-${safeName}`;
      const contentType =
        typeof body.fileType === "string" && body.fileType.trim()
          ? body.fileType.trim()
          : "application/octet-stream";

      let { error: uploadError } = await db.storage
        .from(RESOURCES_BUCKET)
        .upload(storagePath, bytes, { contentType, upsert: false });

      if (uploadError && uploadError.message.includes("Bucket not found")) {
        const { error: bucketErr } = await db.storage.createBucket(RESOURCES_BUCKET, {
          public: true,
          fileSizeLimit: MAX_RESOURCE_BYTES,
        });
        if (!bucketErr) {
          const retry = await db.storage
            .from(RESOURCES_BUCKET)
            .upload(storagePath, bytes, { contentType, upsert: false });
          uploadError = retry.error;
        }
      } else if (uploadError && /maximum allowed size|exceeded/i.test(uploadError.message)) {
        const { error: updateErr } = await db.storage.updateBucket(RESOURCES_BUCKET, {
          public: true,
          fileSizeLimit: MAX_RESOURCE_BYTES,
        });
        if (!updateErr) {
          const retry = await db.storage
            .from(RESOURCES_BUCKET)
            .upload(storagePath, bytes, { contentType, upsert: false });
          uploadError = retry.error;
        }
      }

      if (uploadError) {
        return json({ error: uploadError.message }, 400);
      }

      const { data: publicUrlData } = db.storage
        .from(RESOURCES_BUCKET)
        .getPublicUrl(storagePath);

      await tryWriteAudit([
        {
          actor_user_id: user.id,
          action: "resource.uploaded",
          entity_type: "storage_object",
          entity_id: storagePath,
          details: { file_name: safeName, file_size: bytes.byteLength },
        },
      ]);

      return json({
        url: publicUrlData.publicUrl,
        fileName: safeName,
        fileSize: bytes.byteLength,
        fileSizeLabel: formatByteLabel(bytes.byteLength),
        fileType: ext.replace(".", "").toUpperCase() || "FILE",
        storagePath,
      });
    }

    if (action === "admin.createResourceUploadUrl") {
      requireAdmin(user);
      const rawFileName = typeof body.fileName === "string" ? body.fileName.trim() : "";
      const fileSize = typeof body.fileSize === "number" ? body.fileSize : 0;
      const folder =
        typeof body.topicId === "string" && body.topicId.trim()
          ? body.topicId.trim()
          : typeof body.moduleId === "string" && body.moduleId.trim()
            ? body.moduleId.trim()
            : "general";
      const safeFolder = folder.replace(/[^a-zA-Z0-9._-]+/g, "_");

      if (!rawFileName) return json({ error: "fileName is required." }, 400);
      if (fileSize <= 0) return json({ error: "Uploaded file is empty." }, 400);
      if (fileSize > MAX_RESOURCE_BYTES) {
        return json({ error: "File exceeds the 200 MB maximum upload size." }, 400);
      }

      const safeName = sanitizeFileName(rawFileName);
      const ext = getFileExtension(safeName);
      if (!ALLOWED_RESOURCE_EXTENSIONS.has(ext)) {
        return json(
          {
            error: `Unsupported file type (${ext || "unknown"}). Allowed: ${[...ALLOWED_RESOURCE_EXTENSIONS].join(", ")}.`,
          },
          400,
        );
      }

      await db.storage.updateBucket(RESOURCES_BUCKET, {
        public: true,
        fileSizeLimit: MAX_RESOURCE_BYTES,
      }).catch(() => {});

      const storagePath = `${safeFolder}/${Date.now()}-${safeName}`;
      let { data: signed, error: signErr } = await db.storage
        .from(RESOURCES_BUCKET)
        .createSignedUploadUrl(storagePath);

      if (signErr && signErr.message.includes("Bucket not found")) {
        const { error: bucketErr } = await db.storage.createBucket(RESOURCES_BUCKET, {
          public: true,
          fileSizeLimit: MAX_RESOURCE_BYTES,
        });
        if (!bucketErr) {
          const retry = await db.storage
            .from(RESOURCES_BUCKET)
            .createSignedUploadUrl(storagePath);
          signed = retry.data;
          signErr = retry.error;
        }
      }

      if (signErr || !signed?.signedUrl) {
        return json({ error: signErr?.message ?? "Unable to create upload URL." }, 400);
      }

      const { data: publicUrlData } = db.storage
        .from(RESOURCES_BUCKET)
        .getPublicUrl(storagePath);

      return json({
        signedUrl: signed.signedUrl,
        publicUrl: publicUrlData.publicUrl,
        fileName: safeName,
        fileSizeLabel: formatByteLabel(fileSize),
        fileType: ext.replace(".", "").toUpperCase() || "FILE",
        storagePath,
      });
    }

    if (action === "admin.deleteTopic") {
      requireAdmin(user);
      const topicId = typeof body.topicId === "string" ? body.topicId.trim() : "";
      if (!topicId) return json({ error: "topicId is required." }, 400);

      const { data: deleted, error } = await db
        .from("course_topics")
        .delete()
        .eq("id", topicId)
        .select("id")
        .maybeSingle();
      if (error) throw error;
      if (!deleted) return json({ error: "Topic not found." }, 404);

      await tryWriteAudit([
        {
          actor_user_id: user.id,
          action: "topic.deleted",
          entity_type: "course_topic",
          entity_id: topicId,
        },
      ]);
      return json({ deleted: true, id: topicId });
    }

    // ---------------- Student Actions ----------------
    if (action === "student.listEnrollments") {
      requireApproved(user);
      const { data, error } = await db
        .from("enrollments")
        .select("id, status, enrolled_at, completed_at, course_id, courses(id, slug, title, level, duration)")
        .eq("user_id", user.id)
        .eq("status", "active");
      if (error) throw error;
      return json({ enrollments: data ?? [] });
    }

    if (action === "student.listProgress") {
      requireApproved(user);
      if (!body.enrollmentId) {
        return json({ error: "enrollmentId is required." }, 400);
      }
      const { data: enrollment, error: enrollError } = await db
        .from("enrollments")
        .select("id")
        .eq("id", body.enrollmentId)
        .eq("user_id", user.id)
        .maybeSingle();
      if (enrollError) throw enrollError;
      if (!enrollment) return json({ error: "Enrollment not found." }, 404);

      const { data, error } = await db
        .from("lesson_progress")
        .select("topic_id, completed_at, last_viewed_at")
        .eq("enrollment_id", enrollment.id);
      if (error) throw error;
      return json({ progress: data ?? [] });
    }

    if (action === "student.updateProgress") {
      requireApproved(user);
      if (!body.topicId) {
        return json({ error: "topicId is required." }, 400);
      }
      if (typeof body.completed !== "boolean") {
        return json({ error: "completed must be a boolean." }, 400);
      }

      let enrollment: { id: string; course_id: string; status: string } | null = null;
      if (body.enrollmentId) {
        const { data, error: enrollError } = await db
          .from("enrollments")
          .select("id, course_id, status")
          .eq("id", body.enrollmentId)
          .eq("user_id", user.id)
          .eq("status", "active")
          .maybeSingle();
        if (enrollError) throw enrollError;
        enrollment = data;
      } else if (typeof body.courseId === "string" && body.courseId.trim()) {
        const targetCourseId = body.courseId.trim();
        const { data: existing, error: enrollError } = await db
          .from("enrollments")
          .select("id, course_id, status")
          .eq("user_id", user.id)
          .eq("course_id", targetCourseId)
          .eq("status", "active")
          .maybeSingle();
        if (enrollError) throw enrollError;
        if (existing) {
          enrollment = existing;
        } else {
          const { data: created, error: createErr } = await db
            .from("enrollments")
            .insert({ user_id: user.id, course_id: targetCourseId, status: "active" })
            .select("id, course_id, status")
            .single();
          if (createErr) throw createErr;
          enrollment = created;
        }
      }

      if (!enrollment) return json({ error: "Active enrollment not found." }, 404);

      // Verify topic belongs to the enrolled course.
      const { data: topic, error: topicError } = await db
        .from("course_topics")
        .select("id, course_modules!inner(course_id)")
        .eq("id", body.topicId)
        .eq("course_modules.course_id", enrollment.course_id)
        .maybeSingle();
      if (topicError) throw topicError;
      if (!topic) return json({ error: "Topic does not belong to this enrollment." }, 403);

      const { data, error } = await db
        .from("lesson_progress")
        .upsert(
          {
            enrollment_id: enrollment.id,
            topic_id: body.topicId,
            completed_at: body.completed ? new Date().toISOString() : null,
            last_viewed_at: new Date().toISOString(),
          },
          { onConflict: "enrollment_id,topic_id" },
        )
        .select("id, enrollment_id, topic_id, completed_at, last_viewed_at")
        .single();
      if (error) throw error;
      return json({ progress: data, enrollment });
    }

    if (action === "admin.listStudentProgress") {
      requireAdmin(user);

      const [usersRes, enrollRes, coursesRes, modulesRes, topicsRes, progressRes] = await Promise.all([
        db
          .from("users")
          .select("id, full_name, email, role, approval_status, created_at")
          .eq("approval_status", "approved")
          .neq("role", "admin")
          .order("full_name", { ascending: true }),
        db.from("enrollments").select("id, user_id, course_id, status"),
        db.from("courses").select("id, title, slug"),
        db.from("course_modules").select("id, course_id, title, module_number"),
        db.from("course_topics").select("id, module_id, title, topic_number"),
        db.from("lesson_progress").select("enrollment_id, topic_id, completed_at, last_viewed_at"),
      ]);

      if (usersRes.error) throw usersRes.error;
      if (enrollRes.error) throw enrollRes.error;
      if (coursesRes.error) throw coursesRes.error;
      if (modulesRes.error) throw modulesRes.error;
      if (topicsRes.error) throw topicsRes.error;
      if (progressRes.error) throw progressRes.error;

      const courseMap = new Map(
        (coursesRes.data ?? []).map((c) => [c.id, c]),
      );
      const moduleMap = new Map(
        (modulesRes.data ?? []).map((m) => [m.id, m]),
      );
      const topicsByCourse = new Map<string, Array<{ id: string; title: string; moduleTitle: string }>>();
      const topicMetaMap = new Map<string, { id: string; title: string; moduleTitle: string }>();

      for (const t of topicsRes.data ?? []) {
        const mod = moduleMap.get(t.module_id);
        if (!mod) continue;
        const meta = { id: t.id, title: t.title, moduleTitle: mod.title };
        topicMetaMap.set(t.id, meta);
        const list = topicsByCourse.get(mod.course_id) ?? [];
        list.push(meta);
        topicsByCourse.set(mod.course_id, list);
      }

      const progressByEnrollment = new Map<
        string,
        Array<{ topic_id: string; completed_at: string | null; last_viewed_at: string }>
      >();
      for (const p of progressRes.data ?? []) {
        const list = progressByEnrollment.get(p.enrollment_id) ?? [];
        list.push(p);
        progressByEnrollment.set(p.enrollment_id, list);
      }

      const enrollmentsByUser = new Map<
        string,
        Array<{ id: string; user_id: string; course_id: string; status: string }>
      >();
      for (const e of enrollRes.data ?? []) {
        if (e.status === "revoked") continue;
        const list = enrollmentsByUser.get(e.user_id) ?? [];
        list.push(e);
        enrollmentsByUser.set(e.user_id, list);
      }

      const studentProgress = (usersRes.data ?? []).map((student) => {
        const userEnrollments = enrollmentsByUser.get(student.id) ?? [];
        let totalCompleted = 0;
        let totalTopics = 0;
        let lastActiveAt: string | null = null;

        const courses = userEnrollments.map((enr) => {
          const course = courseMap.get(enr.course_id);
          const courseTopics = topicsByCourse.get(enr.course_id) ?? [];
          const progRows = progressByEnrollment.get(enr.id) ?? [];

          const completedTopics: Array<{
            id: string;
            title: string;
            moduleTitle: string;
            completedAt: string;
          }> = [];

          for (const row of progRows) {
            if (row.last_viewed_at && (!lastActiveAt || row.last_viewed_at > lastActiveAt)) {
              lastActiveAt = row.last_viewed_at;
            }
            if (row.completed_at) {
              const meta = topicMetaMap.get(row.topic_id);
              completedTopics.push({
                id: row.topic_id,
                title: meta?.title ?? "Class lesson",
                moduleTitle: meta?.moduleTitle ?? "",
                completedAt: row.completed_at,
              });
            }
          }

          const courseTotal = courseTopics.length;
          const courseDone = completedTopics.length;
          totalCompleted += courseDone;
          totalTopics += courseTotal;

          return {
            courseId: enr.course_id,
            courseTitle: course?.title ?? "Course",
            completedCount: courseDone,
            totalCount: courseTotal,
            progressPct: courseTotal > 0 ? Math.round((courseDone / courseTotal) * 100) : 0,
            completedTopics,
          };
        });

        return {
          userId: student.id,
          fullName: student.full_name || "Learner",
          email: student.email,
          lastActiveAt,
          totalCompleted,
          totalTopics,
          overallPct: totalTopics > 0 ? Math.round((totalCompleted / totalTopics) * 100) : 0,
          courses,
        };
      });

      return json({ studentProgress });
    }

    // ---------------- Submissions Actions ----------------
    if (action === "student.createSubmission") {
      requireApproved(user);
      const courseId = typeof body.courseId === "string" ? body.courseId.trim() : "";
      const moduleId = typeof body.moduleId === "string" && body.moduleId.trim() ? body.moduleId.trim() : null;
      const topicId = typeof body.topicId === "string" && body.topicId.trim() ? body.topicId.trim() : null;
      const notes = typeof body.notes === "string" ? body.notes.trim() : null;
      const rawFileName = typeof body.fileName === "string" ? body.fileName.trim() : "";
      const rawBase64 = typeof body.fileBase64 === "string" ? body.fileBase64 : "";

      if (!courseId) return json({ error: "Please select a course." }, 400);
      if (!rawFileName || !rawBase64) return json({ error: "Please attach a file to submit." }, 400);

      const safeName = sanitizeFileName(rawFileName);
      const ext = getFileExtension(safeName);
      if (!ALLOWED_SUBMISSION_EXTENSIONS.has(ext)) {
        return json(
          { error: `Unsupported file type (${ext || "unknown"}). Allowed: ${[...ALLOWED_SUBMISSION_EXTENSIONS].join(", ")}.` },
          400,
        );
      }

      let bytes: Uint8Array;
      try {
        bytes = decodeBase64(rawBase64);
      } catch {
        return json({ error: "Invalid file encoding. Please re-select your file and try again." }, 400);
      }

      if (bytes.byteLength === 0) return json({ error: "Uploaded file is empty." }, 400);
      if (bytes.byteLength > MAX_SUBMISSION_BYTES) {
        return json({ error: "File exceeds the 10 MB maximum upload size." }, 400);
      }

      // Verify course (and optional topic belong to it).
      const { data: course, error: courseErr } = await db
        .from("courses")
        .select("id")
        .eq("id", courseId)
        .maybeSingle();
      if (courseErr) throw courseErr;
      if (!course) return json({ error: "Selected course was not found." }, 404);

      if (topicId) {
        const { data: topicRow, error: topicErr } = await db
          .from("course_topics")
          .select("id, module_id, course_modules!inner(course_id)")
          .eq("id", topicId)
          .eq("course_modules.course_id", courseId)
          .maybeSingle();
        if (topicErr) throw topicErr;
        if (!topicRow) return json({ error: "Selected topic does not belong to this course." }, 400);
      }

      const storagePath = `${user.id}/${Date.now()}-${safeName}`;
      const contentType =
        typeof body.fileType === "string" && body.fileType.trim()
          ? body.fileType.trim()
          : "application/octet-stream";

      const { error: uploadError } = await db.storage
        .from(SUBMISSIONS_BUCKET)
        .upload(storagePath, bytes, { contentType, upsert: false });

      if (uploadError) {
        return json(
          {
            error: uploadError.message.includes("Bucket not found")
              ? "Storage bucket 'student-submissions' does not exist yet. Run supabase/migrations/004_submissions.sql in Supabase SQL Editor."
              : uploadError.message,
          },
          400,
        );
      }

      const { data: created, error: insertError } = await db
        .from("submissions")
        .insert({
          user_id: user.id,
          course_id: courseId,
          module_id: moduleId,
          topic_id: topicId,
          notes,
          file_name: safeName,
          file_size: bytes.byteLength,
          file_type: contentType,
          storage_path: storagePath,
          status: "submitted",
        })
        .select("id, user_id, course_id, module_id, topic_id, notes, file_name, file_size, file_type, storage_path, status, feedback, reviewed_at, created_at, courses(title), course_modules(title, module_number), course_topics(title, topic_number)")
        .single();

      if (insertError) {
        await db.storage.from(SUBMISSIONS_BUCKET).remove([storagePath]);
        if (isMissingRelationError(insertError)) {
          return json(
            { error: "Submissions table does not exist yet. Run supabase/migrations/004_submissions.sql in Supabase SQL Editor." },
            400,
          );
        }
        throw insertError;
      }

      await tryWriteAudit([
        {
          actor_user_id: user.id,
          action: "submission.created",
          entity_type: "submission",
          entity_id: created.id,
          metadata: { course_id: courseId, topic_id: topicId, file_name: safeName },
        },
      ]);

      const [withUrl] = await attachSignedUrls([created as Record<string, unknown>]);
      return json({ submission: withUrl }, 201);
    }

    if (action === "student.listSubmissions") {
      requireApproved(user);
      const { data, error } = await db
        .from("submissions")
        .select("id, user_id, course_id, module_id, topic_id, notes, file_name, file_size, file_type, storage_path, status, feedback, reviewed_at, created_at, courses(title), course_modules(title, module_number), course_topics(title, topic_number)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        if (isMissingRelationError(error)) {
          return json(
            { error: "Submissions table does not exist yet. Run supabase/migrations/004_submissions.sql in Supabase SQL Editor." },
            400,
          );
        }
        throw error;
      }

      const withUrls = await attachSignedUrls((data ?? []) as Array<Record<string, unknown>>);
      return json({ submissions: withUrls });
    }

    if (action === "student.deleteSubmission") {
      requireApproved(user);
      const submissionId = typeof body.submissionId === "string" ? body.submissionId.trim() : "";
      if (!submissionId) return json({ error: "submissionId is required." }, 400);

      const { data: existing, error: fetchErr } = await db
        .from("submissions")
        .select("id, user_id, status, storage_path")
        .eq("id", submissionId)
        .eq("user_id", user.id)
        .maybeSingle();
      if (fetchErr) throw fetchErr;
      if (!existing) return json({ error: "Submission not found." }, 404);
      if (existing.status !== "submitted") {
        return json({ error: "Reviewed submissions cannot be deleted." }, 400);
      }

      const { error: deleteErr } = await db
        .from("submissions")
        .delete()
        .eq("id", submissionId)
        .eq("user_id", user.id);
      if (deleteErr) throw deleteErr;

      if (existing.storage_path) {
        await db.storage.from(SUBMISSIONS_BUCKET).remove([existing.storage_path]);
      }
      return json({ deleted: true, id: submissionId });
    }

    if (action === "admin.listSubmissions") {
      requireAdmin(user);
      let query = db
        .from("submissions")
        .select("id, user_id, course_id, module_id, topic_id, notes, file_name, file_size, file_type, storage_path, status, feedback, reviewed_at, created_at, users!submissions_user_id_fkey(full_name, email), courses(title), course_modules(title, module_number), course_topics(title, topic_number)")
        .order("created_at", { ascending: false });

      if (
        body.filter === "submitted" ||
        body.filter === "in_review" ||
        body.filter === "reviewed" ||
        body.filter === "needs_revision"
      ) {
        query = query.eq("status", body.filter);
      }

      const { data, error } = await query;
      if (error) {
        if (isMissingRelationError(error)) {
          return json(
            { error: "Submissions table does not exist yet. Run supabase/migrations/004_submissions.sql in Supabase SQL Editor." },
            400,
          );
        }
        throw error;
      }

      const withUrls = await attachSignedUrls((data ?? []) as Array<Record<string, unknown>>);
      return json({ submissions: withUrls });
    }

    if (action === "admin.reviewSubmission") {
      requireAdmin(user);
      const submissionId = typeof body.submissionId === "string" ? body.submissionId.trim() : "";
      const nextStatus = body.status;
      if (
        !submissionId ||
        (nextStatus !== "submitted" &&
          nextStatus !== "in_review" &&
          nextStatus !== "reviewed" &&
          nextStatus !== "needs_revision")
      ) {
        return json({ error: "A valid submissionId and status are required." }, 400);
      }

      const feedback = typeof body.feedback === "string" ? body.feedback.trim() : null;
      const { data: updated, error } = await db
        .from("submissions")
        .update({
          status: nextStatus,
          feedback,
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", submissionId)
        .select("id, user_id, course_id, module_id, topic_id, notes, file_name, file_size, file_type, storage_path, status, feedback, reviewed_at, created_at, users!submissions_user_id_fkey(full_name, email), courses(title), course_modules(title, module_number), course_topics(title, topic_number)")
        .maybeSingle();

      if (error) throw error;
      if (!updated) return json({ error: "Submission not found." }, 404);

      await tryWriteAudit([
        {
          actor_user_id: user.id,
          action: "submission.reviewed",
          entity_type: "submission",
          entity_id: submissionId,
          metadata: { status: nextStatus },
        },
      ]);

      const [withUrl] = await attachSignedUrls([updated as Record<string, unknown>]);
      return json({ submission: withUrl });
    }

    return json({ error: "Unknown action." }, 400);
  } catch (error) {
    if (error instanceof HttpError) {
      return json({ error: error.message }, error.status);
    }
    console.error("custom-auth error:", error);
    return json({ error: error instanceof Error ? error.message : "Request failed." }, 500);
  }
});
