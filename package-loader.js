/* GitHub Pages serves the compressed parts as ordinary binary files. */
function configurePortPackage(config, report, loadingFiles) {
  "use strict";
  const packed = {"dataUrl":{"decodedBytes":943626635,"compressedBytes":829252696,"sha256":"6aeba0a855732610e68f623c3cc53c32a99357eb5c2014d5168713ff6bf11ce8","parts":[{"path":"Build/web.data.6aeba0a85573.000.bin","bytes":50331648,"sha256":"0d95376ef832a7145d78a37977a93e89f479c9b9637c51c8a522a2ae24310b8c"},{"path":"Build/web.data.6aeba0a85573.001.bin","bytes":50331648,"sha256":"5ba0a688ce122b9d2652da128649c825ff1922f7826f7b36986b5114e1d70405"},{"path":"Build/web.data.6aeba0a85573.002.bin","bytes":50331648,"sha256":"14257c71fb45ed79f981e8757321e5e6c5b9ee0800c88ac4619d90737ff0f572"},{"path":"Build/web.data.6aeba0a85573.003.bin","bytes":50331648,"sha256":"975e9d30665fae15bc1133dd6fa16a304de5d18a488bb5de6cf69d377a516cb4"},{"path":"Build/web.data.6aeba0a85573.004.bin","bytes":50331648,"sha256":"6fc237c6ff6b39d3dc2c79c7a85041237266fdd242ced8d54fe67c1a35d88cf0"},{"path":"Build/web.data.6aeba0a85573.005.bin","bytes":50331648,"sha256":"c3992326b0ff71099354e450595f52aca0351ce8431e2c455ce43b4b3499a404"},{"path":"Build/web.data.6aeba0a85573.006.bin","bytes":50331648,"sha256":"b0406a19263689722a8d9c0bf5ae790e3e22eb945ccfba8ec5e1bbc2fd7f1372"},{"path":"Build/web.data.6aeba0a85573.007.bin","bytes":50331648,"sha256":"89a9e43bbcd0b3bb39f9801bf960e54c89d544570d64c40da423ee5447678487"},{"path":"Build/web.data.6aeba0a85573.008.bin","bytes":50331648,"sha256":"612901a10cad1a3baf272317fdc97ed13b0605cfbaa7dd48e23d6b3c1b3a8ccd"},{"path":"Build/web.data.6aeba0a85573.009.bin","bytes":50331648,"sha256":"122f58b508ea4af5a2a79896db34b12631c94114f82fa5998e0f553a38dbb8e4"},{"path":"Build/web.data.6aeba0a85573.010.bin","bytes":50331648,"sha256":"4dcc6442f3a2b0df559302fd67d32a0ce4e732974a9db01fe44297710df2aaf1"},{"path":"Build/web.data.6aeba0a85573.011.bin","bytes":50331648,"sha256":"521a085afe801d455e23ce30f7bd687fc7c0432df3daa0294345b3f47b176d20"},{"path":"Build/web.data.6aeba0a85573.012.bin","bytes":50331648,"sha256":"12fd972e8cad7fdc5be8b607b5c0bf7e3e3b9e33442cf4c17fb73a19f276f6b2"},{"path":"Build/web.data.6aeba0a85573.013.bin","bytes":50331648,"sha256":"160629f8c26fb1f42249f9772ba71febf9a436fb3c94734219f639fbd06b441f"},{"path":"Build/web.data.6aeba0a85573.014.bin","bytes":50331648,"sha256":"ab9157c57fae177b50bc8cd53ac5371824ba426577b6efb4f6fe106ce6326f4e"},{"path":"Build/web.data.6aeba0a85573.015.bin","bytes":50331648,"sha256":"a696f1dbe5a7724ade980353ae718f485d52ded064ef22acb2936df4f1e075f2"},{"path":"Build/web.data.6aeba0a85573.016.bin","bytes":23946328,"sha256":"816a9307a8791516f410c98758a920e1ba826047409298352b5ec2b8b6c09513"}],"contentType":"application/octet-stream"},"codeUrl":{"decodedBytes":106471911,"compressedBytes":19092714,"sha256":"d4bce5400d12e36f57511b187b2ccac8f6939a91f5cf512c730c83fbdcf61a5f","parts":[{"path":"Build/web.wasm.d4bce5400d12.000.bin","bytes":19092714,"sha256":"e8dfa487815792794469e5f4e7967988ee6b5d0f5dfae86fe3dd8338e0ed0f4f"}],"contentType":"application/wasm"}};
  const nativeFetch = window.fetch.bind(window);
  const routes = new Map();
  Object.entries(packed).forEach(([key, spec]) => {
    routes.set(new URL(config[key], document.baseURI).href, { key, spec });
    loadingFiles[key].total = spec.compressedBytes;
  });
  // Browser HTTP caching handles the immutable parts. Avoid caching a second,
  // decoded gigabyte in Unity's own IndexedDB download cache.
  config.cacheControl = () => "no-store";
  config.onDownloadProgress = (key, progress) => {
    if (!packed[key]) report(key, progress);
  };
  config.portFetch = async (input, init) => {
    const address = new URL(typeof input === "string" ? input : input.url, document.baseURI).href;
    const route = routes.get(address);
    if (!route) return nativeFetch(input, init);
    const {key, spec} = route;
    const headers = {"Content-Type": spec.contentType, "Content-Length": String(spec.decodedBytes)};
    if (init && init.method === "HEAD") return new Response(null, {status:200, headers});
    if (!window.DecompressionStream) throw new Error("Please use a current browser with gzip decompression support.");
    let part = 0, reader = null, loaded = 0;
    const pending = new Map();
    const abort = new AbortController();
    const onAbort = () => abort.abort(init.signal.reason);
    if (init && init.signal) {
      if (init.signal.aborted) onAbort();
      else init.signal.addEventListener("abort", onAbort, {once:true});
    }
    function progress(finished) {
      report(key, {loaded, total:spec.compressedBytes, lengthComputable:true,
        phase:loaded === spec.compressedBytes ? "Unpacking" : "Downloading", finished:!!finished});
    }
    function cleanup() {
      if (init && init.signal) init.signal.removeEventListener("abort", onAbort);
    }
    function prefetch(index) {
      if (index >= spec.parts.length || pending.has(index)) return;
      const info = spec.parts[index];
      let received = 0;
      // Only the current part and one ahead are downloaded. The ahead buffer
      // is bounded to one 48 MiB part, rather than retaining the whole game.
      const buffer = new TransformStream({
        transform(chunk, controller) {
          received += chunk.byteLength;
          if (received > info.bytes) throw new Error("Oversized download: " + info.path);
          loaded += chunk.byteLength; progress(false); controller.enqueue(chunk);
        },
        flush() {
          if (received !== info.bytes) throw new Error("Incomplete download: " + info.path);
        }
      }, undefined, {highWaterMark:Math.min(info.bytes, 48 * 1024 * 1024), size:chunk => chunk.byteLength});
      pending.set(index, buffer.readable);
      // Catch failures even when the consumer has not reached this part yet.
      (async () => {
        try {
          const response = await nativeFetch(new URL(info.path, document.baseURI), {signal:abort.signal});
          if (!response.ok || !response.body) throw new Error("Could not load " + info.path + " (HTTP " + response.status + ")");
          await response.body.pipeTo(buffer.writable, {signal:abort.signal});
        } catch (error) {
          abort.abort(error);
          await buffer.writable.abort(error).catch(() => {});
        }
      })();
    }
    progress(false);
    const compressed = new ReadableStream({
      start() { prefetch(0); prefetch(1); },
      async pull(controller) {
        try {
          for (;;) {
            if (!reader) {
              if (part === spec.parts.length) {
                progress(true); cleanup();
                controller.close(); return;
              }
              reader = pending.get(part).getReader();
            }
            const chunk = await reader.read();
            if (chunk.done) {
              reader.releaseLock(); reader = null; pending.delete(part); part++;
              prefetch(part + 1); continue;
            }
            controller.enqueue(chunk.value); return;
          }
        } catch (error) {abort.abort(error); pending.clear(); cleanup(); controller.error(error);}
      },
      cancel(reason) {
        abort.abort(reason); cleanup();
        for (const stream of pending.values()) if (!stream.locked) stream.cancel(reason).catch(() => {});
        pending.clear();
        if (reader) return reader.cancel(reason);
      }
    });
    return new Response(compressed.pipeThrough(new DecompressionStream("gzip")), {status:200, headers});
  };
}
