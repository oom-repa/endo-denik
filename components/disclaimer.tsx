/** Povinné upozornění – v patičce každé stránky a u vzorců, exportu a článků. */
export function Disclaimer({ children }: { children?: React.ReactNode }) {
  return (
    <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
      {children ?? "Informační obsah, nenahrazuje lékařskou péči."}
    </p>
  );
}
