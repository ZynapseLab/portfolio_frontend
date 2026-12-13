import { env, InferenceSession, Tensor } from "onnxruntime-web/wasm";
import wasm from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";

env.wasm.numThreads = 1;
env.wasm.wasmPaths = { wasm };

export async function loadModel() {
  const session = await InferenceSession.create("/models/digit-recognizer-v1.onnx", {
    executionProviders: ["wasm"],
  });
  return async (pixels: Float32Array) => {
    const image = new Tensor("float32", pixels, [1, 1, 28, 28]);
    const { logits } = await session.run({ image });
    const scores = logits.data as Float32Array;
    return scores.indexOf(Math.max(...scores));
  };
}
