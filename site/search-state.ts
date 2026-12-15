import { ref } from 'vue'

/** Whether the search is open. The header of every page opens it, App.vue draws it. */
export const searchOpen = ref(false)

/** The key that opens it, as this device writes it. */
export const searchKey = /Mac|iPhone|iPad/.test(globalThis.navigator?.userAgent ?? '') ? '⌘ K' : 'Ctrl K'
