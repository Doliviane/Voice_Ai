import SettingsPanel from "@/components/SettingsPanel";

export default function SettingsPage() {
  return (
    <section className="p-8">
      <h1 className="text-4xl font-bold text-slate-900">Parametres</h1>

      <p className="text-slate-500 mt-2">
        Configuration du cabinet et de l&apos;assistant vocal IA
      </p>

      <SettingsPanel />
    </section>
  );
}
