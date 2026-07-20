import AppointmentsManager from "@/components/AppointmentsManager";

export default function AppointmentsPage() {
  return (
    <section className="p-8">
      <h1 className="text-4xl font-bold text-slate-900">
        Rendez-vous
      </h1>

      <p className="text-slate-500 mt-2">
        Planification et suivi des rendez-vous geres par l&apos;assistant vocal IA
      </p>

      <AppointmentsManager />
    </section>
  );
}
