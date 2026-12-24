// Novedades de una versión: las notas del release (markdown sencillo) como lista de frases.
export function notesToItems(md) {
  return (md || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !/^#{1,6}\s/.test(l) && !/^para empezar/i.test(l))
    .map((l) => l.replace(/^[-*•]\s+/, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")          // [texto](enlace) → texto
      .replace(/\*\*(.+?)\*\*/g, "$1").replace(/\*([^*]+)\*/g, "$1").replace(/(^|\s)_([^_]+)_/g, "$1$2")
      .replace(/`([^`]+)`/g, "$1"))
    .filter((l) => l.length > 2)
    .slice(0, 12);
}

export function ReleaseNotes({ body }) {
  const items = notesToItems(body);
  if (!items.length) return <p className="text-sm text-slate-500">Mejoras y correcciones.</p>;
  return (
    <ul className="space-y-2" data-testid="release-notes">
      {items.map((t, i) => (
        <li key={i} className="flex gap-2 text-sm text-slate-600 leading-snug"><span className="text-indigo-500">•</span><span>{t}</span></li>
      ))}
    </ul>
  );
}
