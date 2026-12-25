import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";
import { isPublicPath, needsSignIn } from "../lib/supabase/middleware";

const app = join(__dirname, "../app");

/** Every address the app answers, with a stand-in for each [segment]. */
function routes(dir = app): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return routes(path);
    if (!/^(page\.tsx|route\.ts)$/.test(entry.name)) return [];
    const segments = relative(app, dir).split(sep).filter((part) => part && !/^\(.*\)$/.test(part));
    return [`/${segments.map((part) => part.replace(/^\[.*\]$/, "any-value")).join("/")}`];
  });
}

describe("which addresses ask a signed-out visitor to sign in", () => {
  it("finds the app's routes", () => {
    const found = routes();
    expect(found.length).toBeGreaterThan(70);
    expect(found).toEqual(expect.arrayContaining([
      "/", "/app", "/app/classes/infant/lessons/any-value", "/admin/classes/any-value", "/api/audio/any-value",
    ]));
  });

  it("leaves no route in between: each is public on purpose or asks for a sign-in", () => {
    const loose = routes().filter((path) => isPublicPath(path) === needsSignIn(path));
    expect(loose, "add the new route to the public list, or put it under a signed-in section").toEqual([]);
  });

  it("guards the signed-in sections, whatever is under them", () => {
    for (const path of [
      "/app", "/app/", "/app/child/x/plan", "/app/classes/infant/lessons/serve-and-return", "/app/no-such-page",
      "/admin", "/admin/classes", "/api/audio/x", "/api/admin/classes/sync", "/api/no-such-route",
    ]) expect(needsSignIn(path), path).toBe(true);
  });

  it("reads an encoded address the way the router will, and guards one it cannot read", () => {
    for (const path of ["/%61pp", "/%61pp/classes", "/app%2Fclasses", "/%61dmin", "/%61pi/audio/x", "/app/%", "/%E0%A4%A"])
      expect(needsSignIn(path), path).toBe(true);
  });

  it("lets an address the app does not have reach the not-found page", () => {
    for (const path of ["/classes", "/classes/toddlerhood", "/clases/infant/preview", "/no-such-page", "/apple", "/administrator", "/App"])
      expect(needsSignIn(path), path).toBe(false);
  });
});
