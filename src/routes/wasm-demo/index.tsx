import { component$, useSignal } from "@qwik.dev/core";

import { grayscale_rgba } from "wasm-core";

export default component$(() => {
  const canvasRef = useSignal<HTMLCanvasElement>();
  const busy = useSignal(false);
  const error = useSignal("");

  return (
    <main>
      <input
        type="file"
        accept="image/*"
        onChange$={async (_, input) => {
          const file = input.files?.[0];
          const canvas = canvasRef.value;
          if (!file || !canvas || busy.value) {
            return;
          }

          busy.value = true;
          error.value = "";

          await Promise.resolve()
            .then(() => {
              const ctx = canvas.getContext("2d");
              if (!ctx) {
                throw new Error("Canvas 2D context is unavailable");
              }

              return createImageBitmap(file).then((bitmap) =>
                Promise.resolve()
                  .then(() => {
                    canvas.width = bitmap.width;
                    canvas.height = bitmap.height;
                    ctx.drawImage(bitmap, 0, 0);
                  })
                  .finally(() => {
                    bitmap.close();
                  })
                  .then(() => {
                    const image = ctx.getImageData(
                      0,
                      0,
                      canvas.width,
                      canvas.height,
                    );
                    const rgba = new Uint8Array(
                      image.data.buffer,
                      image.data.byteOffset,
                      image.data.byteLength,
                    );

                    const output = grayscale_rgba(
                      rgba,
                      image.width,
                      image.height,
                    );
                    image.data.set(output);
                    ctx.putImageData(image, 0, 0);
                  })
              );
            })
            .catch((cause: unknown) => {
              console.error(cause);
              error.value = "画像を処理できませんでした。";
            })
            .finally(() => {
              busy.value = false;
            });
        }}
      />
      <canvas ref={canvasRef} aria-label="処理後の画像" />
    </main>
  );
});
