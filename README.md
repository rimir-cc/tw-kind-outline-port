# kind outline port

Bridges [outline](https://github.com/rimir-cc/tw-outline) and [kind](https://github.com/rimir-cc/tw-kind) (and, if installed, [ports](https://github.com/rimir-cc/tw-ports)) for TiddlyWiki: take notes as one long bullet list, then turn parts of it into kind instances (a note to inform people, a task) right where they are. The note keeps reading as one list.

## What it does

- **Externalize as &lt;kind&gt;**: outline's block menu (Alt-Enter) offers *Externalize as Note*, *Externalize as Task* … next to *Externalize*. The selected bullet (with its sub-bullets), range or block moves into a new kind instance, created through kind: the kind's title formula and defaults apply, `caption` is the part's first line, `parent` is the note it came from (where the kind allows it). The note shows the part in place. Ctrl-Z takes all of it back.
- **kind's bar in the overlay**: Shift-Enter on a part opens it over the note; its title bar shows kind's field bar (type or "+ type", fields, spawn, Connections) and, with ports, the port handle on the overlay's right border (shown while the mouse is over the overlay, like on a tiddler): drag `inform` onto people in the dock.
- **Labels**: every part that is a kind instance shows a small label at its right: the kind's icon and caption and the values of the kind's `kind.stream-fields` (e.g. *Task · open*). Also while you are just reading.

Nothing is bound to particular kinds: which kinds are offered is a setting, labels come from each kind's own definition.

## Prerequisites

- rimir/outline 0.0.27 or later and rimir/kind
- optional: rimir/ports for the port handle

## Quick start

1. Set the kinds to offer in the settings tab (default: `note task`).
2. In a note, Ctrl-Click a bullet, Alt-Enter, *Externalize as Task*.
3. Shift-Enter on the bullet: edit status, inform, … in the overlay's bar. The label shows the state in the note.

## License

MIT, see [LICENSE.md](LICENSE.md).
