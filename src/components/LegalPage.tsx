import { CONTACT_EMAIL } from '@/lib/site';

/** The frame shared by the privacy and cookie pages. */
export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <div className="max-w-4xl mx-auto px-6 py-16 text-zinc-300 space-y-12 leading-relaxed">
      <header className="space-y-4">
        <span className="text-xs uppercase tracking-widest text-[#b5ff42] font-bold">Legal</span>
        <h1 className="text-5xl md:text-6xl font-black text-white tracking-tight">{title}</h1>
        <p className="text-lg text-zinc-400 pt-2">Last Updated: {updated}</p>
      </header>
      <div className="space-y-10 border-t border-zinc-800 pt-12">{children}</div>
    </div>
  );
}

export function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="text-2xl font-bold text-white border-l-4 border-[#b5ff42] pl-4">{title}</h2>
      {children}
    </section>
  );
}

export function LegalList({ children }: { children: React.ReactNode }) {
  return <ul className="list-disc pl-6 space-y-3">{children}</ul>;
}

export function Term({ children }: { children: React.ReactNode }) {
  return <strong className="text-zinc-100">{children}</strong>;
}

export function ContactLink() {
  return (
    <a href={`mailto:${CONTACT_EMAIL}`} className="text-[#b5ff42] hover:underline">
      {CONTACT_EMAIL}
    </a>
  );
}
