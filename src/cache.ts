import Gio from "gi://Gio";
import GLib from "gi://GLib";

Gio._promisify(Gio.File.prototype, "load_bytes_async");
Gio._promisify(Gio.File.prototype, "replace_contents_async");

/**
 * Resolves cover URLs to local file URIs, downloading remote art into a temp
 * folder.
 *
 * The shell paints CSS background images with *synchronous* I/O,
 * so handing it a remote URL blocks the compositor on the network and can
 * freeze the whole session.
 *
 * Only URIs returned by this class are safe to use in a style.
 */
export class ArtCache {
  private dir: Gio.File;

  constructor() {
    let cachePath = `${GLib.get_user_cache_dir()}/gnome-media-control`;
    GLib.mkdir(cachePath, 0o0700);
    this.dir = Gio.File.new_for_path(cachePath);
  }

  /** Local file URI for `url`, downloading it first when remote. */
  async resolve(url: string, cancellable: Gio.Cancellable): Promise<string> {
    if (GLib.uri_parse_scheme(url) === "file") return url;

    // Content-addressed by URL, so the shell's texture cache never sees the
    // same path with different bytes.
    const name = GLib.compute_checksum_for_string(GLib.ChecksumType.SHA256, url, -1)!;
    const file = this.dir.get_child(name);
    if (file.query_exists(null)) return file.get_uri();

    const [bytes] = await Gio.File.new_for_uri(url).load_bytes_async(cancellable);

    await file.replace_contents_async(
      bytes.toArray(),
      null,
      false,
      Gio.FileCreateFlags.REPLACE_DESTINATION,
      cancellable,
    );

    return file.get_uri();
  }
}
