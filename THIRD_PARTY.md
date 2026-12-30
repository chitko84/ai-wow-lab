# Dependencies and assets

Original procedural geometry: NOVA, orb, miniature lab, bar scenes and coordinate globe. No stock 3D models or external images are bundled.

Installed libraries and their full transitive versions are pinned in package-lock.json. Common upstream licenses: Next.js, React, Three.js, React Three Fiber, Drei, Motion, Radix, shadcn-style components, Tailwind CSS, Recharts, Tesseract.js (Apache-2.0), MediaPipe Tasks (Apache-2.0), Lucide (ISC), Vitest and Playwright (Apache-2.0). Consult each installed package’s LICENSE for authoritative terms.

Runtime model sources:
- MediaPipe Tasks documentation: https://ai.google.dev/edge/mediapipe/solutions/guide
- EfficientDet Lite0: https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float32/latest/efficientdet_lite0.tflite
- Face Landmarker: https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task
- Hand Landmarker: https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task
- Tesseract.js: https://github.com/naptha/tesseract.js

The MediaPipe WASM runtime is copied locally from the npm dependency at installation. Model weights are downloaded by the browser at the user’s request; they are not included in this archive. Review the provider’s model documentation and license before redistributing model files.
