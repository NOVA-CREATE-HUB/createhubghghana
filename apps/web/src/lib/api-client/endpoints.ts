import {
  auditListResponseSchema,
  contentDetailSchema,
  contentListResponseSchema,
  dashboardResponseSchema,
  mediaDetailSchema,
  mediaListResponseSchema,
  mediaSchema,
  meResponseSchema,
  okResponseSchema,
  publishResponseSchema,
  revisionDetailSchema,
  revisionListResponseSchema,
  saveResponseSchema,
  singletonDetailSchema,
  singletonPublishResponseSchema,
  submissionDetailSchema,
  submissionListResponseSchema,
  userListResponseSchema,
  userSchema,
  type ContentStatus,
  type ContentType,
  type CreateUserRequest,
  type MediaKind,
  type MediaUpdateRequest,
  type SingletonKey,
  type SubmissionStatus,
  type SubmissionType,
  type UpdateUserRequest,
} from "@create/contract";
import { z } from "zod";
import { downloadFile, http, uploadForm, withQuery, type RequestOptions, type UploadProgress } from "./client";

type Json = Record<string, unknown>;

const reorderResponseSchema = z.object({ revalidated: z.boolean() });

export const authApi = {
  me: (options?: RequestOptions) => http.get("/auth/me", meResponseSchema, options),
  login: (email: string, password: string) =>
    http.post("/auth/login", { email, password }, meResponseSchema, { noAuthRedirect: true }),
  logout: () => http.post("/auth/logout", {}, okResponseSchema, { noAuthRedirect: true }),
  changePassword: (currentPassword: string, newPassword: string) =>
    http.post("/auth/password", { currentPassword, newPassword }, okResponseSchema, { noAuthRedirect: true }),
};

export type ContentListParams = {
  q?: string;
  status?: ContentStatus;
  isDemo?: "true" | "false";
  sort?: "updated_desc" | "title_asc" | "manual" | "published_desc";
  page?: number;
  pageSize?: number;
};

const contentPath = (type: ContentType, id?: string) =>
  id ? `/admin/content/${type}/${id}` : `/admin/content/${type}`;

export const contentApi = {
  list: (type: ContentType, params: ContentListParams = {}, options?: RequestOptions) =>
    http.get(withQuery(contentPath(type), params), contentListResponseSchema, options),
  get: (type: ContentType, id: string) => http.get(contentPath(type, id), contentDetailSchema),
  create: (type: ContentType, body: { title: string; slug?: string; isDemo?: boolean; draft?: Json }) =>
    http.post(contentPath(type), body, contentDetailSchema),
  save: (
    type: ContentType,
    id: string,
    body: { expectedUpdatedAt: string; draft: Json; slug?: string; isDemo?: boolean },
  ) => http.patch(contentPath(type, id), body, saveResponseSchema),
  action: (type: ContentType, id: string, action: "publish" | "unpublish" | "archive" | "unarchive") =>
    http.post(`${contentPath(type, id)}/${action}`, {}, publishResponseSchema),
  duplicate: (type: ContentType, id: string) => http.post(`${contentPath(type, id)}/duplicate`, {}, contentDetailSchema),
  remove: (type: ContentType, id: string) => http.delete(contentPath(type, id), okResponseSchema),
  reorder: (type: ContentType, ids: string[]) => http.post(`${contentPath(type)}/reorder`, { ids }, reorderResponseSchema),
  revisions: (type: ContentType, id: string) => http.get(`${contentPath(type, id)}/revisions`, revisionListResponseSchema),
  revision: (type: ContentType, id: string, revisionId: string) =>
    http.get(`${contentPath(type, id)}/revisions/${revisionId}`, revisionDetailSchema),
  restore: (type: ContentType, id: string, revisionId: string) =>
    http.post(`${contentPath(type, id)}/revisions/${revisionId}/restore`, {}, contentDetailSchema),
};

const singletonPath = (key: SingletonKey) => `/admin/singletons/${key}`;

export const singletonApi = {
  get: (key: SingletonKey) => http.get(singletonPath(key), singletonDetailSchema),
  save: (key: SingletonKey, body: { expectedUpdatedAt: string; draft: Json }) =>
    http.patch(singletonPath(key), body, saveResponseSchema),
  publish: (key: SingletonKey) => http.post(`${singletonPath(key)}/publish`, {}, singletonPublishResponseSchema),
  revisions: (key: SingletonKey) => http.get(`${singletonPath(key)}/revisions`, revisionListResponseSchema),
  revision: (key: SingletonKey, revisionId: string) =>
    http.get(`${singletonPath(key)}/revisions/${revisionId}`, revisionDetailSchema),
  restore: (key: SingletonKey, revisionId: string) =>
    http.post(`${singletonPath(key)}/revisions/${revisionId}/restore`, {}, singletonDetailSchema),
};

export type MediaListParams = { q?: string; folder?: string; kind?: MediaKind; page?: number; pageSize?: number };

export const mediaApi = {
  list: (params: MediaListParams = {}) => http.get(withQuery("/admin/media", params), mediaListResponseSchema),
  get: (id: string) => http.get(`/admin/media/${id}`, mediaDetailSchema),
  update: (id: string, body: MediaUpdateRequest) => http.patch(`/admin/media/${id}`, body, mediaSchema),
  remove: (id: string) => http.delete(`/admin/media/${id}`, okResponseSchema),
  upload: (
    file: File,
    meta: { alt?: string; caption?: string; credit?: string; licence?: string; folder?: string; isDemo?: boolean },
    onProgress?: UploadProgress,
  ) => {
    const form = new FormData();
    form.set("file", file);
    for (const [key, value] of Object.entries(meta)) {
      if (value !== undefined && value !== "") form.set(key, String(value));
    }
    return uploadForm("/admin/media", form, mediaSchema, onProgress);
  },
  replace: (id: string, file: File, onProgress?: UploadProgress) => {
    const form = new FormData();
    form.set("file", file);
    return uploadForm(`/admin/media/${id}/file`, form, mediaSchema, onProgress);
  },
};

export type SubmissionFilters = {
  type?: SubmissionType;
  status?: SubmissionStatus;
  from?: string;
  to?: string;
  q?: string;
  programmeId?: string;
  eventId?: string;
};

export const submissionsApi = {
  list: (params: SubmissionFilters & { page?: number; pageSize?: number }) =>
    http.get(withQuery("/admin/submissions", params), submissionListResponseSchema),
  get: (id: string) => http.get(`/admin/submissions/${id}`, submissionDetailSchema),
  update: (id: string, body: { status?: SubmissionStatus; notes?: string }) =>
    http.patch(`/admin/submissions/${id}`, body, submissionDetailSchema),
  remove: (id: string) => http.delete(`/admin/submissions/${id}`, okResponseSchema),
  exportCsv: (filters: SubmissionFilters) =>
    downloadFile(withQuery("/admin/submissions/export.csv", filters), "submissions.csv"),
};

export const usersApi = {
  list: () => http.get("/admin/users", userListResponseSchema),
  create: (body: CreateUserRequest) => http.post("/admin/users", body, userSchema),
  update: (id: string, body: UpdateUserRequest) => http.patch(`/admin/users/${id}`, body, userSchema),
  remove: (id: string) => http.delete(`/admin/users/${id}`, okResponseSchema),
};

export const dashboardApi = {
  get: () => http.get("/admin/dashboard", dashboardResponseSchema),
  audit: (params: { page?: number; pageSize?: number; entityType?: string; entityId?: string } = {}) =>
    http.get(withQuery("/admin/audit", params), auditListResponseSchema),
};
