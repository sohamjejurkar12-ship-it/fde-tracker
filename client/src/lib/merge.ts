// Three-way merge (last synced copy, this device, cloud) so edits on two devices are both kept.
type Any = any;
export const stable = (v: Any): string =>
  Array.isArray(v) ? `[${v.map(stable)}]`
  : v && typeof v === "object" ? `{${Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => JSON.stringify(k) + ":" + stable(v[k]))}}`
  : String(JSON.stringify(v));
const isObj = (v: Any) => !!v && typeof v === "object" && !Array.isArray(v);
const keyOf = (x: Any) => String(isObj(x) ? x.id ?? x.date ?? stable(x) : stable(x));
const byKey = (a: Any) => Object.fromEntries((Array.isArray(a) ? a : []).map((x) => [keyOf(x), x]));

export function merge(base: Any, local: Any, remote: Any): Any {
  if (stable(local) === stable(remote)) return local;
  if (base !== undefined && stable(local) === stable(base)) return remote;
  if (base !== undefined && stable(remote) === stable(base)) return local;
  if (Array.isArray(local) && Array.isArray(remote)) {
    return Object.values(merge(base === undefined ? undefined : byKey(base), byKey(local), byKey(remote)));
  }
  if (isObj(local) && isObj(remote)) {
    const out: Any = {};
    for (const k of Array.from(new Set([...Object.keys(remote), ...Object.keys(local)]))) {
      const b = base?.[k], l = local[k], r = remote[k];
      const v = l === undefined ? (b === undefined ? r : undefined)
        : r === undefined ? (b === undefined ? l : undefined)
        : merge(b, l, r);
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  return remote; // both changed the same value: cloud wins
}
