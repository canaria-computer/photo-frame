import { component$, useSignal, useStylesScoped$ } from "@qwik.dev/core";

import { grayscale_rgba } from "wasm-core";

import styles from "./demo.css?inline";
import messages from "./ja.json";

export default component$(() => {
  useStylesScoped$(styles);
  const canvasRef = useSignal<HTMLCanvasElement>();
  const busy = useSignal(false);
  const state = useSignal<"empty" | "ready" | "error">("empty");

  return (
    <main>
      <header>
        <h1>{messages.title}</h1>
        <p>{messages.description}</p>
      </header>
      <label for="source-image">{messages.input}</label>
      <input
        id="source-image"
        disabled={busy.value}
        type="file"
        accept="image/*"
        onChange$={async (_, input) => {
          const file = input.files?.[0];
          const canvas = canvasRef.value;
          if (!file || !canvas || busy.value) {
            return;
          }

          busy.value = true;
          state.value = "empty";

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
                    state.value = "ready";
                  })
              );
            })
            .catch((cause: unknown) => {
              console.error(cause);
              state.value = "error";
              input.value = "";
            })
            .finally(() => {
              busy.value = false;
            });
        }}
      />
      <figure class="mdst-card">
        <figcaption class="mdst-card__header">{messages.preview}</figcaption>
        <div class="preview">
          <canvas
            ref={canvasRef}
            class={state.value === "ready" ? "ready" : ""}
          >
            {messages.preview}
          </canvas>
          {state.value !== "ready" && (
            <p>{busy.value ? messages.processing : messages[state.value]}</p>
          )}
        </div>
      </figure>
    </main>
  );
});

export const head = { title: messages.title };
