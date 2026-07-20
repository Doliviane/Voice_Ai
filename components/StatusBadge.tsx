import { appointmentStatusLabels, callStatusLabels } from "@/lib/formatters";
import type { AppointmentStatus, CallStatus } from "@/types/domain";

type StatusBadgeProps =
  | {
      type: "call";
      status: CallStatus;
    }
  | {
      type: "appointment";
      status: AppointmentStatus;
    };

const callStyles: Record<CallStatus, string> = {
  resolved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  missed: "bg-rose-50 text-rose-700 ring-rose-200",
  escalated: "bg-indigo-50 text-indigo-700 ring-indigo-200",
};

const appointmentStyles: Record<AppointmentStatus, string> = {
  confirmed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  cancelled: "bg-slate-100 text-slate-600 ring-slate-200",
};

export default function StatusBadge(props: StatusBadgeProps) {
  const styles =
    props.type === "call"
      ? callStyles[props.status]
      : appointmentStyles[props.status];
  const label =
    props.type === "call"
      ? callStatusLabels[props.status]
      : appointmentStatusLabels[props.status];

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${styles}`}>
      {label}
    </span>
  );
}
