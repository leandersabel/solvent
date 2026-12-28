import { describe, expect, it } from "vitest";
import { BACKUP_FORMAT, RestoreError, parseBackup } from "./backup";

const record = {
  id: "a1b2c3d4",
  type: "settings",
  version: 1,
  schema_version: 1,
  data: "x",
};
const file = (over: object = {}) =>
  JSON.stringify({
    format: BACKUP_FORMAT,
    account_id: "acc",
    salt: "s",
    wrapped_key: "w",
    records: [record],
    ...over,
  });

function failure(text: string): string | undefined {
  try {
    parseBackup(text);
  } catch (e) {
    return e instanceof RestoreError ? e.failure : "other";
  }
  return undefined;
}

describe("parseBackup", () => {
  it("reads a backup", () => {
    expect(parseBackup(file()).records).toHaveLength(1);
  });
  it("refuses what is no backup", () => {
    expect(failure("plain text")).toBe("not_a_backup");
    expect(failure("[]")).toBe("not_a_backup");
    expect(failure(file({ records: [{ id: "x" }] }))).toBe("not_a_backup");
  });
  it("refuses a newer format or record schema", () => {
    expect(failure(file({ format: BACKUP_FORMAT + 1 }))).toBe("newer_version");
    expect(
      failure(file({ records: [{ ...record, schema_version: 99 }] })),
    ).toBe("newer_version");
  });
});
