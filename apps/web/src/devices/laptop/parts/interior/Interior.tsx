import { MM } from "../../../../engine/units";
import { useStudio } from "../../../../store/studio";
import { Motherboard } from "../board/Motherboard";
import { Battery } from "./Battery";
import { Cables } from "./Cables";
import { Cooling } from "./Cooling";
import { BaseHinges } from "./Hinges";
import { Modules } from "./Modules";
import { Speakers } from "./Speakers";
import { TopCaseInterior } from "./TopCaseInterior";

/** Interior de la base: todo en mm dentro de un grupo escalado a unidades de escena. */
export function Interior() {
  const visible = useStudio((s) => s.interior);
  return (
    <group name="laptop.interior" scale={MM} visible={visible}>
      <Motherboard />
      <Modules />
      <Cooling />
      <Battery />
      <Speakers />
      <BaseHinges />
      <TopCaseInterior />
      <Cables frame="base" />
    </group>
  );
}
