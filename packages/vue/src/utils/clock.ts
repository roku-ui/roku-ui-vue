// One clock for every <RTime> on the page: a list of a thousand times has one
// timer, which runs only while there is a time to keep.
import { ref } from "vue";

const tick = 15_000;

/** The time it is, in milliseconds, to within a tick. */
export const clock = ref(Date.now());

let watchers = 0;
let timer: ReturnType<typeof setInterval> | undefined;

function read(): void {
  clock.value = Date.now();
}

/** Keep the clock going until the returned function is called, once. */
export function watchClock(): () => void {
  // Another time already keeps it right: moving it would have every one of them read again.
  if (watchers++ === 0) {
    read();
    timer = setInterval(read, tick);
    // A tab in the background has its timers held back: right again at once when it is looked at.
    document.addEventListener("visibilitychange", read);
  }
  return () => {
    if (--watchers === 0) {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", read);
    }
  };
}
