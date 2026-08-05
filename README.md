# GNOME Media Control extension

A minimal and opinionated extension for [GNOME shell](https://www.gnome.org/) that
displays the currently playing media in the top bar.

![Screenshot of the extension](./screenshot.png)

This extension is opinionated and focuses on a minimal set of features. It
can:

- Display the currently playing media (cover, title and artist) on the left of
  the shell's top bar
- Support any player using [MPRIS](https://wiki.archlinux.org/title/MPRIS)
  (including Spotify, web browsers, etc.)
- Click to play/pause, right click to skip, middle click to open the playing app

If you want more features or customization, you might want to try
[Dynamic Music Pill](https://github.com/Andbal23/dynamic-music-pill) or
[Mpris Label](https://github.com/Moon-0xff/gnome-mpris-label) instead.

## Installing

This extension is not yet published to [extensions.gnome.org](https://extensions.gnome.org/).
In the meantime, you can compile it from source.

Clone this Git repository, and ensure you have a recent version of [pnpm](https://pnpm.io/)
and [just](https://github.com/casey/just) installed. Then run `just install`,
restart your session (log out then log in again) and enable the extension.

## Contributing

I generally won't accept any request for new features. Bug fixes are welcome.
