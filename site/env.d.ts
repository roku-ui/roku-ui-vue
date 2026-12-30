declare module "*.md" {
  import type { Doc } from "./markdown";

  const doc: Doc;
  export default doc;
}

declare module "virtual:search" {
  import type { SearchEntry } from "./search";

  const entries: SearchEntry[];
  export default entries;
}
