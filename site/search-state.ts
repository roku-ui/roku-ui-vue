import { hotkeyLabel } from "@roku-ui/vue";
import { ref } from "vue";

/** Whether the search is open. The header of every page opens it, App.vue draws it. */
export const searchOpen = ref(false);

/** The key that opens it, as this device writes it. */
export const searchKey = hotkeyLabel("mod+k");
