import identifier from "../schema/identifier.mjs";
import validateColumnIdentifier from "../sql/column-identifier.mjs";

export default function quoteIdentifier(value, isColumn = false) {
  if (isColumn) validateColumnIdentifier(value);
  else identifier(value);
  return `"${value.replaceAll('"', '""')}"`;
}
