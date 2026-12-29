import { ref } from "vue";

const open = ref(false);

function show(): void {
  open.value = true;
}

function close(): void {
  open.value = false;
}

/**
 * The drawer the sidebar becomes below 768px. One for the app, shared by the
 * <RSidebar> in the shell and the button that opens it in a page:
 * `<RButton class="shell__menu" icon="i-jannchie-menu" label="Menu" @click="useSidebar().show()" />`.
 * At 768px and above there is no drawer: `show()` does nothing there.
 */
export function useSidebar() {
  return {
    /** Close the drawer. It also closes by itself: on Esc, a press on the scrim, a click on a link inside it, the window growing past 768px. */
    close,
    /** Whether the drawer is open. */
    open,
    /** Open the drawer. */
    show,
  };
}
