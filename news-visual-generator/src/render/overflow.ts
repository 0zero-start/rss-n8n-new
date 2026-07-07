export type BoxMetrics = {
  field: string;
  scrollWidth: number;
  clientWidth: number;
  scrollHeight: number;
  clientHeight: number;
};

export function findOverflowingFields(nodes: BoxMetrics[]): string[] {
  const fields = nodes
    .filter(
      (node) =>
        node.scrollWidth > node.clientWidth ||
        node.scrollHeight > node.clientHeight
    )
    .map((node) => node.field);

  return [...new Set(fields)];
}
