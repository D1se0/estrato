/** 1 unidad de escena = 100 mm. */
export const MM = 0.01;
export const mm = (v: number) => v * MM;
export const mm3 = (v: readonly [number, number, number]): [number, number, number] => [v[0] * MM, v[1] * MM, v[2] * MM];
