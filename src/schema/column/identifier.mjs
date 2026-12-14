import validateColumnIdentifier from "../../sql/column-identifier.mjs";

export default function sqlColumn(value) {
  return `\`${validateColumnIdentifier(value).replaceAll("`", "``")}\``;
}
