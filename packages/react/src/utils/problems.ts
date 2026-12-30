import { useEffect } from "react";

const said = new Set<string>();

/** Says, in development, what is wrong with the props: each problem once. */
export function useProblems(find: () => string[]): void {
  useEffect(() => {
    if (process.env.NODE_ENV === "production") {
      return;
    }
    for (const problem of find()) {
      if (!said.has(problem)) {
        said.add(problem);
        console.warn(problem);
      }
    }
  });
}
