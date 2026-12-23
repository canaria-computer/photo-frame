import { component$, useSignal } from "@qwik.dev/core";

import { grayscale_rgba } from "wasm-core";
import { cn } from "~/utils/cn";

import messages from "./ja.json";

export default component$(() => {
  const canvasRef = useSignal<HTMLCanvasElement>();
  const busy = useSignal(false);
  const state = useSignal<"empty" | "ready" | "error">("empty");

  return (
    <main class="mx-auto grid max-w-4xl gap-4 px-4 py-8 sm:py-16">
      <header class="grid gap-1">
        <h1 class="text-4xl font-semibold tracking-tight">{messages.title}</h1>
        <p class="text-neutral-600">{messages.description}</p>
      </header>
      <form class="grid gap-2">
        <label for="source-image" class="font-semibold">
          {messages.input}
        </label>
        <input
          id="source-image"
          class="block w-full cursor-pointer border border-neutral-900 bg-white p-2 text-sm text-neutral-600 file:mr-4 file:cursor-pointer file:border file:border-neutral-900 file:bg-white file:px-4 file:py-1 file:font-medium file:text-neutral-900 hover:file:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50"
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
                    }),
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
      </form>
      <figure class="border border-neutral-900 bg-white">
        <figcaption class="border-b border-neutral-900 p-4 text-sm font-semibold">
          {messages.preview}
        </figcaption>
        <div class="grid min-h-56 place-items-center bg-neutral-100">
          <canvas
            ref={canvasRef}
            class={cn(
              "col-start-1 row-start-1 max-h-[65vh] max-w-full object-contain opacity-0 transition-opacity",
              state.value === "ready" && "opacity-100",
            )}
          >
            {messages.preview}
          </canvas>
          {state.value !== "ready" && (
            <p class="col-start-1 row-start-1 p-4 text-center text-sm text-neutral-600">
              {busy.value ? messages.processing : messages[state.value]}
            </p>
          )}
        </div>
      </figure>
    </main>
  );
});

export const head = { title: messages.title };
