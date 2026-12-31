import { ZxcvbnFactory } from "@zxcvbn-ts/core";
import * as common from "@zxcvbn-ts/language-common";
import * as en from "@zxcvbn-ts/language-en";

/** A new checker for each check, so none keeps a password in memory afterwards. */
function checker(): ZxcvbnFactory {
  return new ZxcvbnFactory({
    translations: en.translations,
    graphs: common.adjacencyGraphs,
    dictionary: { ...common.dictionary, ...en.dictionary },
  });
}

export const MIN_LENGTH = 12;

/** Returns what is wrong with a new password, or null when it is fine. */
export function passwordProblem(password: string): string | null {
  if (password.length < MIN_LENGTH)
    return `The password is too short. Use at least ${MIN_LENGTH} characters.`;
  if (checker().check(password).score < 3)
    return "The password is too easy to guess.";
  return null;
}
