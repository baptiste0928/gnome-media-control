import Clutter from "gi://Clutter";
import Gio from "gi://Gio";
import GObject from "gi://GObject";
import Pango from "gi://Pango";
import St from "gi://St";
import * as Main from "resource:///org/gnome/shell/ui/main.js";
import * as PanelMenu from "resource:///org/gnome/shell/ui/panelMenu.js";

import { ArtCache } from "./cache.js";
import type { MprisPlayer, PlayerManager } from "./player.js";

const ART_SIZE_RATIO = 0.55; // album art height, as a fraction of the panel height
const ART_GAP = 8; // px between the album art and the track label
const ART_RADIUS = 4; // px corner radius on the album art
const LABEL_GAP = 6; // px between the title and the artist
const TITLE_MAX_WIDTH = 240; // px, beyond which the title ellipsizes
const ARTIST_MAX_WIDTH = 160; // px, beyond which the artist ellipsizes
const ARTIST_OPACITY = 160; // dims the artist toward gray, relative to the title

const FULL_OPACITY = 255; // playing
const PAUSED_OPACITY = 165; // 65%, while not playing
const FADE_DURATION = 250; // ms

/** Panel button showing the active MPRIS player. */
export const Indicator = GObject.registerClass(
  { GTypeName: "MediaControlIndicator" },
  class Indicator extends PanelMenu.Button {
    declare private _manager: PlayerManager | null;
    declare private _art: St.Bin;
    declare private _title: St.Label;
    declare private _artist: St.Label;
    declare private _artKey: string | null;
    declare private _artCache: ArtCache;
    declare private _artCancellable: Gio.Cancellable | null;

    override _init() {
      super._init(0.0, "Media Control", true);

      this._manager = null;
      this._artKey = null;
      this._artCache = new ArtCache();
      this._artCancellable = null;
      this.connect("destroy", () => this._artCancellable?.cancel());

      const box = new St.BoxLayout({ style_class: "panel-status-menu-box" });
      this.add_child(box);

      this._art = new St.Bin({
        y_align: Clutter.ActorAlign.CENTER,
        style: `margin-right: ${ART_GAP}px;`,
      });
      box.add_child(this._art);

      this._title = this._makeLabel(TITLE_MAX_WIDTH);
      box.add_child(this._title);

      this._artist = this._makeLabel(ARTIST_MAX_WIDTH);
      this._artist.opacity = ARTIST_OPACITY;
      this._artist.set_style(`margin-left: ${LABEL_GAP}px; max-width: ${ARTIST_MAX_WIDTH}px;`);
      box.add_child(this._artist);

      this.connect("button-press-event", (_actor, event) => this._onPress(event));
    }

    /** Connect this view to a player manager and start rendering from it. */
    bind(manager: PlayerManager) {
      this._manager = manager;
      manager.connectObject("changed", () => this._update(), this);
      this._update();
    }

    /** Create an ellipsizing, vertically centered label capped at `maxWidth`. */
    private _makeLabel(maxWidth: number): St.Label {
      const label = new St.Label({ y_align: Clutter.ActorAlign.CENTER });
      label.clutter_text.ellipsize = Pango.EllipsizeMode.END;
      label.set_style(`max-width: ${maxWidth}px;`);
      return label;
    }

    /**
     * Primary click toggles play/pause, middle click raises the player app,
     * secondary click skips to the next track.
     */
    private _onPress(event: Clutter.Event): boolean {
      const player = this._manager?.player;
      if (!player) return Clutter.EVENT_PROPAGATE;

      switch (event.get_button()) {
        case Clutter.BUTTON_PRIMARY:
          player.playPause();
          return Clutter.EVENT_STOP;
        case Clutter.BUTTON_MIDDLE:
          player.raise();
          return Clutter.EVENT_STOP;
        case Clutter.BUTTON_SECONDARY:
          player.next();
          return Clutter.EVENT_STOP;
        default:
          return Clutter.EVENT_PROPAGATE;
      }
    }

    /** Refresh the labels, art and fade from the manager's active player. */
    private _update() {
      const player = this._manager?.player;
      if (!player) {
        this.hide();
        return;
      }

      this.show();
      this._renderArt(player);

      // @girs types trackArtists as a string, but the shell exposes an array.
      const artists = (player.trackArtists as unknown as string[]).join(", ");
      this._title.text = player.trackTitle;
      this._artist.text = artists;
      this._artist.visible = artists.length > 0;

      this.ease({
        opacity: player.status === "Playing" ? FULL_OPACITY : PAUSED_OPACITY,
        duration: FADE_DURATION,
        mode: Clutter.AnimationMode.EASE_OUT_QUAD,
      });
    }

    /** Draw the album art, falling back to a generic icon when none is set. */
    private _renderArt(player: MprisPlayer) {
      const url = player.trackCoverUrl;
      const key = url || "fallback";
      if (key === this._artKey) return;
      this._artKey = key;

      this._artCancellable?.cancel();
      this._artCancellable = null;

      const size = Math.floor(Main.panel.height * ART_SIZE_RATIO);

      if (!url) {
        this._setFallbackArt(size);
        return;
      }

      const cancellable = new Gio.Cancellable();
      this._artCancellable = cancellable;
      this._artCache
        .resolve(url, cancellable)
        .then((uri) => {
          if (!cancellable.is_cancelled()) this._setArt(uri, size);
        })
        .catch(() => {
          if (!cancellable.is_cancelled()) this._setFallbackArt(size);
        });
    }

    /** Show a local file URI as the cover. */
    private _setArt(uri: string, size: number) {
      this._art.set_child(null);
      this._art.set_style(
        `margin-right: ${ART_GAP}px;` +
          `width: ${size}px; height: ${size}px;` +
          `border-radius: ${ART_RADIUS}px;` +
          `background-image: url("${uri}");` +
          `background-size: cover;`,
      );
    }

    /** Show the generic icon instead of a cover. */
    private _setFallbackArt(size: number) {
      this._art.set_style(`margin-right: ${ART_GAP}px;`);
      this._art.set_child(new St.Icon({ icon_name: "audio-x-generic-symbolic", icon_size: size }));
    }
  },
);
