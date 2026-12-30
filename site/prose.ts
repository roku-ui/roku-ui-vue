import { useToast } from "@roku-ui/vue";
import { useRouter } from "vue-router";

function showHash(hash: string): void {
  if (hash.length > 1) {
    document
      .querySelector(`[id="${CSS.escape(decodeURIComponent(hash.slice(1)))}"]`)
      ?.scrollIntoView();
  }
}

/**
 * What rendered Markdown needs to behave like part of the app: its links
 * navigate the router, its copy buttons copy, a #hash scrolls to its heading.
 */
export function useProse() {
  const router = useRouter();
  const toast = useToast();
  const base = import.meta.env.BASE_URL;

  async function copy(button: Element): Promise<void> {
    const code = button.parentElement?.querySelector("pre")?.textContent ?? "";
    try {
      await navigator.clipboard.writeText(code);
      toast.show({ message: "Copied", key: "copy" });
    } catch {
      toast.show({ message: "Could not copy", tone: "danger", key: "copy" });
    }
  }

  function onClick(event: MouseEvent): void {
    const target = event.target as Element;
    const button = target.closest("[data-copy]");
    if (button) {
      void copy(button);
      return;
    }
    const link = target.closest("a");
    const href = link?.getAttribute("href");
    if (
      !link ||
      !href ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    if (href.startsWith("#")) {
      event.preventDefault();
      void router.replace({ hash: href });
    } else if (Object.hasOwn(link.dataset, "route")) {
      event.preventDefault();
      void router.push(`/${href.slice(base.length)}`);
    }
  }

  return { onClick, showHash };
}
