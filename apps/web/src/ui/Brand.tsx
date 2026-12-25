import { useUI } from "../i18n/ui";
import { collectionControl } from "./CollectionDialog";
import { ChevronIcon } from "./icons";

export function Brand() {
  const t = useUI();
  return (
    <div className="pointer-events-auto select-none">
      <p className="text-[22px] font-[640] leading-none tracking-[0.18em] uppercase">Estrato</p>
      {/* El subtítulo abre la colección: el portátil es la ficha 01 de un atlas que irá creciendo. */}
      <button type="button" className="brand__collection mono mt-1 hidden min-[480px]:inline-flex" onClick={() => collectionControl.open()} title={t.collection.open}>
        <span>{t.app.subtitle}</span>
        <ChevronIcon dir="down" />
      </button>
    </div>
  );
}
