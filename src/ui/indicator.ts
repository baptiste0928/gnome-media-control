import Clutter from "gi://Clutter";
import GObject from "gi://GObject";
import Pango from "gi://Pango";
import St from "gi://St";
import * as Main from "resource:///org/gnome/shell/ui/main.js";
import * as PanelMenu from "resource:///org/gnome/shell/ui/panelMenu.js";

import type { MprisPlayer, PlayerManager } from "../player.js";

const ART_SIZE_RATIO = 0.55; // album art height, as a fraction of the panel height
const ART_GAP = 8; // px between the album art and the track label
const ART_RADIUS = 4; // px corner radius on the album art
const DIVIDER = " • "; // separates the title and the artist
const LABEL_MAX_WIDTH = 320; // px, beyond which the label ellipsizes

/**
 * Panel button showing the active MPRIS player as "title ~ artist" with its
 * album art on the left. A primary click toggles play/pause.
 */
export const Indicator = GObject.registerClass(
  class Indicator extends PanelMenu.Button {
    declare private _manager: PlayerManager | null;
    declare private _art: St.Bin;
    declare private _label: St.Label;
    declare private _artKey: string | null;

    override _init() {
      super._init(0.0, "Music Control", true);

      this._manager = null;
      this._artKey = null;

      const box = new St.BoxLayout({ style_class: "panel-status-menu-box" });
      this.add_child(box);

      this._art = new St.Bin({
        y_align: Clutter.ActorAlign.CENTER,
        style: `margin-right: ${ART_GAP}px;`,
      });
      box.add_child(this._art);

      this._label = new St.Label({ y_align: Clutter.ActorAlign.CENTER });
      this._label.clutter_text.ellipsize = Pango.EllipsizeMode.END;
      this._label.set_style(`max-width: ${LABEL_MAX_WIDTH}px;`);
      box.add_child(this._label);

      this.connect("button-press-event", (_actor, event) => this._onPress(event));
    }

    /** Connect this view to a player manager and start rendering from it. */
    bind(manager: PlayerManager) {
      this._manager = manager;
      manager.connectObject("changed", () => this._update(), this);
      this._update();
    }

    /** Toggle play/pause on a primary click; let other buttons propagate. */
    private _onPress(event: Clutter.Event): boolean {
      if (event.get_button() !== Clutter.BUTTON_PRIMARY) return Clutter.EVENT_PROPAGATE;

      this._manager?.player?.playPause();
      return Clutter.EVENT_STOP;
    }

    /** Refresh the label and art from the manager's active player. */
    private _update() {
      const player = this._manager?.player;
      if (!player) {
        this.hide();
        return;
      }

      this.show();
      this._renderArt(player);

      const { trackTitle, trackArtists } = player;
      this._label.text = trackArtists ? `${trackTitle}${DIVIDER}${trackArtists}` : trackTitle;
    }

    /** Draw the album art, falling back to a generic icon when none is set. */
    private _renderArt(player: MprisPlayer) {
      const url = player.trackCoverUrl;
      const key = url || "fallback";
      if (key === this._artKey) return;
      this._artKey = key;

      const size = Math.floor(Main.panel.height * ART_SIZE_RATIO);

      if (url) {
        this._art.set_child(null);
        this._art.set_style(
          `margin-right: ${ART_GAP}px;` +
            `width: ${size}px; height: ${size}px;` +
            `border-radius: ${ART_RADIUS}px;` +
            `background-image: url("${url}");` +
            `background-size: cover; background-position: center;`,
        );
      } else {
        this._art.set_style(`margin-right: ${ART_GAP}px;`);
        this._art.set_child(
          new St.Icon({ icon_name: "audio-x-generic-symbolic", icon_size: size }),
        );
      }
    }
  },
);
