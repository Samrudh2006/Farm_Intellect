# On-device leaf classifier: measurement before wiring

Model: `onnx-community/mobilenet_v2_1.0_224-plant-disease-identification-ONNX`, quantized weights 2.69 MB, 37 PlantVillage classes.
Measured 2026-12-11 with transformers.js 4.3.2 in Node, `dtype: "q8"`, no threshold applied.

| Image (Wikimedia Commons, real photographs) | Top label | Score | Runner-up |
| --- | --- | --- | --- |
| Tomato late blight leaf (`Tomato_late_blight_leaf_curl_2`) | Healthy Bell Pepper Plant | 0.832 | Bell Pepper with Bacterial Spot 0.143 |
| Late blight on potato leaf (`Late_blight_on_potato_leaf_2`) | Healthy Bell Pepper Plant | 0.750 | Bell Pepper with Bacterial Spot 0.241 |
| Apple scab bulletin page (not a photo of a single leaf) | Healthy Corn (Maize) Plant | 0.388 | Corn (Maize) with Common Rust 0.205 |
| Office chair (`Buerostuhl`) | Healthy Bell Pepper Plant | 0.750 | Bell Pepper with Bacterial Spot 0.169 |

Re-run with `RawImage.read` in a different order to rule out pipeline caching: same labels and scores, so the result is the model, not a caching artefact.

## What this means

- Both diseased leaf photos came back as **healthy**, at 0.75 and 0.83 confidence. A confidence threshold cannot catch that: the wrong answer is the confident one.
- A photo of a chair scores the same 0.750 as a potato leaf, so there is no "not a leaf" signal to threshold either.
- The model is trained on PlantVillage lab images (single leaf on a plain background). On real photographs it does not hold up.

## Consequence

Do not present this model's output as a diagnosis, and do not attach treatment text to it. `src/lib/onDeviceLeafScan.ts` is written and typechecked, including the label-to-profile matcher and the plain-language "not identified" states, but it must not be wired into the crop scanner until a model measures well on real photos.
