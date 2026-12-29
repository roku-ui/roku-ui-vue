// What a component does, said once and run by every framework package on its
// own components: a package passes a `Driver` to `describeComponents`. The tests
// see the page only, never a component instance, so they are the same for all.
import type { Driver } from "./driver";
import { describeButton } from "./button";
import { usePage } from "./page";
import { describeSelect } from "./select";
import { describeSlider } from "./slider";
import { describeToast } from "./toast";

export type { ComponentName, Driver, Props, View } from "./driver";

export function describeComponents(driver: Driver): void {
  const page = usePage(driver);
  describeButton(page);
  describeSelect(page, driver);
  describeSlider(page);
  describeToast(page, driver);
}
