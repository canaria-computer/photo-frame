use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn grayscale_rgba(mut rgba: Box<[u8]>, width: u32, height: u32) -> Result<Box<[u8]>, JsValue> {
    let expected = (width as usize)
        .checked_mul(height as usize)
        .and_then(|pixels| pixels.checked_mul(4));

    if width == 0 || height == 0 || expected != Some(rgba.len()) {
        return Err(JsValue::from_str(
            "Invalid RGBA dimensions or buffer length",
        ));
    }

    for pixel in rgba.chunks_exact_mut(4) {
        let gray = ((77 * u32::from(pixel[0])
            + 150 * u32::from(pixel[1])
            + 29 * u32::from(pixel[2])
            + 128)
            >> 8) as u8;

        pixel[0] = gray;
        pixel[1] = gray;
        pixel[2] = gray;
    }

    Ok(rgba)
}
