// What the controllers read of an event: the DOM and React both hand it over so.

/** A key press, as the DOM or React hands it over. */
export interface KeyPress {
  key: string;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  keyCode: number;
  timeStamp: number;
  isComposing?: boolean;
  preventDefault: () => void;
  stopPropagation: () => void;
}

/** A pointer press or move, as the DOM or React hands it over. */
export interface PointerPress {
  pointerId: number;
  pointerType: string;
  button: number;
  clientX: number;
  clientY: number;
  shiftKey: boolean;
  target: EventTarget | null;
  preventDefault: () => void;
}
