export type CallStatus = "resolved" | "pending" | "missed" | "escalated";

export type AppointmentStatus = "confirmed" | "pending" | "cancelled";

export type Priority = "normal" | "high";

export type ActivityKind =
  | "appointment-created"
  | "voice-call-finished"
  | "user-logged-in"
  | "settings-updated"
  | "business-added";

export type ActivityTone = "info" | "success" | "warning" | "urgent";

export type NotificationKind = "call" | "appointment" | "system";

export type NotificationTone = ActivityTone;

export type UserRole = "admin" | "reception" | "manager";

export type Clinic = {
  id: string;
  enterpriseId: string;
  enterpriseName: string;
  name: string;
  type: "clinic" | "hospital" | "practice";
  city: string;
  phone: string;
  plan: "starter" | "pro" | "enterprise";
  status: "active" | "paused";
};

export type UserProfile = {
  id: string;
  clinicId: string;
  enterpriseId: string;
  enterpriseName: string;
  name: string;
  email: string;
  phone: string;
  avatarUrl?: string;
  role: UserRole;
  clinicName: string;
  language: "fr" | "de" | "en";
  timezone: string;
  notificationsEnabled: boolean;
  aiDigestEnabled: boolean;
  lastLoginAt: string;
  sessionDevice: string;
};

export type UserAccount = UserProfile & {
  password: string;
};

export type AuthSession = {
  token: string;
  user: UserProfile;
  clinic: Clinic;
};

export type Call = {
  id: string;
  clinicId: string;
  patient: string;
  phone: string;
  date: string;
  time: string;
  durationSeconds: number;
  reason: string;
  result: string;
  status: CallStatus;
  aiConfidence: number;
  priority: Priority;
  notes: string;
  appointmentId?: string;
};

export type Appointment = {
  id: string;
  clinicId: string;
  patient: string;
  phone: string;
  date: string;
  time: string;
  durationMinutes: number;
  reason: string;
  doctor: string;
  status: AppointmentStatus;
  notes: string;
  sourceCallId?: string;
};

export type NewAppointmentInput = Omit<Appointment, "id" | "status"> & {
  status?: AppointmentStatus;
};

export type Notification = {
  id: string;
  clinicId: string;
  title: string;
  message: string;
  kind: NotificationKind;
  tone: NotificationTone;
  unread: boolean;
  timeLabel: string;
};

export type Activity = {
  id: string;
  clinicId: string;
  title: string;
  description: string;
  kind: ActivityKind;
  tone: ActivityTone;
  actor: string;
  occurredAt: string;
  relatedId?: string;
};
