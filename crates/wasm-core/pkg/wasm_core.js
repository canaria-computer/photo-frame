/* @ts-self-types="./wasm_core.d.ts" */
import * as wasm from "./wasm_core_bg.wasm";
import { __wbg_set_wasm } from "./wasm_core_bg.js";

__wbg_set_wasm(wasm);
wasm.__wbindgen_start();
export {
    grayscale_rgba
} from "./wasm_core_bg.js";
