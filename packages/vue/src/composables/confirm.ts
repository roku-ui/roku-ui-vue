import { ref } from "vue";

export interface ConfirmOptions {
  title: string;
  message?: string;
  /** Label of the button that goes ahead. Defaults to <RConfirmHost>'s `confirmLabel`. */
  confirmLabel?: string;
  /** Label of the button that backs out. Defaults to <RConfirmHost>'s `cancelLabel`. */
  cancelLabel?: string;
  /** The action destroys something: the confirm button takes the danger tone and focus starts on cancel. */
  danger?: boolean;
  /** The work itself, run when it is confirmed: the dialog stays, its button turning, until the promise settles. When it fails the dialog closes and `confirm` rejects with the error. */
  action?: () => unknown;
}

export interface PromptOptions extends Omit<ConfirmOptions, "danger" | "action"> {
  /** What is asked for, over the field: "Name". */
  label: string;
  /** What the field starts with, selected. */
  value?: string;
  /** Shown while the field is empty. */
  placeholder?: string;
  /** The most characters it takes. */
  maxlength?: number;
  /** An empty answer is one too. Without it the button waits for some text. */
  optional?: boolean;
}

export interface ActiveConfirm extends ConfirmOptions {
  id: number;
  /** The field of a `prompt`, and what is typed in it. */
  field?: Pick<PromptOptions, "label" | "placeholder" | "maxlength" | "optional"> & {
    text: string;
  };
  /** Its action is under way: it can be neither answered nor left. */
  working: boolean;
  resolve: (confirmed: boolean) => void;
  reject: (error: unknown) => void;
}

const active = ref<ActiveConfirm | null>(null);
let nextId = 1;

function ask(options: ConfirmOptions, field?: ActiveConfirm["field"]): Promise<boolean> {
  // A new question replaces a pending one, which resolves as cancelled.
  active.value?.resolve(false);
  return new Promise<boolean>((resolve, reject) => {
    active.value = { ...options, field, id: nextId++, working: false, resolve, reject };
  });
}

function confirm(options: ConfirmOptions): Promise<boolean> {
  return ask(options);
}

async function prompt(options: PromptOptions): Promise<string | null> {
  const { label, placeholder, maxlength, optional, value, ...question } = options;
  const field = { label, placeholder, maxlength, optional, text: value ?? "" };
  return (await ask(question, field)) ? field.text.trim() : null;
}

function cancel(): void {
  const current = active.value;
  if (current && !current.working) {
    active.value = null;
    current.resolve(false);
  }
}

/** Its field is empty, and has to be filled in before it can be accepted. */
export function needsText(question: ActiveConfirm | null): boolean {
  const field = question?.field;
  return Boolean(field && !field.optional && !field.text.trim());
}

async function accept(): Promise<void> {
  const current = active.value;
  if (!current || current.working || needsText(current)) {
    return;
  }
  try {
    if (current.action) {
      current.working = true;
      await current.action();
    }
    current.resolve(true);
  } catch (error) {
    current.reject(error);
  } finally {
    // Another question may have taken its place meanwhile.
    if (active.value?.id === current.id) {
      active.value = null;
    }
  }
}

/**
 * A question with two answers, as a promise:
 * `if (await useConfirm().confirm({ title: 'Delete this?', danger: true })) …`.
 * `prompt` asks for a line of text the same way: a new name, the name of a new
 * folder. Callable anywhere, not only in setup. Mount one <RConfirmHost /> in
 * the app to render it.
 */
export function useConfirm() {
  return {
    /** Answer the pending question with yes. */
    accept,
    /** The pending question, or null. */
    active,
    /** Answer the pending question with no. */
    cancel,
    /** Ask. Resolves true when confirmed, false when cancelled or replaced. */
    confirm,
    /** Ask for a line of text. Resolves to it without the spaces around it, or to null when cancelled. */
    prompt,
  };
}
