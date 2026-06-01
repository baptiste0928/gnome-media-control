import { Extension } from "resource:///org/gnome/shell/extensions/extension.js";
import * as Main from "resource:///org/gnome/shell/ui/main.js";

import { Indicator } from "./indicator.js";
import { PlayerManager } from "./player.js";

export default class MediaControlExtension extends Extension {
  private manager: PlayerManager | null = null;
  private indicator: InstanceType<typeof Indicator> | null = null;

  override enable() {
    this.manager = new PlayerManager();
    this.indicator = new Indicator();
    this.indicator.bind(this.manager);

    // Append to the left box, after the workspace switcher
    Main.panel.addToStatusArea(this.uuid, this.indicator, -1, "left");
  }

  override disable() {
    this.indicator?.destroy();
    this.indicator = null;
    this.manager?.destroy();
    this.manager = null;
  }
}
