import { ZxcvbnFactory } from "@zxcvbn-ts/core";
import * as common from "@zxcvbn-ts/language-common";
import * as de from "@zxcvbn-ts/language-de";
import * as en from "@zxcvbn-ts/language-en";

const PRODUCT_WORDS = ["solvent", "net worth", "networth", "vault", "truenas"];

/** A new checker for each check, so none keeps a password in memory afterwards. */
function checker(): ZxcvbnFactory {
  return new ZxcvbnFactory({
    translations: en.translations,
    graphs: common.adjacencyGraphs,
    dictionary: {
      ...common.dictionary,
      ...en.dictionary,
      ...de.dictionary,
      // Words from the context of the product (OWASP ASVS 6.1.2).
      product: PRODUCT_WORDS,
    },
  });
}

export const MIN_LENGTH = 12;

/** Returns what is wrong with a new password, or null when it is fine. */
export function passwordProblem(
  password: string,
  username = "",
): string | null {
  if (password.length < MIN_LENGTH)
    return `The password is too short. Use at least ${MIN_LENGTH} characters.`;
  // Words of the product add no strength, so the rest must be strong alone.
  const lower = password.toLowerCase();
  const rest = PRODUCT_WORDS.reduce(
    (text, word) => text.split(word).join(" "),
    lower,
  ).trim();
  const zxcvbn = checker();
  if (rest !== lower && zxcvbn.check(rest).score < 3)
    return "The password is too easy to guess.";
  if (
    zxcvbn.check(password, username.trim() ? [username.trim()] : []).score < 3
  )
    return "The password is too easy to guess.";
  return null;
}
