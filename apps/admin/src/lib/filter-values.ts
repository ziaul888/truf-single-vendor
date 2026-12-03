export type FilterValue<T extends string> = T | `${T},${string}`;

export function selectedValues(value: string) {
  return value === "all" || value === "" ? [] : value.split(",");
}

export function matchesFilter(filter: string, value: string) {
  return filter === "all" || selectedValues(filter).includes(value);
}
