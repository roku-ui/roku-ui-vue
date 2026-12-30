// By name, so that the rest of the manifest stays out of the first load.

export interface NavItem {
  /** The route. */
  to: string;
  label: string;
  icon?: string;
  /** The Markdown file behind the page, relative to docs/. */
  file?: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

/** The components by what they are for. A new one has to be put in a group: a test says so. */
const componentGroups: Array<{ label: string; names: string[] }> = [
  { label: "Actions", names: ["RButton", "RMenuHost"] },
  {
    label: "Choosing",
    names: ["RSelect", "RMultiSelect", "RCombobox", "RSegmented", "RSwitch", "RSlider", "RRating"],
  },
  {
    label: "Entering",
    names: [
      "RNumberField",
      "RTagField",
      "RDatePicker",
      "RTimeField",
      "RCalendar",
      "RColorField",
      "RPinField",
      "RSecretField",
      "RDropzone",
      "REditable",
    ],
  },
  {
    label: "Layers and messages",
    names: ["RDialog", "RPopover", "RHoverCard", "RCommand", "RConfirmHost", "RToastHost"],
  },
  {
    label: "Structure",
    names: ["RSidebar", "RResizeHandle", "RTabs", "RTable", "RTree", "RPagination"],
  },
  { label: "Showing", names: ["RAvatar", "RTime", "RClamp"] },
  { label: "Conversation", names: ["RComposer", "RActivity"] },
];

export const nav: NavGroup[] = [
  {
    label: "Start",
    items: [
      { to: "/", label: "Overview" },
      { to: "/setup", label: "Setup", file: "setup.md" },
      { to: "/rules", label: "Rules", file: "rules.md" },
      { to: "/recipes", label: "Recipes", file: "recipes.md" },
      { to: "/theming", label: "Theming", file: "theming.md" },
      { to: "/check", label: "Checking", file: "check.md" },
      { to: "/migration", label: "From 0.x", file: "migration.md" },
    ],
  },
  {
    label: "Reference",
    items: [
      { to: "/reference/tokens", label: "Tokens", file: "reference/tokens.md" },
      { to: "/reference/classes", label: "Classes", file: "reference/classes.md" },
      { to: "/composables", label: "Composables", file: "composables.md" },
    ],
  },
  ...componentGroups.map((group) => ({
    label: group.label,
    items: group.names.map((name) => ({
      to: `/components/${name}`,
      label: name,
      file: `components/${name}.md`,
    })),
  })),
];

export const pages: NavItem[] = nav.flatMap((group) => group.items);

/** The id a group of tokens has on its page. */
export function tokenGroupId(group: string): string {
  return group.toLowerCase().replaceAll(" ", "-");
}

export { version } from "../packages/vue/manifest.json";
