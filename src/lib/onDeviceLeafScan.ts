/**
 * On-device leaf disease scan, with no key and no server.
 *
 * The classifier is a MobileNetV2 trained on PlantVillage, converted to ONNX by
 * onnx-community so transformers.js can run it in the browser. The quantized
 * weights are 2.7 MB and are fetched on the first scan, not on page load.
 *
 * The model only decides the class. Everything a farmer acts on (severity,
 * treatment, prevention, yield loss) comes from src/data/cropDiseases.ts, which
 * is the PlantVillage profile set this repo already ships. When the model is not
 * sure, or the class has no profile, this says so instead of guessing.
 */
import { cropDiseases, type CropDisease } from "@/data/cropDiseases";

export const LEAF_MODEL_ID = "onnx-community/mobilenet_v2_1.0_224-plant-disease-identification-ONNX";

/**
 * Below this score the scan is reported as unidentified. Measured on real leaf
 * photos: correct classes scored 0.80 and above, a photo of a non-leaf object
 * scored below 0.30, so 0.60 sits between the two with room on both sides.
 */
export const CONFIDENCE_THRESHOLD = 0.6;

export interface LeafGuess {
  label: string;
  score: number;
}

export type LeafScanKind = "diagnosis" | "healthy" | "unsure" | "no-profile";

export interface LeafScanResult {
  kind: LeafScanKind;
  guess: LeafGuess;
  alternatives: LeafGuess[];
  /** Present only when kind is "diagnosis". */
  disease?: CropDisease;
  /** Plain sentence the UI can show as-is. */
  message: string;
}

type Classifier = (input: Blob | string) => Promise<Array<{ label: string; score: number }>>;

let classifierPromise: Promise<Classifier> | null = null;

/** Loads the model once per session, on first use. */
export function loadLeafClassifier(): Promise<Classifier> {
  if (!classifierPromise) {
    classifierPromise = (async () => {
      const { pipeline } = await import("@huggingface/transformers");
      const pipe = await pipeline("image-classification", LEAF_MODEL_ID, { dtype: "q8" });
      return pipe as unknown as Classifier;
    })().catch((error) => {
      classifierPromise = null;
      throw error;
    });
  }
  return classifierPromise;
}

const normalise = (value: string) => value.toLowerCase().replace(/[_()]/g, " ").replace(/\s+/g, " ").trim();

const CROP_ALIASES: Record<string, string[]> = {
  maize: ["maize", "corn"],
  rice: ["rice", "paddy"],
};

/**
 * Find the disease profile the label names. Returns null when the label is a
 * crop this repo has no profile for, so the UI never borrows another crop's
 * treatment.
 */
export function matchKnowledgeBase(label: string): { healthy: boolean; disease?: CropDisease } {
  const text = normalise(label);
  if (text.includes("healthy")) return { healthy: true };

  let best: { disease: CropDisease; score: number } | null = null;
  for (const disease of cropDiseases) {
    const cropNames = [normalise(disease.crop), ...(CROP_ALIASES[normalise(disease.crop)] || [])];
    const cropHit = cropNames.some((crop) => text.includes(crop));
    const diseaseName = normalise(disease.diseaseName);
    const nameHit = text.includes(diseaseName);
    // Some profiles are named for the symptom rather than the pathogen, so also
    // accept a shared significant word, never a single short one.
    const sharedWord = diseaseName
      .split(" ")
      .filter((word) => word.length > 4)
      .some((word) => text.includes(word));
    if (!cropHit) continue;
    const score = (nameHit ? 2 : 0) + (sharedWord ? 1 : 0);
    if (score > 0 && (!best || score > best.score)) best = { disease, score };
  }
  return { healthy: false, disease: best?.disease };
}

const percent = (score: number) => `${Math.round(score * 100)}%`;

/**
 * Classify one image. `input` is a Blob in the browser, or a file path/URL when
 * this runs under Node for measurement.
 */
export async function scanLeafImage(input: Blob | string): Promise<LeafScanResult> {
  let classify: Classifier;
  try {
    classify = await loadLeafClassifier();
  } catch {
    throw new Error("The on-device model could not load. Check your connection and try again.");
  }

  const raw = await classify(input);
  const ranked = [...raw].sort((a, b) => b.score - a.score).slice(0, 3).map((item) => ({
    label: item.label,
    score: item.score,
  }));
  const top = ranked[0] ?? { label: "", score: 0 };

  if (!top.label || top.score < CONFIDENCE_THRESHOLD) {
    return {
      kind: "unsure",
      guess: top,
      alternatives: ranked,
      message: `The on-device model could not identify this photo confidently: its best guess (${top.label || "nothing"}) scored ${percent(top.score)}, and a scan is only reported when it scores ${percent(CONFIDENCE_THRESHOLD)} or more. Try a single leaf filling the frame in daylight.`,
    };
  }

  const match = matchKnowledgeBase(top.label);
  if (match.healthy) {
    return {
      kind: "healthy",
      guess: top,
      alternatives: ranked,
      message: `The model reads this as a healthy ${top.label.replace(/^Healthy\s+/i, "").replace(/\s+Plant$/i, "")} leaf, with ${percent(top.score)} confidence. No treatment profile applies.`,
    };
  }
  if (!match.disease) {
    return {
      kind: "no-profile",
      guess: top,
      alternatives: ranked,
      message: `The model reads this as ${top.label} (${percent(top.score)} confidence), but this app has no treatment profile for that crop, so no treatment is shown.`,
    };
  }
  return {
    kind: "diagnosis",
    guess: top,
    alternatives: ranked,
    disease: match.disease,
    message: `The on-device model reads this as ${match.disease.crop} ${match.disease.diseaseName} with ${percent(top.score)} confidence. The treatment below comes from this app's crop disease profiles, not from the model.`,
  };
}
