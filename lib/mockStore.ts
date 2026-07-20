import {
  initialActivities,
  initialAppointments,
  initialCalls,
  initialClinics,
  initialNotifications,
  initialUsers,
} from "@/data/mockData";
import type { AuthSession, UserAccount, UserProfile } from "@/types/domain";

export const mockStore = {
  activities: initialActivities.map((activity) => ({ ...activity })),
  appointments: initialAppointments.map((appointment) => ({ ...appointment })),
  calls: initialCalls.map((call) => ({ ...call })),
  clinics: initialClinics.map((clinic) => ({ ...clinic })),
  notifications: initialNotifications.map((notification) => ({ ...notification })),
  users: initialUsers.map((user) => ({ ...user })),
};

export function toPublicUser(user: UserAccount): UserProfile {
  return {
    id: user.id,
    clinicId: user.clinicId,
    enterpriseId: user.enterpriseId,
    enterpriseName: user.enterpriseName,
    name: user.name,
    email: user.email,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
    role: user.role,
    clinicName: user.clinicName,
    language: user.language,
    timezone: user.timezone,
    notificationsEnabled: user.notificationsEnabled,
    aiDigestEnabled: user.aiDigestEnabled,
    lastLoginAt: user.lastLoginAt,
    sessionDevice: user.sessionDevice,
  };
}

export function createSession(user: UserAccount): AuthSession {
  const clinic = mockStore.clinics.find((item) => item.id === user.clinicId);

  if (!clinic) {
    throw new Error("Clinic not found for user.");
  }

  return {
    token: `mock-session-${user.id}-${Date.now()}`,
    user: toPublicUser(user),
    clinic: { ...clinic },
  };
}
