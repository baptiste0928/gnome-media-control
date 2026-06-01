import { EventEmitter } from "resource:///org/gnome/shell/misc/signals.js";
import { MprisSource } from "resource:///org/gnome/shell/ui/mpris.js";

/** A single MPRIS player, as exposed by the shell's {@link MprisSource}. */
export type MprisPlayer = MprisSource["players"][number];

type PlayerManagerSignals = {
  /** Emitted whenever the active player, or its state, changes. */
  changed: [];
};

/**
 * Wraps the shell's {@link MprisSource} to expose a single active player and a
 * "changed" signal. Owns player selection so views stay UI-only.
 */
export class PlayerManager extends EventEmitter<PlayerManagerSignals> {
  private _source: MprisSource;
  private _player: MprisPlayer | null = null;

  constructor() {
    super();

    this._source = new MprisSource();
    this._source.connectObject(
      "player-added",
      (_source: MprisSource, player: MprisPlayer) => this._addPlayer(player),
      "player-removed",
      (_source: MprisSource, player: MprisPlayer) => this._removePlayer(player),
      this,
    );
    for (const player of this._source.players) this._addPlayer(player);
  }

  /** The player currently selected for display, or null when there is none. */
  get player(): MprisPlayer | null {
    this._player = this._select();
    return this._player;
  }

  destroy() {
    for (const player of this._source.players) player.disconnectObject(this);
    this._source.disconnectObject(this);
  }

  private _addPlayer(player: MprisPlayer) {
    player.connectObject("changed", () => this.emit("changed"), this);
    this.emit("changed");
  }

  private _removePlayer(player: MprisPlayer) {
    player.disconnectObject(this);
    if (this._player === player) this._player = null;
    this.emit("changed");
  }

  /**
   * Pick the player to display: keep the current one while it stays valid,
   * otherwise prefer a playing one, falling back to any available player.
   */
  private _select(): MprisPlayer | null {
    const players = this._source.players;
    if (players.length === 0) return null;

    const playing = players.filter((player) => player.status === "Playing");
    if (this._player && playing.includes(this._player)) return this._player;
    if (playing.length > 0) return playing[0]!;
    if (this._player && players.includes(this._player)) return this._player;
    return players[0]!;
  }
}
