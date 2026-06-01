import { EventEmitter } from "resource:///org/gnome/shell/misc/signals.js";
import { MprisSource } from "resource:///org/gnome/shell/ui/mpris.js";

/** A single MPRIS player, as exposed by the shell's {@link MprisSource}. */
export type MprisPlayer = MprisSource["players"][number];

/**
 * Whether a player is worth showing. We drop sessions reporting either no
 * playable state or no metadata, as some apps (such as Chromium-based browsers)
 * keep "phantom" sessions around when nothing is playing.
 */
function isPlayable(player: MprisPlayer): boolean {
  // We need to read shell internals to get the real metadata object, as empty
  // titles/artists are masked with a localized "Unknown" string.
  const internals = player as unknown as {
    canPlay?: boolean;
    _playerProxy?: { Metadata?: object };
  };
  if (!internals.canPlay) return false;

  const metadata = internals._playerProxy?.Metadata;
  return !!metadata && ("xesam:title" in metadata || "xesam:artist" in metadata);
}

type PlayerManagerSignals = {
  /** Emitted whenever the active player, or its state, changes. */
  changed: [];
};

/**
 * Wraps the shell's {@link MprisSource} to expose a single player selected for
 * display.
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

  /** Pick which player to display, preferring latest one to avoid flickers */
  private _select(): MprisPlayer | null {
    const players = this._source.players.filter(isPlayable);
    if (players.length === 0) {
      return null;
    }

    const playing = players.filter((player) => player.status === "Playing");

    // Keep displaying current player if it stills playing
    if (this._player && playing.includes(this._player)) {
      return this._player;
    }

    // If current player is paused but another is playing, switch to it
    if (playing.length > 0) {
      return playing[0]!;
    }

    // All players are paused, display the latest playing if it stills exists
    if (this._player && players.includes(this._player)) {
      return this._player;
    }

    return players[0]!;
  }
}
