import validateIdentifier from "./validate-identifier.mjs";

export default function identifier(value) {
  return `\`${validateIdentifier(value)}\``;
}
