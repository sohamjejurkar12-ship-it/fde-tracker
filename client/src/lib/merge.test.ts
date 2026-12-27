import { describe, expect, it } from "vitest";
import { merge } from "./merge";
const l = (...ids: string[]) => ({ logs: ids.map((id) => ({ id })) });
const ids = (v: { logs: { id: string }[] }) => v.logs.map((x) => x.id).sort();
describe("merge", () => {
  it("keeps additions from both devices", () => expect(ids(merge(l("a"), l("a", "b"), l("a", "c")))).toEqual(["a", "b", "c"]));
  it("keeps deletions", () => expect(ids(merge(l("a", "b"), l("a"), l("a", "b", "c")))).toEqual(["a", "c"]));
  it("unions on first sign-in", () => expect(ids(merge(undefined, l("a"), l("b")))).toEqual(["a", "b"]));
});
