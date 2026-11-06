# Terminal image lightbox

A standalone Pi extension that enlarges inline tool-result images without replacing the theme, editor, footer, tool cards, or model attachments.

## Use

After installing or editing the extension, run `/reload` in Pi.

| Action | Result |
| --- | --- |
| Click a tool-result image | Open a terminal-sized, aspect-preserving preview |
| `/image` | Open the latest image on the active session branch, including user attachments |
| `Ctrl+Alt+I` | Same as `/image` (Option is Alt on macOS; the terminal must forward the shortcut) |
| `/image path/to/file.png` | Open a local PNG, JPEG, GIF, or WebP; quoted paths with spaces work |
| `Esc`, `q`, or `Ctrl+C` | Close the preview and return to the conversation |
| Click the footer | Close the preview |

Transcript clicks require Pi's fullscreen TUI, which is the default in Pi 1.5. `/image` and the shortcut also work in regular scrollback mode. This extension does not change the global mode setting. Use `pi --tui-mode fullscreen` for a one-run override if needed.

The terminal must support Kitty graphics, as Rex does. Non-PNG files are converted locally with Pi's own converter; animated GIFs show a still frame. Local files are limited to 50 MiB. Nothing is uploaded, attached to the prompt, or written to session history by the viewer. Existing attachment resolution is unchanged.

This first version fits images to the viewport. It does not add zoom or pan. Plain clicks open the viewer; modifier-clicks are not intercepted, and dragging does not open it. Existing overlays block background image activation.

## Installation

`pi/install` links the extension alongside the other dotfile-managed extensions. To install only this extension, without updating any packages:

```sh
ln -s "$HOME/dev/dot/pi/extensions/image-lightbox.ts" "$HOME/.pi/agent/extensions/image-lightbox.ts"
```

Do not overwrite an existing file at that target. To remove it, delete only that symlink and run `/reload`.

## Implementation and checks

- Uses Pi's `Image` component and `ctx.ui.custom()` full-screen overlay.
- Wraps existing image/tool mouse handlers instead of replacing tool renderers. The tool-image source and compositor seams are private to Pi and isolated with runtime checks; re-test when upgrading Pi.
- Preserves the transcript, restores the compositor on close, and deletes only the viewer's own graphics image. Closing also invalidates mounted components before redrawing, so inline thumbnails resend their image pixels instead of relying on cached terminal placements.
- Uses `getBranch()`, so the keyboard fallback does not surface images from abandoned branches.
- Hooks are removed on session shutdown/reload. Pending non-PNG conversions cannot reopen a viewer in a replacement session.

```sh
bun test pi/tests
```

Validated against the installed Pi 1.5.0 SDK: default and self-framed tool shells, regular/fullscreen renderers, image bounds, resize, close/cleanup, file validation, and session image extraction. Regression checks use Pi's actual TUI proxy, confirm transcript text returns after closing, and prime the native renderer's graphics cache before requiring a fresh thumbnail transmission on restoration; proxy method reads do not preserve function identity. Real pseudo-terminal smoke checks also exercised image transmission, Escape/q close and reopen in both modes, and an actual SGR mouse press/release on a restored inline tool image. These checks validate protocol/UI behavior, not a visual screenshot of Rex.

## Recovering from the initial blank-pane bug

The initial version checked function identity before restoring the compositor. Pi's TUI proxy returns a new wrapper on every method read, so the check failed and left the blank-background compositor installed. This is fixed.

If you already closed an image with that initial version and Pi is blank, restart **Pi**, not Rex, and resume the same session (`pi -c` from the same working directory). `/reload` alone cannot remove the old orphaned compositor. New sessions use the corrected close path.

## Existing alternatives researched

- [pi-umbra-theme](https://github.com/grknbyk/pi-umbra/tree/main/pi-umbra-theme): already has a terminal image viewer with zoom and pan, but its click entry point depends on Umbra's tool cards. Installing the whole package would also change other UI surfaces.
- [pi-image-view](https://github.com/alchemistklk/pi-image-view): persistent clickable image references and draft thumbnails, not a standalone in-terminal lightbox; it also changes model image payload sizing.
- [@yieldcraft/screenshot-paste](https://pi.dev/packages/%40yieldcraft/screenshot-paste): a web-UI lightbox for pi-web, not a terminal viewer.
